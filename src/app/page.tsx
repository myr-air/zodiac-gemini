"use client";

import { useEffect, useState } from "react";
import { 
  Package, 
  Database, 
  Clock, 
  RefreshCw, 
  ExternalLink,
  ChevronRight,
  X,
  Trash2,
  Copy,
  Check,
  AlertTriangle,
  Sparkles,
  Loader2,
  RotateCcw,
  Zap,
  CalendarClock,
  Link2,
  CheckCircle2,
  XCircle,
  History,
  ListTodo,
  Send
} from "lucide-react";

interface Product {
  id: string;
  title: string;
  price: string;
  platform: string;
  originalUrl: string;
  imageUrl: string;
  description?: string;
  status: string;
  createdAt: string;
  _count?: { posts: number };
}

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

interface CaptionResult {
  style: "sell" | "story" | "desire";
  styleLabel: string;
  emoji: string;
  caption: string;
}

interface QueuePost {
  id: string;
  angle: string;
  caption: string;
  affiliateLink: string | null;
  scheduledAt: string | null;
  postedAt: string | null;
  fbPostId: string | null;
  errorMessage: string | null;
  createdAt: string;
  product: {
    id: string;
    title: string;
    imageUrl: string;
    originalUrl: string;
  };
}

export default function Page() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Drawer States
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // AI Caption States
  const [aiCaptions, setAiCaptions] = useState<CaptionResult[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiUsedVision, setAiUsedVision] = useState(false);
  const [aiProvider, setAiProvider] = useState<string | null>(null);
  const [aiModel, setAiModel] = useState<string | null>(null);
  const [captionProductId, setCaptionProductId] = useState<string | null>(null);

  // Facebook / Queue States
  const [affiliateLink, setAffiliateLink] = useState("");
  const [postingIndex, setPostingIndex] = useState<number | null>(null);
  const [schedulingIndex, setSchedulingIndex] = useState<number | null>(null);
  const [scheduleDateTime, setScheduleDateTime] = useState("");
  const [showSchedulePicker, setShowSchedulePicker] = useState<number | null>(null);
  const [postSuccess, setPostSuccess] = useState<Record<number, string>>({});
  const [postError, setPostError] = useState<Record<number, string>>({});

  // Queue Console States
  const [queueTab, setQueueTab] = useState<"queue" | "history" | "failed">("queue");
  const [queueData, setQueueData] = useState<{ queued: QueuePost[]; posted: QueuePost[]; failed: QueuePost[] }>({
    queued: [], posted: [], failed: []
  });
  const [queueLoading, setQueueLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  // Price Filter + View Tab
  type PriceFilter = "all" | "low" | "mid" | "high";
  type ViewTab = "all" | "recommended";
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [viewTab, setViewTab] = useState<ViewTab>("all");

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products/get-all");
      if (res.ok) {
        const data = await res.json();
        setProducts(data);
      }
    } catch (err) {
      console.error("Failed to fetch products:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchQueue = async () => {
    setQueueLoading(true);
    try {
      const res = await fetch("/api/queue/list");
      if (res.ok) {
        const data = await res.json();
        setQueueData(data);
      }
    } catch (err) {
      console.error("Failed to fetch queue:", err);
    } finally {
      setQueueLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchQueue();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchProducts();
  };

  // ลบสินค้า
  const handleDeleteProduct = async (id: string) => {
    if (!confirm("คุณแน่ใจหรือไม่ที่จะลบสินค้าชิ้นนี้ออกจากระบบ?")) return;
    
    setDeletingId(id);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProducts(products.filter(p => p.id !== id));
        setSelectedProduct(null); // ปิด Drawer
      }
    } catch (err) {
      console.error("Failed to delete product:", err);
    } finally {
      setDeletingId(null);
    }
  };

  // คัดลอกแคปชัน
  const handleCopyCaption = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Generate AI Captions via Gemini
  const handleGenerateAiCaptions = async (product: Product) => {
    setAiLoading(true);
    setAiError(null);
    setAiCaptions([]);
    setCaptionProductId(product.id);

    try {
      const res = await fetch("/api/products/generate-caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: product.title,
          price: product.price,
          imageUrl: product.imageUrl,
          description: product.description,
          platform: product.platform,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setAiError(data.error || "เกิดข้อผิดพลาด กรุณาลองใหม่");
        return;
      }

      setAiCaptions(data.captions);
      setAiUsedVision(data.usedVision);
      setAiProvider(data.provider || null);
      setAiModel(data.model || null);
    } catch {
      setAiError("ไม่สามารถเชื่อมต่อ API ได้ กรุณาตรวจสอบ GEMINI_API_KEY");
    } finally {
      setAiLoading(false);
    }
  };

  // Reset AI captions when product changes
  const handleOpenDrawer = (product: Product) => {
    setSelectedProduct(product);
    setAffiliateLink(product.originalUrl); // default to source link
    setPostSuccess({});
    setPostError({});
    setShowSchedulePicker(null);
    if (captionProductId !== product.id) {
      setAiCaptions([]);
      setAiError(null);
      setCaptionProductId(null);
    }
  };

  // Post Now handler
  const handlePostNow = async (cap: CaptionResult, idx: number) => {
    if (!selectedProduct) return;
    setPostingIndex(idx);
    setPostError(prev => ({ ...prev, [idx]: "" }));
    setPostSuccess(prev => ({ ...prev, [idx]: "" }));
    try {
      const res = await fetch("/api/facebook/post-now", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProduct.id,
          captionText: cap.caption,
          affiliateLink: affiliateLink || selectedProduct.originalUrl,
          angle: cap.style,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPostSuccess(prev => ({ ...prev, [idx]: data.fbPostId ?? "posted" }));
        fetchQueue();
      } else {
        setPostError(prev => ({ ...prev, [idx]: data.error ?? "เกิดข้อผิดพลาด" }));
      }
    } catch {
      setPostError(prev => ({ ...prev, [idx]: "ไม่สามารถเชื่อมต่อ API ได้" }));
    } finally {
      setPostingIndex(null);
    }
  };

  // Schedule handler
  const handleSchedule = async (cap: CaptionResult, idx: number) => {
    if (!selectedProduct || !scheduleDateTime) return;
    setSchedulingIndex(idx);
    setPostError(prev => ({ ...prev, [idx]: "" }));
    try {
      const res = await fetch("/api/facebook/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProduct.id,
          captionText: cap.caption,
          affiliateLink: affiliateLink || selectedProduct.originalUrl,
          angle: cap.style,
          scheduledAt: new Date(scheduleDateTime).toISOString(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setPostSuccess(prev => ({ ...prev, [idx]: `scheduled:${data.postId}` }));
        setShowSchedulePicker(null);
        fetchQueue();
      } else {
        setPostError(prev => ({ ...prev, [idx]: data.error ?? "เกิดข้อผิดพลาด" }));
      }
    } catch {
      setPostError(prev => ({ ...prev, [idx]: "ไม่สามารถเชื่อมต่อ API ได้" }));
    } finally {
      setSchedulingIndex(null);
    }
  };

  // Cancel queued post
  const handleCancelPost = async (postId: string) => {
    setCancellingId(postId);
    try {
      await fetch("/api/queue/cancel", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      fetchQueue();
    } finally {
      setCancellingId(null);
    }
  };

  // Retry failed post
  const handleRetryPost = async (postId: string) => {
    setRetryingId(postId);
    try {
      await fetch("/api/queue/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      fetchQueue();
    } finally {
      setRetryingId(null);
    }
  };

  // คำนวณข้อมูลเชิงสถิติสำหรับ Bento Cards
  const totalCount = products.length;
  const shopeeCount = products.filter(p => p.platform === "SHOPEE").length;
  const lazadaCount = products.filter(p => p.platform === "LAZADA").length;
  
  // หาสินค้าล่าสุด
  const latestProduct = products[0] || null;

  // Derived: Smart Score + filter + sort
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
    : filteredByPrice.sort((a, b) => b.score - a.score);

  const hotCount = scoredProducts.filter(p => p.score >= 80).length;



  return (
    <main className="min-h-screen bg-[#161311] text-[#f5efe6] font-sans antialiased selection:bg-[#eddcb9] selection:text-[#2c1d11] overflow-x-hidden relative">
      {/* 🪵 Top Decorative Wood Stripe */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#2c1d11] via-[#eddcb9] to-[#2c1d11]" />

      <div className="max-w-6xl mx-auto px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        
        {/* Header Section */}
        <header className="flex justify-between items-center border-b border-[#eddcb9]/10 pb-6">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🪵</span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#f5efe6]">
                Crafty<span className="text-[#eddcb9]">Post</span>
              </h1>
            </div>
            <p className="text-sm text-[#f5efe6]/60 font-medium">
              Affiliate Command Center - งานประดิษฐ์ DIY & Book Nook Hub
            </p>
          </div>

          <button 
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-[#241b14]/50 border border-[#eddcb9]/20 hover:border-[#eddcb9]/40 active:scale-95 transition-all text-[#eddcb9] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? "กำลังรีเฟรช..." : "รีเฟรชข้อมูล"}</span>
          </button>
        </header>

        {/* 🍱 Bento Grid Dashboard Section */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card 1: Platform Overview */}
          <div className="md:col-span-2 p-6 rounded-2xl bg-[#241b14]/40 border border-[#eddcb9]/12 backdrop-blur-md hover:border-[#eddcb9]/30 transition-all duration-300 flex flex-col justify-between space-y-6">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-xs font-bold text-[#eddcb9] uppercase tracking-wider bg-[#2c1d11] px-2.5 py-1 rounded-full border border-[#eddcb9]/10">
                  Platform Distribution
                </span>
                <h3 className="text-xl font-bold text-[#f5efe6] mt-3">คลังรวบรวมสินค้าโมเดล</h3>
              </div>
              <Database className="h-6 w-6 text-[#eddcb9]/60" />
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-4 rounded-xl bg-[#161311]/50 border border-[#eddcb9]/5">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#f5efe6]">{totalCount}</div>
                <div className="text-xs text-[#f5efe6]/50 mt-1">สินค้าทั้งหมด</div>
              </div>
              <div className="p-4 rounded-xl bg-[#ee4d2d]/10 border border-[#ee4d2d]/20 text-[#ee4d2d]">
                <div className="text-2xl sm:text-3xl font-extrabold">{shopeeCount}</div>
                <div className="text-xs text-[#ee4d2d]/80 mt-1">Shopee Link</div>
              </div>
              <div className="p-4 rounded-xl bg-[#0f156d]/10 border border-[#0f156d]/20 text-[#eddcb9]">
                <div className="text-2xl sm:text-3xl font-extrabold">{lazadaCount}</div>
                <div className="text-xs text-[#f5efe6]/70 mt-1">Lazada Link</div>
              </div>
            </div>
          </div>

          {/* Card 2: Latest Activity */}
          <div className="p-6 rounded-2xl bg-[#241b14]/40 border border-[#eddcb9]/12 backdrop-blur-md hover:border-[#eddcb9]/30 transition-all duration-300 flex flex-col justify-between space-y-4">
            <div>
              <span className="text-xs font-bold text-[#eddcb9] uppercase tracking-wider bg-[#2c1d11] px-2.5 py-1 rounded-full border border-[#eddcb9]/10">
                Latest Grab
              </span>
              <h3 className="text-xl font-bold text-[#f5efe6] mt-3">สินค้านำล่าสุด</h3>
            </div>

            {latestProduct ? (
              <div className="space-y-3">
                <div className="flex gap-3 items-center">
                  {latestProduct.imageUrl ? (
                    <img 
                      src={latestProduct.imageUrl} 
                      alt={latestProduct.title}
                      className="w-12 h-12 object-cover rounded-lg border border-[#eddcb9]/20"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-[#161311] flex items-center justify-center border border-[#eddcb9]/10 text-2xl">
                      📦
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate text-[#f5efe6]">{latestProduct.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${latestProduct.platform === 'SHOPEE' ? 'bg-[#ee4d2d]/10 text-[#ee4d2d]' : 'bg-[#0f156d]/20 text-[#eddcb9]'}`}>
                        {latestProduct.platform}
                      </span>
                      <span className="text-xs text-[#eddcb9] font-bold">฿{latestProduct.price}</span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[#f5efe6]/50 italic">ยังไม่มีสินค้าที่ดึงมาในคลัง</p>
            )}

            <div className="flex items-center gap-1.5 text-xs text-[#eddcb9]/70 font-semibold pt-2 border-t border-[#eddcb9]/5">
              <Clock className="h-3.5 w-3.5" />
              <span>ดึงสำเร็จแบบ Real-time</span>
            </div>
          </div>
        </section>

        {/* 📡 Facebook Queue Console Bento Card */}
        <section className="p-6 rounded-2xl bg-[#241b14]/40 border border-[#eddcb9]/12 backdrop-blur-md space-y-5">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-xl">📡</span>
              <div>
                <h2 className="text-lg font-bold text-[#f5efe6]">Facebook Queue Console</h2>
                <p className="text-xs text-[#f5efe6]/50">ระบบคิวและประวัติการโพสต์ลง Facebook Page</p>
              </div>
            </div>
            <button
              onClick={fetchQueue}
              disabled={queueLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#241b14]/50 border border-[#eddcb9]/20 hover:border-[#eddcb9]/40 text-[#eddcb9] transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${queueLoading ? 'animate-spin' : ''}`} />
              <span>รีเฟรช</span>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 p-1 rounded-xl bg-[#161311]/50 border border-[#eddcb9]/5">
            {([
              { key: "queue", label: "คิวรอโพสต์", icon: ListTodo, count: queueData.queued.length },
              { key: "history", label: "ประวัติสำเร็จ", icon: History, count: queueData.posted.length },
              { key: "failed", label: "รายการ Error", icon: XCircle, count: queueData.failed.length },
            ] as const).map(({ key, label, icon: Icon, count }) => (
              <button
                key={key}
                onClick={() => setQueueTab(key)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  queueTab === key
                    ? "bg-[#eddcb9] text-[#2c1d11]"
                    : "text-[#f5efe6]/50 hover:text-[#eddcb9]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {count > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    queueTab === key ? "bg-[#2c1d11]/20" : "bg-[#eddcb9]/10 text-[#eddcb9]"
                  }`}>{count}</span>
                )}
              </button>
            ))}
          </div>

          {/* Tab: Queue */}
          {queueTab === "queue" && (
            <div className="space-y-2">
              {queueData.queued.length === 0 ? (
                <p className="text-center text-sm text-[#f5efe6]/40 py-8">ไม่มีโพสต์ที่รออยู่ในคิว</p>
              ) : queueData.queued.map(p => (
                <div key={p.id} className="flex gap-3 items-center p-3 rounded-xl bg-[#161311]/40 border border-[#eddcb9]/8">
                  {p.product.imageUrl && (
                    <img src={p.product.imageUrl} alt={p.product.title} className="w-10 h-10 object-cover rounded-lg shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#f5efe6] truncate">{p.product.title}</p>
                    <p className="text-[10px] text-[#eddcb9]/70 flex items-center gap-1 mt-0.5">
                      <CalendarClock className="h-3 w-3" />
                      {p.scheduledAt ? new Date(p.scheduledAt).toLocaleString('th-TH') : "ไม่ระบุ"}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCancelPost(p.id)}
                    disabled={cancellingId === p.id}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border border-[#ef7a82]/30 text-[#ef7a82] hover:bg-[#ef7a82]/10 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <X className="h-3 w-3" />
                    <span>{cancellingId === p.id ? "..." : "ยกเลิก"}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Tab: History */}
          {queueTab === "history" && (
            <div className="space-y-2">
              {queueData.posted.length === 0 ? (
                <p className="text-center text-sm text-[#f5efe6]/40 py-8">ยังไม่มีโพสต์ที่สำเร็จ</p>
              ) : queueData.posted.map(p => (
                <div key={p.id} className="flex gap-3 items-center p-3 rounded-xl bg-[#161311]/40 border border-[#eddcb9]/8">
                  {p.product.imageUrl && (
                    <img src={p.product.imageUrl} alt={p.product.title} className="w-10 h-10 object-cover rounded-lg shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#f5efe6] truncate">{p.product.title}</p>
                    <p className="text-[10px] text-[#f5efe6]/50 flex items-center gap-1 mt-0.5">
                      <CheckCircle2 className="h-3 w-3 text-green-400" />
                      {p.postedAt ? new Date(p.postedAt).toLocaleString('th-TH') : ""}
                    </p>
                  </div>
                  {p.fbPostId && (
                    <a
                      href={`https://www.facebook.com/${p.fbPostId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border border-[#eddcb9]/20 text-[#eddcb9] hover:bg-[#eddcb9]/10 transition-all"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>ดูโพสต์</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Tab: Failed */}
          {queueTab === "failed" && (
            <div className="space-y-2">
              {queueData.failed.length === 0 ? (
                <p className="text-center text-sm text-[#f5efe6]/40 py-8">ไม่มีรายการที่ล้มเหลว 🎉</p>
              ) : queueData.failed.map(p => (
                <div key={p.id} className="flex gap-3 items-start p-3 rounded-xl bg-[#ef7a82]/5 border border-[#ef7a82]/15">
                  {p.product.imageUrl && (
                    <img src={p.product.imageUrl} alt={p.product.title} className="w-10 h-10 object-cover rounded-lg shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#f5efe6] truncate">{p.product.title}</p>
                    <p className="text-[10px] text-[#ef7a82] mt-0.5 line-clamp-2">{p.errorMessage}</p>
                  </div>
                  <button
                    onClick={() => handleRetryPost(p.id)}
                    disabled={retryingId === p.id}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg border border-[#eddcb9]/20 text-[#eddcb9] hover:bg-[#eddcb9]/10 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <RotateCcw className={`h-3 w-3 ${retryingId === p.id ? 'animate-spin' : ''}`} />
                    <span>{retryingId === p.id ? "..." : "ลองใหม่"}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 📦 Product Workspace Section */}
        <section className="p-6 rounded-2xl bg-[#241b14]/40 border border-[#eddcb9]/12 backdrop-blur-md space-y-6">
          <div className="flex justify-between items-center border-b border-[#eddcb9]/5 pb-4">
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-bold text-[#f5efe6] flex items-center gap-2">
                <Package className="h-5 w-5 text-[#eddcb9]" />
                <span>คลังจัดการและสร้างโพสต์แนะนำ</span>
              </h2>
              <p className="text-xs text-[#f5efe6]/50">
                รายการสินค้า DIY ที่รอรับการเจนนิ่งสคริปต์และป้ายยาลงเพจ
              </p>
            </div>
          </div>

          {/* View Tabs */}
          <div className="flex gap-1 p-1 rounded-xl bg-[#161311]/50 border border-[#eddcb9]/5">
            {([
              { key: "all", label: "สินค้าทั้งหมด" },
              { key: "recommended", label: "🔥 แนะนำ" },
            ] as const).map(({ key, label }) => (
              <button
                key={key}
                onClick={() => setViewTab(key)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  viewTab === key
                    ? "bg-[#eddcb9] text-[#2c1d11]"
                    : "text-[#f5efe6]/50 hover:text-[#eddcb9]"
                }`}
              >
                {label}
                {key === "recommended" && hotCount > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    viewTab === key ? "bg-[#2c1d11]/20" : "bg-orange-400/20 text-orange-400"
                  }`}>{hotCount}</span>
                )}
              </button>
            ))}
          </div>

          {/* Price Filter Presets */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-[#f5efe6]/40 font-semibold">ราคา:</span>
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

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(n => (
                <div key={n} className="h-20 rounded-xl bg-[#161311]/50 border border-[#eddcb9]/5 animate-pulse" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 space-y-4 rounded-xl bg-[#161311]/30 border border-dashed border-[#eddcb9]/10">
              <span className="text-4xl block">🏺</span>
              <p className="text-sm text-[#f5efe6]/60 font-semibold max-w-sm mx-auto">
                ยังไม่มีข้อมูลสินค้า! ทดสอบใช้ Chrome Extension กดดึงข้อมูลจาก Shopee หรือ Lazada หน้าสินค้าจริงมาใช้งานได้เลย
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedProducts.length === 0 ? (
                <div className="text-center py-10 text-sm text-[#f5efe6]/40">
                  ไม่มีสินค้าที่ตรงกับ filter นี้
                </div>
              ) : displayedProducts.map((product) => (
                <div 
                  key={product.id}
                  onClick={() => setSelectedProduct(product)}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl bg-[#161311]/50 border border-[#eddcb9]/5 hover:border-[#eddcb9]/25 hover:bg-[#241b14]/10 transition-all group cursor-pointer"
                >
                  <div className="flex gap-4 items-center min-w-0 flex-1">
                    {product.imageUrl ? (
                      <img 
                        src={product.imageUrl} 
                        alt={product.title} 
                        className="w-14 h-14 object-cover rounded-lg border border-[#eddcb9]/10"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-lg bg-[#241b14] flex items-center justify-center text-xl">
                        🧩
                      </div>
                    )}
                    
                    <div className="min-w-0 space-y-1.5">
                      <h4 className="font-bold text-sm sm:text-base text-[#f5efe6] truncate pr-4 group-hover:text-[#eddcb9] transition-all">
                        {product.title}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
                        <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${product.platform === 'SHOPEE' ? 'bg-[#ee4d2d]/10 text-[#ee4d2d]' : 'bg-[#0f156d]/20 text-[#eddcb9]'}`}>
                          {product.platform}
                        </span>
                        <span className="font-bold text-[#eddcb9]">
                          ฿{product.price}
                        </span>
                        {(() => {
                          const badge = getScoreLabel(product.score);
                          return badge ? (
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${badge.color}`}>
                              {badge.emoji} {badge.label}
                            </span>
                          ) : null;
                        })()}
                        <span className="text-[#f5efe6]/40">
                          {new Date(product.createdAt).toLocaleDateString('th-TH', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto mt-4 sm:mt-0 pt-4 sm:pt-0 border-t sm:border-t-0 border-[#eddcb9]/5 justify-end">
                    <a 
                      href={product.originalUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()} // ป้องกันเปิด Drawer ซ้อน
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded bg-[#241b14]/30 border border-[#eddcb9]/10 text-[#f5efe6]/70 hover:text-[#eddcb9] transition-all cursor-pointer"
                    >
                      <span>เปิดหน้าร้าน</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDrawer(product);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded bg-[#eddcb9] text-[#2c1d11] hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                    >
                      <span>ตัวเลือกสร้างสรรค์</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>

      {/* 🪵 Slide-out Side Drawer Component */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop Glassmorphism */}
          <div 
            onClick={() => setSelectedProduct(null)}
            className="absolute inset-0 bg-[#161311]/60 backdrop-blur-sm transition-opacity duration-300"
          />

          {/* Drawer Panel content */}
          <div className="relative w-full max-w-lg h-full bg-[#1e1b18] border-l border-[#eddcb9]/15 shadow-2xl p-6 overflow-y-auto flex flex-col justify-between space-y-6 animate-in slide-in-from-right duration-300">
            
            <div className="space-y-6">
              {/* Top Panel Actions */}
              <div className="flex justify-between items-center border-b border-[#eddcb9]/10 pb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">🛋️</span>
                  <h3 className="font-bold text-[#eddcb9] text-base">แผงปรับแต่งสินค้า</h3>
                </div>
                <button 
                  onClick={() => setSelectedProduct(null)}
                  className="p-1 rounded-lg hover:bg-[#241b14] text-[#f5efe6]/70 hover:text-[#f5efe6] transition-all cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Product Info Card inside Drawer */}
              <div className="flex gap-4 p-4 rounded-xl bg-[#241b14]/50 border border-[#eddcb9]/10">
                {selectedProduct.imageUrl ? (
                  <img 
                    src={selectedProduct.imageUrl} 
                    alt={selectedProduct.title}
                    className="w-20 h-20 object-cover rounded-lg border border-[#eddcb9]/20 shadow-inner"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-lg bg-[#161311] flex items-center justify-center text-3xl">
                    📦
                  </div>
                )}

                <div className="min-w-0 space-y-2 flex-1">
                  <h4 className="font-bold text-sm text-[#f5efe6] line-clamp-2 leading-relaxed">
                    {selectedProduct.title}
                  </h4>
                  <div className="flex items-center justify-between">
                    <span className="text-base font-extrabold text-[#eddcb9]">
                      ฿{selectedProduct.price}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${selectedProduct.platform === 'SHOPEE' ? 'bg-[#ee4d2d]/20 text-[#ee4d2d]' : 'bg-[#0f156d]/30 text-[#eddcb9]'}`}>
                      {selectedProduct.platform}
                    </span>
                  </div>
                </div>
              </div>

              {/* AI Caption Generator Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs text-[#eddcb9] font-bold uppercase tracking-wider">
                    <Sparkles className="h-4 w-4" />
                    <span>AI Caption Generator</span>
                  </div>
                  {aiCaptions.length > 0 && (
                    <span className="text-[10px] text-[#f5efe6]/40 flex items-center gap-1">
                      {aiUsedVision ? "👁️" : "📝"}
                      {aiProvider === "openrouter" ? "OpenRouter" : "Gemini"}
                      {aiModel && (
                        <span className="opacity-60 max-w-[120px] truncate">
                          · {aiModel.split("/").pop()}
                        </span>
                      )}
                    </span>
                  )}
                </div>

                {/* Generate Button */}
                {aiCaptions.length === 0 && !aiLoading && (
                  <button
                    onClick={() => handleGenerateAiCaptions(selectedProduct)}
                    className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-[#eddcb9]/15 to-[#d4b896]/10 border border-[#eddcb9]/30 text-[#eddcb9] hover:from-[#eddcb9]/25 hover:to-[#d4b896]/20 hover:border-[#eddcb9]/50 active:scale-[0.98] transition-all cursor-pointer group"
                  >
                    <Sparkles className="h-4 w-4 group-hover:animate-pulse" />
                    <span>✨ Generate Caption ด้วย Gemini AI</span>
                  </button>
                )}

                {/* Loading State */}
                {aiLoading && (
                  <div className="flex flex-col items-center gap-3 py-8">
                    <div className="relative">
                      <Loader2 className="h-8 w-8 text-[#eddcb9] animate-spin" />
                      <Sparkles className="h-3 w-3 text-[#eddcb9]/60 absolute -top-1 -right-1 animate-pulse" />
                    </div>
                    <p className="text-xs text-[#f5efe6]/60 text-center">
                      Gemini กำลังวิเคราะห์สินค้าและสร้าง caption...
                      <br />
                      <span className="text-[10px] text-[#f5efe6]/40">อาจใช้เวลา 10-20 วินาที</span>
                    </p>
                  </div>
                )}

                {/* Error State */}
                {aiError && (
                  <div className="p-4 rounded-xl bg-[#ef7a82]/5 border border-[#ef7a82]/20 space-y-3">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-[#ef7a82] shrink-0 mt-0.5" />
                      <p className="text-xs text-[#ef7a82] leading-relaxed">{aiError}</p>
                    </div>
                    <button
                      onClick={() => handleGenerateAiCaptions(selectedProduct)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-[#241b14] border border-[#eddcb9]/15 text-[#eddcb9] hover:bg-[#eddcb9]/10 transition-all cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>ลองใหม่</span>
                    </button>
                  </div>
                )}

                {/* Caption Results */}
                {aiCaptions.length > 0 && (
                  <div className="space-y-4">

                    {/* Affiliate Link Input */}
                    <div className="space-y-1.5">
                      <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#eddcb9]/70 uppercase tracking-wider">
                        <Link2 className="h-3.5 w-3.5" />
                        Affiliate Link
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={affiliateLink}
                          onChange={e => setAffiliateLink(e.target.value)}
                          placeholder="https://...affiliate link..."
                          className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#161311]/60 border border-[#eddcb9]/15 text-[#f5efe6] placeholder:text-[#f5efe6]/30 focus:outline-none focus:border-[#eddcb9]/40 transition-all"
                        />
                        <button
                          onClick={() => setAffiliateLink(selectedProduct.originalUrl)}
                          className="px-2.5 py-1 text-[11px] rounded-lg border border-[#eddcb9]/15 text-[#eddcb9]/60 hover:text-[#eddcb9] hover:border-[#eddcb9]/30 transition-all cursor-pointer"
                          title="รีเซ็ตเป็นลิงก์ต้นทาง"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {aiCaptions.map((cap, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-[#161311]/40 border border-[#eddcb9]/5 hover:border-[#eddcb9]/15 transition-all space-y-3"
                      >
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-[#eddcb9]/80">
                            {cap.styleLabel}
                          </span>
                          <button
                            onClick={() => handleCopyCaption(cap.caption, idx)}
                            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded bg-[#241b14] border border-[#eddcb9]/15 text-[#eddcb9] hover:bg-[#eddcb9] hover:text-[#2c1d11] active:scale-95 transition-all cursor-pointer"
                          >
                            {copiedIndex === idx ? (
                              <>
                                <Check className="h-3 w-3" />
                                <span>คัดลอกแล้ว!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>คัดลอก</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="text-xs text-[#f5efe6]/70 leading-relaxed whitespace-pre-line bg-[#161311]/60 p-3 rounded-lg">
                          {cap.caption}
                        </p>

                        {/* Success / Error feedback */}
                        {postSuccess[idx] && (
                          <div className="flex items-center gap-1.5 text-[11px] text-green-400 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {postSuccess[idx].startsWith("scheduled:") ? "✅ เข้าคิวตั้งเวลาสำเร็จแล้ว!" : `✅ โพสต์สำเร็จ! ID: ${postSuccess[idx]}`}
                          </div>
                        )}
                        {postError[idx] && (
                          <div className="flex items-center gap-1.5 text-[11px] text-[#ef7a82]">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {postError[idx]}
                          </div>
                        )}

                        {/* Facebook Action Buttons */}
                        <div className="flex gap-2">
                          <button
                            onClick={() => handlePostNow(cap, idx)}
                            disabled={postingIndex === idx || !!postSuccess[idx]}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#1877F2]/15 border border-[#1877F2]/30 text-[#1877F2] hover:bg-[#1877F2]/25 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                          >
                            {postingIndex === idx ? (
                              <><Loader2 className="h-3.5 w-3.5 animate-spin" /><span>กำลังโพสต์...</span></>
                            ) : (
                              <><Zap className="h-3.5 w-3.5" /><span>⚡ โพสต์ทันที</span></>
                            )}
                          </button>

                          <button
                            onClick={() => setShowSchedulePicker(showSchedulePicker === idx ? null : idx)}
                            disabled={!!postSuccess[idx]}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg bg-[#eddcb9]/8 border border-[#eddcb9]/20 text-[#eddcb9] hover:bg-[#eddcb9]/15 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            <span>📅 ตั้งเวลา</span>
                          </button>
                        </div>

                        {/* Schedule DateTime Picker */}
                        {showSchedulePicker === idx && (
                          <div className="flex gap-2 items-center mt-1">
                            <input
                              type="datetime-local"
                              value={scheduleDateTime}
                              onChange={e => setScheduleDateTime(e.target.value)}
                              min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                              className="flex-1 px-3 py-1.5 text-xs rounded-lg bg-[#161311]/60 border border-[#eddcb9]/20 text-[#f5efe6] focus:outline-none focus:border-[#eddcb9]/40 transition-all"
                            />
                            <button
                              onClick={() => handleSchedule(cap, idx)}
                              disabled={!scheduleDateTime || schedulingIndex === idx}
                              className="flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold rounded-lg bg-[#eddcb9] text-[#2c1d11] hover:opacity-90 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
                            >
                              {schedulingIndex === idx ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              <span>ยืนยัน</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ))}

                    {/* Regenerate Button */}
                    <button
                      onClick={() => handleGenerateAiCaptions(selectedProduct)}
                      disabled={aiLoading}
                      className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-semibold border border-[#eddcb9]/10 text-[#f5efe6]/50 hover:border-[#eddcb9]/25 hover:text-[#eddcb9] transition-all cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Generate ใหม่อีกครั้ง</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Destructive Actions */}
            <div className="border-t border-[#eddcb9]/10 pt-4 flex gap-4">
              <button 
                onClick={() => handleDeleteProduct(selectedProduct.id)}
                disabled={deletingId !== null}
                className="flex items-center justify-center gap-2 flex-1 py-2.5 text-xs font-bold text-[#ef7a82] bg-[#ef7a82]/5 hover:bg-[#ef7a82]/10 border border-[#ef7a82]/20 active:scale-98 transition-all rounded-lg cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                <span>{deletingId ? "กำลังลบ..." : "ลบสินค้าชิ้นนี้"}</span>
              </button>
            </div>

          </div>
        </div>
      )}
    </main>
  );
}
