# Task: CraftyPost Phase 4 - Facebook Auto-post & Queue

| Task | Status | Description |
| :--- | :--- | :--- |
| **Explore project context** | ✅ Done | Reviewed Gemini API integration approach with vision + text |
| **Ask clarifying questions** | ✅ Done | Caption style: 3 styles (ขาย/บอกเล่า/กระตุ้น) + Input: ชื่อ+ราคา+รูป+คำอธิบาย |
| **Install @google/genai SDK** | ✅ Done | v1.x installed successfully |
| **Create .env.local** | ✅ Done | GEMINI_API_KEY placeholder ready |
| **Create API Route** | ✅ Done | `/api/products/generate-caption` — Gemini Vision + 3 parallel captions |
| **Update UI (page.tsx)** | ✅ Done | Replaced mock captions with AI Generate button + loading/error states |
| **TypeScript check** | ✅ Done | `tsc --noEmit` passes with 0 errors |
| **Add API Key to .env.local** | ✅ Done | Added real OpenRouter API Key and updated model to `meta-llama/llama-3.3-70b-instruct:free` |
| **Robust Scraper (content.js)** | ✅ Done | Upgraded Lazada/Shopee scraper using JSON-LD & Meta tags as primary source, keeping DOM classes as fallback |
| **Price Validation Fix** | ✅ Done | Relaxed price validation to handle missing/empty prices gracefully and fallback to "ไม่ระบุราคา" |
| **Multi-Model Fallback Chain** | ✅ Done | Built sequential retry chain across 5 OpenRouter free models with ultimate fallback to native Gemini API |
| **Phase 4: Schema Migration** | ✅ Done | Added `affiliateLink` + `errorMessage` to ContentPost; migrated dev.db |
| **Phase 4: FB Poster Lib** | ✅ Done | `src/lib/facebook-poster.ts` — Graph API v20.0 photo post |
| **Phase 4: Queue Worker** | ✅ Done | `src/lib/queue-worker.ts` — Singleton setInterval, polls every 30s |
| **Phase 4: Instrumentation** | ✅ Done | `src/instrumentation.ts` + `next.config.js` — auto-starts worker on boot |
| **Phase 4: API Routes** | ✅ Done | `/api/facebook/post-now`, `/api/facebook/schedule`, `/api/queue/list`, `/api/queue/cancel`, `/api/queue/retry` |
| **Phase 4: UI Update** | ✅ Done | Affiliate Link input, Post Now/Schedule buttons, Queue Console Bento card (3 tabs) |
| **TypeScript Final Check** | ✅ Done | `tsc --noEmit` → 0 errors after `prisma generate` |
| **Smart Score** | ✅ Done | `computeScore()` วิเคราะห์ราคา/ความใหม่/ยังไม่โพสต์ → badge 🔥 Hot Pick / ⭐ Good |
| **Price Filter** | ✅ Done | Preset buttons: ทั้งหมด / <฿200 / ฿200–600 / ฿600+ |
| **View Tab แนะนำ** | ✅ Done | Tab 🔥 แนะนำ filter เฉพาะ Hot Pick เรียงคะแนน |

