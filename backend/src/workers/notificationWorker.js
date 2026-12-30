import 'dotenv/config';
import { Worker } from 'bullmq';
import redis from '../config/redis.js';
import { dispatchNotification } from '../services/notificationDeliveryService.js';

const notificationWorker = new Worker(
  'notification-queue',
  async (job) => {
    console.log(`[NotificationWorker] Processing job ${job.id} for event: ${job.data.eventType}`);
    await dispatchNotification(job.data);
  },
  {
    connection: redis,
    concurrency: 5,
  }
);

notificationWorker.on('completed', (job) => {
  console.log(`[NotificationWorker] Job ${job.id} completed successfully.`);
});

notificationWorker.on('failed', (job, err) => {
  console.error(`[NotificationWorker] Job ${job?.id} failed: ${err.message}`);
});

console.log('Notification worker started and listening for alerts...');
