/**
 * Local background queue worker — runs inside the Next.js server process.
 * Uses a singleton pattern to ensure only one interval is active at a time.
 * Checks every 30 seconds for scheduled ContentPost records that are due.
 */

import { prisma } from "@/lib/prisma";
import { postPhotoToFacebook } from "@/lib/facebook-poster";

const INTERVAL_MS = 30_000; // 30 seconds

let isWorkerRunning = false;
let workerInterval: ReturnType<typeof setInterval> | null = null;

async function processDueQueue(): Promise<void> {
  // Prevent concurrent runs
  if (isWorkerRunning) return;
  isWorkerRunning = true;

  try {
    const now = new Date();

    // Find all scheduled posts that are due and not yet posted
    const duePosts = await prisma.contentPost.findMany({
      where: {
        scheduledAt: { lte: now },
        postedAt: null,
        fbPostId: null,
      },
      include: { product: true },
      orderBy: { scheduledAt: "asc" },
    });

    for (const post of duePosts) {
      const { product } = post;

      // Build caption: caption text + affiliate link (or fallback to product URL)
      const link = post.affiliateLink || product.originalUrl;
      const fullCaption = `${post.caption}\n\n🔗 ${link}`;

      const result = await postPhotoToFacebook(product.imageUrl, fullCaption);

      if (result.success) {
        await prisma.contentPost.update({
          where: { id: post.id },
          data: {
            postedAt: new Date(),
            fbPostId: result.fbPostId,
            errorMessage: null,
          },
        });
        console.log(`[QueueWorker] ✅ Posted: ${post.id} → fbPostId=${result.fbPostId}`);
      } else {
        await prisma.contentPost.update({
          where: { id: post.id },
          data: { errorMessage: result.error ?? "Unknown error" },
        });
        console.error(`[QueueWorker] ❌ Failed: ${post.id} — ${result.error}`);
      }
    }
  } catch (err) {
    console.error("[QueueWorker] Unexpected error:", err);
  } finally {
    isWorkerRunning = false;
  }
}

/**
 * Starts the queue worker if not already started.
 * Safe to call multiple times (idempotent singleton).
 */
export function startQueueWorker(): void {
  if (workerInterval !== null) return; // already running

  console.log("[QueueWorker] 🚀 Starting — checking every 30s");
  // Run immediately on boot, then on interval
  void processDueQueue();
  workerInterval = setInterval(() => void processDueQueue(), INTERVAL_MS);
}

/**
 * Stops the worker (useful for tests / graceful shutdown).
 */
export function stopQueueWorker(): void {
  if (workerInterval !== null) {
    clearInterval(workerInterval);
    workerInterval = null;
    console.log("[QueueWorker] 🛑 Stopped");
  }
}
