import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/queue/list
 * Returns all ContentPost records grouped by status:
 *   - queued:   scheduledAt set, postedAt null, no errorMessage
 *   - posted:   postedAt set
 *   - failed:   errorMessage set, postedAt null
 */
export async function GET() {
  try {
    const all = await prisma.contentPost.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          select: {
            id: true,
            title: true,
            imageUrl: true,
            originalUrl: true,
          },
        },
      },
    });

    const queued = all.filter(
      (p) => p.scheduledAt && !p.postedAt && !p.errorMessage
    );
    const posted = all.filter((p) => !!p.postedAt);
    const failed = all.filter((p) => !p.postedAt && !!p.errorMessage);

    return NextResponse.json({ queued, posted, failed });
  } catch (err) {
    console.error("[queue/list]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
