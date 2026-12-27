import { useEffect, useRef, useState } from 'react';
import type { DiscoveryVideoItem, VisualIllustrationItem } from '../../lib/kham-pha/schema';
import { getDiscoveryMediaOverride } from '../../lib/kham-pha/media-overrides';
import MathContent from '../hoc-toan/MathContent';
import { VideoPosterSvg, VisualSvgArt } from './VisualSvgArt';

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function resolveMediaSource(video: DiscoveryVideoItem): string {
  if (/^https?:\/\//i.test(video.sourceId) || video.sourceId.startsWith('/')) {
    return video.sourceId;
  }
  return `https://media.toan1.com/${video.sourceId.replace(/^\/+/, '')}`;
}

function stripLatexForSpeech(raw: string): string {
  return raw
    .replace(/\$/g, '')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '$1 phần $2')
    .replace(/\\sqrt\{([^}]+)\}/g, 'căn bậc hai của $1')
    .replace(/\\times/g, ' nhân ')
    .replace(/\\cdot/g, ' nhân ')
    .replace(/\\div/g, ' chia ')
    .replace(/\\pm/g, ' cộng trừ ')
    .replace(/\\pi/g, ' pi ')
    .replace(/\\Delta/g, ' đen-ta ')
    .replace(/\\parallel/g, ' song song ')
    .replace(/\\triangle/g, ' tam giác ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}]/g, '')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getChapterIndexForTime(video: DiscoveryVideoItem, sec: number): number {
  let idx = 0;
  for (let i = 0; i < video.chapters.length; i += 1) {
    if (sec >= (video.chapters[i]?.timeSec ?? 0)) {
      idx = i;
    }
  }
  return idx;
}

