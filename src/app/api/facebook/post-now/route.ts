import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { postPhotoToFacebook } from "@/lib/facebook-poster";

/**
 * POST /api/facebook/post-now
 * Body: { productId, captionText, affiliateLink, angle }
 * Posts immediately to the Facebook Page and saves a ContentPost record.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      productId: string;
      captionText: string;
      affiliateLink?: string;
      angle?: string;
    };

    const { productId, captionText, affiliateLink, angle } = body;

    if (!productId || !captionText) {
      return NextResponse.json(
        { error: "productId และ captionText จำเป็นต้องระบุ" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ error: "ไม่พบสินค้า" }, { status: 404 });
    }

    const link = affiliateLink || product.originalUrl;
    const fullCaption = `${captionText}\n\n🔗 ${link}`;

    // Post to Facebook
    const result = await postPhotoToFacebook(product.imageUrl, fullCaption);

    // Save record regardless of outcome
    const post = await prisma.contentPost.create({
      data: {
        productId,
        angle: angle ?? "sell",
        caption: captionText,
        affiliateLink: link,
        postedAt: result.success ? new Date() : null,
        fbPostId: result.success ? result.fbPostId : null,
        errorMessage: result.success ? null : result.error,
      },
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error, postId: post.id },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      fbPostId: result.fbPostId,
      postId: post.id,
    });
  } catch (err) {
    console.error("[post-now]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
