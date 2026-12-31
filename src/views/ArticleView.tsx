import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArticleData, TocEntry } from '../types/encyclopedia';
import { VectorIllustration } from '../components/VectorIllustration';
import { AnnotatedFigure } from '../components/AnnotatedFigure';
import { audioPlayer, AudioTrack, stopAudio } from '../utils/audio';
import { playPageRustle } from '../utils/pageSound';
import { RichText } from '../components/RichText';

interface Props {
  volumeTitle: string;
  categoryTitle: string;
  article: ArticleData;
  entryIndex: number;
  totalReady: number;
  prevEntry: TocEntry | null;
  nextEntry: TocEntry | null;
  unitLabId?: string;
  labCompleted?: boolean;
  onNavigateEntry: (entry: TocEntry, preloadedArticle?: ArticleData) => void;
  onBackToVolume: () => void;
  onOpenTocDrawer: () => void;
  onOpenUnitLab?: (subcatId: string) => void;
  onQuizSolved: (articleId: string) => void;
  largeFont: boolean;
  onToggleLargeFont: () => void;
}

interface FlipState {
  dir: 'next' | 'prev';
  targetEntry: TocEntry;
  targetArticle: ArticleData;
  targetIndex: number;
}

export const ArticleView: React.FC<Props> = ({
  volumeTitle,
  categoryTitle,
  article,
  entryIndex,
  totalReady,
  prevEntry,
  nextEntry,
  unitLabId,
  labCompleted,
  onNavigateEntry,
  onBackToVolume,
  onOpenTocDrawer,
  onOpenUnitLab,
  onQuizSolved,
  largeFont,
  onToggleLargeFont
}) => {
  const [audioState, setAudioState] = useState<{ activeId: string | null; paused: boolean; missingId: string | null }>({
    activeId: null,
    paused: false,
    missingId: null
  });
  const [infoTab, setInfoTab] = useState<'update' | 'facts'>(
    article.scienceUpdates && article.scienceUpdates.length > 0 ? 'update' : 'facts'
  );
  const [quizOpen, setQuizOpen] = useState(false);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [flip, setFlip] = useState<FlipState | null>(null);
  const [prefetched, setPrefetched] = useState<Record<string, ArticleData>>({});
  const touchStartX = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const turningRef = useRef(false);

  // Pre-fetch adjacent articles so 3D dual-face realistic page flip starts on frame 1 with 0 delay!
  useEffect(() => {
    let alive = true;
    const toFetch = [prevEntry, nextEntry].filter((e): e is TocEntry => !!(e && (e.articleFile || e.status === 'ready')));
    toFetch.forEach((e) => {
      const file = e.articleFile || `data/articles/${e.id}.json`;
      if (prefetched[e.id]) return;
      fetch(`./${file}`)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.json();
        })
        .then((d: ArticleData) => {
          if (!alive || !d || !Array.isArray(d.sections)) return;
          setPrefetched((prev) => ({ ...prev, [e.id]: d }));
          const imgSrc = d.heroImage?.src || d.heroIllustration;
          if (imgSrc) {
            const img = new Image();
            img.src = `./${imgSrc.replace(/^\.\//, '')}`;
          }
        })
        .catch(() => {});
    });
    return () => {
      alive = false;
    };
  }, [article.id, prevEntry?.id, nextEntry?.id]);

  useEffect(() => {
    setPicked({});
    setQuizOpen(false);
    setInfoTab(article.scienceUpdates && article.scienceUpdates.length > 0 ? 'update' : 'facts');
    audioPlayer.subscribe(setAudioState);
    return () => stopAudio();
  }, [article.id]);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!quizOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [quizOpen]);

  const triggerTurnPage = async (dir: 'next' | 'prev', target: TocEntry | null) => {
    const file = target?.articleFile || (target?.status === 'ready' ? `data/articles/${target.id}.json` : undefined);
    if (!target || !file || flip || turningRef.current) return;
    turningRef.current = true;
    stopAudio();
    let targetArt = prefetched[target.id];
    if (!targetArt) {
      try {
        const res = await fetch(`./${file}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const parsed: ArticleData = await res.json();
        if (!parsed || !Array.isArray(parsed.sections)) throw new Error('Invalid article payload');
        targetArt = parsed;
      } catch {
        turningRef.current = false;
        onNavigateEntry(target);
        return;
      }
    }
    const targetIdx = dir === 'next' ? entryIndex + 1 : entryIndex - 1;
    playPageRustle();
    setFlip({ dir, targetEntry: target, targetArticle: targetArt, targetIndex: targetIdx });
    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current);
    flipTimerRef.current = window.setTimeout(() => {
      onNavigateEntry(target, targetArt);
      setFlip(null);
      turningRef.current = false;
    }, 620);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 64) return;
    if (dx < 0 && nextEntry) triggerTurnPage('next', nextEntry);
    else if (dx > 0 && prevEntry) triggerTurnPage('prev', prevEntry);
  };

  const fullQueue = useMemo<AudioTrack[]>(() => {
    const q: AudioTrack[] = [];
    for (const s of article.sections) {
      if (s.audio) q.push({ id: s.id, label: s.heading, src: `./${s.audio}` });
    }
    (article.scienceUpdates || []).forEach((u, i) => {
      if (u.audio) q.push({ id: `update-${i}`, label: u.topic, src: `./${u.audio}` });
    });
    (article.quiz || []).forEach((qz, i) => {
      if (qz.audio) q.push({ id: `quiz-${i}`, label: `问答 ${i + 1}`, src: `./${qz.audio}` });
    });
    return q;
  }, [article]);

  const playOne = (id: string, label: string, audioPath?: string) => {
    if (audioState.activeId === id) {
      audioPlayer.togglePause();
      return;
    }
    if (!audioPath) {
      setAudioState({ activeId: null, paused: false, missingId: id });
      return;
    }
    audioPlayer.playSingle({ id, label, src: `./${audioPath}` });
  };

  const handlePlayAll = () => {
    if (audioState.activeId) {
      audioPlayer.togglePause();
      return;
    }
    if (!fullQueue.length) {
      setAudioState({ activeId: null, paused: false, missingId: '__all__' });
      return;
    }
    audioPlayer.playQueue(fullQueue, 0);
  };

  // Reusable Left Page renderer (used for static left page AND realistic 3D flip faces!)
  const renderLeftPage = (art: ArticleData, idx: number, interactive: boolean) => {
    const hasUpd = !!(art.scienceUpdates && art.scienceUpdates.length > 0);
    const fList = !art.didYouKnow ? [] : Array.isArray(art.didYouKnow) ? art.didYouKnow : [art.didYouKnow];
    const hasQz = !!(art.quiz && art.quiz.length > 0);
    const activeTab = interactive ? infoTab : (hasUpd ? 'update' : 'facts');
    const leftPg = idx >= 0 ? idx * 2 + 1 : 1;

    return (
      <>
        <div className="spread-figure-card">
          {art.heroImage ? (
            <AnnotatedFigure image={art.heroImage} />
          ) : art.heroIllustration ? (
            <AnnotatedFigure image={{ src: art.heroIllustration, alt: `${art.title} 科普插图`, caption: art.heroCaption }} />
          ) : art.illustration && art.illustration.startsWith('nature-env-') ? (
            <AnnotatedFigure
              image={{
                src: `images/${art.volumeId}/${art.illustration}.webp`,
                alt: `${art.title} 科普插图`
              }}
            />
          ) : art.illustration ? (
            <VectorIllustration name={art.illustration} />
          ) : null}
        </div>

        {(hasUpd || fList.length > 0) && (
          <div className="spread-info-card">
            <div className="spread-tabs">
              {hasUpd && (
                <button
                  className={`spread-tab ${activeTab === 'update' ? 'active' : ''}`}
                  onClick={() => interactive && setInfoTab('update')}
                >
                  科学新发现
                </button>
              )}
              {fList.length > 0 && (
                <button
                  className={`spread-tab ${activeTab === 'facts' ? 'active' : ''}`}
                  onClick={() => interactive && setInfoTab('facts')}
                >
                  趣味小档案
                </button>
              )}
            </div>

            <div className="spread-info-body">
              {activeTab === 'update' && hasUpd ? (
                art.scienceUpdates!.map((item, uIdx) => {
                  const uid = `update-${uIdx}`;
                  const isCurrent = interactive && audioState.activeId === uid;
                  return (
                    <div key={uIdx} style={{ marginBottom: uIdx < art.scienceUpdates!.length - 1 ? 10 : 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                        <strong style={{ fontSize: 13.5, color: '#1a6fd4' }}>
                          <RichText text={item.topic} />{item.year ? `（${item.year}）` : ''}
                        </strong>
                        {item.audio && (
                          <button
                            className={`mini-audio-btn ${isCurrent ? 'playing' : ''}`}
                            onClick={() => interactive && playOne(uid, item.topic, item.audio)}
                          >
                            {isCurrent ? (audioState.paused ? '继续' : '暂停') : '朗读'}
                          </button>
                        )}
                      </div>
                      <div className="compact-compare">
                        <div><span className="cc-tag old">90年代</span> <RichText text={item.era90s} /></div>
                        <div><span className="cc-tag now">新共识</span> <RichText text={item.today} /></div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <ul className="compact-facts">
                  {fList.map((f, i) => <li key={i}><RichText text={f} /></li>)}
                </ul>
              )}
            </div>
          </div>
        )}

        <div className="spread-action-row">
          {hasQz && (
            <button className="pill-btn warm" style={{ flex: 1 }} onClick={() => interactive && setQuizOpen(true)}>
              小百科问答
            </button>
          )}
          {unitLabId && onOpenUnitLab && (
            <button className="pill-btn primary" style={{ flex: 1 }} onClick={() => interactive && onOpenUnitLab(unitLabId)}>
              {labCompleted ? '✓ 单元巩固' : '单元巩固互动'}
            </button>
          )}
        </div>

        <footer className="book-mirror-footer book-mirror-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              className="pill-btn"
              disabled={!prevEntry || !!flip}
              style={{ opacity: (interactive ? prevEntry : idx > 0) ? 1 : 0.4 }}
              onClick={() => interactive && triggerTurnPage('prev', prevEntry)}
            >
              ← 上一页
            </button>
            <span className="book-page-num">P.{leftPg}</span>
          </div>
          <button className="pill-btn" onClick={() => interactive && onOpenTocDrawer()}>目录</button>
        </footer>
      </>
    );
  };

  // Reusable Right Page renderer (used for static right page AND realistic 3D flip faces!)
  const renderRightPage = (art: ArticleData, idx: number, interactive: boolean) => {
    const rightPg = idx >= 0 ? idx * 2 + 2 : 2;
    const hasNext = interactive ? !!nextEntry : idx < totalReady - 1;

    return (
      <>
        <div className="spread-right-head">
          <div style={{ minWidth: 0 }}>
            <div className="spread-crumb">
              <span>{volumeTitle} › {categoryTitle}</span>
              {art.tags && art.tags.slice(0, 3).map((t) => (
                <span key={t} className="badge badge-done">{t}</span>
              ))}
            </div>
            <h1 className="spread-title">{art.title}</h1>
          </div>
          <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
            <button
              className={`pill-btn ${interactive && audioState.activeId ? 'terra' : 'primary'}`}
              onClick={() => interactive && handlePlayAll()}
            >
              {interactive && audioState.activeId ? (audioState.paused ? '继续' : '暂停') : '整篇连播'}
            </button>
            <button
              className="pill-btn"
              onClick={() => interactive && onToggleLargeFont()}
            >
              {largeFont ? '标准字' : '大字号'}
            </button>
            {interactive && audioState.activeId && (
              <button className="pill-btn" onClick={() => stopAudio()}>停止</button>
            )}
          </div>
        </div>

        <div className="spread-prose">
          {art.sections.map((sec) => {
            const isCurrent = interactive && audioState.activeId === sec.id;
            return (
              <div key={sec.id} className={`spread-sec ${isCurrent ? 'reading' : ''}`}>
                <div className="spread-sec-head">
                  <h2>{sec.heading}</h2>
                  <button
                    className={`mini-audio-btn ${isCurrent ? 'playing' : ''}`}
                    onClick={() => interactive && playOne(sec.id, sec.heading, sec.audio)}
                  >
                    {isCurrent ? (audioState.paused ? '继续' : '暂停') : '朗读'}
                  </button>
                </div>
                {sec.paragraphs.map((p, pIdx) => (
                  <p key={pIdx}><RichText text={p} /></p>
                ))}
              </div>
            );
          })}
        </div>

        <footer className="book-mirror-footer book-mirror-right">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button className="pill-btn" onClick={() => interactive && onBackToVolume()}>本卷</button>
            <span className="book-page-num">{idx >= 0 ? `第 ${idx + 1} / ${totalReady} 篇` : ''}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="book-page-num">P.{rightPg}</span>
            {hasNext ? (
              <button
                className="pill-btn primary"
                disabled={!!flip}
                onClick={() => interactive && triggerTurnPage('next', nextEntry)}
              >
                下一页 →
              </button>
            ) : unitLabId && onOpenUnitLab ? (
              <button className="pill-btn primary" onClick={() => interactive && onOpenUnitLab(unitLabId)}>
                单元巩固 →
              </button>
            ) : (
              <button className="pill-btn warm" onClick={() => interactive && onBackToVolume()}>返回目录</button>
            )}
          </div>
        </footer>
      </>
    );
  };

  // Determine which articles sit on the underlying static left/right pages during a 3D physical flip!
  const underLeftArt = flip?.dir === 'prev' ? flip.targetArticle : article;
  const underLeftIdx = flip?.dir === 'prev' ? flip.targetIndex : entryIndex;
  const underRightArt = flip?.dir === 'next' ? flip.targetArticle : article;
  const underRightIdx = flip?.dir === 'next' ? flip.targetIndex : entryIndex;
  const hasQuiz = !!(article.quiz && article.quiz.length > 0);

  return (
    <>
      <div
        className={`book-cover ${flip ? `turning-${flip.dir}` : ''}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="book-spread">
          {/* 底层左页 */}
          <aside className="book-page book-page-left">
            {renderLeftPage(underLeftArt, underLeftIdx, !flip)}
            {/* 翻页时投射到左页的写实动态落影 */}
            {flip && <div className={`book-cast-shadow cast-left-${flip.dir}`} aria-hidden="true" />}
            {/* 左下可轻点卷曲书角 */}
            {prevEntry && !flip && (
              <button
                className="book-corner-curl corner-left"
                title="翻到上一页"
                aria-label="翻到上一页"
                onClick={() => triggerTurnPage('prev', prevEntry)}
              />
            )}
          </aside>

          {/* 居中书脊立体柔影 */}
          <div className="book-spine" aria-hidden="true" />

          {/* 底层右页 */}
          <section className="book-page book-page-right">
            {renderRightPage(underRightArt, underRightIdx, !flip)}
            {/* 翻页时投射到右页的写实动态落影 */}
            {flip && <div className={`book-cast-shadow cast-right-${flip.dir}`} aria-hidden="true" />}
            {/* 右下可轻点卷曲书角 */}
            {nextEntry && !flip && (
              <button
                className="book-corner-curl corner-right"
                title="翻到下一页"
                aria-label="翻到下一页"
                onClick={() => triggerTurnPage('next', nextEntry)}
              />
            )}
          </section>

          {/* 写实双面真实内容 3D 翻页纸叶（正面当前页真实排版，背面目标页真实排版 + 纸面弯曲高光折痕） */}
          {flip && (
            <div className={`book-flip-leaf flip-${flip.dir}`} aria-hidden="true">
              <div className="book-flip-face book-flip-front">
                <div className={`book-page ${flip.dir === 'next' ? 'book-page-right' : 'book-page-left'} flip-inner-page`}>
                  {flip.dir === 'next'
                    ? renderRightPage(article, entryIndex, false)
                    : renderLeftPage(article, entryIndex, false)}
                </div>
                <div className="book-paper-sheen sheen-front" />
              </div>
              <div className="book-flip-face book-flip-back">
                <div className={`book-page ${flip.dir === 'next' ? 'book-page-left' : 'book-page-right'} flip-inner-page`}>
                  {flip.dir === 'next'
                    ? renderLeftPage(flip.targetArticle, flip.targetIndex, false)
                    : renderRightPage(flip.targetArticle, flip.targetIndex, false)}
                </div>
                <div className="book-paper-sheen sheen-back" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 小百科问答居中弹窗 Modal */}
      {quizOpen && hasQuiz && (
        <div className="modal-backdrop" onClick={() => setQuizOpen(false)} role="dialog" aria-modal="true" aria-label="小百科问答">
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="badge badge-update">小百科问答</span>
                <h2 style={{ margin: '4px 0 0', fontSize: 19, fontWeight: 900 }}>{article.title}</h2>
              </div>
              <button className="pill-btn" onClick={() => setQuizOpen(false)}>关闭</button>
            </div>
            <div className="modal-body">
              {article.quiz!.map((q, qi) => {
                const qid = `quiz-${qi}`;
                const isCurrent = audioState.activeId === qid;
                const chosen = picked[qi];
                const answered = chosen !== undefined;
                return (
                  <div key={qi} style={{ marginBottom: qi < article.quiz!.length - 1 ? 16 : 0 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.5 }}>{q.question}</div>
                      {q.audio && (
                        <button
                          className={`mini-audio-btn ${isCurrent ? 'playing' : ''}`}
                          onClick={() => playOne(qid, `问答 ${qi + 1}`, q.audio)}
                        >
                          {isCurrent ? (audioState.paused ? '继续' : '暂停') : '听题'}
                        </button>
                      )}
                    </div>
                    {q.options.map((opt, oi) => {
                      let cls = 'quiz-option';
                      if (answered) {
                        if (oi === q.answerIndex) cls += ' correct';
                        else if (oi === chosen) cls += ' wrong';
                      }
                      return (
                        <button
                          key={oi}
                          className={cls}
                          onClick={() => {
                            setPicked((prev) => ({ ...prev, [qi]: oi }));
                            if (oi === q.answerIndex) onQuizSolved(article.id);
                          }}
                        >
                          {opt}
                        </button>
                      );
                    })}
                    {answered && (
                      <div className="quiz-explain">
                        {chosen === q.answerIndex ? '答对啦！' : '再想一想哦：'}
                        {q.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
