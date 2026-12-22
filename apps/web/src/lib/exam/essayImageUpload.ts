import { CLOUDINARY_FOLDER, CLOUDINARY_PRESET, CLOUDINARY_URL } from './cloudinaryConfig';

export const ESSAY_MAX_IMAGE_MB = 10;
export const ESSAY_MAX_IMAGE_DIMENSION = 2000;
export const ESSAY_COMPRESS_THRESHOLD_BYTES = 2 * 1024 * 1024;

const UPLOAD_TIMEOUT_MS = 30_000;
const RETRY_DELAY_MS = 1_200;
const CACHE_MAX = 200;
const ALLOWED_EXT_RE = /\.(png|jpe?g|webp|gif|bmp|heic)$/i;

const uploadCache = new Map<string, string>();

export function clearEssayImageUploadCache(): void {
  uploadCache.clear();
}

function isImageBlob(file: Blob, filename: string): boolean {
  if (file.type) {
    return file.type.startsWith('image/');
  }
  return ALLOWED_EXT_RE.test(filename);
}

async function hashBlob(blob: Blob): Promise<string | null> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return null;
    const buf = await blob.arrayBuffer();
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

function rememberCachedUrl(hash: string, url: string): void {
  if (uploadCache.size >= CACHE_MAX) {
    const firstKey = uploadCache.keys().next().value;
    if (firstKey !== undefined) uploadCache.delete(firstKey);
  }
  uploadCache.set(hash, url);
}

async function optimizeEssayImage(
  file: Blob,
  filename: string,
): Promise<{ blob: Blob; filename: string }> {
  const mime = (file.type || '').toLowerCase();
  if (mime === 'image/gif' || mime === 'image/svg+xml') {
    return { blob: file, filename };
  }
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    return { blob: file, filename };
  }

  let bmp: ImageBitmap | null = null;
  try {
    bmp = await createImageBitmap(file);
    const maxSide = Math.max(bmp.width, bmp.height);
    const shouldResize = maxSide > ESSAY_MAX_IMAGE_DIMENSION;
    const shouldCompress = file.size > ESSAY_COMPRESS_THRESHOLD_BYTES;

    if (!shouldResize && !shouldCompress) {
      return { blob: file, filename };
    }

    const scale = shouldResize ? ESSAY_MAX_IMAGE_DIMENSION / maxSide : 1;
    const targetWidth = Math.max(1, Math.round(bmp.width * scale));
    const targetHeight = Math.max(1, Math.round(bmp.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { blob: file, filename };

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(bmp, 0, 0, targetWidth, targetHeight);

    const encoded = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.88);
    });
    if (!encoded) return { blob: file, filename };

    const nextFilename = filename.replace(/\.[^.]+$/, '') + '.jpg';
    return { blob: encoded, filename: nextFilename };
  } catch {
    return { blob: file, filename };
  } finally {
    bmp?.close();
  }
}

async function postToCloudinary(
  blob: Blob,
  filename: string,
  fetchImpl: typeof fetch,
  attempt = 1,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);
  try {
    const fd = new FormData();
    fd.append('file', blob, filename);
    fd.append('upload_preset', CLOUDINARY_PRESET);
    fd.append('folder', CLOUDINARY_FOLDER);

    const res = await fetchImpl(CLOUDINARY_URL, {
      method: 'POST',
      body: fd,
      signal: controller.signal,
    });

    if (!res.ok) {
      if (res.status >= 500 && attempt < 2) {
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
        return postToCloudinary(blob, filename, fetchImpl, attempt + 1);
      }
      throw new Error(`Không tải ảnh lên Cloudinary được (mã lỗi ${res.status}).`);
    }

    const data = (await res.json()) as { secure_url?: string };
    const secureUrl = typeof data.secure_url === 'string' ? data.secure_url.trim() : '';
    if (!/^https:\/\//i.test(secureUrl)) {
      throw new Error('Cloudinary không trả về đường dẫn ảnh hợp lệ.');
    }
    return secureUrl;
  } catch (err) {
    if (attempt < 2) {
      const isHttpClientError =
        err instanceof Error && /mã lỗi 4\d\d|không trả về đường dẫn/.test(err.message);
      if (!isHttpClientError) {
        await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
        return postToCloudinary(blob, filename, fetchImpl, attempt + 1);
      }
    }
    if (err instanceof Error && /Cloudinary/.test(err.message)) {
      throw err;
    }
    throw new Error('Không thể kết nối Cloudinary để tải ảnh. Vui lòng thử dán lại ảnh.', {
      cause: err,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function uploadEssayImageToCloudinary(
  file: Blob,
  filename = 'essay-image.png',
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (!isImageBlob(file, filename)) {
    throw new Error('Chỉ hỗ trợ tệp hình ảnh (PNG, JPG, WEBP, GIF, BMP, HEIC).');
  }
  if (file.size === 0) {
    throw new Error('Tệp hình ảnh bị rỗng.');
  }
  const maxBytes = ESSAY_MAX_IMAGE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      `Ảnh quá lớn (${(file.size / (1024 * 1024)).toFixed(1)} MB). Giới hạn tối đa ${ESSAY_MAX_IMAGE_MB} MB.`,
    );
  }

  const optimized = await optimizeEssayImage(file, filename);
  const hash = await hashBlob(optimized.blob);
  if (hash) {
    const cached = uploadCache.get(hash);
    if (cached) return cached;
  }

  const url = await postToCloudinary(optimized.blob, optimized.filename, fetchImpl);
  if (hash) {
    rememberCachedUrl(hash, url);
  }
  return url;
}
