import { useRef, useState } from 'react';
import type { DiscoveryVideoItem } from '../../lib/kham-pha/schema';

export function VideoFacadePlayer({ video }: { video: DiscoveryVideoItem }) {
  const [playing, setPlaying] = useState(false); const videoRef = useRef<HTMLVideoElement>(null); const iframeRef = useRef<HTMLIFrameElement>(null);
  const seek = (seconds: number) => {
    if (video.provider === 'r2-mp4' && videoRef.current) videoRef.current.currentTime = seconds;
    if (video.provider === 'youtube-nocookie' && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [seconds, true] }), 'https://www.youtube-nocookie.com');
    }
  };
  return <div className="panel p-4"><div className="relative aspect-video bg-black rounded-lg overflow-hidden">
    {video.provider === 'r2-mp4' ? <video ref={videoRef} className="w-full h-full" controls playsInline preload="none" poster={video.posterUrl || undefined}><source src={video.sourceId} />{video.captionsUrl && <track kind="captions" src={video.captionsUrl} srcLang="vi" label="Tiếng Việt" default />}</video> : playing ? <iframe ref={iframeRef} className="w-full h-full" title={video.title} src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.sourceId)}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`} allow="autoplay; encrypted-media" allowFullScreen /> : <button type="button" className="w-full h-full text-white text-xl" onClick={() => setPlaying(true)}>▶️ Xem video · {Math.ceil(video.durationSeconds / 60)} phút</button>}
  </div><div className="flex flex-wrap gap-2 mt-3">{video.chapters.map((chapter) => <button type="button" className="btn btn-outline-light" key={chapter.timeSec} onClick={() => seek(chapter.timeSec)}>{chapter.label}</button>)}</div></div>;
}
