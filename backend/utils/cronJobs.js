import cron from 'node-cron';
import ClaimedItem from '../models/ClaimedItem.js';

/**
 * Runs every day at midnight.
 * Deletes ClaimedItem documents whose deleteAt date has passed (3 months after claim).
 */
export const startCronJobs = () => {
  cron.schedule('0 0 * * *', async () => {
    try {
      const now = new Date();
      const result = await ClaimedItem.deleteMany({ deleteAt: { $lte: now } });
      if (result.deletedCount > 0) {
        console.log(`[CRON] Auto-deleted ${result.deletedCount} expired claimed item(s) at ${now.toISOString()}`);
      }
    } catch (error) {
      console.error('[CRON] Error during claimed item cleanup:', error.message);
    }
  });

  console.log('[CRON] Scheduled: ClaimedItem auto-deletion (runs daily at midnight)');
};
