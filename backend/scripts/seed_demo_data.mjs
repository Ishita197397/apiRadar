import 'dotenv/config';
import pool from '../src/config/db.js';

async function seed() {
  try {
    console.log('Seeding demo monitoring data into PostgreSQL...');

    // 1. Insert endpoint
    const epRes = await pool.query(`
      INSERT INTO endpoints (name, url, interval_seconds, method, expected_status_code, timeout_ms, is_active)
      VALUES ('Core API Service', 'https://api.myproject.com/health', 60, 'GET', 200, 10000, TRUE)
      RETURNING id;
    `);
    const endpointId = epRes.rows[0].id;
    console.log(`Created endpoint ID: ${endpointId}`);

    // 2. Insert monitoring history records
    const now = new Date();
    const checks = [
      { offsetMinutes: -7, status: 'up', code: 200, latency: 210 },
      { offsetMinutes: -6, status: 'up', code: 200, latency: 230 },
      { offsetMinutes: -5, status: 'up', code: 200, latency: 1250 }, // Slow check 1
      { offsetMinutes: -4, status: 'up', code: 200, latency: 1400 }, // Slow check 2 -> triggers incident
      { offsetMinutes: -3, status: 'up', code: 200, latency: 240 },  // Recovery
      { offsetMinutes: -2, status: 'up', code: 200, latency: 220 },
      { offsetMinutes: -1, status: 'up', code: 200, latency: 215 },
    ];

    for (const c of checks) {
      const checkedAt = new Date(now.getTime() + c.offsetMinutes * 60000);
      await pool.query(`
        INSERT INTO monitoring_history (endpoint_id, status, status_code, response_time_ms, checked_at, error_type)
        VALUES ($1, $2, $3, $4, $5, $6)
      `, [endpointId, c.status, c.code, c.latency, checkedAt, c.latency > 1000 ? 'latency_threshold_exceeded' : null]);
    }

    // 3. Insert resolved incident
    const startedAt = new Date(now.getTime() - 5 * 60000);
    const resolvedAt = new Date(now.getTime() - 3 * 60000);
    await pool.query(`
      INSERT INTO incidents (endpoint_id, incident_type, status, started_at, resolved_at, last_observed_at)
      VALUES ($1, 'HIGH_LATENCY', 'RESOLVED', $2, $3, $2)
    `, [endpointId, startedAt, resolvedAt]);

    console.log('Seed completed successfully!');
  } catch (err) {
    console.error('Seed failed:', err);
  } finally {
    await pool.end();
  }
}

seed();
