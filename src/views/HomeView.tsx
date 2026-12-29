import React from 'react';
import { VolumeMeta, VolumeToc } from '../types/encyclopedia';
import { VectorIllustration } from '../components/VectorIllustration';

interface Props {
  volumes: VolumeMeta[];
  natureToc: VolumeToc | null;
  readCount: number;
  onSelectVolume: (vol: VolumeMeta, initialCatId?: string) => void;
  onOpenTocDrawer: () => void;
}

export const HomeView: React.FC<Props> = ({
  volumes,
  natureToc,
  readCount,
  onSelectVolume,
  onOpenTocDrawer
}) => {
  const activeVol = volumes.find((v) => v.status === 'active') || volumes[0];
  const natureStats = React.useMemo(() => {
    if (!natureToc) return { cats: 10, total: 0, ready: 0 };
    let total = 0;
    let ready = 0;
    for (const c of natureToc.categories) {
      for (const s of c.subcategories) {
        total += s.entries.length;
        ready += s.entries.filter((e) => e.status === 'ready').length;
      }
    }
    return { cats: natureToc.categories.length, total, ready };
  }, [natureToc]);

  return (
    <>
      <section className="hero-card">
        <div>
          <div className="hero-badge">经典四大卷完整目录 · 当代科学原创重写</div>
          <h1>中国少年儿童百科全书</h1>
          <p>
            沿用经典四卷完整知识骨架，内容不精简；用生动好懂的现代科普语言原创重写，把 90 年代以来的科学新发现逐条更新到位，全量配离线朗读与互动问答。
          </p>
          <div className="hero-cta-row">
            {activeVol && (
              <button className="hero-gold-btn" onClick={() => onSelectVolume(activeVol)}>
                开始探索《{activeVol.title}》
              </button>
            )}
            <button className="hero-ghost-btn" onClick={onOpenTocDrawer}>
              打开完整目录导航
            </button>
          </div>
          <div className="hero-stat-strip">
            <span className="hero-stat">已收录《自然·环境》{natureStats.cats} 大板块 / {natureStats.total || 320} 条目录</span>
            <span className="hero-stat">已精编可读：{natureStats.ready} 篇</span>
            <span className="hero-stat">你的阅读记录：{readCount} 篇</span>
          </div>
        </div>

        <div className="hero-art">
          <div className="quick-plates-title">《自然·环境》板块直达</div>
          <div className="quick-plates">
            {(natureToc?.categories || []).map((cat) => (
              <button
                key={cat.id}
                className="plate-chip"
                onClick={() => activeVol && onSelectVolume(activeVol, cat.id)}
              >
                {cat.title}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="section-label">
        <span>四大分卷博物书架</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--muted)' }}>
          iPad 与手机自适应 · 离线语音点读
        </span>
      </div>

      <section className="volumes-grid" aria-label="四大卷书架">
        {volumes.map((vol) => {
          const isNature = vol.id === 'nature';
          const pct = isNature && natureStats.total > 0
            ? Math.max(4, Math.round((natureStats.ready / natureStats.total) * 100))
            : 0;
          return (
            <button
              key={vol.id}
              className={`volume-card ${vol.status === 'active' ? 'active-vol' : 'coming'}`}
              style={{
                ['--vol-accent' as string]: vol.accent,
                ['--vol-bg' as string]: vol.accentBg
              }}
              onClick={() => vol.status === 'active' && onSelectVolume(vol)}
              disabled={vol.status !== 'active'}
            >
              <div className="volume-thumb">
                <VectorIllustration name={vol.id} />
              </div>
              <div className="volume-info">
                <span className="volume-chip">
                  {vol.status === 'active' ? '正在精编 · 点击进入' : '筹备中 · 后续开放'}
                </span>
                <h2 className="volume-title">{vol.title}</h2>
                <p className="volume-desc">{vol.subtitle}</p>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="volume-meta">
                  {isNature
                    ? `完整目录 ${natureStats.total || vol.plannedEntries} 条 · 首批 ${natureStats.ready} 篇已上线`
                    : `完整保留原书目录框架 · 预计 ${vol.plannedEntries}+ 词条`}
                </div>
              </div>
            </button>
          );
        })}
      </section>
    </>
  );
};
