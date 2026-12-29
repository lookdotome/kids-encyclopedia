import React, { useMemo, useState } from 'react';
import { TocEntry, VolumeToc } from '../types/encyclopedia';

interface Props {
  open: boolean;
  toc: VolumeToc | null;
  readIds: string[];
  currentEntryId?: string;
  onClose: () => void;
  onSelectCategory: (catId: string) => void;
  onSelectEntry: (entry: TocEntry) => void;
}

export const TocDrawer: React.FC<Props> = ({
  open,
  toc,
  readIds,
  currentEntryId,
  onClose,
  onSelectCategory,
  onSelectEntry
}) => {
  const [query, setQuery] = useState('');
  const [expandedCatId, setExpandedCatId] = useState<string>('');

  const trimmed = query.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!toc || !trimmed) return null;
    const out: Array<{ catTitle: string; entry: TocEntry }> = [];
    for (const cat of toc.categories) {
      for (const sub of cat.subcategories) {
        for (const e of sub.entries) {
          const hay = `${e.title} ${e.summary} ${(e.tags || []).join(' ')}`.toLowerCase();
          if (hay.includes(trimmed)) out.push({ catTitle: cat.title, entry: e });
        }
      }
    }
    return out.slice(0, 60);
  }, [toc, trimmed]);

  if (!open) return null;

  return (
    <div className="drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="全书完整目录">
      <div className="drawer-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <div style={{ fontSize: 18, fontWeight: 900 }}>
              {toc ? `《${toc.volumeTitle}》完整目录` : '全书目录导航'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--muted)' }}>
              {toc ? `共 ${toc.categories.length} 大板块 · 支持词条直达` : '请先进入《自然·环境》加载目录'}
            </div>
          </div>
          <button className="pill-btn" onClick={onClose}>关闭</button>
        </div>

        {toc && (
          <>
            <input
              className="search-box"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="快速搜索词条、动物、星球或关键词…"
            />

            {matches ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink-soft)' }}>
                  找到 {matches.length} 条匹配结果
                </div>
                {matches.map(({ catTitle, entry }) => {
                  const ready = entry.status === 'ready';
                  return (
                    <button
                      key={entry.id}
                      className={`entry-card ${ready ? '' : 'planned'}`}
                      style={{ padding: 12 }}
                      disabled={!ready}
                      onClick={() => {
                        if (ready) {
                          onSelectEntry(entry);
                          onClose();
                        }
                      }}
                    >
                      <div className="entry-badges">
                        <span className="badge badge-planned">{catTitle}</span>
                        {ready ? <span className="badge badge-ready">可读</span> : <span className="badge badge-planned">编写中</span>}
                      </div>
                      <div style={{ fontSize: 15, fontWeight: 800 }}>{entry.title}</div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="cat-list">
                {toc.categories.map((cat) => {
                  const total = cat.subcategories.reduce((acc, s) => acc + s.entries.length, 0);
                  const readyCnt = cat.subcategories.reduce(
                    (acc, s) => acc + s.entries.filter((e) => e.status === 'ready').length,
                    0
                  );
                  const isOpen = (expandedCatId || toc.categories[0]?.id) === cat.id;
                  return (
                    <div key={cat.id} className={`cat-group ${isOpen ? 'selected' : ''}`}>
                      <button
                        className="cat-btn"
                        onClick={() => setExpandedCatId(isOpen ? '' : cat.id)}
                      >
                        <span>{cat.title}</span>
                        <span className="cat-count">{readyCnt > 0 ? `${readyCnt}/${total}` : total}</span>
                      </button>
                      {isOpen && (
                        <div className="subcat-links">
                          <button
                            className="subcat-link"
                            style={{ fontWeight: 800, color: 'var(--deep)' }}
                            onClick={() => {
                              onSelectCategory(cat.id);
                              onClose();
                            }}
                          >
                            进入「{cat.title}」全部词条 →
                          </button>
                          {cat.subcategories.map((sub) => (
                            <div key={sub.id} style={{ marginTop: 4 }}>
                              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--muted)', padding: '3px 8px' }}>
                                {sub.title}
                              </div>
                              {sub.entries.filter((e) => e.status === 'ready').map((e) => (
                                <button
                                  key={e.id}
                                  className="subcat-link"
                                  style={{
                                    fontWeight: currentEntryId === e.id ? 800 : 600,
                                    color: currentEntryId === e.id ? 'var(--deep)' : 'var(--ink)'
                                  }}
                                  onClick={() => {
                                    onSelectEntry(e);
                                    onClose();
                                  }}
                                >
                                  {readIds.includes(e.id) ? '✓ ' : '· '}
                                  {e.title}
                                </button>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
