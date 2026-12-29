import React, { useEffect, useMemo, useState } from 'react';
import { UnitLabClassifyRound, UnitLabData, UnitLabOrderRound } from '../types/encyclopedia';
import { audioPlayer, stopAudio } from '../utils/audio';

interface Props {
  open: boolean;
  lab: UnitLabData | null;
  alreadyCompleted: boolean;
  onComplete: (labId: string) => void;
  onClose: () => void;
}

export const UnitLabModal: React.FC<Props> = ({
  open,
  lab,
  alreadyCompleted,
  onComplete,
  onClose
}) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [finished, setFinished] = useState(false);

  // Lock background scroll when modal is open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setRoundIdx(0);
    setFinished(false);
    if (lab?.introAudio) {
      audioPlayer.playSingle({ id: 'lab-intro', label: '引导', src: `./${lab.introAudio}` });
    }
    return () => {
      document.body.style.overflow = prev;
      stopAudio();
    };
  }, [open, lab?.id]);

  if (!open || !lab) return null;

  const round = lab.rounds[roundIdx];

  const playSound = (id: string, src?: string) => {
    if (!src) return;
    audioPlayer.playSingle({ id, label: id, src: `./${src}` });
  };

  const handleNext = () => {
    stopAudio();
    if (roundIdx < lab.rounds.length - 1) {
      setRoundIdx((i) => i + 1);
    } else {
      setFinished(true);
      onComplete(lab.id);
      playSound('lab-win', lab.badge.congratsAudio);
    }
  };

  const handleReplay = () => {
    stopAudio();
    setFinished(false);
    setRoundIdx(0);
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={lab.title}>
      <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div className="entry-badges" style={{ marginBottom: 4 }}>
              <span className="badge badge-update">单元巩固互动</span>
              {(alreadyCompleted || finished) && (
                <span className="badge badge-done">已点亮：{lab.badge.title}</span>
              )}
            </div>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>{lab.title}</h2>
          </div>
          <button className="pill-btn" onClick={onClose}>关闭</button>
        </div>

        <div className="modal-step-bar">
          {lab.rounds.map((r, idx) => (
            <button
              key={r.id}
              className={`filter-pill ${!finished && idx === roundIdx ? 'active' : ''}`}
              onClick={() => {
                stopAudio();
                setFinished(false);
                setRoundIdx(idx);
              }}
            >
              第 {idx + 1} 关
            </button>
          ))}
        </div>

        <div className="modal-body">
          {finished ? (
            <div className="lab-victory-box">
              <div className="lab-badge-pill">{lab.badge.title}</div>
              <h3 style={{ margin: '10px 0 8px', fontSize: 22, fontWeight: 900 }}>恭喜通关！</h3>
              <p style={{ margin: '0 0 18px', fontSize: 15.5, lineHeight: 1.7, color: 'var(--ink-soft)' }}>
                {lab.badge.congratsText}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button className="pill-btn primary" onClick={onClose}>完成并返回</button>
                <button className="pill-btn warm" onClick={handleReplay}>再玩一次</button>
              </div>
            </div>
          ) : round.type === 'classify' ? (
            <ClassifyRoundView
              key={round.id}
              round={round}
              onPlay={playSound}
              onNext={handleNext}
              isLast={roundIdx === lab.rounds.length - 1}
            />
          ) : (
            <OrderRoundView
              key={round.id}
              round={round}
              onPlay={playSound}
              onNext={handleNext}
              isLast={roundIdx === lab.rounds.length - 1}
            />
          )}
        </div>
      </div>
    </div>
  );
};

