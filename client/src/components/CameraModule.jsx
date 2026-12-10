import { useId } from 'react';

/* Câmeras desenhadas em vetor, sem imagens de terceiros. As proporções
   seguem o layout real de cada aparelho. */

function Defs({ id }) {
  return (
    <defs>
      <linearGradient id={`ring-${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fdfefe" />
        <stop offset="0.28" stopColor="#aeb6bd" />
        <stop offset="0.55" stopColor="#4d545b" />
        <stop offset="0.8" stopColor="#9aa2aa" />
        <stop offset="1" stopColor="#d9dee3" />
      </linearGradient>
      <radialGradient id={`glass-${id}`} cx="0.34" cy="0.28" r="0.85">
        <stop offset="0" stopColor="#8fa4b8" />
        <stop offset="0.35" stopColor="#2a3744" />
        <stop offset="0.75" stopColor="#090d12" />
        <stop offset="1" stopColor="#020304" />
      </radialGradient>
      <linearGradient id={`plate-${id}`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#454b52" />
        <stop offset="0.4" stopColor="#1b1e22" />
        <stop offset="1" stopColor="#33383e" />
      </linearGradient>
    </defs>
  );
}

function Lens({ cx, cy, r, id }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#ring-${id})`} />
      <circle cx={cx} cy={cy} r={r * 0.78} fill="#11161c" />
      <circle cx={cx} cy={cy} r={r * 0.56} fill={`url(#glass-${id})`} />
      <circle cx={cx - r * 0.17} cy={cy - r * 0.2} r={r * 0.13} fill="#ffffff" opacity="0.65" />
    </g>
  );
}

function Flash({ cx, cy, r }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#b99f62" />
      <circle cx={cx} cy={cy} r={r * 0.68} fill="#fff3c4" />
      <circle cx={cx - r * 0.15} cy={cy - r * 0.15} r={r * 0.22} fill="#ffffff" opacity="0.9" />
    </g>
  );
}

function Mic({ cx, cy, r = 1.5 }) {
  return <circle cx={cx} cy={cy} r={r} fill="#070808" opacity="0.85" />;
}

function Lidar({ cx, cy, r }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#14181d" stroke="rgba(255,255,255,.18)" strokeWidth="0.6" />
      <circle cx={cx} cy={cy} r={r * 0.45} fill="#0a0d11" />
    </g>
  );
}

function Iphone16Pro({ id }) {
  return (
    <svg viewBox="0 0 84 84">
      <Defs id={id} />
      <rect x="4" y="4" width="76" height="76" rx="24" fill={`url(#plate-${id})`} stroke="rgba(255,255,255,.2)" strokeWidth="1.2" />
      <rect x="7.5" y="7.5" width="69" height="69" rx="20.5" fill="none" stroke="rgba(0,0,0,.5)" strokeWidth="1" />
      <Lens cx="28" cy="28" r="14.5" id={id} />
      <Lens cx="28" cy="57" r="14.5" id={id} />
      <Lens cx="57" cy="42.5" r="14.5" id={id} />
      <Flash cx="59" cy="19" r="5" />
      <Lidar cx="59" cy="66" r="4" />
      <Mic cx="48" cy="18.5" r="1.6" />
    </svg>
  );
}

function Iphone16({ id }) {
  return (
    <svg viewBox="0 0 64 78">
      <Defs id={id} />
      <rect x="4" y="2" width="34" height="74" rx="17" fill={`url(#plate-${id})`} stroke="rgba(255,255,255,.2)" strokeWidth="1.2" />
      <rect x="8" y="6" width="26" height="66" rx="13" fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="1" />
      <Lens cx="21" cy="21" r="12" id={id} />
      <Lens cx="21" cy="57" r="12" id={id} />
      <Flash cx="51" cy="18" r="4.5" />
      <Mic cx="51" cy="36" r="1.5" />
    </svg>
  );
}

function Iphone15({ id }) {
  return (
    <svg viewBox="0 0 66 66">
      <Defs id={id} />
      <rect x="3" y="3" width="60" height="60" rx="17" fill={`url(#plate-${id})`} stroke="rgba(255,255,255,.2)" strokeWidth="1.2" />
      <rect x="6.5" y="6.5" width="53" height="53" rx="14" fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="1" />
      <Lens cx="23" cy="23" r="13" id={id} />
      <Lens cx="46" cy="46" r="13" id={id} />
      <Flash cx="49" cy="20" r="4.5" />
      <Mic cx="21" cy="49" r="1.6" />
    </svg>
  );
}

function S24Ultra({ id }) {
  return (
    <svg viewBox="0 0 46 100">
      <Defs id={id} />
      {[12, 37, 62, 87].map((y) => <Lens key={y} cx="14" cy={y} r="9.5" id={id} />)}
      <Flash cx="35" cy="17" r="4" />
      <Lidar cx="35" cy="33" r="3" />
      <Mic cx="35" cy="46" r="1.4" />
    </svg>
  );
}

function S24({ id }) {
  return (
    <svg viewBox="0 0 46 84">
      <Defs id={id} />
      {[14, 40, 66].map((y) => <Lens key={y} cx="14" cy={y} r="10.5" id={id} />)}
      <Flash cx="36" cy="18" r="4" />
      <Mic cx="36" cy="32" r="1.4" />
    </svg>
  );
}

function Redmi13Pro({ id }) {
  return (
    <svg viewBox="0 0 68 86">
      <Defs id={id} />
      <rect x="2" y="2" width="58" height="82" rx="21" fill={`url(#plate-${id})`} stroke="rgba(255,255,255,.18)" strokeWidth="1.2" />
      <rect x="5.5" y="5.5" width="51" height="75" rx="18" fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="1" />
      <Lens cx="24" cy="25" r="14" id={id} />
      <Lens cx="24" cy="56" r="10" id={id} />
      <Lens cx="45" cy="66" r="4.5" id={id} />
      <Flash cx="45" cy="20" r="4" />
      <Mic cx="24" cy="74" r="1.5" />
    </svg>
  );
}

function Edge50({ id }) {
  return (
    <svg viewBox="0 0 66 66">
      <Defs id={id} />
      <rect x="3" y="3" width="60" height="60" rx="19" fill={`url(#plate-${id})`} stroke="rgba(255,255,255,.18)" strokeWidth="1.2" />
      <rect x="6.5" y="6.5" width="53" height="53" rx="16" fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="1" />
      <Lens cx="22" cy="22" r="11.5" id={id} />
      <Lens cx="44" cy="22" r="11.5" id={id} />
      <Lens cx="22" cy="44" r="8.5" id={id} />
      <Flash cx="44" cy="44" r="4.5" />
      <Mic cx="33" cy="57" r="1.4" />
    </svg>
  );
}

const VARIANTS = {
  iphone16pro: Iphone16Pro,
  iphone16: Iphone16,
  iphone15: Iphone15,
  s24ultra: S24Ultra,
  s24: S24,
  redmi13pro: Redmi13Pro,
  edge50: Edge50,
};

export default function CameraModule({ model }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const Variant = VARIANTS[model.camera] || Iphone16Pro;

  return (
    <div className={`camera-module camera-module--${model.camera}`} aria-hidden="true">
      <Variant id={id} />
    </div>
  );
}
