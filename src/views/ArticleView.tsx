import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArticleData, TocEntry } from '../types/encyclopedia';
import { VectorIllustration } from '../components/VectorIllustration';
import { AnnotatedFigure } from '../components/AnnotatedFigure';
import { audioPlayer, AudioTrack, stopAudio } from '../utils/audio';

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
  onNavigateEntry: (entry: TocEntry) => void;
  onBackToVolume: () => void;
  onOpenTocDrawer: () => void;
  onOpenUnitLab?: (subcatId: string) => void;
  onQuizSolved: (articleId: string) => void;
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
  onQuizSolved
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
  const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null);
  const touchStartX = useRef<number | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  const factsList = useMemo(() => {
    if (!article.didYouKnow) return [];
    return Array.isArray(article.didYouKnow) ? article.didYouKnow : [article.didYouKnow];
  }, [article.didYouKnow]);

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

  const triggerTurnPage = (dir: 'next' | 'prev', target: TocEntry | null) => {
    if (!target || flipDir) return;
    stopAudio();
    setFlipDir(dir);
    window.setTimeout(() => {
      onNavigateEntry(target);
    }, 210);
    flipTimerRef.current = window.setTimeout(() => {
      setFlipDir(null);
    }, 450);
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

  const hasUpdates = !!(article.scienceUpdates && article.scienceUpdates.length > 0);
  const hasQuiz = !!(article.quiz && article.quiz.length > 0);
  const leftPageNum = entryIndex >= 0 ? entryIndex * 2 + 1 : 1;
  const rightPageNum = entryIndex >= 0 ? entryIndex * 2 + 2 : 2;

  return (
    <>
      {/* 精装对开实体书舞台（纯白净纸 + 书脊柔影 + 叠层书页边 + 3D 翻页动画） */}
      <div
        className={`book-cover ${flipDir ? `turning-${flipDir}` : ''}`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="book-spread">
          {/* 左页：纯白底 DK 科普主图 + 科学新发现/趣味小档案 + 互动入口 + 左页码 */}
          <aside className="book-page book-page-left">
            <div className="spread-figure-card">
              {article.heroImage ? (
                <AnnotatedFigure image={article.heroImage} />
              ) : article.illustration && article.illustration.startsWith('nature-env-') ? (
                <AnnotatedFigure
                  image={{
                    src: `images/${article.volumeId}/${article.illustration}.webp`,
                    alt: `${article.title} 科普插图`
                  }}
                />
              ) : article.illustration ? (
                <VectorIllustration name={article.illustration} />
              ) : null}
            </div>

            {(hasUpdates || factsList.length > 0) && (
              <div className="spread-info-card">
                <div className="spread-tabs">
                  {hasUpdates && (
                    <button
                      className={`spread-tab ${infoTab === 'update' ? 'active' : ''}`}
                      onClick={() => setInfoTab('update')}
                    >
                      科学新发现
                    </button>
                  )}
                  {factsList.length > 0 && (
                    <button
                      className={`spread-tab ${infoTab === 'facts' ? 'active' : ''}`}
                      onClick={() => setInfoTab('facts')}
                    >
                      趣味小档案
                    </button>
                  )}
                </div>

                <div className="spread-info-body">
                  {infoTab === 'update' && hasUpdates ? (
                    article.scienceUpdates!.map((item, idx) => {
                      const uid = `update-${idx}`;
                      const isCurrent = audioState.activeId === uid;
                      return (
                        <div key={idx} style={{ marginBottom: idx < article.scienceUpdates!.length - 1 ? 10 : 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                            <strong style={{ fontSize: 13.5, color: '#1a6fd4' }}>
                              {item.topic}{item.year ? `（${item.year}）` : ''}
                            </strong>
                            {item.audio && (
                              <button
                                className={`mini-audio-btn ${isCurrent ? 'playing' : ''}`}
                                onClick={() => playOne(uid, item.topic, item.audio)}
                              >
                                {isCurrent ? (audioState.paused ? '继续' : '暂停') : '朗读'}
                              </button>
                            )}
                          </div>
                          <div className="compact-compare">
                            <div><span className="cc-tag old">90年代</span> {item.era90s}</div>
                            <div><span className="cc-tag now">新共识</span> {item.today}</div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <ul className="compact-facts">
                      {factsList.map((f, i) => <li key={i}>{f}</li>)}
                    </ul>
                  )}
                </div>
              </div>
            )}

            <div className="spread-action-row">
              {hasQuiz && (
                <button className="pill-btn warm" style={{ flex: 1 }} onClick={() => setQuizOpen(true)}>
                  小百科问答
                </button>
              )}
              {unitLabId && onOpenUnitLab && (
                <button className="pill-btn primary" style={{ flex: 1 }} onClick={() => onOpenUnitLab(unitLabId)}>
                  {labCompleted ? '✓ 单元巩固' : '单元巩固互动'}
                </button>
              )}
            </div>

            <footer className="book-mirror-footer book-mirror-left">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button
                  className="pill-btn"
                  disabled={!prevEntry || !!flipDir}
                  style={{ opacity: prevEntry ? 1 : 0.4 }}
                  onClick={() => triggerTurnPage('prev', prevEntry)}
                >
                  ← 上一页
                </button>
                <span className="book-page-num">P.{leftPageNum}</span>
              </div>
              <button className="pill-btn" onClick={onOpenTocDrawer}>目录</button>
            </footer>
          </aside>

          {/* 中缝书脊立体阴影 */}
          <div className="book-spine" aria-hidden="true" />

          {/* 右页：标题/朗读 + 完整正文 + 底部翻书栏 + 右页码 */}
          <section className="book-page book-page-right">
            <div className="spread-right-head">
              <div style={{ minWidth: 0 }}>
                <div className="spread-crumb">
                  <span>{volumeTitle} › {categoryTitle}</span>
                  {article.tags && article.tags.slice(0, 3).map((t) => (
                    <span key={t} className="badge badge-done">{t}</span>
                  ))}
                </div>
                <h1 className="spread-title">{article.title}</h1>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                <button className={`pill-btn ${audioState.activeId ? 'terra' : 'primary'}`} onClick={handlePlayAll}>
                  {audioState.activeId ? (audioState.paused ? '继续' : '暂停') : '整篇连播'}
                </button>
                {audioState.activeId && (
                  <button className="pill-btn" onClick={() => stopAudio()}>停止</button>
                )}
              </div>
            </div>

            <div className="spread-prose">
              {article.sections.map((sec) => {
                const isCurrent = audioState.activeId === sec.id;
                return (
                  <div key={sec.id} className={`spread-sec ${isCurrent ? 'reading' : ''}`}>
                    <div className="spread-sec-head">
                      <h2>{sec.heading}</h2>
                      <button
                        className={`mini-audio-btn ${isCurrent ? 'playing' : ''}`}
                        onClick={() => playOne(sec.id, sec.heading, sec.audio)}
                      >
                        {isCurrent ? (audioState.paused ? '继续' : '暂停') : '朗读'}
                      </button>
                    </div>
                    {sec.paragraphs.map((p, idx) => (
                      <p key={idx}>{p}</p>
                    ))}
                  </div>
                );
              })}
            </div>

            <footer className="book-mirror-footer book-mirror-right">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button className="pill-btn" onClick={onBackToVolume}>本卷</button>
                <span className="book-page-num">{entryIndex >= 0 ? `第 ${entryIndex + 1} / ${totalReady} 篇` : ''}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="book-page-num">P.{rightPageNum}</span>
                {nextEntry ? (
                  <button
                    className="pill-btn primary"
                    disabled={!!flipDir}
                    onClick={() => triggerTurnPage('next', nextEntry)}
                  >
                    下一页 →
                  </button>
                ) : unitLabId && onOpenUnitLab ? (
                  <button className="pill-btn primary" onClick={() => onOpenUnitLab(unitLabId)}>
                    单元巩固 →
                  </button>
                ) : (
                  <button className="pill-btn warm" onClick={onBackToVolume}>返回目录</button>
                )}
              </div>
            </footer>
          </section>

          {/* 3D 翻页动效纸叶层（纯 GPU 加速 rotateY） */}
          {flipDir && (
            <div className={`book-flip-leaf flip-${flipDir}`} aria-hidden="true">
              <div className="book-flip-face book-flip-front" />
              <div className="book-flip-face book-flip-back" />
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
