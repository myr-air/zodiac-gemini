/**
 * Next.js instrumentation hook — runs once when the server starts.
 * This is the recommended way to start background processes in Next.js 13+.
 * https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startQueueWorker } = await import("@/lib/queue-worker");
    startQueueWorker();
  }
}
