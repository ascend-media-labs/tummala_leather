import { isDbReady } from '../config/db.js';
import { releaseExpiredStockReservations } from '../services/order.service.js';

let intervalHandle = null;

export function startReservationCleanupJob(intervalMs = 60 * 1000) {
  if (intervalHandle) return intervalHandle;

  intervalHandle = setInterval(async () => {
    if (!isDbReady()) return;
    try {
      const count = await releaseExpiredStockReservations();
      if (count > 0) {
        console.log(`[JOB] Released ${count} expired stock reservation(s).`);
      }
    } catch (error) {
      console.error(`[JOB] Reservation cleanup error: ${error.message}`);
    }
  }, intervalMs);

  intervalHandle.unref();
  return intervalHandle;
}

export function stopReservationCleanupJob() {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
  }
}
