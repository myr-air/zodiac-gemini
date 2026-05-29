import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> } // ใน Next.js 16 จะต้องใช้ params เป็น Promise เสมอ
) {
  try {
    const { id } = await params; // ใช้คำสั่ง await เพื่อสกัดดึงข้อมูลอย่างปลอดภัยตามหลัก Next.js 16
    
    if (!id) {
      return NextResponse.json({ error: "กรุณาระบุ ID สินค้า" }, { status: 400 });
    }

    await prisma.product.delete({
      where: { id },
    });

    return NextResponse.json({ message: "ลบสินค้าสำเร็จ ✅" });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
