import React, { useEffect, useMemo, useState } from 'react';
import { ArticleData, TocEntry, UnitLabData, VolumeMeta, VolumeToc, VolumesManifest } from './types/encyclopedia';
import { HomeView } from './views/HomeView';
import { VolumeView } from './views/VolumeView';
import { ArticleView } from './views/ArticleView';
import { UnitLabView } from './views/UnitLabView';
import { TocDrawer } from './components/TocDrawer';
import { loadProgress, markArticleRead, markLabCompleted, markQuizSolved, ProgressState } from './utils/storage';
import { stopAudio } from './utils/audio';

type Route =
  | { kind: 'home' }
  | { kind: 'volume'; volume: VolumeMeta; categoryId?: string }
  | { kind: 'article'; volume: VolumeMeta; entry: TocEntry }
  | { kind: 'lab'; volume: VolumeMeta; subcatId: string };

export const App: React.FC = () => {
  const [volumes, setVolumes] = useState<VolumeMeta[]>([]);
  const [route, setRoute] = useState<Route>({ kind: 'home' });
  const [toc, setToc] = useState<VolumeToc | null>(null);
  const [article, setArticle] = useState<ArticleData | null>(null);
  const [unitLab, setUnitLab] = useState<UnitLabData | null>(null);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [largeFont, setLargeFont] = useState(false);
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());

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
    if (!toc) return [] as Array<{ catTitle: string; entry: TocEntry }>;
    const arr: Array<{ catTitle: string; entry: TocEntry }> = [];
    for (const c of toc.categories) {
      for (const s of c.subcategories) {
        for (const e of s.entries) {
          if (e.status === 'ready') arr.push({ catTitle: c.title, entry: e });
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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEntry = async (vol: VolumeMeta, entry: TocEntry) => {
    if (!entry.articleFile) return;
    stopAudio();
    setLoading(true);
    setRoute({ kind: 'article', volume: vol, entry });
    try {
      const res = await fetch(`./${entry.articleFile}`);
      const data: ArticleData = await res.json();
      setArticle(data);
      setProgress(markArticleRead(entry.id));
    } finally {
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openUnitLab = async (vol: VolumeMeta, subcatId: string) => {
    stopAudio();
    setLoading(true);
    setRoute({ kind: 'lab', volume: vol, subcatId });
    try {
      const res = await fetch(`./data/unit-labs/${subcatId}.json`);
      const data: UnitLabData = await res.json();
      setUnitLab(data);
    } finally {
      setLoading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeNatureVol = volumes.find((v) => v.id === 'nature') || volumes[0];
  const currentIdx = route.kind === 'article'
    ? readyEntries.findIndex((x) => x.entry.id === route.entry.id)
    : -1;
  const currentCatTitle = currentIdx >= 0 ? readyEntries[currentIdx].catTitle : '百科词条';
  const prevEntry = currentIdx > 0 ? readyEntries[currentIdx - 1].entry : null;
  const nextEntry = currentIdx >= 0 && currentIdx < readyEntries.length - 1 ? readyEntries[currentIdx + 1].entry : null;

  return (
    <div className={`app-shell ${largeFont ? 'font-large' : ''}`}>
      <header className="topbar">
        <button className="brand" onClick={() => { stopAudio(); setRoute({ kind: 'home' }); }}>
          <span className="brand-icon">百</span>
          <span className="brand-text">
            <div className="brand-title">中国少年儿童百科全书</div>
            <div className="brand-sub">四大卷互动博物电子版</div>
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
          onOpenUnitLab={(subId) => openUnitLab(route.volume, subId)}
          onOpenTocDrawer={() => setDrawerOpen(true)}
        />
      ) : route.kind === 'article' && article ? (
        <ArticleView
          volumeTitle={route.volume.title}
          categoryTitle={currentCatTitle}
          article={article}
          prevEntry={prevEntry}
          nextEntry={nextEntry}
          onNavigateEntry={(e) => openEntry(route.volume, e)}
          onBackToVolume={() => openVolume(route.volume)}
          onOpenTocDrawer={() => setDrawerOpen(true)}
          unitLabId={route.entry.id === 'nature-env-11' ? 'sub-env-01' : undefined}
          onOpenUnitLab={(subId) => openUnitLab(route.volume, subId)}
          onQuizSolved={(id) => setProgress(markQuizSolved(id))}
        />
      ) : route.kind === 'lab' && unitLab ? (
        <UnitLabView
          volumeTitle={route.volume.title}
          lab={unitLab}
          alreadyCompleted={progress.completedLabIds.includes(unitLab.id)}
          onComplete={(id) => setProgress(markLabCompleted(id))}
          onBackToVolume={() => openVolume(route.volume)}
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
    </div>
  );
};
