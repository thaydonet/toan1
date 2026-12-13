import { useEffect, useRef, useState } from 'react';
import type { DiscoveryVideoItem } from '../../lib/kham-pha/schema';
import MathContent from '../hoc-toan/MathContent';

function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function resolveMediaSource(video: DiscoveryVideoItem): string {
  if (/^https?:\/\//i.test(video.sourceId) || video.sourceId.startsWith('/')) {
    return video.sourceId;
  }
  return `https://media.toan1.com/${video.sourceId.replace(/^\/+/, '')}`;
}

export function VideoFacadePlayer({ video }: { video: DiscoveryVideoItem }) {
  const [playing, setPlaying] = useState(false);
  const [startAt, setStartAt] = useState(0);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [storyboardMode, setStoryboardMode] = useState(false);
  const [currentSec, setCurrentSec] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!storyboardMode || !playing) return undefined;
    const timer = window.setInterval(() => {
      setCurrentSec((prev) => {
        if (prev + 1 >= video.durationSeconds) {
          setPlaying(false);
          return video.durationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [storyboardMode, playing, video.durationSeconds]);

  const seek = (seconds: number, idx: number) => {
    setActiveChapterIdx(idx);
    setStartAt(seconds);
    setCurrentSec(seconds);

    if (!playing) {
      setPlaying(true);
      return;
    }

    if (video.provider === 'r2-mp4' && videoRef.current && !storyboardMode) {
      videoRef.current.currentTime = seconds;
      void videoRef.current.play().catch(() => {});
    }
    if (video.provider === 'youtube-nocookie' && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(
        JSON.stringify({ event: 'command', func: 'seekTo', args: [seconds, true] }),
        'https://www.youtube-nocookie.com',
      );
    }
  };

  const mediaUrl = resolveMediaSource(video);
  const activeChapter = video.chapters[activeChapterIdx] ?? video.chapters[0];
  const takeawayText =
    video.keyTakeaways[activeChapterIdx % Math.max(1, video.keyTakeaways.length)] ?? video.summary;

  return (
    <div className="panel p-4" data-grade={video.grade}>
      <div className="relative aspect-video bg-slate-950 rounded-lg overflow-hidden">
        {!playing ? (
          <button
            type="button"
            className="w-full h-full flex flex-col items-center justify-center gap-3 text-white p-6 text-center"
            style={{
              background:
                'radial-gradient(circle at 25% 25%, rgba(59,130,246,0.35), rgba(15,23,42,0.96))',
            }}
            onClick={() => setPlaying(true)}
            aria-label={`Phát video ${video.title}`}
          >
            {video.posterUrl && (
              <img
                src={video.posterUrl}
                alt={video.title}
                width={1280}
                height={720}
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
            )}
            <span
              className="relative z-10 inline-flex items-center justify-center rounded-full bg-accent text-white font-bold shadow-lg"
              style={{ width: 68, height: 68, fontSize: '1.6rem' }}
            >
              ▶
            </span>
            <span className="relative z-10 text-lg sm:text-xl font-bold max-w-xl">
              {video.title}
            </span>
            <span className="relative z-10 badge badge--accent">
              🎬 Lớp {video.grade} · Thời lượng {formatTime(video.durationSeconds)} · Bấm để phát
            </span>
          </button>
        ) : storyboardMode ? (
          <div className="w-full h-full flex flex-col justify-between p-5 text-white bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="badge badge--accent">
                🎬 Bài giảng trực quan · {formatTime(currentSec)} / {formatTime(video.durationSeconds)}
              </span>
              <span className="text-xs text-slate-300">
                {activeChapter?.label ?? video.title}
              </span>
            </div>
            <div className="my-auto rounded-xl bg-slate-800/80 border border-slate-700 p-5 text-center space-y-2">
              <div className="text-sm font-semibold text-amber-300">
                {activeChapter?.label}
              </div>
              <MathContent content={takeawayText} className="text-base sm:text-lg text-white" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                className="btn btn-accent kp-touch-btn"
                onClick={() => setPlaying((p) => !p)}
              >
                {playing ? '⏸ Tạm dừng' : '▶ Tiếp tục'}
              </button>
              <span className="text-xs text-slate-300">
                Chọn mốc thời gian bên dưới hoặc làm Quiz nhận ⭐ sao!
              </span>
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
            onError={() => setStoryboardMode(true)}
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
              idx === activeChapterIdx ? 'btn btn-primary kp-touch-btn' : 'btn btn-outline-light kp-touch-btn'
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
