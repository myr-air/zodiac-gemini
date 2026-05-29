# 📐 CraftyPost MVP - Technical Design Document

เอกสารฉบับนี้บันทึกการออกแบบและข้อกำหนดทางเทคนิคทั้งหมดของระบบ **CraftyPost** (ระบบจัดการและช่วยป้ายยาสินค้า DIY, Book Nook และ Rolife แบบดึงข้อมูลอัจฉริยะ)

---

## 1. ขอบเขตของระบบ (System Scope)

**CraftyPost** เป็นเครื่องมือเพิ่มประสิทธิภาพ (Productivity Hub) สำหรับนักทำ Affiliate สายแต่งบ้านและงานประดิษฐ์ DIY โดยมีเป้าหมายเพื่อแก้ปัญหากระบวนการทำงานที่ซ้ำซ้อนผ่าน 3 ฟังก์ชันหลัก:
1.  **ดึงข้อมูลอัจฉริยะ (Data Ingestion)**: รองรับทั้งหน้าสินค้า **Shopee** และ **Lazada** ผ่าน Chrome Extension ดึงชื่อ รูป และราคา ได้ใน 1 คลิก
2.  **ตัวช่วยป้ายยาด้วย AI & รูปภาพ (AI Copywriting & Image Engine)**: 
    *   ใช้ Gemini API ในการเขียนโพสต์แนะนำสินค้า 3 สไตล์
    *   ใช้ Node.js Image processing (`sharp` / `canvas`) ในการประกอบรูปสินค้าเข้ากับกรอบ Template ของแบรนด์สไตล์ Cozy โดยอัตโนมัติ
3.  **การจัดจำหน่ายคอนเทนต์ (Content Distribution)**: รองรับการจัดคิวโพสต์และ Auto Post ลง **Facebook Page & Groups** ผ่าน Facebook API จากเครื่องคอมพิวเตอร์โลคัลของคุณเอง

---

## 2. สถาปัตยกรรมระดับระบบ (System Architecture)

ระบบถูกออกแบบภายใต้แนวคิด **Next.js Heavy & Local-first** เพื่อความเรียบง่ายสูงสุด รันเพียงเซิร์ฟเวอร์เดียวในเครื่องก็ทำงานได้ครบวงจร

```
[ Browser / Chrome ] ───────────────> [ Chrome Extension (Vanilla JS) ]
       │                                            │ (HTTP POST /api/products)
       ▼                                            ▼
[ Dashboard UI (Next.js) ] <──(API Routes)──> [ Next.js API Services (Node.js) ]
                                                    │
                                   ┌────────────────┴────────────────┐
                                   ▼                                 ▼
                          [(SQLite DB via Prisma)]         [External APIs (Gemini/Meta)]
```

---

## 3. ข้อมูลจำเพาะฐานข้อมูล (Database Schema Specifications)

เราใช้ **SQLite** ผ่าน **Prisma ORM** เพื่อการจัดการที่สะดวกรวดเร็ว โครงสร้างข้อมูลหลักมีดังนี้:

```prisma
// file: prisma/schema.prisma

datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

generator client {
  provider = "prisma-client-js"
}

model Product {
  id           String        @id @default(uuid())
  title        String
  price        String
  platform     String        // "SHOPEE" หรือ "LAZADA"
  originalUrl  String
  imageUrl     String        // URL รูปภาพต้นฉบับ
  status       String        @default("DRAFT") // DRAFT, GENERATED, READY, POSTED
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt
  posts        ContentPost[]
}

model ContentPost {
  id                 String    @id @default(uuid())
  productId          String
  product            Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  angle              String    // "PAIN_POINT", "REVIEWS", "PROMOTION"
  caption            String    // ข้อความโฆษณาที่ AI แต่งให้
  generatedImageUrl  String?   // พาร์ทของรูปภาพใหม่ที่ประกอบเทมเพลตเสร็จแล้ว
  scheduledAt        DateTime? // เวลาตั้งโพสต์
  postedAt           DateTime? // เวลาที่โพสต์สำเร็จจริง
  fbPostId           String?   // ID โพสต์อ้างอิงบน Facebook
  createdAt          DateTime  @default(now())
}
```

---

## 4. แผนงานการพัฒนาและตัวชี้วัด (Development Phases)

การสร้างจะแบ่งเป็นขั้นตอนย่อยเพื่อให้สามารถทดสอบระบบได้ทีละขั้น:

*   **เฟส 1**: ติดตั้ง Next.js โครงการใหม่ + ติดตั้ง SQLite และ Prisma
*   **เฟส 2**: พัฒนา Chrome Extension ดึงข้อมูลหน้า Shopee & Lazada ส่งมาเข้าฐานข้อมูลหลังบ้านสำเร็จ
*   **เฟส 3**: เชื่อมต่อ Gemini API เขียนโพสต์ป้ายยา 3 สไตล์ + พัฒนาระบบรวมภาพถ่ายสินค้าลงกรอบ Cozy
*   **เฟส 4**: พัฒนาระบบส่งโพสต์ลง Facebook อัตโนมัติ พร้อมตัวจัดการคิวเวลา

---

## 5. มาตรฐานและการทดสอบ (Standards & Verification)

*   **ความรวดเร็วและเป็นระเบียบ**: UI ต้องเป็นสไตล์มินิมอล/ดาร์กโหมด สะอาดตา
*   **ความปลอดภัย**: เก็บ API Keys ทุกอย่าง (Gemini, Facebook Token) ไว้ในไฟล์ `.env.local` เพื่อความปลอดภัย ไม่ฮาร์ดโค้ดลงโปรแกรม
