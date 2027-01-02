import { trackingService } from "./tracking.service";

const QUEUE_KEY = "sugarsense.offline_food_logs.v1";

export interface PendingOfflineLog {
  clientLogId: string;
  productId: string;
  consumedQuantity: number;
  mealType?: string;
  queuedAt: string;
}

export function getPendingOfflineLogs(): PendingOfflineLog[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as PendingOfflineLog[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineLog(item: Omit<PendingOfflineLog, "queuedAt">) {
  const existing = getPendingOfflineLogs();
  if (existing.some((e) => e.clientLogId === item.clientLogId)) return;
  existing.push({ ...item, queuedAt: new Date().toISOString() });
  localStorage.setItem(QUEUE_KEY, JSON.stringify(existing));
}

export async function flushOfflineLogs(): Promise<{ synced: number; remaining: number }> {
  const pending = getPendingOfflineLogs();
  if (pending.length === 0) return { synced: 0, remaining: 0 };

  const failed: PendingOfflineLog[] = [];
  let synced = 0;

  for (const item of pending) {
    try {
      // Idempotent clientLogId prevents duplicate rows on retry.
      await trackingService.logFood({
        clientLogId: item.clientLogId,
        productId: item.productId,
        consumedQuantity: item.consumedQuantity,
        mealType: item.mealType,
      });
      synced++;
    } catch {
      failed.push(item);
    }
  }

  localStorage.setItem(QUEUE_KEY, JSON.stringify(failed));
  return { synced, remaining: failed.length };
}
