import React, { useEffect, useMemo, useState } from 'react';
import { ArticleData, TocEntry } from '../types/encyclopedia';
import { VectorIllustration } from '../components/VectorIllustration';
import { AnnotatedFigure } from '../components/AnnotatedFigure';
import { audioPlayer, AudioTrack, stopAudio } from '../utils/audio';

interface Props {
  volumeTitle: string;
  categoryTitle: string;
  article: ArticleData;
  prevEntry: TocEntry | null;
  nextEntry: TocEntry | null;
  onNavigateEntry: (entry: TocEntry) => void;
  onBackToVolume: () => void;
  onOpenTocDrawer: () => void;
  unitLabId?: string;
  onOpenUnitLab?: (subcatId: string) => void;
  onQuizSolved: (articleId: string) => void;
}

export const ArticleView: React.FC<Props> = ({
  volumeTitle,
  categoryTitle,
  article,
  prevEntry,
  nextEntry,
  onNavigateEntry,
  onBackToVolume,
  unitLabId,
  onOpenUnitLab,
  onOpenTocDrawer,
  onQuizSolved
}) => {
  const [audioState, setAudioState] = useState<{ activeId: string | null; paused: boolean; missingId: string | null }>({
    activeId: null,
    paused: false,
    missingId: null
  });
  const [picked, setPicked] = useState<Record<number, number>>({});

  useEffect(() => {
    setPicked({});
    audioPlayer.subscribe(setAudioState);
    return () => stopAudio();
  }, [article.id]);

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

  return (
    <>
      <nav className="breadcrumb-bar" aria-label="当前位置">
        <span>{volumeTitle} › {categoryTitle} › {article.title}</span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="pill-btn warm" onClick={onOpenTocDrawer}>切换目录</button>
          <button className="pill-btn" onClick={onBackToVolume}>返回本卷</button>
        </div>
      </nav>

      <div className="article-wrap">
        <article className="article-main">
          <header className="article-hero">
            <div className="audio-toolbar">
              <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--deep)' }}>
                {audioState.activeId
                  ? audioState.paused ? '语音朗读已暂停' : '正在离线语音朗读（与正文逐字同步）'
                  : '支持全篇离线朗读，也可点击每段单独点读'}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className={`pill-btn ${audioState.activeId ? 'terra' : 'primary'}`} onClick={handlePlayAll}>
                  {audioState.activeId
                    ? audioState.paused ? '继续连播' : '暂停朗读'
                    : '整篇连播'}
                </button>
                {audioState.activeId && (
                  <button className="pill-btn" onClick={() => stopAudio()}>停止</button>
                )}
              </div>
            </div>

            {audioState.missingId === '__all__' && (
              <div style={{ fontSize: 13, color: '#9c421d', marginBottom: 10 }}>
                本篇离线音频正在生成中，音频就绪后即可整篇连播。
              </div>
            )}

            <div className="entry-badges">
              {(article.tags || []).map((t) => (
                <span key={t} className="badge badge-done">{t}</span>
              ))}
              {article.readMinutes && (
                <span className="badge badge-planned">约 {article.readMinutes} 分钟阅读</span>
              )}
            </div>

            <h1>{article.title}</h1>
            {article.subtitle && <p className="article-sub">{article.subtitle}</p>}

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
              <div className="article-visual">
                <VectorIllustration name={article.illustration} />
              </div>
            ) : null}
          </header>

          {article.sections.map((sec) => {
            const isCurrent = audioState.activeId === sec.id;
            return (
              <section key={sec.id} className={`section-card ${isCurrent ? 'reading' : ''}`}>
                <div className="section-head">
                  <h2>{sec.heading}</h2>
                  <button
                    className={`pill-btn ${isCurrent ? 'primary' : ''}`}
                    onClick={() => playOne(sec.id, sec.heading, sec.audio)}
                  >
                    {isCurrent ? (audioState.paused ? '继续本段' : '暂停本段') : '朗读本段'}
                  </button>
                </div>
                {audioState.missingId === sec.id && (
                  <div style={{ fontSize: 13, color: '#9c421d', marginBottom: 10 }}>
                    本段离线语音音频待生成，接入后即可与正文逐字同步朗读。
                  </div>
                )}
                {sec.image && (
                  <div style={{ marginBottom: 14 }}>
                    <AnnotatedFigure image={sec.image} />
                  </div>
                )}
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </section>
            );
          })}

          {article.scienceUpdates && article.scienceUpdates.length > 0 && (
            <section className="science-update-card" aria-label="科学新发现对比">
              <h2 className="science-update-title">科学新发现 · 与 90 年代原书对比</h2>
              {article.scienceUpdates.map((item, idx) => {
                const uid = `update-${idx}`;
                const isCurrent = audioState.activeId === uid;
                return (
                  <div key={idx} style={{ marginBottom: idx < article.scienceUpdates!.length - 1 ? 14 : 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 8 }}>
                      <div style={{ fontWeight: 800, fontSize: 15.5 }}>
                        {item.topic} {item.year ? `（${item.year}）` : ''}
                      </div>
                      {item.audio && (
                        <button
                          className={`pill-btn ${isCurrent ? 'primary' : ''}`}
                          onClick={() => playOne(uid, item.topic, item.audio)}
                        >
                          {isCurrent ? (audioState.paused ? '继续朗读' : '暂停') : '朗读更新'}
                        </button>
                      )}
                    </div>
                    <div className="compare-grid">
                      <div className="compare-box">
                        <div className="compare-label" style={{ color: 'var(--muted)' }}>90 年代原书说法</div>
                        <div>{item.era90s}</div>
                      </div>
                      <div className="compare-box" style={{ borderColor: '#a7d7b0' }}>
                        <div className="compare-label" style={{ color: 'var(--deep)' }}>当代科学共识</div>
                        <div>{item.today}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* 上一篇 / 下一篇连续阅读导航 */}
          <div className="prev-next-bar">
            {prevEntry ? (
              <button className="pill-btn" onClick={() => onNavigateEntry(prevEntry)}>
                ← 上一篇：{prevEntry.title}
              </button>
            ) : <span />}
            {nextEntry ? (
              <button className="pill-btn primary" onClick={() => onNavigateEntry(nextEntry)}>
                下一篇：{nextEntry.title} →
              </button>
            ) : unitLabId && onOpenUnitLab ? (
              <button className="pill-btn primary" onClick={() => onOpenUnitLab(unitLabId)}>
                本单元读完啦 · 进入巩固互动 →
              </button>
            ) : (
              <button className="pill-btn warm" onClick={onBackToVolume}>回到目录选下一章</button>
            )}
          </div>
        </article>

        <aside className="article-side">
          {article.didYouKnow && article.didYouKnow.length > 0 && (
            <section className="panel-card">
              <h3 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 900 }}>趣味小档案</h3>
              <ul className="fact-list">
                {article.didYouKnow.map((fact, idx) => (
                  <li key={idx}>{fact}</li>
                ))}
              </ul>
            </section>
          )}

          {article.quiz && article.quiz.length > 0 && (
            <section className="panel-card">
              <h3 style={{ margin: '0 0 12px', fontSize: 17, fontWeight: 900 }}>小百科问答</h3>
              {article.quiz.map((q, qi) => {
                const qid = `quiz-${qi}`;
                const isCurrent = audioState.activeId === qid;
                const chosen = picked[qi];
                const answered = chosen !== undefined;
                return (
                  <div key={qi} style={{ marginBottom: qi < article.quiz!.length - 1 ? 18 : 0 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.5 }}>{q.question}</div>
                      {q.audio && (
                        <button
                          className={`pill-btn ${isCurrent ? 'primary' : ''}`}
                          style={{ minHeight: 32, padding: '0 10px', fontSize: 12, flexShrink: 0 }}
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
            </section>
          )}
        </aside>
      </div>
    </>
  );
};
