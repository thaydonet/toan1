import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLOUDINARY_FOLDER,
  CLOUDINARY_PRESET,
  CLOUDINARY_URL,
} from '../exam/cloudinaryConfig';
import { clearEssayImageUploadCache } from '../exam/essayImageUpload';
import { uploadCommunityImageToCloudinary } from './api';

describe('uploadCommunityImageToCloudinary', () => {
  beforeEach(() => {
    clearEssayImageUploadCache();
  });

  it('uploads community image to Cloudinary with the shared preset and folder', async () => {
    const expectedUrl =
      'https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/bai-toan-1.png';
    const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ secure_url: expectedUrl }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const file = new File([new Uint8Array([1, 2, 3, 4])], 'bai-toan-1.png', {
      type: 'image/png',
    });
    const url = await uploadCommunityImageToCloudinary(file, mockFetch);

    expect(url).toBe(expectedUrl);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [calledUrl, init] = mockFetch.mock.calls[0]!;
    expect(calledUrl).toBe(CLOUDINARY_URL);
    expect(init?.method).toBe('POST');
    const fd = init?.body as FormData;
    expect(fd.get('upload_preset')).toBe(CLOUDINARY_PRESET);
    expect(fd.get('folder')).toBe(CLOUDINARY_FOLDER);
    expect(fd.get('file')).toBeTruthy();
  });
});
