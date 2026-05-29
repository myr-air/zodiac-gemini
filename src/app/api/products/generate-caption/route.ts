import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { GoogleGenAI, Part } from "@google/genai";

// ──────────────────────────────────────────────
// Types
// ──────────────────────────────────────────────
interface CaptionRequest {
  title: string;
  price: string;
  description?: string;
  imageUrl?: string;
  platform?: string;
}

interface CaptionResult {
  style: "sell" | "story" | "desire";
  styleLabel: string;
  emoji: string;
  caption: string;
  modelUsed?: string;
}

type Provider = "openrouter" | "gemini";

// ──────────────────────────────────────────────
// Style Config
// ──────────────────────────────────────────────
const STYLE_CONFIG = {
  sell: {
    label: "โหมดขาย 🔥",
    emoji: "🔥",
    instruction:
      "สไตล์ขาย (Sales Copy): เน้นโปรโมท ราคาดี ข้อเสนอพิเศษ กระตุ้นให้ซื้อทันที ใช้จิตวิทยาการขาย เช่น scarcity, social proof, FOMO. มี Call-to-Action ชัดเจน เช่น 'สั่งเลย!' ใส่ hashtag ที่เกี่ยวข้อง 5-8 อัน",
  },
  story: {
    label: "บอกเล่า 📖",
    emoji: "📖",
    instruction:
      "สไตล์บอกเล่า (Storytelling): เล่าเรื่องสินค้าแบบเป็นธรรมชาติ บอกจุดเด่น วัสดุ การใช้งาน เหมาะกับใคร ให้ความรู้สึกอบอุ่น น่าเชื่อถือ ไม่ขายตรงๆ ใส่ hashtag 5-8 อัน",
  },
  desire: {
    label: "กระตุ้นอยาก ✨",
    emoji: "✨",
    instruction:
      "สไตล์กระตุ้นอยาก (Desire/AIDA): เล่นกับอารมณ์ ความฝัน ไลฟ์สไตล์ ทำให้คนอยากมี อยากเป็น ใช้ภาษาสวยงาม มีจินตนาการ ชวนฝัน ใส่ emoji สวยๆ 5-10 ตัว hashtag 5-8 อัน",
  },
} as const;

// ──────────────────────────────────────────────
// Image Fetcher
// ──────────────────────────────────────────────
async function fetchImageAsBase64(
  url: string
): Promise<{ base64: string; mimeType: string } | null> {
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const buffer = await res.arrayBuffer();
    const base64 = Buffer.from(buffer).toString("base64");
    const contentType = res.headers.get("content-type") || "image/jpeg";
    return { base64, mimeType: contentType.split(";")[0].trim() };
  } catch {
    return null;
  }
}

// ──────────────────────────────────────────────
// Build shared prompt text
// ──────────────────────────────────────────────
function buildPrompt(
  style: keyof typeof STYLE_CONFIG,
  product: CaptionRequest,
  hasImage: boolean
): string {
  const config = STYLE_CONFIG[style];
  return `คุณเป็นผู้เชี่ยวชาญด้านการตลาดดิจิทัลและการขายสินค้าออนไลน์ในไทย

ข้อมูลสินค้า:
- ชื่อสินค้า: ${product.title}
- ราคา: ${product.price} บาท
- แพลตฟอร์ม: ${product.platform || "ออนไลน์"}
${product.description ? `- รายละเอียด: ${product.description}` : ""}

คำสั่ง: เขียน Facebook Caption สำหรับโปรโมทสินค้านี้
${config.instruction}

กฎเหล็ก:
1. เขียนเป็นภาษาไทยล้วน (ยกเว้น hashtag อาจมีอังกฤษได้)
2. ห้ามใส่คำว่า "Caption:" หรือ heading ใดๆ นำหน้า
3. ตอบกลับมาเฉพาะ caption เท่านั้น ไม่ต้องอธิบายอะไร
4. ความยาว 100-200 คำ
5. ต้องมี hashtag อย่างน้อย 5 อัน
${hasImage ? "6. ดูรูปสินค้าที่แนบมาด้วยเพื่อเพิ่มความแม่นยำ" : ""}`;
}

// ──────────────────────────────────────────────
// OpenRouter Generator (OpenAI-compatible)
// ──────────────────────────────────────────────
async function generateWithOpenRouter(
  style: keyof typeof STYLE_CONFIG,
  product: CaptionRequest,
  imageData: { base64: string; mimeType: string } | null
): Promise<CaptionResult> {
  const client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: process.env.OPENROUTER_API_KEY!,
    defaultHeaders: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3001",
      "X-Title": "CraftyPost",
    },
  });

  const defaultModel = process.env.OPENROUTER_MODEL || "z-ai/glm-4.5-air:free";
  const candidates = [
    defaultModel,
    "google/gemma-4-26b-a4b-it:free",
    "meta-llama/llama-3.3-70b-instruct:free",
    "qwen/qwen3-next-80b-a3b-instruct:free",
    "deepseek/deepseek-v4-flash:free"
  ];
  
  // ลบค่าซ้ำออกจากลิสต์
  const uniqueModels = candidates.filter((item, index) => candidates.indexOf(item) === index);
  let lastError: any = null;

  for (const model of uniqueModels) {
    try {
      console.log(`[OpenRouter] Attempting to generate caption with model: ${model}`);
      const prompt = buildPrompt(style, product, imageData !== null);

      const content: OpenAI.Chat.ChatCompletionContentPart[] = [];
      if (imageData) {
        content.push({
          type: "image_url",
          image_url: {
            url: `data:${imageData.mimeType};base64,${imageData.base64}`,
          },
        });
      }
      content.push({ type: "text", text: prompt });

      const response = await client.chat.completions.create({
        model,
        messages: [{ role: "user", content }],
        temperature: 0.9,
        max_tokens: 600,
      });

      const caption = response.choices[0]?.message?.content?.trim();
      if (caption) {
        return {
          style,
          styleLabel: STYLE_CONFIG[style].label,
          emoji: STYLE_CONFIG[style].emoji,
          caption,
          modelUsed: model,
        };
      }
    } catch (err: any) {
      console.warn(`[OpenRouter] Model ${model} failed:`, err.message || err);
      lastError = err;
      // หน่วงเวลารอ retry เล็กน้อย
      await new Promise((resolve) => setTimeout(resolve, 300));
    }
  }

  throw new Error(`OpenRouter failed for all models. Last error: ${lastError?.message || lastError}`);
}

