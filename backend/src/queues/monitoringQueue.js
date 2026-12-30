import { Queue } from 'bullmq';
import redis from '../config/redis.js';

export const monitoringQueue = new Queue('monitoring', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      latancy: 1000,
    },
    removeOnComplete: {
      age: 86400, // keep completed jobs for 24 hours
      count: 1000,
    },
    removeOnFail: {
      age: 7 * 86400, // keep failed jobs for 7 days
    },
  },
});





