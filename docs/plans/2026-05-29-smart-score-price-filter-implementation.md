# Smart Score + Price Filter Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** เพิ่ม Price Filter Preset Buttons และ Smart Score "น่าโพสต์" พร้อม badge และ Tab แนะนำในหน้า Dashboard

**Architecture:** ทำงาน client-side ทั้งหมดใน `page.tsx` — คำนวณ Smart Score จาก price, createdAt, posts[] ของสินค้าที่โหลดมาแล้ว ไม่ต้อง API ใหม่ Filter และ Sort เป็น derived state จาก products array

**Tech Stack:** React state + TypeScript — ไม่มี dependency ใหม่

---

### Task 1: เพิ่ม `posts` count ใน Product API

**Files:**
- Modify: `src/app/api/products/get-all/route.ts`
- Modify: `src/app/page.tsx` (เพิ่ม field ใน interface)

**Step 1: ดู route ปัจจุบัน**

```bash
cat src/app/api/products/get-all/route.ts
```

**Step 2: เพิ่ม `_count: { posts }` ใน Prisma query**

แก้ไข `findMany` ใน get-all route ให้ include จำนวน posts:

```typescript
const products = await prisma.product.findMany({
  orderBy: { createdAt: "desc" },
  include: {
    _count: { select: { posts: true } },
  },
});
```

**Step 3: อัปเดต interface Product ใน `page.tsx`**

```typescript
interface Product {
  // ...existing fields...
  _count?: { posts: number };
}
```

**Step 4: TypeScript check**

```bash
npx tsc --noEmit
```
Expected: 0 errors

---

### Task 2: สร้าง `computeScore()` function

**Files:**
- Modify: `src/app/page.tsx`

**Step 1: เพิ่ม helper function ก่อน component**

วางหลัง interface declarations:

```typescript
/**
 * Smart Score — คะแนน "น่าโพสต์" 0–100
 * ราคา ฿200–600  → 40 pts
 * ความใหม่ ≤ 3 วัน → 30 pts (linear decay)
 * ยังไม่มี post   → 30 pts
 */
function computeScore(product: Product): number {
  let score = 0;

  // 1. Price sweet spot (40 pts)
  const price = parseFloat(product.price.replace(/[^0-9.]/g, ""));
  if (!isNaN(price)) {
    if (price >= 200 && price <= 600) score += 40;
    else if (price > 600 && price <= 1200) score += 20;
    else if (price < 200 && price > 0) score += 15;
  }

  // 2. Freshness — linear decay over 3 days (30 pts)
  const ageMs = Date.now() - new Date(product.createdAt).getTime();
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  if (ageDays <= 3) {
    score += Math.round(30 * (1 - ageDays / 3));
  }

  // 3. Never posted (30 pts)
  const postCount = product._count?.posts ?? 0;
  if (postCount === 0) score += 30;

  return Math.min(score, 100);
}

function getScoreLabel(score: number): { label: string; emoji: string; color: string } | null {
  if (score >= 80) return { label: "Hot Pick", emoji: "🔥", color: "text-orange-400 bg-orange-400/10 border-orange-400/30" };
  if (score >= 50) return { label: "Good", emoji: "⭐", color: "text-yellow-400 bg-yellow-400/10 border-yellow-400/30" };
  return null;
}
```

**Step 2: TypeScript check**

```bash
npx tsc --noEmit
```
Expected: 0 errors

---

### Task 3: เพิ่ม Price Filter + View Tab state และ derived products

**Files:**
- Modify: `src/app/page.tsx`

**Step 1: เพิ่ม state ใหม่ใน component**

```typescript
// Price Filter + View Tab
type PriceFilter = "all" | "low" | "mid" | "high";
type ViewTab = "all" | "recommended";
const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
const [viewTab, setViewTab] = useState<ViewTab>("all");
```

**Step 2: เพิ่ม derived `displayedProducts` หลัง `latestProduct`**

