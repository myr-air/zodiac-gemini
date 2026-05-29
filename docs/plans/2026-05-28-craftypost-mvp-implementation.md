# CraftyPost MVP Implementation Plan

> **For Antigravity:** REQUIRED WORKFLOW: Use `.agent/workflows/execute-plan.md` to execute this plan in single-flow mode.

**Goal:** Build CraftyPost, an all-in-one local affiliate command center using Next.js (App Router), SQLite via Prisma, TailwindCSS, and a custom Manifest V3 Chrome Extension supporting Shopee and Lazada scraping.

**Architecture:** A unified, single-repository Next.js web application utilizing integrated API Routes (Next.js server-side backend), Prisma for ORM, SQLite as a local file database, and Vanilla JS Chrome Extension.

**Tech Stack:** Next.js 14+, TailwindCSS, shadcn/ui, Prisma, SQLite, Chrome Extension (Manifest V3), Gemini API.

---

### Task 1: Initialize Next.js Project and Setup Tailwind CSS

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tailwind.config.js`
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`

**Step 1: Write the package.json and config files**

Create files in the workspace with basic configuration. Since we want an ultra-simple set up, we'll install `next`, `react`, `react-dom`, `tailwindcss`, `@tailwindcss/postcss`, `postcss`, `typescript`, `@types/react`, `@types/node` and basic prisma setup.

**Step 2: Install dependencies**

Run: `npm install`
Expected: SUCCESS with node_modules created.

**Step 3: Write simple page.tsx and setup tailwind globals**

Write basic landing page to check styles.

**Step 4: Verify CSS and Tailwind is running**

Run: `npm run dev` in background and check if it starts on localhost:3000.

**Step 5: Commit**

```bash
git add package.json tsconfig.json tailwind.config.js src/
git commit -m "chore: initialize Next.js with Tailwind CSS from scratch"
```

---

### Task 2: Configure Prisma and SQLite Database

**Files:**
- Create: `prisma/schema.prisma`
- Create: `src/lib/prisma.ts`

**Step 1: Write prisma schema**

Configure Product and ContentPost models.

```prisma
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
  imageUrl     String        
  status       String        @default("DRAFT")
  createdAt    DateTime      @default(now())
  updatedAt    DateTime      @updatedAt
  posts        ContentPost[]
}

model ContentPost {
  id                 String    @id @default(uuid())
  productId          String
  product            Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  angle              String    
  caption            String    
  generatedImageUrl  String?   
  scheduledAt        DateTime? 
  postedAt           DateTime? 
  fbPostId           String?   
  createdAt          DateTime  @default(now())
}
```

**Step 2: Initialize Database and run Prisma migrations**

Run: `npx prisma db push`
Expected: dev.db file created and Prisma Client generated.

**Step 3: Write Prisma global client file**

Write standard prisma client connection code.

**Step 4: Commit**

```bash
git add prisma/schema.prisma src/lib/prisma.ts
git commit -m "feat: configure SQLite database via Prisma"
```

---

### Task 3: Build Chrome Extension (Scraper)

**Files:**
- Create: `extension/manifest.json`
- Create: `extension/content.js`
- Create: `extension/popup.html`
- Create: `extension/popup.js`

**Step 1: Create Manifest file and Popup interface**

Write vanilla extension files to parse product title, price, image URLs from Shopee and Lazada DOM and POST to `http://localhost:3000/api/products`.

**Step 2: Commit**

```bash
git add extension/
git commit -m "feat: add vanilla Manifest V3 Chrome Extension for Shopee/Lazada"
```