const ClassifyRoundView: React.FC<{
  round: UnitLabClassifyRound;
  onPlay: (id: string, src?: string) => void;
  onNext: () => void;
  isLast: boolean;
}> = ({ round, onPlay, onNext, isLast }) => {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState<string>(round.items[0]?.id || '');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const remaining = round.items.filter((it) => !placed[it.id]);
  const allDone = remaining.length === 0;
  const activeItem = remaining.find((it) => it.id === activeId) || remaining[0];

  const pickBucket = (bucketId: string) => {
    if (!activeItem) return;
    if (activeItem.bucketId === bucketId) {
      const nextPlaced = { ...placed, [activeItem.id]: bucketId };
      setPlaced(nextPlaced);
      const nextRem = round.items.filter((it) => !nextPlaced[it.id]);
      if (nextRem.length === 0) {
        setFeedback({ ok: true, text: round.successText });
        onPlay(`${round.id}-ok`, round.successAudio);
      } else {
        setActiveId(nextRem[0].id);
        setFeedback({ ok: true, text: activeItem.correctText });
      }
    } else {
      setFeedback({ ok: false, text: activeItem.wrongHint });
    }
  };

  return (
    <div className="lab-stage-box">
      <div className="section-head" style={{ marginBottom: 8, paddingBottom: 8 }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>{round.title}</h3>
        {round.instructionAudio && (
          <button className="pill-btn" onClick={() => onPlay(round.id, round.instructionAudio)}>听题目</button>
        )}
      </div>
      <p style={{ margin: '0 0 12px', fontSize: 15, color: 'var(--ink-soft)' }}>{round.instruction}</p>

      {!allDone && (
        <div className="lab-items-pool">
          {remaining.map((it) => (
            <button
              key={it.id}
              className={`lab-item-chip ${activeItem?.id === it.id ? 'selected' : ''}`}
              onClick={() => setActiveId(it.id)}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}

      <div className="lab-buckets-grid">
        {round.buckets.map((b) => {
          const list = round.items.filter((it) => placed[it.id] === b.id);
          return (
            <button
              key={b.id}
              className="lab-bucket-card"
              onClick={() => !allDone && pickBucket(b.id)}
              disabled={allDone}
            >
              <div style={{ fontSize: 16.5, fontWeight: 900, color: 'var(--deep)', marginBottom: 3 }}>{b.label}</div>
              {b.hint && <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 8 }}>{b.hint}</div>}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, justifyContent: 'center' }}>
                {list.length === 0 ? (
                  <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>点击放入</span>
                ) : (
                  list.map((it) => <span key={it.id} className="badge badge-done">✓ {it.label}</span>)
                )}
              </div>
            </button>
          );
        })}
      </div>

      {feedback && <div className={`lab-feedback ${feedback.ok ? 'ok' : 'warn'}`}>{feedback.text}</div>}

      {allDone && (
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
          <button className="pill-btn primary" onClick={onNext}>
            {isLast ? '领取单元徽章 →' : '进入下一关 →'}
          </button>
        </div>
      )}
    </div>
  );
};

const OrderRoundView: React.FC<{
  round: UnitLabOrderRound;
  onPlay: (id: string, src?: string) => void;
  onNext: () => void;
  isLast: boolean;
}> = ({ round, onPlay, onNext, isLast }) => {
  const shuffled = useMemo(() => {
    const arr = [...round.items];
    if (arr.length > 2) {
      const mid = Math.floor(arr.length / 2);
      return [...arr.slice(mid), ...arr.slice(0, mid)].reverse();
    }
    return arr.reverse();
  }, [round.id]);

  const [order, setOrder] = useState<string[]>([]);
  const [checked, setChecked] = useState<{ ok: boolean; text: string } | null>(null);

  const verify = () => {
    const ok =
      order.length === round.correctOrder.length &&
      round.correctOrder.every((id, i) => order[i] === id);
    if (ok) {
      setChecked({ ok: true, text: round.successText });
      onPlay(`${round.id}-ok`, round.successAudio);
    } else {
      setChecked({ ok: false, text: round.wrongText });
      onPlay(`${round.id}-err`, round.wrongAudio);
    }
  };

  return (
    <div className="lab-stage-box">
      <div className="section-head" style={{ marginBottom: 8, paddingBottom: 8 }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>{round.title}</h3>
        {round.instructionAudio && (
          <button className="pill-btn" onClick={() => onPlay(round.id, round.instructionAudio)}>听题目</button>
        )}
      </div>
      <p style={{ margin: '0 0 10px', fontSize: 15, color: 'var(--ink-soft)' }}>{round.instruction}</p>
      {round.directionLabel && (
        <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--deep)', marginBottom: 10 }}>
          方向：{round.directionLabel}
        </div>
      )}

      <div className="lab-seq-slots">
        {round.correctOrder.map((_, idx) => {
          const sid = order[idx];
          const item = round.items.find((x) => x.id === sid);
          return (
            <React.Fragment key={idx}>
              <button
                className={`lab-seq-slot ${item ? 'filled' : ''}`}
                onClick={() => {
                  if (!item) return;
                  setChecked(null);
                  setOrder((prev) => prev.filter((_, i) => i !== idx));
                }}
                disabled={!item}
              >
                <div style={{ fontSize: 11, color: 'var(--muted)', fontWeight: 700 }}>第 {idx + 1} 步</div>
                <div style={{ fontSize: 14.5, fontWeight: 800, marginTop: 2 }}>
                  {item ? item.label : '点下方填入'}
                </div>
              </button>
              {idx < round.correctOrder.length - 1 && <span className="lab-seq-arrow">→</span>}
            </React.Fragment>
          );
        })}
      </div>

      <div className="lab-items-pool" style={{ marginTop: 12 }}>
        {shuffled.map((it) => {
          const used = order.includes(it.id);
          return (
            <button
              key={it.id}
              className={`lab-item-chip ${used ? 'used' : ''}`}
              disabled={used}
              onClick={() => {
                setChecked(null);
                setOrder((prev) => [...prev, it.id]);
              }}
            >
              {it.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
        <button
          className="pill-btn primary"
          onClick={verify}
          disabled={order.length !== round.correctOrder.length}
        >
          检查顺序
        </button>
        <button className="pill-btn" onClick={() => { setOrder([]); setChecked(null); }}>
          清空重排
        </button>
      </div>

      {checked && <div className={`lab-feedback ${checked.ok ? 'ok' : 'warn'}`}>{checked.text}</div>}

      {checked?.ok && (
        <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
          <button className="pill-btn primary" onClick={onNext}>
            {isLast ? '领取单元徽章 →' : '进入下一关 →'}
          </button>
        </div>
      )}
    </div>
  );
};
