# CraftyPost Phase 2 - Dashboard Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Build a gorgeous Cozy-themed Bento Grid Dashboard UI with an interactive side-drawer editor and backend API endpoints using Next.js 16 (App Router), Tailwind CSS v4, Lucide Icons, and Prisma/SQLite.

**Architecture:** Client-side React components coupled with Next.js Server Actions or API Route Handlers accessing the local SQLite database. Modern glassmorphism design compliant with `docs/plans/DESIGN.md` guidelines.

**Tech Stack:** Next.js 16, React 19, Tailwind CSS v4, Prisma, SQLite, Lucide Icons (Lucide-React).

---

### Task 1: Install UI Icons & Create API Endpoint for Products List

**Files:**
- Modify: `package.json`
- Create: `src/app/api/products/get-all/route.ts`

**Step 1: Install lucide-react icons**

Run: `npm install lucide-react`
Expected: SUCCESS with package added.

**Step 2: Create GET API Route**

Create endpoint `src/app/api/products/get-all/route.ts` to fetch all products from SQLite sorted by `createdAt` desc with CORS headers.

```typescript
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(products, {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
```

**Step 3: Commit**

```bash
git add package.json src/app/api/products/get-all/route.ts
git commit -m "feat: install lucide-react and create get-all products API route"
```

---

### Task 2: Build Cozy Glassmorphic Bento Dashboard UI

**Files:**
- Modify: `src/app/page.tsx`

**Step 1: Build interactive client dashboard**

Add state variables to fetch from `/api/products/get-all` and show beautiful Bento cards (Total, Shopee, Lazada ratios) and a warm Cozy Dark list of grabbed items. Ensure responsive touch-target heights (44px) and full transitions on card hover.

**Step 2: Verify build**

Run: `npm run build`
Expected: SUCCESS with static pages generated.

**Step 3: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat: design premium glassmorphic Bento Dashboard UI"
```

---

### Task 3: Build Slide-out Action Drawer Editor

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/api/products/[id]/route.ts`

**Step 1: Create DELETE product API route**

Create file `src/app/api/products/[id]/route.ts` to delete items from database.

**Step 2: Create Drawer UI panel with slide transitions**

Implement side-drawer component in page.tsx that slides out on product select. Shows big image preview, platforms tags, price, and mock angle caption cards with copy-to-clipboard actions and delete buttons.

**Step 3: Commit**

```bash
git add src/app/page.tsx src/app/api/products/[id]/route.ts
git commit -m "feat: integrate interactive side-drawer product editor and delete API"
```
