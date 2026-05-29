document.addEventListener("DOMContentLoaded", async () => {
  const platformBadge = document.getElementById("platform-badge");
  const productTitle = document.getElementById("product-title");
  const grabBtn = document.getElementById("grab-btn");
  const statusText = document.getElementById("status-text");

  let activeTab = null;
  let scrapedData = null;

  // ดึงข้อมูลแท็บที่เปิดอยู่ ณ ปัจจุบัน
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    activeTab = tabs[0];
  } catch (err) {
    showStatus("เกิดข้อผิดพลาดในการเข้าถึงบราวเซอร์แท็บ", "error");
    return;
  }

  if (!activeTab || !activeTab.url) {
    showStatus("ไม่พบแท็บที่กำลังเปิดอยู่", "error");
    return;
  }

  const url = activeTab.url;
  const isShopee = url.includes("shopee.co.th");
  const isLazada = url.includes("lazada.co.th");

  if (isShopee || isLazada) {
    const currentPlatform = isShopee ? "SHOPEE" : "LAZADA";
    platformBadge.textContent = currentPlatform;
    platformBadge.style.backgroundColor = isShopee ? "#ee4d2d" : "#0f156d"; // สีแบรนด์ส้มส้มกับน้ำเงิน
    platformBadge.style.color = "#ffffff";
    
    statusText.textContent = "กำลังวิเคราะห์โครงสร้างข้อมูลสินค้า...";
    statusText.className = "status-msg loading";

    // รันสคริปต์สกัดข้อมูล (Inject Content Script) ไปที่หน้าสินค้าจริง
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: activeTab.id },
        files: ["content.js"]
      });

      if (results && results[0] && results[0].result) {
        scrapedData = results[0].result;
        productTitle.textContent = scrapedData.title || "ไม่สามารถสกัดชื่อสินค้าได้";
        grabBtn.disabled = false;
        statusText.style.display = "none";
      } else {
        showStatus("สกัดข้อมูลจากหน้าร้านค้าไม่สำเร็จ (ผลลัพธ์เป็นค่าว่าง)", "error");
      }
    } catch (err) {
      showStatus(`ไม่สามารถดึงข้อมูลได้: ${err.message || err}`, "error");
    }
  } else {
    platformBadge.textContent = "UNSUPPORTED";
    platformBadge.style.backgroundColor = "#3e3a36";
    productTitle.textContent = "กรุณาเปิดหน้าสินค้า Shopee หรือ Lazada เพื่อดึงข้อมูล";
    grabBtn.disabled = true;
  }

  // เมื่อผู้ใช้กดปุ่ม "ส่งข้อมูลไปที่ Hub"
  grabBtn.addEventListener("click", async () => {
    if (!scrapedData) return;

    grabBtn.disabled = true;
    showStatus("กำลังส่งข้อมูลสินค้าไปที่ Hub...", "loading");

    try {
      const response = await fetch("http://localhost:3001/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(scrapedData)
      });

      if (response.ok) {
        const resJson = await response.json();
        showStatus("สำเร็จ! ข้อมูลถูกนำเข้าสู่ระบบ CraftyPost แล้ว ✅", "success");
      } else {
        const errorText = await response.text();
        showStatus(`ล้มเหลว: เซิร์ฟเวอร์ไม่ตอบรับ (${response.status})`, "error");
        grabBtn.disabled = false;
      }
    } catch (err) {
      showStatus("เชื่อมต่อกับ CraftyPost Hub ไม่สำเร็จ (รัน npm run dev หรือยัง?) ❌", "error");
      grabBtn.disabled = false;
    }
  });

  function showStatus(text, type) {
    statusText.textContent = text;
    statusText.className = `status-msg ${type}`;
    statusText.style.display = "block";
  }
});
