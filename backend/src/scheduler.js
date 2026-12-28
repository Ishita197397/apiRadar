import 'dotenv/config';
import pool from './config/db.js';
import { monitoringQueue } from './queues/monitoringQueue.js';

const BATCH_SIZE = Number(process.env.SCHEDULER_BATCH_SIZE) || 100;
const TICK_INTERVAL_MS = 5000; // Run tick every 5 seconds

let isTickRunning = false;

async function runSchedulerTick() {
  if (isTickRunning) {
    console.log('[Scheduler] Previous tick still running, skipping overlap.');
    return;
  }

  isTickRunning = true;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Fetch active endpoints due for check using FOR UPDATE SKIP LOCKED
    const query = `
      SELECT id, interval_seconds, last_enqueued_at
      FROM endpoints
      WHERE is_active = TRUE 
        AND (
          last_enqueued_at IS NULL 
          OR last_enqueued_at + (interval_seconds * INTERVAL '1 second') <= CURRENT_TIMESTAMP
        )
      ORDER BY last_enqueued_at ASC NULLS FIRST
      LIMIT $1
      FOR UPDATE SKIP LOCKED;
    `;

    const result = await client.query(query, [BATCH_SIZE]);
    const endpoints = result.rows;

    if (endpoints.length > 0) {
      console.log(`[Scheduler] Found ${endpoints.length} endpoints due for checking.`);
      const now = new Date();

      for (const ep of endpoints) {
        // Deterministic jobId per second to prevent duplicate enqueues
        const currentSecond = Math.floor(now.getTime() / 1000);
        const jobId = `check-${ep.id}-${currentSecond}`;

        await monitoringQueue.add(
          'check-endpoint',
          { endpointId: ep.id },
          { jobId }
        );

        // Update last_enqueued_at in DB
        await client.query(
          'UPDATE endpoints SET last_enqueued_at = $1 WHERE id = $2',
          [now, ep.id]
        );
      }
    }

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[Scheduler] Error during scheduler tick:', err);
  } finally {
    client.release();
    isTickRunning = false;
  }
}

console.log('Automated scheduler starting...');
setInterval(runSchedulerTick, TICK_INTERVAL_MS);