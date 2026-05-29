# 🎨 CraftyPost - Premium Design System (DESIGN.md)

เอกสารฉบับนี้กำหนดมาตรฐาน Visual Identity, UI/UX Guidelines และสุนทรียศาสตร์ของระบบ **CraftyPost** โดยนำข้อกำหนดของ `ui-ux-pro-max` มาผสานรวมกับแนวทางดีไซน์สไตล์ Cozy ไม้อุ่น (Warm Cozy Wood & Library Style) เพื่อสร้างความประทับใจและความรู้สึกพรีเมียมสูงสุดตั้งแต่แรกเห็น

---

## 1. Visual & Style Identity

*   **สไตล์หลัก (Visual Style)**: **Warm Glassmorphism (Cozy Minimalist)**
    *   การนำพื้นผิวแบบกระจกฝ้า (Frosted Glass) ผสานเข้ากับโทนสีอุ่นของแผ่นไม้ (Woody tone) และความมืดสลัวของห้องอ่านหนังสือยามค่ำคืน (Study Room Mood) เพื่อให้ได้ความพรีเมียม สบายตา และมีสุนทรียศาสตร์ที่เข้ากับของประดับ DIY/Book Nook
*   **โทนสี (Color Palette System - Cozy Night)**:
    *   `Background (Deep Night)`: `#161311` (สีดำน้ำตาลเข้มเฉดไม้โอ๊คมืด)
    *   `Surface (Wood Panel)`: `#241b14` (สีเปลือกไม้เข้ม)
    *   `Border (Soft Amber)`: `rgba(237, 220, 185, 0.12)` (สีน้ำผึ้งโปร่งแสง)
    *   `Accent (Warm Brass)`: `#eddcb9` (สีทองเหลืองอบอุ่น/แผ่นทองประดับไม้)
    *   `Muted Text (Soft Cream)`: `#f5efe6` (สีครีมน้ำนม อบอุ่นกว่าสีขาวดิบ ลดความล้าของสายตา)
*   **ชุดฟอนต์ที่ใช้จับคู่ (Font Pairing)**:
    *   `Headings`: **Outfit** (สะอาด มินิมอล มีสัดส่วนเรขาคณิตที่พรีเมียม)
    *   `Body`: **Inter** หรือ **Outfit** (อ่านง่าย มีความสม่ำเสมอในการแสดงผล)

---

## 2. Layout Architecture: Bento Grid x Action Drawer

เพื่อการแสดงผลข้อมูลที่คลีนและมีความเป็นระเบียบที่สุด เราจะเลือกจัดหน้าแดชบอร์ดหลักในรูปแบบ **Bento Grid** ที่มีสัดส่วนสมดุล:

```
┌────────────────────────────────────────────────────────┐
│  🪵 CraftyPost Dashboard                               │
├────────────────────────┬───────────────────────────────┤
│                        │ [ Bento Card 2: Quick Metrics]│
│ [ Bento Card 1:        │ ┌──────────────┬────────────┐ │
│   Platform Overview ]  │ │ 📦 ดึงวันนี้: 5│ ⏳ คิวค้าง: 2│ │
│                        │ └──────────────┴────────────┘ │
├────────────────────────┴───────────────────────────────┤
│ [ Bento Card 3: Product Workspace (Interactive List) ]  │
│                                                        │
│  Lazada: DIY Wooden Rotating Carousel    [ READY ]     │
│  Shopee: Cozy Miniature Coffee House     [ DRAFT ]     │
│                                                        │
└────────────────────────────────────────────────────────┘
```

### การตอบสนองและรายละเอียดความพรีเมียม (UX Details):
1.  **Action Drawer (บานเลื่อนขวา)**: เมื่อคลิกที่ชิ้นส่วนสินค้าในตารางรายการ จะมีแถบสไลด์ข้าง (Side Drawer) สไลด์นุ่มนวลจากด้านขวา (Spring Physics 300ms) แสดงภาพและแคปชัน 3 สไตล์ป้ายยา ให้ตรวจเช็ก ปรับแต่ง และกดปล่อยคิวโพสต์ได้ทันที
2.  **ไม่มี Icon-only Buttons**: ปุ่มกดสำหรับดำเนินการใดๆ ต้องมีข้อความและไอคอน SVG (Lucide/Heroicons) คู่กันเสมอ เพื่อความสะดวกและไม่สับสน (ตามมาตรฐาน a11y ของ `ui-ux-pro-max`)
3.  **Visual Interaction (Hover/Active states)**: 
    *   การ์ด Bento ทุกใบจะมีขอบเรืองแสงสีทองเหลืองโปร่งแสงอ่อนๆ เมื่อนำเมาส์มาวางทับ (`hover:border-cozy-200/30 transition-all duration-300`)
    *   ปุ่มยืนยันหลักจะยุบตัวลงเล็กน้อย (`active:scale-95`) เมื่อกดส่งข้อมูล เพื่อเพิ่มความสมจริงทางกายภาพ (Tactile Press Feedback)

---

## 3. มาตรฐานความปลอดภัยและการตอบสนอง (Safety & Performance)

*   **Responsive Breakpoints**: รองรับการใช้งานมือถืออย่างเสถียร โดยความกว้างของขนาด touch target บนปุ่มต่างๆ จะต้องมีขนาด **ขั้นต่ำ 44x44px** เสมอ เพื่อลดความผิดพลาดในการกดใช้งานผ่านหน้าจอมือถือ
*   **Skeleton Loading / Shimmer**: ระหว่างโหลดภาพสินค้าจาก API จะต้องมี Skeleton Screen สีน้ำตาลอุ่นคอยพรีวิวกรอบรูปภาพ ป้องกันอิลีเมนต์กระโดดข้ามหน้าจอ (Cumulative Layout Shift < 0.1)
*   **Accessibility (a11y)**: ทุกๆ ช่องกรอกข้อมูล (Inputs) จะมี Label กำกับที่ชัดเจนอยู่เสมอ ห้ามใช้ Placeholder แทน Label เพื่อสุนทรียภาพและความสะดวกสูงสุดของผู้ใช้งาน
