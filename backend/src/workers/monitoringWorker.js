import 'dotenv/config';
import { Worker } from 'bullmq';
import redis from '../config/redis.js';
import pool from '../config/db.js';
import { checkEndpoint } from '../services/healthCheckService.js';
import { handleIncidentDetection } from '../services/incidentService.js';

const worker = new Worker(
  'monitoring',
  async (job) => {
    const { endpointId } = job.data;
    console.log(`[Worker] Processing job ${job.id} for endpoint ID: ${endpointId}`);

    const result = await pool.query('SELECT * FROM endpoints WHERE id = $1', [endpointId]);
    if (result.rows.length === 0) {
      throw new Error(`Endpoint with ID ${endpointId} not found`);
    }

    const endpoint = result.rows[0];

    if (!endpoint.is_active) {
      console.log(`[Worker] Endpoint ${endpointId} is inactive. Skipping check.`);
      return;
    }

    const checkResult = await checkEndpoint(endpoint);
    console.log(`[Worker] Check completed for ${endpoint.url}: status=${checkResult.status}, latency=${checkResult.response_time_ms}ms`);

    // Run incident detection engine
    await handleIncidentDetection(endpoint, checkResult);

    return checkResult;
  },
  {
    connection: redis,
    concurrency: 5,
  }
);

worker.on('completed', (job) => {
  console.log(`[Worker] Job ${job.id} completed successfully`);
});

worker.on('failed', (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed with error: ${err.message}`);
});

console.log('Monitoring worker started and listening for jobs...');
