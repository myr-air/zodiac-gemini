import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * POST /api/facebook/schedule
 * Body: { productId, captionText, affiliateLink, angle, scheduledAt }
 * Saves a ContentPost with scheduledAt set — the queue worker will pick it up.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      productId: string;
      captionText: string;
      affiliateLink?: string;
      angle?: string;
      scheduledAt: string; // ISO 8601
    };

    const { productId, captionText, affiliateLink, angle, scheduledAt } = body;

    if (!productId || !captionText || !scheduledAt) {
      return NextResponse.json(
        { error: "productId, captionText และ scheduledAt จำเป็นต้องระบุ" },
        { status: 400 }
      );
    }

    const scheduledDate = new Date(scheduledAt);
    if (isNaN(scheduledDate.getTime())) {
      return NextResponse.json(
        { error: "scheduledAt ไม่ถูกต้อง — ต้องเป็นรูปแบบ ISO 8601" },
        { status: 400 }
      );
    }

    if (scheduledDate <= new Date()) {
      return NextResponse.json(
        { error: "scheduledAt ต้องเป็นเวลาในอนาคต" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ error: "ไม่พบสินค้า" }, { status: 404 });
    }

    const link = affiliateLink || product.originalUrl;

    const post = await prisma.contentPost.create({
      data: {
        productId,
        angle: angle ?? "sell",
        caption: captionText,
        affiliateLink: link,
        scheduledAt: scheduledDate,
      },
    });

    return NextResponse.json({ success: true, postId: post.id, scheduledAt: post.scheduledAt });
  } catch (err) {
    console.error("[schedule]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
