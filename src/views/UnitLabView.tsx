import React, { useEffect, useMemo, useState } from 'react';
import {
  LabClassifyStage,
  LabSequenceStage,
  LabSliderStage,
  UnitLabData
} from '../types/encyclopedia';
import { audioPlayer, stopAudio } from '../utils/audio';

interface Props {
  volumeTitle: string;
  lab: UnitLabData;
  alreadyCompleted: boolean;
  onComplete: (labId: string) => void;
  onBackToVolume: () => void;
}

export const UnitLabView: React.FC<Props> = ({
  volumeTitle,
  lab,
  alreadyCompleted,
  onComplete,
  onBackToVolume
}) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    setStageIdx(0);
    setFinished(false);
    return () => stopAudio();
  }, [lab.id]);

  const stage = lab.stages[stageIdx];

  const playOptional = (id: string, src?: string) => {
    if (!src) return;
    audioPlayer.playSingle({ id, label: id, src: `./${src}` });
  };

  const handleStagePassed = () => {
    if (stageIdx < lab.stages.length - 1) {
      setStageIdx((i) => i + 1);
    } else {
      setFinished(true);
      onComplete(lab.id);
      playOptional('lab-victory', lab.victoryAudio);
    }
  };

  return (
    <>
      <nav className="breadcrumb-bar" aria-label="单元巩固导航">
        <span>{volumeTitle} › {lab.title}</span>
        <button className="pill-btn" onClick={onBackToVolume}>返回本卷目录</button>
      </nav>

      <section className="panel-card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <div>
            <div className="entry-badges" style={{ marginBottom: 6 }}>
              <span className="badge badge-update">单元巩固互动</span>
              {(alreadyCompleted || finished) && (
                <span className="badge badge-done">已获徽章：{lab.badgeName}</span>
              )}
            </div>
            <h1 style={{ margin: '0 0 4px', fontSize: 25, fontWeight: 900 }}>{lab.title}</h1>
            <p style={{ margin: 0, fontSize: 14.5, color: 'var(--ink-soft)' }}>{lab.subtitle}</p>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {lab.stages.map((st, idx) => (
              <button
                key={st.id}
                className={`filter-pill ${!finished && idx === stageIdx ? 'active' : ''}`}
                onClick={() => {
                  stopAudio();
                  setFinished(false);
                  setStageIdx(idx);
                }}
              >
                第 {idx + 1} 关
              </button>
            ))}
          </div>
        </div>

        {finished ? (
          <div className="lab-victory-box">
            <div className="lab-badge-pill">{lab.badgeName}</div>
            <h2 style={{ margin: '10px 0 8px', fontSize: 24, fontWeight: 900 }}>本单元巩固通关！</h2>
            <p style={{ margin: '0 0 18px', fontSize: 16, lineHeight: 1.7, color: 'var(--ink-soft)' }}>
              {lab.victoryText}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button className="pill-btn primary" onClick={onBackToVolume}>回到目录继续阅读</button>
              <button
                className="pill-btn warm"
                onClick={() => {
                  setFinished(false);
                  setStageIdx(0);
                }}
              >
                再玩一次
              </button>
            </div>
          </div>
        ) : stage.type === 'classify' ? (
          <ClassifyStageView
            key={stage.id}
            stage={stage}
            onPlayAudio={playOptional}
            onNext={handleStagePassed}
            isLast={stageIdx === lab.stages.length - 1}
          />
        ) : stage.type === 'sequence' ? (
          <SequenceStageView
            key={stage.id}
            stage={stage}
            onPlayAudio={playOptional}
            onNext={handleStagePassed}
            isLast={stageIdx === lab.stages.length - 1}
          />
        ) : (
          <SliderStageView
            key={stage.id}
            stage={stage}
            onPlayAudio={playOptional}
            onNext={handleStagePassed}
            isLast={stageIdx === lab.stages.length - 1}
          />
        )}
      </section>
    </>
  );
};

