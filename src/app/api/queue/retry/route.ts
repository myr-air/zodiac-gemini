import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { postPhotoToFacebook } from "@/lib/facebook-poster";

/**
 * POST /api/queue/retry
 * Body: { postId }
 * Re-attempts a failed ContentPost immediately.
 */
export async function POST(req: NextRequest) {
  try {
    const { postId } = (await req.json()) as { postId: string };
    if (!postId) {
      return NextResponse.json({ error: "postId จำเป็นต้องระบุ" }, { status: 400 });
    }

    const post = await prisma.contentPost.findUnique({
      where: { id: postId },
      include: { product: true },
    });

    if (!post) {
      return NextResponse.json({ error: "ไม่พบโพสต์" }, { status: 404 });
    }

    if (post.postedAt) {
      return NextResponse.json(
        { error: "โพสต์นี้สำเร็จแล้ว ไม่จำเป็นต้องลองใหม่" },
        { status: 409 }
      );
    }

    const link = post.affiliateLink || post.product.originalUrl;
    const fullCaption = `${post.caption}\n\n🔗 ${link}`;

    const result = await postPhotoToFacebook(post.product.imageUrl, fullCaption);

    if (result.success) {
      await prisma.contentPost.update({
        where: { id: postId },
        data: {
          postedAt: new Date(),
          fbPostId: result.fbPostId,
          errorMessage: null,
        },
      });
      return NextResponse.json({ success: true, fbPostId: result.fbPostId });
    } else {
      await prisma.contentPost.update({
        where: { id: postId },
        data: { errorMessage: result.error ?? "Unknown error" },
      });
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 502 }
      );
    }
  } catch (err) {
    console.error("[queue/retry]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
