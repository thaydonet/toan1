import { useMemo, useState } from 'react';
import type { GradeDiscoveryCatalog } from '../../lib/kham-pha/schema';
import { getGradeGameRoutes } from '../../lib/kham-pha/grade-games';

type Filter = 'all' | 'visual' | 'video' | 'lab' | 'game';
const labels: Record<Filter, string> = { all: 'Tất cả', visual: '🖼️ Hình', video: '🎬 Video', lab: '🧪 Lab', game: '🎮 Game' };
const labHrefs: Record<string, string> = {
  'geometry-studio': '/kham-pha/ve-hinh-hoc-2d/',
  'probability-lab': '/kham-pha/phong-thi-nghiem-xac-suat/',
  'graph-studio': '/kham-pha/ve-do-thi-ham-so/',
  'function-explorer': '/kham-pha/kham-pha-ham-so/',
  'vector-playground': '/kham-pha/kham-pha-vector-2d/',
  'tangent-derivative': '/kham-pha/tiep-tuyen-va-dao-ham/',
};

export function GradeDiscoveryHub({ catalog }: { catalog: GradeDiscoveryCatalog }) {
  const [filter, setFilter] = useState<Filter>('all');
  const items = useMemo(() => [
    ...catalog.visuals.map((item) => ({ id: item.id, type: 'visual' as const, title: item.title, summary: item.summary, href: `/kham-pha/hinh-minh-hoa/${item.slug}/` })),
    ...catalog.videos.map((item) => ({ id: item.id, type: 'video' as const, title: item.title, summary: item.summary, href: `/kham-pha/video/${item.slug}/` })),
    ...catalog.labIds.map((id) => ({ id, type: 'lab' as const, title: `Phòng thí nghiệm ${id.replaceAll('-', ' ')}`, summary: 'Thao tác trực tiếp để nhìn thấy ý tưởng Toán học.', href: labHrefs[id] ?? '/kham-pha/' })),
    ...catalog.games.map((item) => ({ id: item.id, type: 'game' as const, title: item.title, summary: item.summary, href: item.href })),
    ...getGradeGameRoutes(catalog.grade).filter((game) => !catalog.games.some((item) => item.href === game.href)).map((game) => ({ id: `route-${game.grade}-${game.kind}`, type: 'game' as const, title: game.title, summary: 'Chơi ngay theo nội dung Toán của lớp.', href: game.href })),
  ].filter((item) => filter === 'all' || item.type === filter), [catalog, filter]);

  return <div className="container" data-grade={catalog.grade}>
    <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Lọc định dạng khám phá">
      {(Object.keys(labels) as Filter[]).map((value) => <button type="button" className={filter === value ? 'btn btn-accent' : 'btn btn-outline-light'} onClick={() => setFilter(value)} aria-selected={filter === value} role="tab" key={value}>{labels[value]}</button>)}
    </div>
    <div className="discoveries-grid">
      {items.map((item) => <a className="discovery-card" href={item.href} key={`${item.type}:${item.id}`}>
        <div><span className="badge badge--success">{labels[item.type]}</span><h3 className="discovery-card__title">{item.title}</h3><p className="discovery-card__summary">{item.summary}</p></div><span className="portal-card__cta">Khám phá →</span>
      </a>)}
    </div>
    {items.length === 0 && <p className="text-on-brand-muted">Nội dung đang được biên soạn. Hãy thử định dạng khác.</p>}
  </div>;
}