```typescript
// Derived: filter + sort products
const scoredProducts = products.map(p => ({ ...p, score: computeScore(p) }));

const filteredByPrice = scoredProducts.filter(p => {
  const price = parseFloat(p.price.replace(/[^0-9.]/g, ""));
  if (isNaN(price)) return priceFilter === "all";
  if (priceFilter === "low") return price < 200;
  if (priceFilter === "mid") return price >= 200 && price <= 600;
  if (priceFilter === "high") return price > 600;
  return true;
});

const displayedProducts = viewTab === "recommended"
  ? filteredByPrice.filter(p => p.score >= 80).sort((a, b) => b.score - a.score)
  : filteredByPrice.sort((a, b) => b.score - a.score); // แสดงสูงสุดก่อนเสมอ
```

**Step 3: TypeScript check**

```bash
npx tsc --noEmit
```
Expected: 0 errors

---

### Task 4: เพิ่ม UI — View Tabs + Price Filter Buttons + Score Badge

**Files:**
- Modify: `src/app/page.tsx`

**Step 1: เพิ่ม View Tabs + Price Filter เหนือ product list**

แทรกก่อน `{loading ? (` ใน Product Workspace section:

```tsx
{/* View Tabs */}
<div className="flex gap-1 p-1 rounded-xl bg-[#161311]/50 border border-[#eddcb9]/5">
  {([
    { key: "all", label: "สินค้าทั้งหมด" },
    { key: "recommended", label: "🔥 แนะนำ" },
  ] as const).map(({ key, label }) => (
    <button
      key={key}
      onClick={() => setViewTab(key)}
      className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
        viewTab === key
          ? "bg-[#eddcb9] text-[#2c1d11]"
          : "text-[#f5efe6]/50 hover:text-[#eddcb9]"
      }`}
    >
      {label}
      {key === "recommended" && scoredProducts.filter(p => p.score >= 80).length > 0 && (
        <span className="ml-1.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-400/20 text-orange-400">
          {scoredProducts.filter(p => p.score >= 80).length}
        </span>
      )}
    </button>
  ))}
</div>

{/* Price Filter Presets */}
<div className="flex gap-2 flex-wrap">
  <span className="text-xs text-[#f5efe6]/40 font-semibold self-center">ราคา:</span>
  {([
    { key: "all", label: "ทั้งหมด" },
    { key: "low", label: "< ฿200" },
    { key: "mid", label: "฿200–600" },
    { key: "high", label: "฿600+" },
  ] as const).map(({ key, label }) => (
    <button
      key={key}
      onClick={() => setPriceFilter(key)}
      className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all cursor-pointer ${
        priceFilter === key
          ? "bg-[#eddcb9] text-[#2c1d11] border-[#eddcb9]"
          : "bg-[#161311]/40 text-[#f5efe6]/60 border-[#eddcb9]/15 hover:border-[#eddcb9]/35 hover:text-[#eddcb9]"
      }`}
    >
      {label}
    </button>
  ))}
</div>
```

**Step 2: เพิ่ม Score Badge บนการ์ดสินค้า**

ใน product card loop เปลี่ยนจาก `products.map` → `displayedProducts.map`
และเพิ่ม badge ถัดจาก platform badge:

```tsx
{(() => {
  const badge = getScoreLabel(product.score);
  return badge ? (
    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${badge.color}`}>
      {badge.emoji} {badge.label}
    </span>
  ) : null;
})()}
```

**Step 3: แสดง empty state เมื่อ filter ไม่มีผลลัพธ์**

```tsx
{displayedProducts.length === 0 && !loading && (
  <div className="text-center py-10 text-sm text-[#f5efe6]/40">
    ไม่มีสินค้าที่ตรงกับ filter นี้
  </div>
)}
```

**Step 4: TypeScript check + visual review**

```bash
npx tsc --noEmit
```
Expected: 0 errors

---

### Task 5: Final verification

**Step 1: TypeScript clean**

```bash
npx tsc --noEmit
```
Expected: 0 errors

**Step 2: ตรวจสอบ UI ว่าทำงานถูกต้อง**

- [ ] กดปุ่ม filter ราคา → สินค้ากรองตามราคา
- [ ] แท็บ "🔥 แนะนำ" → แสดงเฉพาะ Hot Pick เรียงคะแนนสูงสุด
- [ ] Badge 🔥 / ⭐ แสดงบนการ์ดถูกต้อง
- [ ] Filter ร่วมกับ Tab ทำงานพร้อมกันได้

**Step 3: Update task.md**

อัปเดต `docs/plans/task.md` ให้สะท้อนสถานะ

