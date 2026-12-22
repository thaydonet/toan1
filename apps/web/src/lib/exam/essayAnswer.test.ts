import { describe, expect, it } from 'vitest';
import {
  ESSAY_IMAGES_MARKER,
  ESSAY_MAX_CHARS,
  maxTextLengthForEssay,
  parseEssayAnswer,
  serializeEssayAnswer,
} from './essayAnswer';

const IMG_1 = 'https://res.cloudinary.com/dzakf1xty/image/upload/v1/word2json/a.png';
const IMG_2 = 'https://res.cloudinary.com/dzakf1xty/image/upload/v2/word2json/b.jpg';

describe('essayAnswer', () => {
  it('handles empty and plain text answers losslessly', () => {
    expect(parseEssayAnswer('')).toEqual({ text: '', images: [] });
    expect(serializeEssayAnswer('', [])).toBe('');

    const plain = 'Ta có phương trình bậc hai.';
    expect(serializeEssayAnswer(plain, [])).toBe(plain);
    expect(parseEssayAnswer(plain)).toEqual({ text: plain, images: [] });
  });

  it('preserves trailing spaces, newlines, angle brackets, and LaTeX when images are attached', () => {
    const text = 'Bước 1: Giả sử $x < 5$ và $y > 0$  \nBước 2:\n';
    const serialized = serializeEssayAnswer(text, [IMG_1, IMG_2]);
    expect(serialized).toContain(`\n${ESSAY_IMAGES_MARKER}<img `);
    expect(serialized).toContain(IMG_1);
    expect(serialized).toContain(IMG_2);

    const parsed = parseEssayAnswer(serialized);
    expect(parsed).toEqual({
      text,
      images: [IMG_1, IMG_2],
    });
  });

  it('round-trips image-only answers with no text', () => {
    const serialized = serializeEssayAnswer('', [IMG_1]);
    expect(serialized.startsWith(ESSAY_IMAGES_MARKER)).toBe(true);
    expect(parseEssayAnswer(serialized)).toEqual({
      text: '',
      images: [IMG_1],
    });
  });

  it('falls back to extracting unmarked http/https <img> tags', () => {
    const raw = `Lời giải:\n<img src='${IMG_1}' alt='bai lam' />\nKết luận.`;
    const parsed = parseEssayAnswer(raw);
    expect(parsed.images).toEqual([IMG_1]);
    expect(parsed.text).toBe('Lời giải:\n\nKết luận.');

    const imageOnlyRaw = `   <img src="${IMG_1}" />  \n`;
    expect(parseEssayAnswer(imageOnlyRaw)).toEqual({
      text: '',
      images: [IMG_1],
    });
  });

  it('ignores non-http image URLs when serializing', () => {
    expect(serializeEssayAnswer('abc', ['data:image/png;base64,AAA', 'javascript:alert(1)'])).toBe(
      'abc',
    );
  });

  it('calculates maxTextLengthForEssay within the server character limit', () => {
    expect(maxTextLengthForEssay([])).toBe(ESSAY_MAX_CHARS);

    const images = [IMG_1, IMG_2];
    const maxLen = maxTextLengthForEssay(images);
    expect(maxLen).toBeGreaterThan(0);
    expect(maxLen).toBeLessThan(ESSAY_MAX_CHARS);

    const exactFit = serializeEssayAnswer('a'.repeat(maxLen), images);
    expect(exactFit.length).toBe(ESSAY_MAX_CHARS);
  });
});
