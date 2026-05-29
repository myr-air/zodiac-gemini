import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * DELETE /api/queue/cancel
 * Body: { postId }
 * Cancels a scheduled post by clearing its scheduledAt field.
 */
export async function DELETE(req: NextRequest) {
  try {
    const { postId } = (await req.json()) as { postId: string };
    if (!postId) {
      return NextResponse.json({ error: "postId จำเป็นต้องระบุ" }, { status: 400 });
    }

    const post = await prisma.contentPost.findUnique({ where: { id: postId } });
    if (!post) {
      return NextResponse.json({ error: "ไม่พบโพสต์" }, { status: 404 });
    }

    if (post.postedAt) {
      return NextResponse.json(
        { error: "โพสต์นี้ถูกส่งออกไปแล้ว ไม่สามารถยกเลิกได้" },
        { status: 409 }
      );
    }

    await prisma.contentPost.delete({ where: { id: postId } });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[queue/cancel]", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
