import React from 'react';

interface StarSpec {
  id: number;
  top: string;
  left: string;
  size: number;
  color: string;
  glow: string;
  duration: string;
  delay: string;
  kind: 'four-point' | 'dot';
}

const AMBIENT_STARS: StarSpec[] = [
  // Left atmospheric edge
  { id: 1, top: '9%', left: '4%', size: 15, color: '#F5C542', glow: 'rgba(245,197,66,0.55)', duration: '4.6s', delay: '0.2s', kind: 'four-point' },
  { id: 2, top: '21%', left: '11%', size: 7, color: '#C448C7', glow: 'rgba(196,72,199,0.5)', duration: '5.4s', delay: '1.8s', kind: 'dot' },
  { id: 3, top: '34%', left: '3%', size: 13, color: '#58C4CE', glow: 'rgba(88,196,206,0.55)', duration: '5.8s', delay: '3.1s', kind: 'four-point' },
  { id: 4, top: '52%', left: '7%', size: 11, color: '#F5C542', glow: 'rgba(245,197,66,0.5)', duration: '4.9s', delay: '0.9s', kind: 'four-point' },
  { id: 5, top: '68%', left: '4%', size: 6, color: '#FFFFFF', glow: 'rgba(138,92,246,0.55)', duration: '6.2s', delay: '2.4s', kind: 'dot' },
  { id: 6, top: '83%', left: '9%', size: 14, color: '#D47CE8', glow: 'rgba(212,124,232,0.55)', duration: '5.1s', delay: '4.0s', kind: 'four-point' },

  // Right atmospheric edge
  { id: 7, top: '12%', left: '93%', size: 16, color: '#58C4CE', glow: 'rgba(88,196,206,0.55)', duration: '5.2s', delay: '0.7s', kind: 'four-point' },
  { id: 8, top: '25%', left: '88%', size: 11, color: '#F5C542', glow: 'rgba(245,197,66,0.55)', duration: '4.4s', delay: '2.6s', kind: 'four-point' },
  { id: 9, top: '41%', left: '95%', size: 7, color: '#D47CE8', glow: 'rgba(212,124,232,0.5)', duration: '5.9s', delay: '1.3s', kind: 'dot' },
  { id: 10, top: '57%', left: '91%', size: 14, color: '#F5C542', glow: 'rgba(245,197,66,0.55)', duration: '5.0s', delay: '3.5s', kind: 'four-point' },
  { id: 11, top: '74%', left: '94%', size: 12, color: '#58C4CE', glow: 'rgba(88,196,206,0.55)', duration: '6.1s', delay: '0.5s', kind: 'four-point' },
  { id: 12, top: '89%', left: '89%', size: 7, color: '#FFFFFF', glow: 'rgba(245,197,66,0.6)', duration: '4.7s', delay: '2.9s', kind: 'dot' },

  // Gentle scattered inner sparkles (very subtle, intermittent)
  { id: 13, top: '15%', left: '28%', size: 10, color: '#F5C542', glow: 'rgba(245,197,66,0.45)', duration: '6.4s', delay: '2.1s', kind: 'four-point' },
  { id: 14, top: '17%', left: '72%', size: 11, color: '#D47CE8', glow: 'rgba(212,124,232,0.45)', duration: '5.7s', delay: '4.3s', kind: 'four-point' },
  { id: 15, top: '38%', left: '21%', size: 6, color: '#58C4CE', glow: 'rgba(88,196,206,0.45)', duration: '6.8s', delay: '1.1s', kind: 'dot' },
  { id: 16, top: '46%', left: '79%', size: 10, color: '#F5C542', glow: 'rgba(245,197,66,0.45)', duration: '5.5s', delay: '3.8s', kind: 'four-point' },
  { id: 17, top: '64%', left: '26%', size: 11, color: '#D47CE8', glow: 'rgba(212,124,232,0.45)', duration: '6.0s', delay: '0.4s', kind: 'four-point' },
  { id: 18, top: '78%', left: '74%', size: 6, color: '#58C4CE', glow: 'rgba(88,196,206,0.5)', duration: '5.3s', delay: '2.7s', kind: 'dot' },
  { id: 19, top: '92%', left: '44%', size: 12, color: '#F5C542', glow: 'rgba(245,197,66,0.5)', duration: '6.3s', delay: '1.6s', kind: 'four-point' },
  { id: 20, top: '6%', left: '58%', size: 9, color: '#FFFFFF', glow: 'rgba(88,196,206,0.55)', duration: '5.6s', delay: '3.2s', kind: 'four-point' },
];

export const AmbientTwinkleStars: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
    >
      {AMBIENT_STARS.map((star) => (
        <span
          key={star.id}
          className={star.kind === 'four-point' ? 'ambient-star-sparkle' : 'ambient-star-dot'}
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDuration: star.duration,
            animationDelay: star.delay,
            filter: `drop-shadow(0 0 6px ${star.glow})`,
          }}
        >
          {star.kind === 'four-point' ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-full w-full"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 1.5L14.4 9.6L22.5 12L14.4 14.4L12 22.5L9.6 14.4L1.5 12L9.6 9.6L12 1.5Z"
                fill={star.color}
              />
            </svg>
          ) : (
            <span
              className="block h-full w-full rounded-full"
              style={{
                backgroundColor: star.color,
                boxShadow: `0 0 8px 2px ${star.glow}`,
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
};
