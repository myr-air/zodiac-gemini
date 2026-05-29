# 📐 CraftyPost Phase 4 - Facebook Auto-post & Queue Technical Design

เอกสารฉบับนี้กำหนดรายละเอียดคุณลักษณะเฉพาะทางเทคนิคและการออกแบบระบบช่วยปล่อยคิวและแชร์โพสต์แนะนำสินค้าลง Facebook Page โดยอัตโนมัติ (Phase 4) เพื่อรักษาอัตลักษณ์การออกแบบ Cozy & Premium และเพิ่มความมั่นคงปลอดภัยในการไหลของข้อมูล

---

## 1. การไหลของข้อมูลและโครงสร้าง API (Data Flow & API Blueprint)

### 1.1 การปรับปรุง Database Schema (Prisma Schema)
ปรับปรุงโมเดล `Product` และ `ContentPost` ในไฟล์ `prisma/schema.prisma` เพื่อรองรับการเก็บสถานะคิวข้อมูลและประวัติการโพสต์ลงโซเชียลมีเดีย:

```prisma
// ใน Product model
model Product {
  // ... (ฟิลด์เดิม)
  status      String        @default("DRAFT") // DRAFT, AI_GENERATED, IN_QUEUE, POSTED
}

// ใน ContentPost model
model ContentPost {
  id                 String    @id @default(uuid())
  productId          String
  product            Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  angle              String    // "sell", "story", "desire"
  caption            String    // แคปชันโฆษณา
  affiliateLink      String?   // ลิงก์แอฟฟิลิเอตที่ใช้จริงในโพสต์นี้
  scheduledAt        DateTime? // เวลาตั้งโพสต์ (หากเป็น null แปลว่าไม่ได้ตั้งคิว)
  postedAt           DateTime? // เวลาที่โพสต์สำเร็จจริง
  fbPostId           String?   // ID โพสต์อ้างอิงบน Facebook Page
  errorMessage       String?   // รายละเอียดบั๊กกรณีที่โพสต์ล้มเหลว
  createdAt          DateTime  @default(now())
}
```

---

### 1.2 โครงสร้างตัวปล่อยคิวหลังบ้าน (Local Queue Worker)
*   **ไฟล์โมดูลหลัก:** `src/lib/queue-worker.ts`
*   **ช่วงเวลาการตรวจเช็ก (Interval):** รันทุกๆ **30 วินาที** ค้นหารายการจากฐานข้อมูลที่:
    *   `scheduledAt <= current_timestamp`
    *   `postedAt IS NULL`
    *   `fbPostId IS NULL`
*   **ความทนทาน (Resiliency):** ป้องกันการรัน Thread ทับกันด้วยระบบ Singleton Checking และคอยบันทึก `errorMessage` ล็กลง SQLite ทุกครั้งที่เกิดความผิดพลาดจากฝั่ง Facebook API

---

### 1.3 รายละเอียด API endpoints ของ Meta Graph
ระบบจะใช้วิธี **อัปโหลดภาพสินค้าจริงเต็มไฟล์** ไปสร้างโพสต์ผ่าน Endpoint:
*   `POST https://graph.facebook.com/v20.0/{page-id}/photos`
*   **พารามิเตอร์ส่งหา Meta:**
    *   `url`: URL ลิงก์รูปภาพของสินค้าเพื่อสั่งให้ Meta ดาวน์โหลดอัปโหลดด้วยตนเองโดยตรง
    *   `caption`: ข้อความอธิบายโพสต์ประกอบไปด้วย แคปชันโฆษณาจาก AI + ลิงก์ Affiliate
    *   `access_token`: Page Access Token ที่อ่านค่าจากไฟล์สภาพแวดล้อม `.env.local`

---

## 2. การออกแบบหน้าจอผู้ใช้งาน (User Interface & UX Details)

### 2.1 แผงควบคุมคิว Bento Card (Bento Queue Console)
การ์ด Bento แผ่นใหม่บนแดชบอร์ดหลัก มีโครงสร้าง Cozy Glassmorphism ประกอบด้วย 3 แท็บใช้งานง่าย:
1.  **แท็บคิวตั้งเวลา (Queue):** แสดงรายการตั้งเวลาโพสต์ที่จะเกิดขึ้นเร็วๆ นี้ เรียงลำดับจากเวลาใกล้ที่สุด มีปุ่ม `ยกเลิกคิว (Cancel)` เพื่อถอดรายการออกจากสถานะคิว
2.  **แท็บประวัติสำเร็จ (History):** แสดงโพสต์ที่สำเร็จเสร็จสิ้น พร้อมลิงก์กดเปิดดูโพสต์บน Facebook Page จริงได้ทันที
3.  **แท็บรายการ Error (Failed Logs):** แสดงรายการที่โพสต์พลาดพร้อมปุ่มกด `ลองใหม่ (Retry)` เพื่อให้แก้ไขปัญหาลิงก์หรือโพสต์ใหม่ได้ง่ายขึ้น

---

### 2.2 คอนโซลปุ่มสั่งการบน Slide Drawer
กล่อง Side Drawer ด้านขวาจะสไลด์ออกมาพร้อมชุดคำสั่ง Facebook:
*   **กล่องป้อน Affiliate Link:** นำเสนอลิงก์สินค้าดั้งเดิมเป็นค่าเริ่มต้น และมีปุ่มอำนวยความสะดวกในการกดเคลียร์/วางทับลิงก์แอฟฟิลิเอตอย่างรวดเร็ว
*   **Facebook Actions ใต้แคปชันแต่ละตัว:**
    *   **ปุ่ม ⚡ โพสต์ทันที (Post Now):** ส่งคำขอไป API และขึ้นเครื่องหมายสำเร็จสีทองเหลืองอุ่นในทันที
    *   **ปุ่ม 📅 ตั้งเวลาโพสต์ (Schedule Post):** แสดงตัวเลือก Date-Time Picker สไตล์ Cozy Dark พร้อมกดส่งโพสต์เข้าสถานะคิวรอการปลดปล่อย

---

## 3. การกำหนดค่า Config สภาพแวดล้อม (`.env.local`)
ป้อนกุญแจความปลอดภัยสำหรับสิทธิ์ Page ในเครื่อง Local:

```bash
# Option 3: Facebook Page Integration
FB_PAGE_ID=your_facebook_page_id
FB_PAGE_ACCESS_TOKEN=your_facebook_page_access_token
```
