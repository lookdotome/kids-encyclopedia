import React from 'react';
import { ArticleImage } from '../types/encyclopedia';
import { RichText } from './RichText';

// 高清重绘无字底图 + 前端清晰中文标注与虚线引线图层

const PROMPT_TAIL_RE = /[，,;；、\s]*(?:纯白底[^，。；,;]*|纯白背景[^，。；,;]*|画面无文字[^，。；,;]*|画面内不带[^，。；,;]*|无文字[^，。；,;]*|#FFFFFF[^，。；,;]*)/g;
function cleanCaption(raw?: string): string {
  if (!raw) return '';
  return raw.replace(PROMPT_TAIL_RE, '').replace(/[，,；;、\s]+$/, '');
}

export const AnnotatedFigure: React.FC<{ image: ArticleImage }> = ({ image }) => {
  const captionText = cleanCaption(image.caption);
  return (
    <figure style={{ margin: 0 }}>
      <div style={{ position: 'relative', borderRadius: 18, overflow: 'hidden', background: '#ffffff', border: '1px solid var(--border-line)' }}>
        <img
          src={`./${image.src}`}
          alt={image.alt}
          style={{ width: '100%', display: 'block', objectFit: 'cover' }}
        />
        {image.callouts && image.callouts.length > 0 && (
          <svg
            viewBox="0 0 1000 625"
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            {image.callouts.map((c, idx) => {
              const x = c.x * 10;
              const y = c.y * 6.25;
              const lx = c.lx * 10;
              const ly = c.ly * 6.25;
              const w = Math.max(88, c.label.length * 24 + 30);
              return (
                <g key={idx}>
                  <line x1={x} y1={y} x2={lx} y2={ly} stroke="rgba(29,29,31,0.55)" strokeWidth="4" strokeDasharray="8 6" />
                  <line x1={x} y1={y} x2={lx} y2={ly} stroke="#ffffff" strokeWidth="2" strokeDasharray="8 6" />
                  <circle cx={x} cy={y} r="7" fill="#007aff" stroke="#ffffff" strokeWidth="3" />
                  <rect x={lx - w / 2} y={ly - 19} width={w} height="38" rx="19" fill="rgba(255,255,255,0.95)" stroke="rgba(0,122,255,0.35)" strokeWidth="2" />
                  <text x={lx} y={ly + 6} textAnchor="middle" fill="#1d1d1f" fontSize="20" fontWeight="700">{c.label}</text>
                </g>
              );
            })}
          </svg>
        )}
      </div>
      {captionText && (
        <figcaption style={{ marginTop: 8, fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
          <RichText text={captionText} />
        </figcaption>
      )}
    </figure>
  );
};
