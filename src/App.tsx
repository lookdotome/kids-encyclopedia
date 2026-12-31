import React, { useEffect, useMemo, useState } from 'react';
import { ArticleData, TocEntry, UnitLabData, VolumeMeta, VolumeToc, VolumesManifest } from './types/encyclopedia';
import { HomeView } from './views/HomeView';
import { VolumeView } from './views/VolumeView';
import { ArticleView } from './views/ArticleView';
import { TocDrawer } from './components/TocDrawer';
import { UnitLabModal } from './components/UnitLabModal';
import { loadProgress, markArticleRead, markLabCompleted, markQuizSolved, ProgressState } from './utils/storage';
import { stopAudio } from './utils/audio';

type Route =
  | { kind: 'home' }
  | { kind: 'volume'; volume: VolumeMeta; categoryId?: string }
  | { kind: 'article'; volume: VolumeMeta; entry: TocEntry };

export const App: React.FC = () => {
  const [volumes, setVolumes] = useState<VolumeMeta[]>([]);
  const [route, setRoute] = useState<Route>({ kind: 'home' });
  const [toc, setToc] = useState<VolumeToc | null>(null);
  const [article, setArticle] = useState<ArticleData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [labModalOpen, setLabModalOpen] = useState(false);
  const [unitLab, setUnitLab] = useState<UnitLabData | null>(null);
  const [availableLabIds, setAvailableLabIds] = useState<Record<string, boolean>>({ "sub-env-01": true });
  const [largeFont, setLargeFont] = useState(false);
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());

  useEffect(() => {
    const reading = route.kind === 'article';
    document.documentElement.classList.toggle('reading-article', reading);
    document.body.classList.toggle('reading-article', reading);

    const syncReaderHeight = () => {
      const candidates = [window.innerHeight, document.documentElement.clientHeight].filter((v) => v > 0);
      const vv = window.visualViewport;
      const activeTag = document.activeElement?.tagName;
      const editing = activeTag === 'INPUT' || activeTag === 'TEXTAREA';
      if (vv && vv.height > 0 && vv.scale <= 1.01 && !editing) {
        candidates.push(Math.floor(vv.height));
      }
      if (candidates.length > 0) {
        document.documentElement.style.setProperty('--reader-h', `${Math.min(...candidates)}px`);
      }
    };

    syncReaderHeight();
    window.addEventListener('resize', syncReaderHeight);
    window.addEventListener('orientationchange', syncReaderHeight);
    window.visualViewport?.addEventListener('resize', syncReaderHeight);

    return () => {
      document.documentElement.classList.remove('reading-article');
      document.body.classList.remove('reading-article');
      window.removeEventListener('resize', syncReaderHeight);
      window.removeEventListener('orientationchange', syncReaderHeight);
      window.visualViewport?.removeEventListener('resize', syncReaderHeight);
    };
  }, [route.kind]);

  useEffect(() => {
    fetch('./data/volumes.json')
      .then((r) => r.json())
      .then((d: VolumesManifest) => {
        const list = d.volumes || [];
        setVolumes(list);
        const nature = list.find((v) => v.id === 'nature');
        if (nature) {
          fetch(`./${nature.tocFile}`)
            .then((r) => r.json())
            .then((t: VolumeToc) => setToc(t))
            .catch(() => {});
        }
      })
      .catch(() => setVolumes([]));
  }, []);

  const readyEntries = useMemo(() => {
    if (!toc) return [] as Array<{ catTitle: string; subId: string; entry: TocEntry }>;
    const arr: Array<{ catTitle: string; subId: string; entry: TocEntry }> = [];
    for (const c of toc.categories) {
      for (const s of c.subcategories) {
        for (const e of s.entries) {
          if (e.status === 'ready') arr.push({ catTitle: c.title, subId: s.id, entry: e });
        }
      }
    }
    return arr;
  }, [toc]);

  const openVolume = async (vol: VolumeMeta, categoryId?: string) => {
    stopAudio();
    setRoute({ kind: 'volume', volume: vol, categoryId });
    if (!toc || toc.volumeId !== vol.id) {
      setLoading(true);
      try {
        const res = await fetch(`./${vol.tocFile}`);
        setToc(await res.json());
      } finally {
        setLoading(false);
      }
    }
    window.scrollTo({ top: 0 });
  };

  const openEntry = async (vol: VolumeMeta, entry: TocEntry, preloadedArticle?: ArticleData) => {
    const file = entry.articleFile || (entry.status === 'ready' ? `data/articles/${entry.id}.json` : undefined);
    if (!file && !preloadedArticle) return;
    stopAudio();
    setLoadError(null);
    if (preloadedArticle) {
      setRoute({ kind: 'article', volume: vol, entry });
      setArticle(preloadedArticle);
      setProgress(markArticleRead(entry.id));
      window.scrollTo({ top: 0 });
      return;
    }
    const keepMounted = route.kind === 'article' && !!article;
    if (!keepMounted) setLoading(true);
    try {
      const res = await fetch(`./${file}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ArticleData = await res.json();
      if (!data || !Array.isArray(data.sections)) throw new Error('Invalid article payload');
      setRoute({ kind: 'article', volume: vol, entry });
      setArticle(data);
      setProgress(markArticleRead(entry.id));
      window.scrollTo({ top: 0 });
    } catch {
      setLoadError(`《${entry.title}》加载失败，请确认本地预览服务仍在运行后重试`);
    } finally {
      if (!keepMounted) setLoading(false);
    }
  };

  const openUnitLabModal = async (subcatId: string) => {
    stopAudio();
    try {
      const res = await fetch(`./data/unit-labs/${subcatId}.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: UnitLabData = await res.json();
      setUnitLab(data);
      setLabModalOpen(true);
    } catch {}
  };

  const activeNatureVol = volumes.find((v) => v.id === 'nature') || volumes[0];
  const currentIdx = route.kind === 'article'
    ? readyEntries.findIndex((x) => x.entry.id === route.entry.id)
    : -1;
  const currentCatTitle = currentIdx >= 0 ? readyEntries[currentIdx].catTitle : '百科词条';
  const currentSubId = currentIdx >= 0 ? readyEntries[currentIdx].subId : undefined;

  useEffect(() => {
    if (!currentSubId || availableLabIds[currentSubId] !== undefined) return;
    fetch(`./data/unit-labs/${currentSubId}.json`, { method: 'HEAD' })
      .then((r) => setAvailableLabIds((prev) => ({ ...prev, [currentSubId]: r.ok })))
      .catch(() => setAvailableLabIds((prev) => ({ ...prev, [currentSubId]: false })));
  }, [currentSubId]);
  const prevEntry = currentIdx > 0 ? readyEntries[currentIdx - 1].entry : null;
  const nextEntry = currentIdx >= 0 && currentIdx < readyEntries.length - 1 ? readyEntries[currentIdx + 1].entry : null;

  return (
    <div className={`app-shell ${largeFont ? 'font-large' : ''} ${route.kind === 'article' ? 'app-locked-article' : ''}`}>
      {route.kind !== 'article' && (
      <header className="topbar topbar-compact">
        <button className="brand" onClick={() => { stopAudio(); setRoute({ kind: 'home' }); }}>
          <span className="brand-icon">百</span>
          <span className="brand-text">
            <div className="brand-title">中国少年儿童百科全书</div>
          </span>
        </button>

        <nav className="vol-tabs" aria-label="分卷快速切换">
          {volumes.map((v) => {
            const active = route.kind !== 'home' && route.volume.id === v.id;
            return (
              <button
                key={v.id}
                className={`vol-tab ${active ? 'active' : ''}`}
                disabled={v.status !== 'active'}
                onClick={() => openVolume(v)}
              >
                {v.title}
              </button>
            );
          })}
        </nav>

        <div className="topbar-actions">
          <button className="pill-btn warm" onClick={() => setDrawerOpen(true)}>
            完整目录
          </button>
          <button className="pill-btn" onClick={() => setLargeFont((v) => !v)}>
            {largeFont ? '标准字' : '大字号'}
          </button>
        </div>
      </header>
      )}

      {loading ? (
        <div className="panel-card" style={{ textAlign: 'center', padding: 48, color: 'var(--muted)' }}>
          正在加载内容…
        </div>
      ) : route.kind === 'home' ? (
        <HomeView
          volumes={volumes}
          natureToc={toc}
          readCount={progress.readIds.length}
          onSelectVolume={openVolume}
          onOpenTocDrawer={() => setDrawerOpen(true)}
        />
      ) : route.kind === 'volume' && toc ? (
        <VolumeView
          toc={toc}
          initialCategoryId={route.categoryId}
          readIds={progress.readIds}
          completedLabIds={progress.completedLabIds}
          onOpenEntry={(e) => openEntry(route.volume, e)}
          onOpenUnitLab={(subId) => openUnitLabModal(subId)}
          onOpenTocDrawer={() => setDrawerOpen(true)}
        />
      ) : route.kind === 'article' && article ? (
        <ArticleView
          volumeTitle={route.volume.title}
          categoryTitle={currentCatTitle}
          article={article}
          entryIndex={currentIdx}
          totalReady={readyEntries.length}
          prevEntry={prevEntry}
          nextEntry={nextEntry}
          unitLabId={currentSubId && availableLabIds[currentSubId] ? currentSubId : undefined}
          labCompleted={!!(currentSubId && progress.completedLabIds.includes(currentSubId))}
          onNavigateEntry={(e, preloaded) => openEntry(route.volume, e, preloaded)}
          onBackToVolume={() => openVolume(route.volume)}
          onOpenTocDrawer={() => setDrawerOpen(true)}
          onOpenUnitLab={(subId) => openUnitLabModal(subId)}
          onQuizSolved={(id) => setProgress(markQuizSolved(id))}
          largeFont={largeFont}
          onToggleLargeFont={() => setLargeFont((v) => !v)}
        />
      ) : null}

      <TocDrawer
        open={drawerOpen}
        toc={toc}
        readIds={progress.readIds}
        currentEntryId={route.kind === 'article' ? route.entry.id : undefined}
        onClose={() => setDrawerOpen(false)}
        onSelectCategory={(catId) => activeNatureVol && openVolume(activeNatureVol, catId)}
        onSelectEntry={(entry) => activeNatureVol && openEntry(activeNatureVol, entry)}
      />

      {loadError && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            background: '#2c3e50',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: 10,
            boxShadow: '0 6px 20px rgba(0,0,0,0.22)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 14,
            maxWidth: '90vw'
          }}
        >
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            style={{
              background: 'rgba(255,255,255,0.18)',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '2px 8px',
              cursor: 'pointer'
            }}
          >
            知道了
          </button>
        </div>
      )}

      <UnitLabModal
        open={labModalOpen}
        lab={unitLab}
        alreadyCompleted={!!(unitLab && progress.completedLabIds.includes(unitLab.id))}
        onComplete={(id) => setProgress(markLabCompleted(id))}
        onClose={() => setLabModalOpen(false)}
      />
    </div>
  );
};
