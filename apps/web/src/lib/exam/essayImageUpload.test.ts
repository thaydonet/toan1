import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CLOUDINARY_FOLDER, CLOUDINARY_PRESET, CLOUDINARY_URL } from './cloudinaryConfig';
import {
  clearEssayImageUploadCache,
  ESSAY_MAX_IMAGE_MB,
  uploadEssayImageToCloudinary,
} from './essayImageUpload';

describe('uploadEssayImageToCloudinary', () => {
  beforeEach(() => {
    clearEssayImageUploadCache();
  });

  it('uploads image via FormData with existing Cloudinary config and caches duplicate blobs', async () => {
    const expectedUrl = 'https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/test.png';
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ secure_url: expectedUrl }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/png' });
    const url1 = await uploadEssayImageToCloudinary(blob, 'bai-lam.png', mockFetch);
    const url2 = await uploadEssayImageToCloudinary(blob, 'bai-lam.png', mockFetch);

    expect(url1).toBe(expectedUrl);
    expect(url2).toBe(expectedUrl);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [calledUrl, init] = mockFetch.mock.calls[0]!;
    expect(calledUrl).toBe(CLOUDINARY_URL);
    expect(init?.method).toBe('POST');
    const fd = init?.body as FormData;
    expect(fd).toBeInstanceOf(FormData);
    expect(fd.get('upload_preset')).toBe(CLOUDINARY_PRESET);
    expect(fd.get('folder')).toBe(CLOUDINARY_FOLDER);
    expect(fd.get('file')).toBeTruthy();
  });

  it('retries once on transient failure and succeeds on second attempt', async () => {
    const expectedUrl = 'https://res.cloudinary.com/dzakf1xty/image/upload/v2/word2json/retry.png';
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error('network error'))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ secure_url: expectedUrl }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      );

    const blob = new Blob([new Uint8Array([9, 8, 7])], { type: 'image/png' });
    const url = await uploadEssayImageToCloudinary(blob, 'retry.png', mockFetch);

    expect(url).toBe(expectedUrl);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('rejects non-image files and oversized images without calling fetch', async () => {
    const mockFetch = vi.fn<typeof fetch>();

    const textFile = new Blob(['hello'], { type: 'text/plain' });
    await expect(uploadEssayImageToCloudinary(textFile, 'notes.txt', mockFetch)).rejects.toThrow(
      /hình ảnh/i,
    );

    const oversized = new Blob([new Uint8Array((ESSAY_MAX_IMAGE_MB + 1) * 1024 * 1024)], {
      type: 'image/png',
    });
    await expect(uploadEssayImageToCloudinary(oversized, 'huge.png', mockFetch)).rejects.toThrow(
      /quá lớn/i,
    );

    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('throws a Vietnamese error instead of falling back to base64 when upload fails', async () => {
    const mockFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('Server Error', { status: 500 }));

    const blob = new Blob([new Uint8Array([5, 6, 7])], { type: 'image/png' });
    await expect(uploadEssayImageToCloudinary(blob, 'fail.png', mockFetch)).rejects.toThrow(
      /Cloudinary/i,
    );
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});
