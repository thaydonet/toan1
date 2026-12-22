import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
} from 'react';
import { ClipboardPaste, ImagePlus, LoaderCircle, X, ZoomIn } from 'lucide-react';
import {
  ESSAY_MAX_CHARS,
  ESSAY_MAX_IMAGES,
  maxTextLengthForEssay,
  parseEssayAnswer,
  serializeEssayAnswer,
} from '../../lib/exam/essayAnswer';
import { uploadEssayImageToCloudinary } from '../../lib/exam/essayImageUpload';

interface PendingUpload {
  id: string;
  previewUrl: string;
  name: string;
}

interface EssayAnswerInputProps {
  questionId: string;
  answer: string;
  locked: boolean;
  onUpdateAnswer: (questionId: string, updater: (prev: string) => string) => void;
  onUploadCountChange?: (delta: number) => void;
  onFilePickerActive?: () => void;
}

function extensionFromMime(mime: string): string {
  const lower = mime.toLowerCase();
  if (lower.includes('jpeg') || lower.includes('jpg')) return 'jpg';
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('gif')) return 'gif';
  if (lower.includes('bmp')) return 'bmp';
  return 'png';
}

export default function EssayAnswerInput({
  questionId,
  answer,
  locked,
  onUpdateAnswer,
  onUploadCountChange,
  onFilePickerActive,
}: EssayAnswerInputProps) {
  const parsed = useMemo(() => parseEssayAnswer(answer), [answer]);
  const { text, images } = parsed;
  const maxTextLen = useMemo(() => maxTextLengthForEssay(images), [images]);

  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [clipboardHint, setClipboardHint] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lightboxRef = useRef<HTMLDialogElement>(null);
  const pendingUrlsRef = useRef<Set<string>>(new Set());
  const imagesCountRef = useRef(images.length);
  const pendingCountRef = useRef(0);
  const mountedRef = useRef(true);
  const uploadCountCbRef = useRef(onUploadCountChange);

  useEffect(() => {
    imagesCountRef.current = images.length;
  }, [images.length]);

  useEffect(() => {
    uploadCountCbRef.current = onUploadCountChange;
  }, [onUploadCountChange]);

  useEffect(() => {
    mountedRef.current = true;
    const urls = pendingUrlsRef.current;
    return () => {
      mountedRef.current = false;
      for (const url of urls) {
        URL.revokeObjectURL(url);
      }
      urls.clear();
      if (pendingCountRef.current > 0) {
        uploadCountCbRef.current?.(-pendingCountRef.current);
        pendingCountRef.current = 0;
      }
    };
  }, []);

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;
    if (lightboxUrl) {
      if (!dialog.open) {
        try {
          dialog.showModal();
        } catch {
          /* ignore */
        }
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [lightboxUrl]);

  const handleImageFiles = async (rawFiles: File[]) => {
    if (locked || rawFiles.length === 0) return;
    const imageFiles = rawFiles.filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|heic)$/i.test(f.name),
    );
    if (imageFiles.length === 0) {
      setUploadError('Vui lòng chọn hoặc dán tệp hình ảnh hợp lệ.');
      return;
    }

    const available = ESSAY_MAX_IMAGES - (imagesCountRef.current + pendingCountRef.current);
    if (available <= 0) {
      setUploadError(`Tối đa ${ESSAY_MAX_IMAGES} ảnh cho mỗi câu tự luận.`);
      return;
    }

    const accepted = imageFiles.slice(0, available);
    if (imageFiles.length > available) {
      setUploadError(
        `Chỉ thêm được ${available} ảnh nữa (tối đa ${ESSAY_MAX_IMAGES} ảnh mỗi câu).`,
      );
    } else {
      setUploadError('');
    }
    setClipboardHint('');

    await Promise.all(
      accepted.map(async (file, idx) => {
        const uploadId = `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 8)}`;
        const previewUrl = URL.createObjectURL(file);
        pendingUrlsRef.current.add(previewUrl);
        pendingCountRef.current += 1;
        uploadCountCbRef.current?.(1);

        if (mountedRef.current) {
          setPendingUploads((prev) => [
            ...prev,
            { id: uploadId, previewUrl, name: file.name || `Ảnh ${idx + 1}` },
          ]);
        }

        try {
          const filename = file.name || `essay-${uploadId}.${extensionFromMime(file.type)}`;
          const secureUrl = await uploadEssayImageToCloudinary(file, filename);

          let exceededLimit = false;
          onUpdateAnswer(questionId, (latestRaw) => {
            const latest = parseEssayAnswer(latestRaw);
            if (latest.images.length >= ESSAY_MAX_IMAGES) {
              exceededLimit = true;
              return latestRaw;
            }
            const nextImages = [...latest.images, secureUrl];
            const nextMaxText = maxTextLengthForEssay(nextImages);
            const nextText =
              latest.text.length > nextMaxText ? latest.text.slice(0, nextMaxText) : latest.text;
            const serialized = serializeEssayAnswer(nextText, nextImages);
            if (serialized.length > ESSAY_MAX_CHARS) {
              exceededLimit = true;
              return latestRaw;
            }
            return serialized;
          });

          if (exceededLimit && mountedRef.current) {
            setUploadError(
              `Không thể thêm ảnh vì đã đạt giới hạn ${ESSAY_MAX_IMAGES} ảnh hoặc ${ESSAY_MAX_CHARS.toLocaleString('vi-VN')} ký tự.`,
            );
          }
        } catch (err) {
          if (mountedRef.current) {
            setUploadError(
              err instanceof Error ? err.message : 'Không tải ảnh lên Cloudinary được.',
            );
          }
        } finally {
          pendingUrlsRef.current.delete(previewUrl);
          URL.revokeObjectURL(previewUrl);
          if (pendingCountRef.current > 0) {
            pendingCountRef.current -= 1;
            uploadCountCbRef.current?.(-1);
          }
          if (mountedRef.current) {
            setPendingUploads((prev) => prev.filter((item) => item.id !== uploadId));
          }
        }
      }),
    );
  };

  const handlePaste = (e: ClipboardEvent<HTMLElement>) => {
    if (locked) return;
    const files: File[] = [];
    const seen = new Set<string>();
    const items = e.clipboardData?.items;
    if (items) {
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            const key = `${file.name}:${file.size}:${file.type}`;
            if (!seen.has(key)) {
              seen.add(key);
              files.push(file);
            }
          }
        }
      }
    }
    if (files.length === 0 && e.clipboardData?.files) {
      for (const file of Array.from(e.clipboardData.files)) {
        if (file.type.startsWith('image/')) {
          files.push(file);
        }
      }
    }

    if (files.length > 0) {
      e.preventDefault();
      setClipboardHint('');
      void handleImageFiles(files);
    }
  };

  const handleClipboardButton = async () => {
    if (locked) return;
    setUploadError('');
    try {
      if (navigator.clipboard && typeof navigator.clipboard.read === 'function') {
        const clipItems = await navigator.clipboard.read();
        const files: File[] = [];
        for (const clipItem of clipItems) {
          const imageType = clipItem.types.find((t) => t.startsWith('image/'));
          if (!imageType) continue;
          const blob = await clipItem.getType(imageType);
          files.push(
            new File([blob], `pasted-${Date.now()}.${extensionFromMime(imageType)}`, {
              type: imageType,
            }),
          );
        }
        if (files.length > 0) {
          setClipboardHint('');
          void handleImageFiles(files);
          return;
        }
      }
    } catch {
      /* fallback to keyboard shortcut hint */
    }
    textareaRef.current?.focus();
    setClipboardHint(
      'Hãy nhấn Ctrl+V (hoặc Cmd+V) để dán ảnh vừa chụp/sao chép vào ô bài làm.',
    );
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length > 0) {
      void handleImageFiles(files);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (locked) return;
    if (Array.from(e.dataTransfer.types).includes('Files')) {
      e.preventDefault();
      setDragActive(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setDragActive(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    if (locked) return;
    e.preventDefault();
    setDragActive(false);
    const files = Array.from(e.dataTransfer.files ?? []);
    if (files.length > 0) {
      void handleImageFiles(files);
    }
  };

  const handleRemoveImage = (index: number) => {
    if (locked) return;
    setUploadError('');
    onUpdateAnswer(questionId, (latestRaw) => {
      const latest = parseEssayAnswer(latestRaw);
      const nextImages = latest.images.filter((_, i) => i !== index);
      return serializeEssayAnswer(latest.text, nextImages);
    });
  };

  return (
    <div
      className={`exam-essay-box${dragActive ? ' is-drag-over' : ''}`}
      onPaste={handlePaste}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <label className="exam-written-answer" htmlFor={`essay-input-${questionId}`}>
        Bài làm tự luận của bạn
      </label>
      <textarea
        ref={textareaRef}
        id={`essay-input-${questionId}`}
        value={text}
        onChange={(e) => {
          const nextValue = e.target.value;
          onUpdateAnswer(questionId, (latestRaw) => {
            const latest = parseEssayAnswer(latestRaw);
            const capped = nextValue.slice(0, maxTextLengthForEssay(latest.images));
            return serializeEssayAnswer(capped, latest.images);
          });
        }}
        disabled={locked}
        maxLength={maxTextLen}
        placeholder="Trình bày lời giải tại đây hoặc dán ảnh bài làm (Ctrl+V)…"
      />

      {!locked && (
        <div className="exam-essay-toolbar">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="exam-essay-btn"
            disabled={images.length + pendingUploads.length >= ESSAY_MAX_IMAGES}
            onClick={() => {
              onFilePickerActive?.();
              fileInputRef.current?.click();
            }}
          >
            <ImagePlus size={15} />
            <span>Chọn / Chụp ảnh</span>
          </button>
          <button
            type="button"
            className="exam-essay-btn"
            disabled={images.length + pendingUploads.length >= ESSAY_MAX_IMAGES}
            onClick={() => void handleClipboardButton()}
          >
            <ClipboardPaste size={15} />
            <span>Dán ảnh (Ctrl+V)</span>
          </button>
          <span className="exam-essay-toolbar-hint">
            Hỗ trợ Ctrl+V dán ảnh, kéo thả hoặc chụp ảnh bài làm (lưu Cloudinary)
          </span>
        </div>
      )}

      {uploadError && (
        <div className="exam-essay-alert is-error" role="alert">
          <span>{uploadError}</span>
          <button
            type="button"
            aria-label="Đóng thông báo lỗi"
            onClick={() => setUploadError('')}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {clipboardHint && !uploadError && (
        <div className="exam-essay-alert is-info" role="status">
          <span>{clipboardHint}</span>
          <button
            type="button"
            aria-label="Đóng gợi ý"
            onClick={() => setClipboardHint('')}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {(images.length > 0 || pendingUploads.length > 0) && (
        <div className="exam-essay-images">
          {images.map((url, idx) => (
            <div key={`${url}-${idx}`} className="exam-essay-image-card">
              <button
                type="button"
                className="exam-essay-image-thumb"
                onClick={() => setLightboxUrl(url)}
                aria-label={`Phóng to ảnh ${idx + 1}`}
              >
                <img src={url} alt={`Ảnh bài làm ${idx + 1}`} loading="lazy" />
                <span className="exam-essay-image-zoom" aria-hidden="true">
                  <ZoomIn size={15} />
                </span>
              </button>
              <span className="exam-essay-image-caption">Ảnh {idx + 1}</span>
              {!locked && (
                <button
                  type="button"
                  className="exam-essay-image-remove"
                  onClick={() => handleRemoveImage(idx)}
                  aria-label={`Xóa ảnh ${idx + 1}`}
                  title={`Xóa ảnh ${idx + 1}`}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}

          {pendingUploads.map((item) => (
            <div key={item.id} className="exam-essay-image-card is-pending">
              <div className="exam-essay-image-pending">
                <img src={item.previewUrl} alt={`Đang tải ${item.name}`} />
                <div className="exam-essay-image-overlay">
                  <LoaderCircle className="exam-spin" size={18} />
                  <span>Đang tải lên…</span>
                </div>
              </div>
              <span className="exam-essay-image-caption">Đang lưu Cloudinary…</span>
            </div>
          ))}
        </div>
      )}

      <span className="exam-answer-hint">
        <span>Trình bày rõ các bước và kết luận (hoặc đính kèm ảnh bài làm).</span>
        <span>
          {images.length}/{ESSAY_MAX_IMAGES} ảnh · {answer.length.toLocaleString('vi-VN')} /{' '}
          {ESSAY_MAX_CHARS.toLocaleString('vi-VN')}
        </span>
      </span>

      <dialog
        ref={lightboxRef}
        className="exam-essay-lightbox"
        aria-label="Xem ảnh bài làm phóng to"
        onCancel={(e) => {
          e.preventDefault();
          setLightboxUrl(null);
        }}
        onClick={(e) => {
          if (e.target === lightboxRef.current) setLightboxUrl(null);
        }}
      >
        {lightboxUrl && (
          <div className="exam-essay-lightbox-inner">
            <img src={lightboxUrl} alt="Ảnh bài làm phóng to" />
            <button
              type="button"
              className="exam-button secondary"
              onClick={() => setLightboxUrl(null)}
            >
              <X size={16} /> Đóng
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
