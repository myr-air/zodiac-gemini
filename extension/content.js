// สคริปต์ที่จะไปรันบนแท็บปัจจุบัน (Shopee / Lazada) เพื่อสกัดดึงข้อมูลสินค้าจากหน้าจอ
function scrapeProductData() {
  const url = window.location.href;
  let title = "";
  let price = "";
  let imageUrl = "";
  let platform = "";

  if (url.includes("shopee.co.th")) {
    platform = "SHOPEE";
  } else if (url.includes("lazada.co.th")) {
    platform = "LAZADA";
  }

  // 1. ลองสกัดจาก JSON-LD (application/ld+json) สำหรับสินค้า ซึ่งสเตเบิลที่สุด
  try {
    const jsonLdScripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of jsonLdScripts) {
      const text = script.textContent.trim();
      if (!text) continue;
      const data = JSON.parse(text);
      const items = Array.isArray(data) ? data : [data];
      for (const item of items) {
        if (item["@type"] === "Product" || item["@type"] === "http://schema.org/Product") {
          if (item.name && !title) title = item.name.trim();
          if (item.image && !imageUrl) {
            imageUrl = Array.isArray(item.image) ? item.image[0] : item.image;
          }
          if (item.offers && (!price || price === "ไม่ระบุราคา" || price === "")) {
            const offers = Array.isArray(item.offers) ? item.offers : [item.offers];
            const p = offers[0].price || offers[0].lowPrice || offers[0].priceSpecification?.price;
            if (p) price = String(p).trim();
          }
        }
      }
    }
  } catch (e) {
    console.error("JSON-LD parse error:", e);
  }

  // 2. ลองสกัดจาก Meta Tags (Open Graph และอื่นๆ)
  if (!title) {
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute("content") ||
                    document.querySelector('meta[name="twitter:title"]')?.getAttribute("content") ||
                    document.querySelector('meta[name="title"]')?.getAttribute("content");
    if (ogTitle) {
      // คลีนชื่อแบรนด์/แพลตฟอร์มท้ายชื่อออก
      title = ogTitle.split("|")[0].split("-")[0].trim();
    }
  }

  if (!imageUrl) {
    imageUrl = document.querySelector('meta[property="og:image"]')?.getAttribute("content") ||
               document.querySelector('meta[name="twitter:image"]')?.getAttribute("content") ||
               document.querySelector('link[rel="image_src"]')?.getAttribute("href");
  }

  if (!price || price === "ไม่ระบุราคา" || price === "") {
    const metaPrice = document.querySelector('meta[property="product:price:amount"]')?.getAttribute("content") ||
                      document.querySelector('meta[property="og:price:amount"]')?.getAttribute("content") ||
                      document.querySelector('meta[name="price"]')?.getAttribute("content") ||
                      document.querySelector('meta[name="twitter:data1"]')?.getAttribute("content");
    if (metaPrice) price = metaPrice.trim();
  }

  // 3. Fallback ไปหา DOM Selectors ดั้งเดิม (กรณีสกัดด้วย Metadata ด้านบนไม่ได้ครบถ้วน)
  if (platform === "SHOPEE") {
    // ชื่อสินค้า Shopee
    if (!title) {
      const titleEl = document.querySelector(".V5SRoM, ._44qnta h1, [data-testid='product-title'], h1");
      title = titleEl ? titleEl.textContent.trim() : document.title.split("|")[0].trim();
    }

    // ราคาสินค้า Shopee
    if (!price || price === "ไม่ระบุราคา" || price === "") {
      const priceEl = document.querySelector(".pqTWDO, .G27M3c, [data-testid='product-price']");
      price = priceEl ? priceEl.textContent.trim() : "ไม่ระบุราคา";
    }

    // รูปภาพ Shopee
    if (!imageUrl) {
      const imgEl = document.querySelector(".A9n2wV img, ._390Z8A img, [class*='product-image'] img");
      imageUrl = imgEl ? imgEl.src : "";
    }
  } else if (platform === "LAZADA") {
    // ชื่อสินค้า Lazada
    if (!title) {
      const titleEl = document.querySelector("h1[class*='pdp-'], .pdp-mod-product-title h1, .pdp-product-title, h1");
      if (titleEl) {
        const clone = titleEl.cloneNode(true);
        const badges = clone.querySelectorAll("img, span[class*='badge']");
        badges.forEach(b => b.remove());
        title = clone.textContent.trim();
      } else {
        title = document.title.split("|")[0].trim();
      }
    }

    // ราคาสินค้า Lazada
    if (!price || price === "ไม่ระบุราคา" || price === "") {
      const priceEl = document.querySelector("[class*='pdp-price'], .pdp-product-price .pdp-price, .pdp-price_color_orange");
      price = priceEl ? priceEl.textContent.trim() : "ไม่ระบุราคา";
    }

    // รูปภาพ Lazada
    if (!imageUrl) {
      const imgEl = document.querySelector("[class*='gallery-preview-panel__image'], .gallery-preview-panel__image, .pdp-mod-common-image, [class*='pdp-common-image'] img");
      imageUrl = imgEl ? imgEl.src : "";
    }
  }

  // ป้องกันค่าวอยด์หรือค่าว่างหากสกัดรูปไม่ได้ (ให้ดึงรูปแรกที่มีขนาดใหญ่พอสมควรบนหน้าเว็บ)
  if (!imageUrl) {
    const images = Array.from(document.querySelectorAll("img"));
    const bestImg = images.find(img => img.src && img.src.startsWith("http") && !img.src.includes("icon") && img.width > 150);
    imageUrl = bestImg ? bestImg.src : "";
  }

  // คลีนอักขระแปลกปลอมในราคาหากได้มาเป็นข้อความ
  if (price && price !== "ไม่ระบุราคา") {
    // เก็บเฉพาะตัวเลข จุดทศนิยม หรือขีดช่วงราคา
    price = price.replace(/[^\d.\-–]/g, "").trim();
  }

  // Fallback สำหรับ title
  if (!title) {
    title = document.title.split("|")[0].trim() || "สินค้าออนไลน์";
  }

  return {
    title,
    price: price || "ไม่ระบุราคา",
    platform: platform || "OTHER",
    originalUrl: url,
    imageUrl
  };
}

// CRITICAL: เรียกใช้งานฟังก์ชันและส่งคืนค่าผลลัพธ์ทันที เพื่อให้ chrome.scripting.executeScript ได้รับข้อมูลกลับมา
scrapeProductData();
