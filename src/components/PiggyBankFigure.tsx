import { type CSSProperties } from 'react';
import { CURRENCIES, type CurrencyCode, seeded } from '../types';

const PIG_SPRITE_SRC: Record<CurrencyCode, string> = {
  AUD: '/assets/pig_AUD.png',
  SGD: '/assets/pig_SGD.png',
  JPY: '/assets/pig_JPY.png',
};

interface PiggyBankFigureProps {
  currency: CurrencyCode;
  balance: number;
  goal: number;
}

export function PiggyBankFigure({ currency, balance, goal }: PiggyBankFigureProps) {
  const cfg = CURRENCIES[currency];
  const safeBalance = Number.isFinite(balance) ? Math.max(0, balance) : 0;
  const safeGoal = Number.isFinite(goal) && goal > 0 ? goal : cfg.defaultGoal;
  const ratio = Math.min(1, safeBalance / safeGoal);
  const overflowRatio = safeBalance > safeGoal ? Math.min(1, (safeBalance - safeGoal) / safeGoal) : 0;
  const uid = currency;

  // Progressive rising fill height inside the belly window (y: 240 -> 92)
  const bellyTop = 92;
  const bellyBottom = 240;
  const bellySpan = bellyBottom - bellyTop;
  const fillHeight = safeBalance > 0 ? Math.max(8, ratio * bellySpan) : 0;
  const fillY = bellyBottom - fillHeight;

  // Progressive folded banknotes (0 to 4 bills)
  const billThresholds = [0.1, 0.3, 0.55, 0.8];
  const billCount =
    safeBalance > 0
      ? billThresholds.filter((t) => ratio >= t).length || (safeBalance >= (currency === 'JPY' ? 500 : 5) ? 1 : 0)
      : 0;

  const billSpecs = [
    { x: 254, y: 162, rot: -14, col: cfg.billColors[0] },
    { x: 288, y: 146, rot: 16, col: cfg.billColors[1] },
    { x: 224, y: 144, rot: -22, col: cfg.billColors[2] },
    { x: 268, y: 120, rot: 10, col: cfg.billColors[3] },
  ];

  // Progressive stacked gold coins (0 to 24 coins)
  const coins: { cx: number; cy: number; tilt: number; key: string }[] = [];
  if (safeBalance > 0) {
    const totalCoins = Math.min(24, Math.max(1, Math.round(ratio * 23) + 1));
    const columns = [
      { cx: 204, max: 4 },
      { cx: 238, max: 6 },
      { cx: 272, max: 6 },
      { cx: 306, max: 5 },
      { cx: 336, max: 3 },
    ];
    let placed = 0;
    for (let cIdx = 0; cIdx < columns.length && placed < totalCoins; cIdx++) {
      const col = columns[cIdx];
      const count = Math.min(
        col.max,
        Math.max(0, Math.ceil((totalCoins - placed) / (columns.length - cIdx)))
      );
      for (let row = 0; row < count; row++) {
        const cx = col.cx + (seeded(cIdx * 11 + row) - 0.5) * 6;
        const cy = 224 - row * 12;
        const tilt = (seeded(cIdx * 7 + row * 3) - 0.5) * 9;
        coins.push({ cx, cy, tilt, key: `${cIdx}-${row}` });
        placed++;
      }
    }
  }

  // Overflow coins stacked neatly beside the pig's front feet when balance > goal
  const overflowCount =
    overflowRatio > 0 ? Math.min(6, Math.max(1, Math.ceil(overflowRatio * 6))) : 0;
  const overflowCoins = Array.from({ length: overflowCount }, (_, idx) => ({
    cx: idx < 3 ? 114 : 138,
    cy: 320 - (idx % 3) * 9,
    tilt: (idx % 2 === 0 ? -1 : 1) * 4,
    key: `over-${idx}`,
  }));

  const showSlotPeek = ratio >= 0.88;
  const goalComplete = ratio >= 1;
  const plumpScale = 1 + ratio * 0.038;

  return (
    <div
      className="bank-pig-stack"
      style={{ '--pig-plump': plumpScale.toFixed(4) } as CSSProperties}
    >
      <img
        src={PIG_SPRITE_SRC[currency]}
        alt={`${cfg.label} piggy bank`}
        className="bank-pig-img"
        draggable={false}
      />

      <svg className="bank-savings-svg" viewBox="0 0 460 334" aria-hidden="true">
        <defs>
          <clipPath id={`pig-belly-clip-${uid}`}>
            <ellipse cx="274" cy="166" rx="95" ry="73" />
          </clipPath>
          <clipPath id={`pig-slot-clip-${uid}`}>
            <rect x="190" y="0" width="102" height="39" />
          </clipPath>
        </defs>

        {/* Subtle matte belly cutout window showing exact savings contents */}
        <g clipPath={`url(#pig-belly-clip-${uid})`} opacity="0.88">
          {/* Rising matte cream-gold fill tracking exact balance/goal ratio */}
          <rect
            className="belly-fill-rect"
            x="176"
            y={fillY}
            width="196"
            height={fillHeight}
            fill="#FFF2B8"
            opacity={safeBalance > 0 ? 0.56 : 0}
          />

          {/* Soft paper waterline top edge when partially filled */}
          {safeBalance > 0 && ratio < 0.99 && (
            <path
              d={`M176 ${fillY} Q225 ${fillY - 4} 274 ${fillY} T372 ${fillY}`}
              fill="none"
              stroke="#E9C76B"
              strokeWidth="2.5"
              opacity="0.7"
            />
          )}

          {/* Folded pastel paper banknotes inside belly */}
          {billSpecs.slice(0, billCount).map((b, i) => (
            <g key={i} transform={`translate(${b.x},${b.y}) rotate(${b.rot})`}>
              <rect
                x="0"
                y="0"
                width="42"
                height="52"
                rx="6"
                fill={b.col}
                stroke={cfg.stroke}
                strokeWidth="2"
              />
              <rect
                x="5"
                y="5"
                width="32"
                height="42"
                rx="3"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                opacity="0.7"
              />
              <circle cx="21" cy="26" r="8" fill="#FFFFFF" opacity="0.65" />
            </g>
          ))}

          {/* Stacked matte paper gold coins inside belly */}
          {coins.map((c) => (
            <g
              key={c.key}
              transform={`translate(${c.cx.toFixed(1)},${c.cy.toFixed(1)}) rotate(${c.tilt.toFixed(1)})`}
            >
              <ellipse
                cx="0"
                cy="3.8"
                rx="16"
                ry="7.4"
                fill="#D49E32"
                stroke="#A5731D"
                strokeWidth="1.6"
              />
              <ellipse
                cx="0"
                cy="0"
                rx="16"
                ry="7.4"
                fill="#F9D769"
                stroke="#C38E25"
                strokeWidth="1.6"
              />
              <ellipse
                cx="0"
                cy="0"
                rx="10"
                ry="4"
                fill="none"
                stroke="#FFF3BC"
                strokeWidth="1.3"
              />
            </g>
          ))}
        </g>

        {/* Delicate dashed craft border on the translucent belly window when holding savings */}
        <ellipse
          cx="274"
          cy="166"
          rx="95"
          ry="73"
          fill="none"
          stroke={cfg.stroke}
          strokeWidth="1.8"
          strokeDasharray="5 5"
          opacity={safeBalance > 0 ? 0.34 : 0.14}
        />

        {/* Bill & coin peeking out of the coin slot when nearly full / goal reached */}
        {showSlotPeek && (
          <g clipPath={`url(#pig-slot-clip-${uid})`}>
            <g transform="translate(216, 12) rotate(-10)">
              <rect
                x="0"
                y="0"
                width="34"
                height="36"
                rx="5"
                fill={cfg.billColors[0]}
                stroke={cfg.stroke}
                strokeWidth="2.2"
              />
              <circle cx="17" cy="15" r="5.5" fill="#FFFFFF" opacity="0.7" />
            </g>
            <g transform="translate(255, 29) rotate(12)">
              <circle
                cx="0"
                cy="0"
                r="13"
                fill="#F9D769"
                stroke="#B98422"
                strokeWidth="2.2"
              />
              <circle
                cx="0"
                cy="0"
                r="8"
                fill="none"
                stroke="#FFF3BC"
                strokeWidth="1.5"
              />
            </g>
          </g>
        )}

        {/* Matte paper star badge when savings goal is 100%+ reached */}
        {goalComplete && (
          <g transform="translate(362, 54) rotate(12)">
            <path
              d="M0 -22 L6.2 -7.8 L21.4 -6.4 L9.8 3.8 L13.2 18.8 L0 10.8 L-13.2 18.8 L-9.8 3.8 L-21.4 -6.4 L-6.2 -7.8 Z"
              fill="#FBE07A"
              stroke="#C48F28"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Overflow coins stacked at the pig's front feet if saved beyond 100% */}
        {overflowCoins.map((c) => (
          <g
            key={c.key}
            transform={`translate(${c.cx},${c.cy}) rotate(${c.tilt})`}
          >
            <ellipse
              cx="0"
              cy="3"
              rx="13"
              ry="6"
              fill="#D49E32"
              stroke="#A5731D"
              strokeWidth="1.5"
            />
            <ellipse
              cx="0"
              cy="0"
              rx="13"
              ry="6"
              fill="#F9D769"
              stroke="#C38E25"
              strokeWidth="1.5"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
