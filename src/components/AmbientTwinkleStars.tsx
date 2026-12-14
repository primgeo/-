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
  kind: 'glint' | 'four-point' | 'dot';
}

const AMBIENT_STARS: StarSpec[] = [
  // Left atmospheric edge — gleaming golden, pearl-white & crystal glints
  { id: 1, top: '5%', left: '3%', size: 22, color: '#FFE57F', glow: 'rgba(255,215,90,0.85)', duration: '3.6s', delay: '0.1s', kind: 'glint' },
  { id: 2, top: '12%', left: '9%', size: 16, color: '#FFFFFF', glow: 'rgba(255,232,140,0.85)', duration: '4.1s', delay: '1.1s', kind: 'four-point' },
  { id: 3, top: '19%', left: '2%', size: 8, color: '#E38AF5', glow: 'rgba(218,118,245,0.75)', duration: '3.4s', delay: '2.2s', kind: 'dot' },
  { id: 4, top: '26%', left: '12%', size: 20, color: '#6DE3EE', glow: 'rgba(92,222,235,0.8)', duration: '4.4s', delay: '0.6s', kind: 'glint' },
  { id: 5, top: '34%', left: '4%', size: 15, color: '#F7C948', glow: 'rgba(247,201,72,0.8)', duration: '3.8s', delay: '2.9s', kind: 'four-point' },
  { id: 6, top: '43%', left: '8%', size: 7, color: '#FFFFFF', glow: 'rgba(255,255,255,0.9)', duration: '3.1s', delay: '1.5s', kind: 'dot' },
  { id: 7, top: '51%', left: '2.5%', size: 21, color: '#FFE57F', glow: 'rgba(255,215,90,0.82)', duration: '4.2s', delay: '0.4s', kind: 'glint' },
  { id: 8, top: '60%', left: '10%', size: 14, color: '#D97FF0', glow: 'rgba(217,127,240,0.8)', duration: '4.7s', delay: '2.4s', kind: 'four-point' },
  { id: 9, top: '69%', left: '4%', size: 8, color: '#6DE3EE', glow: 'rgba(109,227,238,0.85)', duration: '3.5s', delay: '0.9s', kind: 'dot' },
  { id: 10, top: '77%', left: '11%', size: 19, color: '#FFFFFF', glow: 'rgba(245,197,66,0.85)', duration: '3.9s', delay: '3.2s', kind: 'glint' },
  { id: 11, top: '85%', left: '5%', size: 16, color: '#F5C542', glow: 'rgba(245,197,66,0.82)', duration: '4.5s', delay: '1.7s', kind: 'four-point' },
  { id: 12, top: '93%', left: '13%', size: 7, color: '#E38AF5', glow: 'rgba(227,138,245,0.8)', duration: '3.7s', delay: '2.8s', kind: 'dot' },

  // Right atmospheric edge — balanced gleaming crystal glints
  { id: 13, top: '6%', left: '94%', size: 22, color: '#6DE3EE', glow: 'rgba(109,227,238,0.85)', duration: '3.8s', delay: '0.5s', kind: 'glint' },
  { id: 14, top: '14%', left: '88%', size: 16, color: '#FFE57F', glow: 'rgba(255,215,90,0.85)', duration: '4.0s', delay: '2.0s', kind: 'four-point' },
  { id: 15, top: '22%', left: '96%', size: 8, color: '#FFFFFF', glow: 'rgba(255,235,150,0.9)', duration: '3.3s', delay: '0.9s', kind: 'dot' },
  { id: 16, top: '29%', left: '91%', size: 20, color: '#E38AF5', glow: 'rgba(227,138,245,0.82)', duration: '4.3s', delay: '1.8s', kind: 'glint' },
  { id: 17, top: '38%', left: '95%', size: 14, color: '#F7C948', glow: 'rgba(247,201,72,0.82)', duration: '3.7s', delay: '3.1s', kind: 'four-point' },
  { id: 18, top: '46%', left: '89%', size: 7, color: '#6DE3EE', glow: 'rgba(109,227,238,0.85)', duration: '3.6s', delay: '0.3s', kind: 'dot' },
  { id: 19, top: '54%', left: '93%', size: 23, color: '#FFE57F', glow: 'rgba(255,215,90,0.88)', duration: '4.1s', delay: '2.5s', kind: 'glint' },
  { id: 20, top: '63%', left: '87%', size: 15, color: '#FFFFFF', glow: 'rgba(167,139,250,0.85)', duration: '4.6s', delay: '1.2s', kind: 'four-point' },
  { id: 21, top: '72%', left: '95%', size: 8, color: '#F5C542', glow: 'rgba(245,197,66,0.85)', duration: '3.2s', delay: '3.4s', kind: 'dot' },
  { id: 22, top: '80%', left: '90%', size: 20, color: '#6DE3EE', glow: 'rgba(109,227,238,0.82)', duration: '4.0s', delay: '0.7s', kind: 'glint' },
  { id: 23, top: '88%', left: '94%', size: 16, color: '#E38AF5', glow: 'rgba(227,138,245,0.82)', duration: '4.4s', delay: '2.1s', kind: 'four-point' },
  { id: 24, top: '95%', left: '86%', size: 7, color: '#FFFFFF', glow: 'rgba(255,220,100,0.9)', duration: '3.5s', delay: '1.4s', kind: 'dot' },

  // Inner luminous stardust veil — sparkling across hero & reading stages without blocking text
  { id: 25, top: '7%', left: '23%', size: 16, color: '#FFE57F', glow: 'rgba(255,215,90,0.75)', duration: '4.5s', delay: '0.8s', kind: 'glint' },
  { id: 26, top: '5%', left: '42%', size: 13, color: '#FFFFFF', glow: 'rgba(109,227,238,0.8)', duration: '3.9s', delay: '2.3s', kind: 'four-point' },
  { id: 27, top: '8%', left: '61%', size: 18, color: '#F7C948', glow: 'rgba(247,201,72,0.78)', duration: '4.2s', delay: '1.5s', kind: 'glint' },
  { id: 28, top: '11%', left: '78%', size: 13, color: '#E38AF5', glow: 'rgba(227,138,245,0.78)', duration: '4.8s', delay: '3.0s', kind: 'four-point' },
  { id: 29, top: '18%', left: '19%', size: 7, color: '#6DE3EE', glow: 'rgba(109,227,238,0.8)', duration: '3.4s', delay: '1.9s', kind: 'dot' },
  { id: 30, top: '21%', left: '36%', size: 14, color: '#FFFFFF', glow: 'rgba(255,225,115,0.85)', duration: '4.9s', delay: '0.4s', kind: 'four-point' },
  { id: 31, top: '23%', left: '69%', size: 17, color: '#FFE57F', glow: 'rgba(255,215,90,0.78)', duration: '4.1s', delay: '2.7s', kind: 'glint' },
  { id: 32, top: '28%', left: '81%', size: 7, color: '#FFFFFF', glow: 'rgba(227,138,245,0.85)', duration: '3.6s', delay: '1.0s', kind: 'dot' },
  { id: 33, top: '35%', left: '17%', size: 16, color: '#D97FF0', glow: 'rgba(217,127,240,0.75)', duration: '4.6s', delay: '2.2s', kind: 'glint' },
  { id: 34, top: '39%', left: '31%', size: 6, color: '#F7C948', glow: 'rgba(247,201,72,0.8)', duration: '3.8s', delay: '3.6s', kind: 'dot' },
  { id: 35, top: '42%', left: '64%', size: 14, color: '#6DE3EE', glow: 'rgba(109,227,238,0.78)', duration: '4.4s', delay: '0.6s', kind: 'four-point' },
  { id: 36, top: '47%', left: '82%', size: 18, color: '#FFE57F', glow: 'rgba(255,215,90,0.82)', duration: '3.9s', delay: '1.9s', kind: 'glint' },
  { id: 37, top: '53%', left: '22%', size: 13, color: '#FFFFFF', glow: 'rgba(255,235,140,0.85)', duration: '4.3s', delay: '3.1s', kind: 'four-point' },
  { id: 38, top: '58%', left: '49%', size: 7, color: '#E38AF5', glow: 'rgba(227,138,245,0.8)', duration: '4.0s', delay: '1.3s', kind: 'dot' },
  { id: 39, top: '62%', left: '76%', size: 16, color: '#6DE3EE', glow: 'rgba(109,227,238,0.78)', duration: '4.7s', delay: '2.6s', kind: 'glint' },
  { id: 40, top: '67%', left: '18%', size: 14, color: '#F5C542', glow: 'rgba(245,197,66,0.78)', duration: '4.1s', delay: '0.2s', kind: 'four-point' },
  { id: 41, top: '71%', left: '39%', size: 7, color: '#FFFFFF', glow: 'rgba(109,227,238,0.85)', duration: '3.5s', delay: '2.0s', kind: 'dot' },
  { id: 42, top: '75%', left: '68%', size: 15, color: '#E38AF5', glow: 'rgba(227,138,245,0.78)', duration: '4.5s', delay: '3.4s', kind: 'four-point' },
  { id: 43, top: '81%', left: '25%', size: 18, color: '#FFE57F', glow: 'rgba(255,215,90,0.8)', duration: '4.0s', delay: '1.1s', kind: 'glint' },
  { id: 44, top: '84%', left: '55%', size: 13, color: '#6DE3EE', glow: 'rgba(109,227,238,0.8)', duration: '4.8s', delay: '2.5s', kind: 'four-point' },
  { id: 45, top: '87%', left: '79%', size: 7, color: '#F7C948', glow: 'rgba(247,201,72,0.85)', duration: '3.3s', delay: '0.5s', kind: 'dot' },
  { id: 46, top: '91%', left: '34%', size: 17, color: '#FFFFFF', glow: 'rgba(255,220,100,0.85)', duration: '4.2s', delay: '1.7s', kind: 'glint' },
  { id: 47, top: '94%', left: '63%', size: 14, color: '#D97FF0', glow: 'rgba(217,127,240,0.8)', duration: '4.4s', delay: '3.0s', kind: 'four-point' },
  { id: 48, top: '96%', left: '48%', size: 8, color: '#FFE57F', glow: 'rgba(255,215,90,0.85)', duration: '3.7s', delay: '0.9s', kind: 'dot' },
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
          className={
            star.kind === 'glint'
              ? 'ambient-star-glint'
              : star.kind === 'four-point'
                ? 'ambient-star-sparkle'
                : 'ambient-star-dot'
          }
          style={{
            top: star.top,
            left: star.left,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDuration: star.duration,
            animationDelay: star.delay,
            filter: `drop-shadow(0 0 7px ${star.glow})`,
          }}
        >
          {star.kind === 'glint' ? (
            /* 8-point radiant crystal diamond glint with bright specular core */
            <svg
              viewBox="0 0 32 32"
              fill="none"
              className="h-full w-full"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M16 1L18.2 13.2L31 16L18.2 18.8L16 31L13.8 18.8L1 16L13.8 13.2L16 1Z"
                fill={star.color}
              />
              <path
                d="M16 6.5L17.4 14.6L25.5 16L17.4 17.4L16 25.5L14.6 17.4L6.5 16L14.6 14.6L16 6.5Z"
                fill="#FFFFFF"
                fillOpacity="0.92"
                transform="rotate(45 16 16)"
              />
              <circle cx="16" cy="16" r="2.2" fill="#FFFFFF" />
            </svg>
          ) : star.kind === 'four-point' ? (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-full w-full"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 1.2L14.1 9.9L22.8 12L14.1 14.1L12 22.8L9.9 14.1L1.2 12L9.9 9.9L12 1.2Z"
                fill={star.color}
              />
              <circle cx="12" cy="12" r="1.8" fill="#FFFFFF" fillOpacity="0.95" />
            </svg>
          ) : (
            <span
              className="block h-full w-full rounded-full"
              style={{
                background: `radial-gradient(circle, #FFFFFF 0%, ${star.color} 55%, transparent 100%)`,
                boxShadow: `0 0 10px 3px ${star.glow}`,
              }}
            />
          )}
        </span>
      ))}
    </div>
  );
};
