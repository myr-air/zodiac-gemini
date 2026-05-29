# 📐 CraftyPost Phase 2 - Dashboard Design Document

เอกสารนี้บันทึกข้อกำหนดเชิงระบบสำหรับการพัฒนาระบบอินเตอร์เฟซแผงควบคุมหลัก (Dashboard Web UI) ของระบบ **CraftyPost** โดยอ้างอิงและประยุกต์ใช้แนวทางมาตรฐานจาก `docs/plans/DESIGN.md` และทฤษฎี `ui-ux-pro-max` เพื่อมอบความสวยงามระดับพรีเมียม

---

## 1. ขอบเขตการทำงาน (Functional Requirements)

หน้าแดชบอร์ดหลัก (`src/app/page.tsx`) ในเฟสนี้จะทำหน้าที่:
1.  **Bento Grid Overview**: แสดงสถิติเบื้องต้น (การ์ดดึงสินค้า, คิวงาน) แบบ Bento Layout
2.  **Product List Container**: แสดงตาราง/รายการสินค้าของขวัญ DIY/โมเดลไม้ ล่าสุดที่ดึงเข้ามาในฐานข้อมูล SQLite
3.  **Product Drawer Editor**:
    *   เมื่อคลิกเลือกสินค้า จะสไลด์ **Sidebar Drawer** บานเลื่อนข้างออกมาอย่างนิ่มนวลจากด้านขวา
    *   Drawer จะมีช่องพรีวิวภาพถ่ายหลัก และส่วนของแคปชันที่แปลงแต่งแล้ว
    *   ปุ่มสั่งงาน: "บันทึก / ลบสินค้า / ข้ามไปหน้าสร้างสรรค์" เพื่อคัดลอก caption ไปโพสต์

---

## 2. API endpoints รองรับฝั่ง Dashboard (Backend route)

เราจะสร้าง API route เพิ่มเติมใน Next.js เพื่อส่งข้อมูลให้ตัว Dashboard ทำงานได้อย่างสมบูรณ์:
*   **`GET /api/products`**:
    *   *การทำงาน:* ดึงรายการสินค้าทั้งหมดเรียงตาม `createdAt` (ล่าสุดขึ้นก่อน) จากฐานข้อมูล SQLite มาส่งให้หน้า Dashboard
*   **`DELETE /api/products/[id]`**:
    *   *การทำงาน:* ลบข้อมูลสินค้าชิ้นที่ไม่ต้องการออกจาก SQLite

---

## 3. สุนทรียภาพทางดีไซน์ (Design System Integration)

*   **Glassmorphism Container**: การ์ดบอร์ดทุกตัวจะมีเอฟเฟกต์กระจกฝ้าซ้อนทับกันด้วยค่า `backdrop-blur-md bg-[#241b14]/40 border border-[#eddcb9]/10`
*   **Tactile Animation**: ใช้ Micro-interactions เช่น การกดปุ่มแล้วยุบตัว (`active:scale-98`) และปุ่มมีไอคอน SVG กำกับเสมอเพื่อความชัดเจน
