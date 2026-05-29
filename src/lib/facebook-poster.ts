/**
 * Facebook Graph API poster utility
 * Posts an image (by URL) + caption to a Facebook Page.
 */

const FB_API_VERSION = "v20.0";
const FB_PAGE_ID = process.env.FB_PAGE_ID;
const FB_PAGE_ACCESS_TOKEN = process.env.FB_PAGE_ACCESS_TOKEN;

export interface FbPostResult {
  success: boolean;
  fbPostId?: string;
  error?: string;
}

/**
 * Posts a photo to the configured Facebook Page.
 * @param imageUrl  Publicly accessible image URL (Meta will download it)
 * @param caption   Full caption text including affiliate link
 */
export async function postPhotoToFacebook(
  imageUrl: string,
  caption: string
): Promise<FbPostResult> {
  if (!FB_PAGE_ID || !FB_PAGE_ACCESS_TOKEN) {
    return {
      success: false,
      error: "FB_PAGE_ID หรือ FB_PAGE_ACCESS_TOKEN ยังไม่ได้ตั้งค่าใน .env.local",
    };
  }

  const endpoint = `https://graph.facebook.com/${FB_API_VERSION}/${FB_PAGE_ID}/photos`;

  const body = new URLSearchParams({
    url: imageUrl,
    caption,
    access_token: FB_PAGE_ACCESS_TOKEN,
  });

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      body,
    });

    const data = (await res.json()) as {
      id?: string;
      post_id?: string;
      error?: { message: string; type: string; code: number };
    };

    if (!res.ok || data.error) {
      const msg = data.error?.message ?? `HTTP ${res.status}`;
      return { success: false, error: msg };
    }

    // Facebook returns either `post_id` or `id` depending on endpoint version
    const fbPostId = data.post_id ?? data.id ?? "unknown";
    return { success: true, fbPostId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}
