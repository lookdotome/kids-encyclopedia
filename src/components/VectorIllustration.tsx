import React from 'react';

// 统一干净的现代科普扁平矢量插画（零厚涂 AI 滤镜，纯 SVG 矢量线条与柔和苹果配色）
export const VectorIllustration: React.FC<{ name: string; className?: string }> = ({ name, className }) => {
  if (name === 'nature') {
    return (
      <svg viewBox="0 0 120 120" className={className} width="84" height="84" aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill="#e6f8ec" />
        <circle cx="88" cy="34" r="11" fill="#ffd447" />
        <path d="M16 86 L46 44 L72 86 Z" fill="#4cd964" />
        <path d="M46 44 L55 58 L46 54 L38 59 Z" fill="#ffffff" />
        <path d="M48 86 L78 52 L106 86 Z" fill="#28a745" />
        <path d="M14 86 Q60 98 106 86 L106 96 Q60 108 14 96 Z" fill="#5ac8fa" />
      </svg>
    );
  }
  if (name === 'science') {
    return (
      <svg viewBox="0 0 120 120" className={className} width="84" height="84" aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill="#e6f2ff" />
        <ellipse cx="60" cy="60" rx="34" ry="14" fill="none" stroke="#007aff" strokeWidth="4" transform="rotate(30 60 60)" />
        <ellipse cx="60" cy="60" rx="34" ry="14" fill="none" stroke="#5ac8fa" strokeWidth="4" transform="rotate(-30 60 60)" />
        <circle cx="60" cy="60" r="9" fill="#007aff" />
        <circle cx="86" cy="46" r="5" fill="#ff9500" />
      </svg>
    );
  }
  if (name === 'society') {
    return (
      <svg viewBox="0 0 120 120" className={className} width="84" height="84" aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill="#fff4e5" />
        <rect x="26" y="54" width="68" height="36" rx="8" fill="#ff9500" />
        <polygon points="20,56 60,26 100,56" fill="#ff6b00" />
        <rect x="38" y="64" width="12" height="26" rx="3" fill="#fff" />
        <rect x="54" y="64" width="12" height="26" rx="3" fill="#fff" />
        <rect x="70" y="64" width="12" height="26" rx="3" fill="#fff" />
      </svg>
    );
  }
  if (name === 'culture') {
    return (
      <svg viewBox="0 0 120 120" className={className} width="84" height="84" aria-hidden="true">
        <circle cx="60" cy="60" r="52" fill="#f5ebff" />
        <rect x="28" y="34" width="32" height="52" rx="6" fill="#af52de" />
        <rect x="60" y="34" width="32" height="52" rx="6" fill="#c77dff" />
        <line x1="60" y1="34" x2="60" y2="86" stroke="#fff" strokeWidth="3" />
        <circle cx="44" cy="52" r="6" fill="#ffd447" />
        <rect x="68" y="48" width="16" height="4" rx="2" fill="#fff" />
        <rect x="68" y="58" width="16" height="4" rx="2" fill="#fff" />
      </svg>
    );
  }
  if (name === 'solar-system') {
    return (
      <svg viewBox="0 0 760 220" width="100%" style={{ display: 'block' }} aria-label="太阳系八大行星扁平矢量示意图">
        <rect width="760" height="220" fill="#102542" />
        <circle cx="64" cy="110" r="46" fill="#ffb703" />
        <circle cx="64" cy="110" r="54" fill="none" stroke="rgba(255,183,3,0.35)" strokeWidth="6" />
        {[145, 195, 250, 305, 390, 485, 575, 650].map((cx, i) => (
          <circle key={i} cx="64" cy="110" r={cx - 64} fill="none" stroke="rgba(255,255,255,0.12)" strokeDasharray="4 5" />
        ))}
        <circle cx="145" cy="110" r="6" fill="#b8b8b8" />
        <circle cx="195" cy="110" r="10" fill="#f4a261" />
        <circle cx="250" cy="110" r="11" fill="#3a86ff" />
        <circle cx="305" cy="110" r="8" fill="#e76f51" />
        <circle cx="390" cy="110" r="24" fill="#e9c46a" />
        <ellipse cx="485" cy="110" rx="32" ry="9" fill="none" stroke="#f6d58e" strokeWidth="4" transform="rotate(-14 485 110)" />
        <circle cx="485" cy="110" r="18" fill="#e6b86a" />
        <circle cx="575" cy="110" r="13" fill="#72efdd" />
        <circle cx="650" cy="110" r="13" fill="#4361ee" />
        <circle cx="716" cy="110" r="4.5" fill="#cbd5e1" stroke="#ff9500" strokeWidth="2" />
        <text x="250" y="144" textAnchor="middle" fill="#cfe2ff" fontSize="12" fontWeight="700">地球</text>
        <text x="390" y="152" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="700">木星</text>
        <text x="485" y="148" textAnchor="middle" fill="#fde68a" fontSize="12" fontWeight="700">土星</text>
        <text x="716" y="138" textAnchor="middle" fill="#ffbe55" fontSize="11" fontWeight="700">冥王星(矮行星)</text>
      </svg>
    );
  }
  if (name === 'dino-bird') {
    return (
      <svg viewBox="0 0 760 220" width="100%" style={{ display: 'block' }} aria-label="恐龙与现代鸟类演化关系扁平矢量图">
        <rect width="760" height="220" fill="#eef8f1" />
        <rect x="44" y="42" width="188" height="136" rx="18" fill="#ffffff" stroke="#b7e4c7" strokeWidth="2" />
        <text x="138" y="82" textAnchor="middle" fill="#1b4332" fontSize="17" fontWeight="800">兽脚类恐龙</text>
        <text x="138" y="110" textAnchor="middle" fill="#52796f" fontSize="13">中空骨骼 · 羽毛保暖</text>
        <text x="138" y="134" textAnchor="middle" fill="#52796f" fontSize="13">约 1.6 亿年前</text>
        <path d="M244 110 L292 110" stroke="#34c759" strokeWidth="5" strokeLinecap="round" />
        <polygon points="298,110 284,102 284,118" fill="#34c759" />
        <rect x="308" y="42" width="180" height="136" rx="18" fill="#ffffff" stroke="#b7e4c7" strokeWidth="2" />
        <text x="398" y="82" textAnchor="middle" fill="#1b4332" fontSize="17" fontWeight="800">带羽毛的早期鸟类</text>
        <text x="398" y="110" textAnchor="middle" fill="#52796f" fontSize="13">前肢演化为翅膀</text>
        <text x="398" y="134" textAnchor="middle" fill="#52796f" fontSize="13">如始祖鸟、孔子鸟</text>
        <path d="M498 110 L546 110" stroke="#007aff" strokeWidth="5" strokeLinecap="round" />
        <polygon points="552,110 538,102 538,118" fill="#007aff" />
        <rect x="562" y="42" width="156" height="136" rx="18" fill="#e6f2ff" stroke="#007aff" strokeWidth="2" />
        <text x="640" y="82" textAnchor="middle" fill="#0056b3" fontSize="17" fontWeight="800">现生鸟类</text>
        <text x="640" y="110" textAnchor="middle" fill="#2b598a" fontSize="13">麻雀、老鹰、企鹅</text>
        <text x="640" y="134" textAnchor="middle" fill="#007aff" fontSize="13" fontWeight="700">它们就是活着的恐龙！</text>
      </svg>
    );
  }
  if (name === 'nature-env-01' || name === 'nature-env-02') {
    return (
      <svg viewBox="0 0 760 220" width="100%" style={{ display: 'block' }} aria-label="地球四大圈层扁平矢量示意图">
        <rect width="760" height="220" fill="#eef6ee" />
        <rect x="28" y="34" width="160" height="152" rx="18" fill="#e8f3ff" stroke="#5aa9e6" strokeWidth="2" />
        <circle cx="108" cy="82" r="24" fill="#7fc8f8" />
        <text x="108" y="132" textAnchor="middle" fill="#16559a" fontSize="17" fontWeight="800">大气圈</text>
        <text x="108" y="156" textAnchor="middle" fill="#4a6b8a" fontSize="12.5">流动空气与气候</text>

        <rect x="208" y="34" width="160" height="152" rx="18" fill="#e6f8fb" stroke="#2ec4b6" strokeWidth="2" />
        <path d="M262 92 Q288 60 314 92 Q288 112 262 92 Z" fill="#2ec4b6" />
        <text x="288" y="132" textAnchor="middle" fill="#0f766e" fontSize="17" fontWeight="800">水圈</text>
        <text x="288" y="156" textAnchor="middle" fill="#3f6e6a" fontSize="12.5">海洋江河与雨水</text>

        <rect x="388" y="34" width="160" height="152" rx="18" fill="#fbf1e6" stroke="#c8704a" strokeWidth="2" />
        <polygon points="440,100 468,62 496,100" fill="#c8704a" />
        <text x="468" y="132" textAnchor="middle" fill="#8f4322" fontSize="17" fontWeight="800">岩石圈</text>
        <text x="468" y="156" textAnchor="middle" fill="#7d5a47" fontSize="12.5">大陆山脉与土壤</text>

        <rect x="568" y="34" width="164" height="152" rx="18" fill="#eaf6e6" stroke="#3f8f47" strokeWidth="2" />
        <circle cx="650" cy="82" r="22" fill="#4fb859" />
        <rect x="646" y="96" width="8" height="16" rx="3" fill="#7d5d3b" />
        <text x="650" y="132" textAnchor="middle" fill="#235c2a" fontSize="17" fontWeight="800">生物圈</text>
        <text x="650" y="156" textAnchor="middle" fill="#486e4c" fontSize="12.5">动植物与人类家园</text>
      </svg>
    );
  }
  if (name !== 'bookshelf') {
    return null;
  }
  return (
    <svg viewBox="0 0 280 150" width="100%" style={{ display: 'block' }} aria-hidden="true">
      <rect x="10" y="16" width="54" height="118" rx="12" fill="#34c759" />
      <rect x="76" y="16" width="54" height="118" rx="12" fill="#5ac8fa" />
      <rect x="142" y="16" width="54" height="118" rx="12" fill="#ff9500" />
      <rect x="208" y="16" width="54" height="118" rx="12" fill="#af52de" />
      <text x="37" y="82" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800">自然</text>
      <text x="103" y="82" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800">科学</text>
      <text x="169" y="82" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800">人类</text>
      <text x="235" y="82" textAnchor="middle" fill="#fff" fontSize="14" fontWeight="800">文化</text>
    </svg>
  );
};
