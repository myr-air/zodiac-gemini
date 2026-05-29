import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// กำหนดสิทธิ์ให้บราวเซอร์คุยข้ามพอร์ตกันได้ (CORS Headers) สำหรับ Chrome Extension
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

// รองรับคำขอ Preflight จากบราวเซอร์ก่อนส่งข้อมูลจริง
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, price, platform, originalUrl, imageUrl } = body;

    // ตรวจสอบความถูกต้องขั้นพื้นฐานของข้อมูล
    if (!title || !originalUrl || !platform) {
      return NextResponse.json(
        { error: "กรุณาระบุข้อมูลที่จำเป็น (title, originalUrl, platform) ให้ครบถ้วน" },
        { status: 400, headers: corsHeaders }
      );
    }

    // ทำความสะอาดราคาสินค้า (ลบอักขระพิเศษอย่าง ฿, $, Comma ออกเพื่อให้เหลือแต่ตัวเลขและจุดทศนิยมสำหรับการคิดเลข)
    const cleanPrice = price ? price.replace(/[^\d.]/g, "") : "0";

    // บันทึกข้อมูลสินค้าลงฐานข้อมูล SQLite ผ่าน Prisma 7 Client
    const newProduct = await prisma.product.create({
      data: {
        title,
        price: cleanPrice,
        platform,
        originalUrl,
        imageUrl: imageUrl || "",
        status: "DRAFT",
      },
    });

    return NextResponse.json(
      { message: "นำเข้าข้อมูลสินค้าสู่ CraftyPost สำเร็จ! ✅", product: newProduct },
      { status: 201, headers: corsHeaders }
    );
  } catch (err: any) {
    console.error("Error creating product:", err);
    return NextResponse.json(
      { error: "เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์ในการบันทึกข้อมูล", details: err.message },
      { status: 500, headers: corsHeaders }
    );
  }
}
