/**
 * Per-instance asynchronous mutex keyed by userId to prevent concurrent
 * read-modify-write races on Clerk privateMetadata (e.g., simultaneous
 * POST /api/checkin + PUT /api/progress calls).
 *
 * Limitation:
 * - Serializes writes within a single serverless instance only.
 * - Cross-instance atomic concurrency requires a shared database or Redis lock (Release 4).
 */

const chains = new Map<string, Promise<void>>();

export async function withUserLock<T>(
  userId: string,
  fn: () => Promise<T>
): Promise<T> {
  const prev = chains.get(userId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = prev.then(() => current);
  chains.set(userId, chained);

  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (chains.get(userId) === chained) {
      chains.delete(userId);
    }
  }
}
