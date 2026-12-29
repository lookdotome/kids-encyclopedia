import React, { useEffect, useMemo, useState } from 'react';
import { LabClassifyStage, LabSequenceStage, LabSliderStage, UnitLabData } from '../types/encyclopedia';
import { audioPlayer, stopAudio } from '../utils/audio';
import { RichText } from './RichText';

interface Props {
  open: boolean;
  lab: UnitLabData | null;
  alreadyCompleted: boolean;
  onComplete: (labId: string) => void;
  onClose: () => void;
}

export const UnitLabModal: React.FC<Props> = ({ open, lab, alreadyCompleted, onComplete, onClose }) => {
  const [stageIdx, setStageIdx] = useState(0);
  const [doneStages, setDoneStages] = useState<Record<number, boolean>>({});
  const [victory, setVictory] = useState(false);
  const [audioState, setAudioState] = useState<{ activeId: string | null; paused: boolean; missingId: string | null }>({
    activeId: null,
    paused: false,
    missingId: null
  });

  // Classify state
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [classifyMsg, setClassifyMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Sequence state
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [seqMsg, setSeqMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Slider state
  const [sliderVal, setSliderVal] = useState<number>(500);
  const [sliderTouched, setSliderTouched] = useState(false);

  const stage = lab?.stages[stageIdx];

  const resetAll = (targetLab: UnitLabData | null) => {
    stopAudio();
    setStageIdx(0);
    setDoneStages({});
    setVictory(false);
    setSelectedItemId(null);
    setPlaced({});
    setClassifyMsg(null);
    setPickedIds([]);
    setSeqMsg(null);
    const s = targetLab?.stages.find((x) => x.type === 'slider') as LabSliderStage | undefined;
    setSliderVal(s?.defaultValue ?? 500);
    setSliderTouched(false);
  };

  useEffect(() => {
    if (!open) {
      stopAudio();
      return;
    }
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    resetAll(lab);
    audioPlayer.subscribe(setAudioState);
    return () => {
      document.body.style.overflow = prev;
      stopAudio();
    };
  }, [open, lab?.id]);

  useEffect(() => {
    if (!stage) return;
    setSelectedItemId(null);
    setClassifyMsg(null);
    setSeqMsg(null);
    if (stage.type === 'slider') {
      setSliderVal(stage.defaultValue);
    }
  }, [stageIdx, stage?.id]);

  const shuffledSteps = useMemo(() => {
    if (!stage || stage.type !== 'sequence') return [];
    const arr = [...stage.steps];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = (i * 7 + 3) % (i + 1);
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [stage?.id]);

  if (!open || !lab || !stage) return null;

  const playClip = (id: string, label: string, src?: string) => {
    if (!src) return;
    if (audioState.activeId === id) {
      audioPlayer.togglePause();
      return;
    }
    audioPlayer.playSingle({ id, label, src: `./${src}` });
  };

  const markStageDone = (idx: number, successAudio?: string) => {
    setDoneStages((prev) => ({ ...prev, [idx]: true }));
    if (successAudio) {
      audioPlayer.playSingle({ id: `ok-${idx}`, label: '过关', src: `./${successAudio}` });
    }
  };

  const goNext = () => {
    stopAudio();
    if (stageIdx < lab.stages.length - 1) {
      setStageIdx((i) => i + 1);
    } else {
      setVictory(true);
      onComplete(lab.id);
      if (lab.victoryAudio) {
        audioPlayer.playSingle({ id: 'victory', label: '通关', src: `./${lab.victoryAudio}` });
      }
    }
  };

  const handlePlaceIntoBucket = (st: LabClassifyStage, bucketId: string) => {
    const remaining = st.items.filter((it) => !placed[it.id]);
    const targetId = selectedItemId || remaining[0]?.id;
    if (!targetId) return;
    const item = st.items.find((it) => it.id === targetId);
    if (!item) return;

    if (item.bucketId === bucketId) {
      const nextPlaced = { ...placed, [item.id]: bucketId };
      setPlaced(nextPlaced);
      setSelectedItemId(null);
      const allDone = st.items.every((it) => nextPlaced[it.id]);
      if (allDone) {
        setClassifyMsg({ ok: true, text: st.successText });
        markStageDone(stageIdx, st.successAudio);
      } else {
        setClassifyMsg({ ok: true, text: item.fact });
      }
    } else {
      setClassifyMsg({ ok: false, text: st.wrongHint });
      if (st.wrongAudio) {
        audioPlayer.playSingle({ id: 'st1-wrong', label: '提示', src: `./${st.wrongAudio}` });
      }
    }
  };

  const handlePickStep = (st: LabSequenceStage, stepId: string) => {
    if (doneStages[stageIdx] || pickedIds.includes(stepId)) return;
    const next = [...pickedIds, stepId];
    setPickedIds(next);
    setSeqMsg(null);
    if (next.length === st.steps.length) {
      const ok = st.steps.every((s, idx) => s.id === next[idx]);
      if (ok) {
        setSeqMsg({ ok: true, text: st.successText });
        markStageDone(stageIdx, st.successAudio);
      } else {
        setSeqMsg({ ok: false, text: st.wrongHint });
        if (st.wrongAudio) {
          audioPlayer.playSingle({ id: 'st2-wrong', label: '提示', src: `./${st.wrongAudio}` });
        }
      }
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={lab.title}>
      <div className="modal-card modal-card-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge badge-update">单元巩固互动</span>
            <h2 style={{ margin: '4px 0 0', fontSize: 19, fontWeight: 900 }}>{lab.title}</h2>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="pill-btn" onClick={() => resetAll(lab)}>重玩</button>
            <button className="pill-btn" onClick={onClose}>关闭</button>
          </div>
        </div>

        <div className="modal-step-bar">
          {lab.stages.map((st, idx) => (
            <button
              key={st.id}
              className={`pill-btn ${!victory && idx === stageIdx ? 'primary' : ''}`}
              style={{ minHeight: 34, fontSize: 13 }}
              onClick={() => { stopAudio(); setVictory(false); setStageIdx(idx); }}
            >
              {doneStages[idx] ? '✓ ' : ''}第 {idx + 1} 关
            </button>
          ))}
        </div>

        <div className="modal-body">
          {victory ? (
            <div className="panel-card" style={{ textAlign: 'center', padding: '26px 20px' }}>
              <div className="badge badge-done" style={{ fontSize: 14, padding: '6px 14px', marginBottom: 10 }}>
                ★ 获得徽章：{lab.badgeName}
              </div>
              <h3 style={{ margin: '8px 0 10px', fontSize: 22, fontWeight: 900 }}>
                {alreadyCompleted ? '再次通关！记忆更牢啦' : '第 1 小单元全部通关！'}
              </h3>
              <p style={{ maxWidth: 500, margin: '0 auto 18px', fontSize: 15.5, lineHeight: 1.7, color: 'var(--ink-soft)' }}>
                {lab.victoryText}
              </p>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button className="pill-btn" onClick={() => resetAll(lab)}>再玩一次</button>
                <button className="pill-btn primary" onClick={onClose}>返回词条阅读</button>
              </div>
            </div>
          ) : (
            <div className="panel-card" style={{ marginBottom: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
                <h3 style={{ margin: 0, fontSize: 17.5, fontWeight: 900 }}>{stage.title}</h3>
                {stage.audio && (
                  <button
                    className={`mini-audio-btn ${audioState.activeId === stage.id ? 'playing' : ''}`}
                    onClick={() => playClip(stage.id, stage.title, stage.audio)}
                  >
                    {audioState.activeId === stage.id ? (audioState.paused ? '继续' : '暂停') : '听题目'}
                  </button>
                )}
              </div>
              <p style={{ margin: '0 0 14px', fontSize: 14.5, lineHeight: 1.6, color: 'var(--ink-soft)' }}>
                <RichText text={stage.instruction} />
              </p>

              {/* 第 1 关：归类 */}
              {stage.type === 'classify' && (() => {
                const remaining = stage.items.filter((it) => !placed[it.id]);
                const activeId = selectedItemId || remaining[0]?.id || null;
                return (
                  <>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
                      {remaining.map((it) => (
                        <button
                          key={it.id}
                          className={`lab-chip ${it.image ? 'has-img' : ''} ${activeId === it.id ? 'selected' : ''}`}
                          onClick={() => setSelectedItemId(it.id)}
                        >
                          {it.image && <img className="lab-chip-img" src={`./${it.image}`} alt={it.label} />}
                          <span>{it.label}</span>
                        </button>
                      ))}
                      {remaining.length === 0 && (
                        <span className="badge badge-done">所有成员已归位！</span>
                      )}
                    </div>

                    <div className="lab-buckets">
                      {stage.buckets.map((b) => {
                        const inside = stage.items.filter((it) => placed[it.id] === b.id);
                        return (
                          <button
                            key={b.id}
                            className="lab-bucket"
                            onClick={() => handlePlaceIntoBucket(stage, b.id)}
                          >
                            <div style={{ fontWeight: 900, fontSize: 15.5, color: 'var(--ink)' }}>{b.label}</div>
                            {b.hint && <div style={{ fontSize: 12, color: 'var(--muted)', margin: '3px 0 8px' }}>{b.hint}</div>}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                              {inside.map((it) => (
                                <span key={it.id} className="badge badge-done lab-placed-pill">
                                  {it.image && <img className="lab-mini-thumb" src={`./${it.image}`} alt={it.label} />}
                                  {it.label}
                                </span>
                              ))}
                              {inside.length === 0 && (
                                <span style={{ fontSize: 12, color: 'var(--muted)' }}>点击放入</span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {classifyMsg && (
                      <div className={`lab-feedback ${classifyMsg.ok ? 'ok' : 'err'}`}>{classifyMsg.text}</div>
                    )}
                  </>
                );
              })()}

              {/* 第 2 关：排序 */}
              {stage.type === 'sequence' && (
                <>
                  <div className="lab-order-slots">
                    {stage.steps.map((_, idx) => {
                      const pid = pickedIds[idx];
                      const step = stage.steps.find((s) => s.id === pid);
                      return (
                        <div key={idx} className={`lab-slot ${step ? 'filled' : ''}`}>
                          <span className="lab-slot-num">{idx + 1}</span>
                          {step?.image && <img className="lab-slot-img" src={`./${step.image}`} alt={step.label} />}
                          <span>{step ? step.label : '待选择'}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '12px 0' }}>
                    {shuffledSteps.map((s) => (
                      <button
                        key={s.id}
                        className={`lab-chip ${s.image ? 'has-img' : ''}`}
                        disabled={pickedIds.includes(s.id) || !!doneStages[stageIdx]}
                        style={{ opacity: pickedIds.includes(s.id) ? 0.35 : 1 }}
                        onClick={() => handlePickStep(stage, s.id)}
                      >
                        {s.image && <img className="lab-chip-img" src={`./${s.image}`} alt={s.label} />}
                        <span>{s.label}</span>
                      </button>
                    ))}
                  </div>

                  {!doneStages[stageIdx] && pickedIds.length > 0 && (
                    <button className="pill-btn" style={{ minHeight: 34, fontSize: 13 }} onClick={() => { setPickedIds([]); setSeqMsg(null); }}>
                      重新排顺序
                    </button>
                  )}

                  {seqMsg && (
                    <div className={`lab-feedback ${seqMsg.ok ? 'ok' : 'err'}`}>{seqMsg.text}</div>
                  )}
                </>
              )}

              {/* 第 3 关：500→50→5→0.5 公斤生物能量金字塔滑块实验 */}
              {stage.type === 'slider' && (
                <div>
                  <div className="pyramid-slider-bar">
                    <span style={{ fontWeight: 800, fontSize: 14.5 }}>
                      底层水草重量：<strong style={{ color: 'var(--brand)', fontSize: 18 }}>{sliderVal}</strong> {stage.unit}
                    </span>
                    <input
                      type="range"
                      min={stage.min}
                      max={stage.max}
                      step={stage.step}
                      value={sliderVal}
                      aria-label="调整底层水草重量"
                      onChange={(e) => {
                        setSliderVal(Number(e.target.value));
                        if (!sliderTouched) {
                          setSliderTouched(true);
                          markStageDone(stageIdx, stage.conclusionAudio);
                        }
                      }}
                      style={{ flex: 1, minWidth: 160, accentColor: 'var(--brand)' }}
                    />
                  </div>

                  <div className="pyramid-stack">
                    {stage.tiers.map((t, idx) => {
                      const val = Number((sliderVal * t.ratio).toFixed(2));
                      const widthPct = 42 + idx * 19;
                      return (
                        <div
                          key={t.label}
                          className="pyramid-tier"
                          style={{ width: `${widthPct}%`, background: t.color }}
                        >
                          <span className="pyramid-tier-label">
                            {t.image && <img className="pyramid-tier-img" src={`./${t.image}`} alt={t.label} />}
                            <span>{t.label}</span>
                          </span>
                          <strong className="pyramid-tier-val">{val} {stage.unit}</strong>
                        </div>
                      );
                    })}
                  </div>

                  <div className="lab-feedback ok" style={{ marginTop: 12 }}>
                    {stage.conclusion}
                  </div>

                  {!doneStages[stageIdx] && (
                    <div style={{ marginTop: 10, textAlign: 'right' }}>
                      <button
                        className="pill-btn primary"
                        onClick={() => {
                          setSliderTouched(true);
                          markStageDone(stageIdx, stage.conclusionAudio);
                        }}
                      >
                        我看懂十分之一规律了！
                      </button>
                    </div>
                  )}
                </div>
              )}

              {doneStages[stageIdx] && (
                <div style={{ marginTop: 14, display: 'flex', justifyContent: 'flex-end' }}>
                  <button className="pill-btn primary" onClick={goNext}>
                    {stageIdx < lab.stages.length - 1 ? '进入下一关 →' : '领取单元徽章 →'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