export function VideoFacadePlayer({
  video: rawVideo,
  relatedVisual,
}: {
  video: DiscoveryVideoItem;
  relatedVisual?: VisualIllustrationItem;
}) {
  const [override, setOverride] = useState<{
    provider: DiscoveryVideoItem['provider'];
    sourceId: string;
    posterUrl: string;
    captionsUrl?: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void getDiscoveryMediaOverride(rawVideo.slug).then((item) => {
      if (!active || !item || item.kind !== 'video') return;
      if (
        item.provider === 'youtube-nocookie' ||
        item.provider === 'r2-mp4' ||
        item.provider === 'cloudflare-stream'
      ) {
        setOverride({
          provider: item.provider,
          sourceId: item.sourceId,
          posterUrl: item.posterUrl,
          ...(item.captionsUrl ? { captionsUrl: item.captionsUrl } : {}),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [rawVideo.slug]);

  const video: DiscoveryVideoItem = override
    ? {
        ...rawVideo,
        provider: override.provider,
        sourceId: override.sourceId,
        posterUrl: override.posterUrl || rawVideo.posterUrl,
        ...(override.captionsUrl ? { captionsUrl: override.captionsUrl } : {}),
      }
    : rawVideo;

  const [started, setStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [startAt, setStartAt] = useState(0);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [storyboardMode, setStoryboardMode] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setTtsSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
  }, []);

  const stopSpeech = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech API errors in restricted browsers.
      }
    }
  };

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  // Advance timer in animated lesson mode without ejecting back to cover on pause
  useEffect(() => {
    if (!started || !storyboardMode || !isPlaying) return undefined;
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        const next = prev + 1;
        if (next >= video.durationSeconds) {
          setIsPlaying(false);
          return video.durationSeconds;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [started, storyboardMode, isPlaying, video.durationSeconds]);

  // Keep active chapter synced with timeline in animated lesson mode
  useEffect(() => {
    if (!storyboardMode) return;
    const synced = getChapterIndexForTime(video, currentSec);
    if (synced !== activeChapterIdx) {
      setActiveChapterIdx(synced);
    }
  }, [storyboardMode, currentSec, video, activeChapterIdx]);

  // Vietnamese TTS narration when enabled in animated lesson mode
  useEffect(() => {
    if (!started || !storyboardMode || !isPlaying || !ttsEnabled || !ttsSupported) {
      stopSpeech();
      return undefined;
    }
    const chapter = video.chapters[activeChapterIdx] ?? video.chapters[0];
    const takeaway =
      video.keyTakeaways[activeChapterIdx % Math.max(1, video.keyTakeaways.length)] ??
      video.summary;
    const text = stripLatexForSpeech(`${chapter?.label ?? ''}. ${takeaway}`);
    stopSpeech();
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'vi-VN';
      utter.rate = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis errors
    }
    return () => stopSpeech();
  }, [started, storyboardMode, isPlaying, ttsEnabled, ttsSupported, activeChapterIdx, video]);

  const startPlayback = (useAnimatedExplainer: boolean, initialSec = 0) => {
    setStoryboardMode(useAnimatedExplainer);
    setStartAt(initialSec);
    setCurrentSec(initialSec);
    setActiveChapterIdx(getChapterIndexForTime(video, initialSec));
    setStarted(true);
    setIsPlaying(true);
  };

  const seek = (seconds: number, idx?: number) => {
    const clamped = Math.max(0, Math.min(video.durationSeconds, seconds));
    const nextIdx = idx ?? getChapterIndexForTime(video, clamped);
    setActiveChapterIdx(nextIdx);
    setStartAt(clamped);
    setCurrentSec(clamped);

    if (!started) {
      setStarted(true);
      setIsPlaying(true);
      return;
    }

    if (video.provider === 'r2-mp4' && videoRef.current && !storyboardMode) {
      videoRef.current.currentTime = clamped;
      void videoRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
    if (video.provider === 'youtube-nocookie' && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [clamped, true] }),
        'https://www.youtube-nocookie.com',
      );
      setIsPlaying(true);
    }
  };

  const togglePlayPause = () => {
    if (currentSec >= video.durationSeconds && !isPlaying) {
      setCurrentSec(0);
      setActiveChapterIdx(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const mediaUrl = resolveMediaSource(video);
  const activeChapter = video.chapters[activeChapterIdx] ?? video.chapters[0];
  const takeawayText =
    video.keyTakeaways[activeChapterIdx % Math.max(1, video.keyTakeaways.length)] ?? video.summary;

  return (
    <div className="panel p-4" data-grade={video.grade}>
      <div className="relative aspect-video bg-slate-950 rounded-lg overflow-hidden">
        {!started ? (
          <div className="relative w-full h-full">
            {video.posterUrl ? (
              <img
                src={video.posterUrl}
                alt={video.title}
                width={1280}
                height={720}
                className="w-full h-full object-cover opacity-55"
              />
            ) : (
              <VideoPosterSvg
                grade={video.grade}
                title={video.title}
                chapterTitle={video.chapterTitle}
                durationSeconds={video.durationSeconds}
                visualItem={relatedVisual}
                compact={false}
              />
            )}

            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white p-5 text-center">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-full bg-accent text-white font-bold shadow-lg cursor-pointer"
                style={{ width: 72, height: 72, fontSize: '1.7rem', border: '3px solid #fff' }}
                onClick={() => startPlayback(false, 0)}
                aria-label={`Phát video ${video.title}`}
              >
                ▶
              </button>
              <div className="text-lg sm:text-2xl font-extrabold max-w-2xl drop-shadow">
                {video.title}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  className="btn btn-accent kp-touch-btn"
                  onClick={() => startPlayback(false, 0)}
                >
                  ▶ Phát bài giảng ({formatTime(video.durationSeconds)})
                </button>
                <button
                  type="button"
                  className="btn btn-outline-light kp-touch-btn"
                  onClick={() => startPlayback(true, 0)}
                >
                  🎞️ Xem bài giảng trực quan
                </button>
              </div>
            </div>
          </div>
        ) : storyboardMode ? (
          <div className="kp-video-stage">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="badge badge--accent">
                🎞️ Bài giảng trực quan · {formatTime(currentSec)} /{' '}
                {formatTime(video.durationSeconds)}
              </span>
              <span className="text-xs sm:text-sm font-semibold text-slate-200">
                Bước {activeChapterIdx + 1}/{video.chapters.length}:{' '}
                {activeChapter?.label ?? video.title}
              </span>
            </div>

            <div className="kp-video-stage__body">
              {relatedVisual && (
                <div className="kp-video-stage__art">
                  <VisualSvgArt item={relatedVisual} className="w-full h-full rounded-xl" />
                </div>
              )}
              <div className="kp-video-stage__card">
                <div className="text-sm font-bold text-amber-300 mb-2">{activeChapter?.label}</div>
                <MathContent
                  content={takeawayText}
                  className="text-base sm:text-lg text-white leading-relaxed"
                />
              </div>
            </div>

            <div className="space-y-2">
              <input
                type="range"
                className="kp-video-timeline w-full"
                min={0}
                max={video.durationSeconds}
                value={currentSec}
                aria-label="Thanh tua bài giảng"
                onChange={(e) => seek(Number(e.target.value))}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="btn btn-accent kp-touch-btn"
                    onClick={togglePlayPause}
                  >
                    {isPlaying ? '⏸ Tạm dừng' : '▶ Tiếp tục'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-light kp-touch-btn"
                    disabled={activeChapterIdx <= 0}
                    onClick={() => {
                      const prev = Math.max(0, activeChapterIdx - 1);
                      seek(video.chapters[prev]?.timeSec ?? 0, prev);
                    }}
                  >
                    ⏮ Bước trước
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-light kp-touch-btn"
                    disabled={activeChapterIdx >= video.chapters.length - 1}
                    onClick={() => {
                      const next = Math.min(video.chapters.length - 1, activeChapterIdx + 1);
                      seek(video.chapters[next]?.timeSec ?? 0, next);
                    }}
                  >
                    ⏭ Bước tiếp
                  </button>
                </div>

                {ttsSupported && (
                  <button
                    type="button"
                    className={
                      ttsEnabled
                        ? 'btn btn-primary kp-touch-btn'
                        : 'btn btn-outline-light kp-touch-btn'
                    }
                    onClick={() => setTtsEnabled((v) => !v)}
                    aria-pressed={ttsEnabled}
                  >
                    {ttsEnabled ? '🔊 Đang đọc giọng Việt' : '🔇 Đọc giọng Việt'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : video.provider === 'r2-mp4' ? (
          <video
            ref={videoRef}
            className="w-full h-full"
            controls
            autoPlay
            playsInline
            preload="none"
            poster={video.posterUrl || undefined}
            onLoadedMetadata={() => {
              if (startAt > 0 && videoRef.current) {
                videoRef.current.currentTime = startAt;
              }
            }}
            onError={() => {
              setStoryboardMode(true);
              setIsPlaying(true);
            }}
          >
            <source src={mediaUrl} type="video/mp4" />
            {video.captionsUrl && (
              <track
                kind="captions"
                src={video.captionsUrl}
                srcLang="vi"
                label="Tiếng Việt"
                default
              />
            )}
          </video>
        ) : video.provider === 'cloudflare-stream' ? (
          <iframe
            ref={iframeRef}
            className="w-full h-full"
            title={video.title}
            src={`https://iframe.videodelivery.net/${encodeURIComponent(video.sourceId)}?autoplay=true`}
            allow="autoplay; encrypted-media"
            allowFullScreen
          />
        ) : (
          <iframe
            ref={iframeRef}
            className="w-full h-full"
            title={video.title}
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.sourceId)}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1&start=${startAt}`}
            allow="autoplay; encrypted-media"
            allowFullScreen
          />
        )}
      </div>

      <div className="flex flex-wrap gap-2 mt-3" aria-label="Mốc thời gian video">
        {video.chapters.map((chapter, idx) => (
          <button
            type="button"
            className={
              idx === activeChapterIdx
                ? 'btn btn-primary kp-touch-btn'
                : 'btn btn-secondary kp-touch-btn'
            }
            key={chapter.timeSec}
            onClick={() => seek(chapter.timeSec, idx)}
          >
            {chapter.label}
          </button>
        ))}
      </div>
    </div>
  );
}
