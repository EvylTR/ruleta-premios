'use client';

// Ruleta SVG de segmentos iguales. `rotation` (grados) la controla la página.
export default function Wheel({ prizes, rotation }) {
  const n = Math.max(prizes.length, 1);
  const seg = 360 / n;
  const R = 150;
  const pt = (deg, r = R) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [160 + r * Math.cos(a), 160 + r * Math.sin(a)];
  };

  return (
    <div className="wheel-box">
      <div className="pointer" aria-hidden />
      <svg className="wheel" viewBox="0 0 320 320" style={{ transform: `rotate(${rotation}deg)` }} role="img" aria-label="Ruleta de premios">
        <circle cx="160" cy="160" r="158" fill="#1d1a2f" />
        {prizes.map((p, i) => {
          const [x0, y0] = pt(i * seg);
          const [x1, y1] = pt((i + 1) * seg);
          const d = n === 1 ? null : `M160 160 L${x0} ${y0} A${R} ${R} 0 ${seg > 180 ? 1 : 0} 1 ${x1} ${y1} Z`;
          const mid = i * seg + seg / 2;
          const [tx, ty] = pt(mid, R * 0.62);
          const label = p.name.length > 14 ? p.name.slice(0, 13) + '…' : p.name;
          return (
            <g key={p.id}>
              {d ? <path d={d} fill={p.color} stroke="#1d1a2f" strokeWidth="4" /> : <circle cx="160" cy="160" r={R} fill={p.color} />}
              <text x={tx} y={ty} transform={`rotate(${mid - 90} ${tx} ${ty})`} textAnchor="middle" dominantBaseline="middle"
                fontFamily="var(--font-title)" fontSize={n > 8 ? 13 : 17} fill="#fff" stroke="#1d1a2f" strokeWidth="4" paintOrder="stroke">
                {label}
              </text>
            </g>
          );
        })}
        {/* bombillos del borde */}
        {Array.from({ length: 16 }, (_, i) => {
          const [x, y] = pt(i * 22.5, 154);
          return <circle key={i} cx={x} cy={y} r="4" fill={i % 2 ? '#ffd23f' : '#fff'} stroke="#1d1a2f" strokeWidth="1.5" />;
        })}
        <circle cx="160" cy="160" r="30" fill="#ffd23f" stroke="#1d1a2f" strokeWidth="6" />
        <text x="160" y="162" textAnchor="middle" dominantBaseline="middle" fontSize="26">🎁</text>
      </svg>
    </div>
  );
}

// Grados que hay que girar (desde `current`) para que el segmento `index` quede bajo la flecha.
export function targetRotation(current, index, n) {
  const seg = 360 / n;
  const jitter = (Math.random() - 0.5) * seg * 0.6;
  const want = (360 - (index * seg + seg / 2) + jitter + 360) % 360;
  const now = ((current % 360) + 360) % 360;
  return current + 6 * 360 + ((want - now + 360) % 360);
}
