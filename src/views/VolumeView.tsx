import React, { useEffect, useMemo, useState } from 'react';
import { TocEntry, VolumeToc } from '../types/encyclopedia';
import { RichText } from '../components/RichText';

interface Props {
  toc: VolumeToc;
  initialCategoryId?: string;
  readIds: string[];
  onOpenEntry: (entry: TocEntry) => void;
  completedLabIds: string[];
  onOpenUnitLab: (subcatId: string) => void;
  onOpenTocDrawer: () => void;
}

export const VolumeView: React.FC<Props> = ({
  toc,
  initialCategoryId,
  readIds,
  completedLabIds,
  onOpenEntry,
  onOpenUnitLab,
  onOpenTocDrawer
}) => {
  const [selectedCatId, setSelectedCatId] = useState<string>(initialCategoryId || toc.categories[0]?.id || '');
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'ready' | 'updated'>('all');

  useEffect(() => {
    if (initialCategoryId) setSelectedCatId(initialCategoryId);
  }, [initialCategoryId]);

  const trimmed = query.trim().toLowerCase();

  const matchesFilter = (e: TocEntry) => {
    if (filterMode === 'ready') return e.status === 'ready';
    if (filterMode === 'updated') return !!e.hasScienceUpdate;
    return true;
  };

  const searchResults = useMemo(() => {
    if (!trimmed) return null;
    const matched: Array<{ catTitle: string; subTitle: string; entry: TocEntry }> = [];
    for (const cat of toc.categories) {
      for (const sub of cat.subcategories) {
        for (const e of sub.entries) {
          if (!matchesFilter(e)) continue;
          const hay = `${e.title} ${e.summary} ${(e.tags || []).join(' ')} ${e.bookPage || ''}`.toLowerCase();
          if (hay.includes(trimmed)) {
            matched.push({ catTitle: cat.title, subTitle: sub.title, entry: e });
          }
        }
      }
    }
    return matched;
  }, [toc, trimmed, filterMode]);

  const activeCategory = toc.categories.find((c) => c.id === selectedCatId) || toc.categories[0];

  const renderEntryCard = (entry: TocEntry, extraCat?: string) => {
    const isRead = readIds.includes(entry.id);
    const ready = entry.status === 'ready';
    return (
      <button
        key={entry.id}
        className={`entry-card ${ready ? '' : 'planned'}`}
        onClick={() => ready && onOpenEntry(entry)}
        disabled={!ready}
      >
        <div className="entry-badges">
          {extraCat && <span className="badge badge-planned">{extraCat}</span>}
          {ready && <span className="badge badge-ready">可阅读</span>}
          {entry.hasScienceUpdate && <span className="badge badge-update">科学新发现</span>}
          {isRead && <span className="badge badge-done">已读</span>}
          {!ready && <span className="badge badge-planned">编写中</span>}
          {entry.bookPage && <span className="badge badge-planned">原书 P.{entry.bookPage}</span>}
        </div>
        <h4 className="entry-title">{entry.title}</h4>
        <p className="entry-summary"><RichText text={entry.summary} /></p>
      </button>
    );
  };

  return (
    <>
      {/* 手机端 / 小屏顶部横向板块条 + 一键目录抽屉 */}
      <div className="mobile-cat-strip">
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            className="search-box"
            style={{ marginBottom: 0, flex: 1 }}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`搜索《${toc.volumeTitle}》词条…`}
          />
          <button className="pill-btn primary" onClick={onOpenTocDrawer}>
            目录树
          </button>
        </div>
        <div className="mobile-cat-scroll">
          {toc.categories.map((cat) => (
            <button
              key={cat.id}
              className={`mobile-cat-pill ${!trimmed && activeCategory?.id === cat.id ? 'active' : ''}`}
              onClick={() => {
                setQuery('');
                setSelectedCatId(cat.id);
              }}
            >
              {cat.title}
            </button>
          ))}
        </div>
      </div>

      <div className="volume-layout">
        {/* iPad 常驻多级目录侧栏 */}
        <aside className="panel-card sidebar-sticky" aria-label="卷内完整多级目录">
          <input
            className="search-box"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`搜索《${toc.volumeTitle}》词条或页码…`}
          />
          <div className="filter-row">
            <button className={`filter-pill ${filterMode === 'all' ? 'active' : ''}`} onClick={() => setFilterMode('all')}>
              全部目录
            </button>
            <button className={`filter-pill ${filterMode === 'ready' ? 'active' : ''}`} onClick={() => setFilterMode('ready')}>
              已上线可读
            </button>
            <button className={`filter-pill ${filterMode === 'updated' ? 'active' : ''}`} onClick={() => setFilterMode('updated')}>
              科学新发现
            </button>
          </div>
          <div className="cat-list">
            {toc.categories.map((cat) => {
              const total = cat.subcategories.reduce((acc, s) => acc + s.entries.length, 0);
              const readyCnt = cat.subcategories.reduce(
                (acc, s) => acc + s.entries.filter((e) => e.status === 'ready').length,
                0
              );
              const selected = !trimmed && activeCategory?.id === cat.id;
              return (
                <div key={cat.id} className={`cat-group ${selected ? 'selected' : ''}`}>
                  <button
                    className="cat-btn"
                    onClick={() => {
                      setQuery('');
                      setSelectedCatId(cat.id);
                    }}
                  >
                    <span>{cat.title}</span>
                    <span className="cat-count">{readyCnt > 0 ? `${readyCnt}/${total}` : total}</span>
                  </button>
                  {selected && cat.subcategories.length > 1 && (
                    <div className="subcat-links">
                      {cat.subcategories.map((sub) => (
                        <button
                          key={sub.id}
                          className="subcat-link"
                          onClick={() => {
                            const el = document.getElementById(`sub-${sub.id}`);
                            el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                        >
                          · {sub.title}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* 右侧主内容区 */}
        <main className="panel-card">
          {searchResults ? (
            <div>
              <h2 className="subcat-title">搜索结果（共 {searchResults.length} 条）</h2>
              {searchResults.length === 0 ? (
                <p className="entry-summary">没有找到匹配的词条，换个关键词或切换筛选试试吧。</p>
              ) : (
                <div className="entries-grid">
                  {searchResults.map(({ catTitle, entry }) => renderEntryCard(entry, catTitle))}
                </div>
              )}
            </div>
          ) : activeCategory ? (
            <div>
              <div className="cat-banner">
                <h2>{activeCategory.title}</h2>
                {activeCategory.subtitle && <p>{activeCategory.subtitle}</p>}
              </div>
              {activeCategory.subcategories.map((sub) => {
                const list = sub.entries.filter(matchesFilter);
                if (list.length === 0) return null;
                return (
                  <section key={sub.id} id={`sub-${sub.id}`} className="subcat-block">
                    <h3 className="subcat-title">{sub.title}</h3>
                    <div className="entries-grid">
                      {list.map((entry) => renderEntryCard(entry))}
                    </div>
                    {sub.id === 'sub-env-01' && (
                      <button className="unit-lab-banner" onClick={() => onOpenUnitLab(sub.id)}>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 800, color: '#1a6fd4', marginBottom: 4 }}>
                            {completedLabIds.includes(sub.id) ? '✓ 已通关 · 获得「生态平衡小卫士」徽章' : '本小单元巩固互动 · 3 关小挑战'}
                          </div>
                          <div style={{ fontSize: 17, fontWeight: 900 }}>
                            进入《生命与自然环境》互动巩固工坊
                          </div>
                          <div style={{ fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 2 }}>
                            生态角色归位 · 拼接草原食物链 · 生物能量金字塔滑块实验
                          </div>
                        </div>
                        <span className="pill-btn primary">
                          {completedLabIds.includes(sub.id) ? '再玩一次 →' : '开始巩固 →'}
                        </span>
                      </button>
                    )}
                  </section>
                );
              })}
            </div>
          ) : null}
        </main>
      </div>
    </>
  );
};