// ──────────────────────────────────────────────
// Gemini Generator (native SDK)
// ──────────────────────────────────────────────
async function generateWithGemini(
  style: keyof typeof STYLE_CONFIG,
  product: CaptionRequest,
  imageData: { base64: string; mimeType: string } | null
): Promise<CaptionResult> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const prompt = buildPrompt(style, product, imageData !== null);

  const parts: Part[] = [];
  if (imageData) {
    parts.push({
      inlineData: { data: imageData.base64, mimeType: imageData.mimeType },
    });
  }
  parts.push({ text: prompt });

  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: [{ role: "user", parts }],
    config: { temperature: 0.9, maxOutputTokens: 600 },
  });

  const caption = response.text?.trim() || "ไม่สามารถสร้าง caption ได้";

  return {
    style,
    styleLabel: STYLE_CONFIG[style].label,
    emoji: STYLE_CONFIG[style].emoji,
    caption,
    modelUsed: "gemini-2.0-flash",
  };
}

// ──────────────────────────────────────────────
// Detect active provider
// ──────────────────────────────────────────────
function detectProvider(): Provider | null {
  if (
    process.env.OPENROUTER_API_KEY &&
    process.env.OPENROUTER_API_KEY !== "your_openrouter_api_key_here"
  )
    return "openrouter";
  if (
    process.env.GEMINI_API_KEY &&
    process.env.GEMINI_API_KEY !== "your_gemini_api_key_here"
  )
    return "gemini";
  return null;
}

// ──────────────────────────────────────────────
// Route Handler
// ──────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body: CaptionRequest = await req.json();

    if (!body.title) {
      return NextResponse.json(
        { error: "ต้องระบุชื่อสินค้า" },
        { status: 400 }
      );
    }

    // Normalize empty price
    if (!body.price) body.price = "ไม่ระบุราคา";

    const provider = detectProvider();
    if (!provider) {
      return NextResponse.json(
        {
          error:
            "ไม่พบ API Key กรุณาตั้งค่า OPENROUTER_API_KEY หรือ GEMINI_API_KEY ใน .env.local",
        },
        { status: 503 }
      );
    }

    // Fetch image for vision (shared between both providers)
    let imageData: { base64: string; mimeType: string } | null = null;
    if (body.imageUrl) {
      imageData = await fetchImageAsBase64(body.imageUrl);
    }

    const styles = ["sell", "story", "desire"] as const;
    let captions: CaptionResult[] = [];
    let actualProvider = provider;
    let fallbackInfo = "";

    try {
      if (actualProvider === "openrouter") {
        for (const style of styles) {
          const result = await generateWithOpenRouter(style, body, imageData);
          captions.push(result);
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      } else {
        for (const style of styles) {
          const result = await generateWithGemini(style, body, imageData);
          captions.push(result);
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
    } catch (orError: any) {
      console.error("[POST Route] OpenRouter completely failed, attempting ultimate fallback to Native Gemini:", orError.message || orError);
      
      // ตรวจสอบว่ามีคีย์ของ Gemini Native อยู่เพื่อทำ Fallback ขั้นสุดหรือไม่
      if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "your_gemini_api_key_here") {
        captions = [];
        actualProvider = "gemini";
        fallbackInfo = `OpenRouter completely failed. Fallback to Native Gemini. (Error: ${orError.message || orError})`;
        
        for (const style of styles) {
          const result = await generateWithGemini(style, body, imageData);
          captions.push(result);
          await new Promise((resolve) => setTimeout(resolve, 300));
        }
      } else {
        // หากไม่มีคีย์ Gemini ให้โยน Error เดิมขึ้นไป
        throw orError;
      }
    }

    // หาโมเดลทั้งหมดที่ใช้จริงเพื่อรายงานกลับไป
    const modelsUsed = captions.map(c => c.modelUsed).filter(Boolean);
    const primaryModel = modelsUsed[0] || (actualProvider === "openrouter" ? "openrouter-free-models" : "gemini-2.0-flash");

    return NextResponse.json({
      success: true,
      provider: actualProvider,
      model: primaryModel,
      usedVision: imageData !== null,
      captions,
      fallbackInfo: fallbackInfo || undefined,
    });
  } catch (error: unknown) {
    console.error("Caption generation error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