const ClassifyStageView: React.FC<{
  stage: LabClassifyStage;
  onPlayAudio: (id: string, src?: string) => void;
  onNext: () => void;
  isLast: boolean;
}> = ({ stage, onPlayAudio, onNext, isLast }) => {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [activeItemId, setActiveItemId] = useState<string>(stage.items[0]?.id || '');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const remaining = stage.items.filter((it) => !placed[it.id]);
  const allDone = remaining.length === 0;
  const activeItem = remaining.find((it) => it.id === activeItemId) || remaining[0];

  const handlePickBucket = (bucketId: string) => {
    if (!activeItem) return;
    if (activeItem.bucketId === bucketId) {
      const nextPlaced = { ...placed, [activeItem.id]: bucketId };
      setPlaced(nextPlaced);
      const nextRem = stage.items.filter((it) => !nextPlaced[it.id]);
      if (nextRem.length === 0) {
        setFeedback({ ok: true, text: stage.successText });
        onPlayAudio(`${stage.id}-ok`, stage.successAudio);
      } else {
        setActiveItemId(nextRem[0].id);
        setFeedback({ ok: true, text: `放对啦！${activeItem.fact}` });
      }
    } else {
      setFeedback({ ok: false, text: `${activeItem.label} 不属于这一类哦。${stage.wrongHint}` });
      onPlayAudio(`${stage.id}-wrong`, stage.wrongAudio);
    }
  };

  return (
    <div className="lab-stage-box">
      <div className="section-head">
        <h2>{stage.title}</h2>
        {stage.audio && (
          <button className="pill-btn" onClick={() => onPlayAudio(stage.id, stage.audio)}>听题目</button>
        )}
      </div>
      <p style={{ margin: '0 0 14px', fontSize: 16, color: 'var(--ink-soft)' }}>{stage.instruction}</p>

      {!allDone && (
        <div className="lab-items-pool">
          {remaining.map((it) => (
            <button
              key={it.id}
              className={`lab-item-chip ${activeItem?.id === it.id ? 'selected' : ''}`}
              onClick={() => setActiveItemId(it.id)}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}

      <div className="lab-buckets-grid">
        {stage.buckets.map((b) => {
          const itemsInBucket = stage.items.filter((it) => placed[it.id] === b.id);
          return (
            <button
              key={b.id}
              className="lab-bucket-card"
              onClick={() => !allDone && handlePickBucket(b.id)}
              disabled={allDone}
            >
              <div style={{ fontSize: 17, fontWeight: 900, color: 'var(--deep)', marginBottom: 4 }}>{b.label}</div>
              {b.hint && <div style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 10 }}>{b.hint}</div>}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                {itemsInBucket.length === 0 ? (
                  <span style={{ fontSize: 13, color: 'var(--muted)' }}>点这里放入</span>
                ) : (
                  itemsInBucket.map((it) => (
                    <span key={it.id} className="badge badge-done">✓ {it.label}</span>
                  ))
                )}
              </div>
            </button>
          );
        })}
      </div>

      {feedback && (
        <div className={`lab-feedback ${feedback.ok ? 'ok' : 'warn'}`}>{feedback.text}</div>
      )}

      {allDone && (
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
          <button className="pill-btn primary" onClick={onNext}>
            {isLast ? '领取单元徽章 →' : '进入下一关 →'}
          </button>
        </div>
      )}
    </div>
  );
};

const SequenceStageView: React.FC<{
  stage: LabSequenceStage;
  onPlayAudio: (id: string, src?: string) => void;
  onNext: () => void;
  isLast: boolean;
}> = ({ stage, onPlayAudio, onNext, isLast }) => {
  // Deterministic shuffled order distinct from answer
  const shuffled = useMemo(() => {
    const arr = [...stage.steps];
    if (arr.length > 2) {
      const mid = Math.floor(arr.length / 2);
      return [...arr.slice(mid), ...arr.slice(0, mid)].reverse();
    }
    return arr.reverse();
  }, [stage.id]);

  const [order, setOrder] = useState<string[]>([]);
  const [checked, setChecked] = useState<{ ok: boolean; text: string } | null>(null);

  const toggleAdd = (id: string) => {
    if (order.includes(id)) return;
    setChecked(null);
    setOrder((prev) => [...prev, id]);
  };

  const removeAt = (idx: number) => {
    setChecked(null);
    setOrder((prev) => prev.filter((_, i) => i !== idx));
  };

  const verify = () => {
    const ok = order.length === stage.steps.length && stage.steps.every((s, i) => order[i] === s.id);
    if (ok) {
      setChecked({ ok: true, text: stage.successText });
      onPlayAudio(`${stage.id}-ok`, stage.successAudio);
    } else {
      setChecked({ ok: false, text: stage.wrongHint });
      onPlayAudio(`${stage.id}-wrong`, stage.wrongAudio);
    }
  };

  return (
    <div className="lab-stage-box">
      <div className="section-head">
        <h2>{stage.title}</h2>
        {stage.audio && (
          <button className="pill-btn" onClick={() => onPlayAudio(stage.id, stage.audio)}>听题目</button>
        )}
      </div>
      <p style={{ margin: '0 0 14px', fontSize: 16, color: 'var(--ink-soft)' }}>{stage.instruction}</p>

      <div className="lab-seq-slots">
        {stage.steps.map((_, idx) => {
          const sid = order[idx];
          const stepObj = stage.steps.find((s) => s.id === sid);
          return (
            <React.Fragment key={idx}>
              <button
                className={`lab-seq-slot ${stepObj ? 'filled' : ''}`}
                onClick={() => stepObj && removeAt(idx)}
                disabled={!stepObj}
              >
                <div style={{ fontSize: 11.5, color: 'var(--muted)', fontWeight: 700 }}>第 {idx + 1} 环</div>
                <div style={{ fontSize: 15.5, fontWeight: 800, marginTop: 2 }}>
                  {stepObj ? stepObj.label : '点下方填入'}
                </div>
              </button>
              {idx < stage.steps.length - 1 && <span className="lab-seq-arrow">→</span>}
            </React.Fragment>
          );
        })}
      </div>

      <div className="lab-items-pool" style={{ marginTop: 14 }}>
        {shuffled.map((s) => {
          const used = order.includes(s.id);
          return (
            <button
              key={s.id}
              className={`lab-item-chip ${used ? 'used' : ''}`}
              onClick={() => toggleAdd(s.id)}
              disabled={used}
            >
              {s.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
        <button
          className="pill-btn primary"
          onClick={verify}
          disabled={order.length !== stage.steps.length}
        >
          检查顺序
        </button>
        <button className="pill-btn" onClick={() => { setOrder([]); setChecked(null); }}>
          清空重排
        </button>
      </div>

      {checked && (
        <div className={`lab-feedback ${checked.ok ? 'ok' : 'warn'}`}>{checked.text}</div>
      )}

      {checked?.ok && (
        <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
          <button className="pill-btn primary" onClick={onNext}>
            {isLast ? '领取单元徽章 →' : '进入下一关 →'}
          </button>
        </div>
      )}
    </div>
  );
};

const SliderStageView: React.FC<{
  stage: LabSliderStage;
  onPlayAudio: (id: string, src?: string) => void;
  onNext: () => void;
  isLast: boolean;
}> = ({ stage, onPlayAudio, onNext, isLast }) => {
  const [val, setVal] = useState(stage.defaultValue);

  return (
    <div className="lab-stage-box">
      <div className="section-head">
        <h2>{stage.title}</h2>
        {stage.audio && (
          <button className="pill-btn" onClick={() => onPlayAudio(stage.id, stage.audio)}>听说明</button>
        )}
      </div>
      <p style={{ margin: '0 0 14px', fontSize: 16, color: 'var(--ink-soft)' }}>{stage.instruction}</p>

      <div style={{ padding: '14px 16px', borderRadius: 14, background: 'var(--paper)', border: '1px solid var(--line)', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, marginBottom: 8 }}>
          <span>底层起点数量</span>
          <span style={{ color: 'var(--deep)', fontSize: 18 }}>{val} {stage.unit}</span>
        </div>
        <input
          type="range"
          min={stage.min}
          max={stage.max}
          step={stage.step}
          value={val}
          onChange={(e) => setVal(Number(e.target.value))}
          style={{ width: '100%', accentColor: '#2f5e36', height: 28 }}
        />
      </div>

      <div className="lab-pyramid">
        {stage.tiers.map((tier, idx) => {
          const amount = +(val * tier.ratio).toFixed(2);
          const widthPct = 36 + (idx / Math.max(1, stage.tiers.length - 1)) * 64;
          return (
            <div
              key={tier.label}
              className="lab-pyramid-tier"
              style={{ width: `${widthPct}%`, background: tier.color }}
            >
              <span>{tier.label}</span>
              <strong>{amount} {stage.unit}</strong>
            </div>
          );
        })}
      </div>

      <div className="lab-feedback ok" style={{ marginTop: 14 }}>
        {stage.conclusion}
      </div>

      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
        {stage.conclusionAudio && (
          <button className="pill-btn" onClick={() => onPlayAudio(`${stage.id}-c`, stage.conclusionAudio)}>
            听结论
          </button>
        )}
        <button className="pill-btn primary" onClick={onNext}>
          {isLast ? '完成并领取单元徽章 →' : '进入下一关 →'}
        </button>
      </div>
    </div>
  );
};
