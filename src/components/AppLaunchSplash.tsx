import React, { useEffect, useState } from 'react';
import { BRAND_ASSETS } from '../data/assets';

interface AppLaunchSplashProps {
  logoUrl?: string;
  brandThai: string;
  onComplete: () => void;
}

const SPLASH_SEEN_SESSION_KEY = 'jitdermtae_launch_splash_seen_v1';

/**
 * Branded 1.2-second launch splash overlay on a deep cosmic royal-purple backdrop.
 * Uses a crisp luminous gold + pearl halo around the circular JITDERMTAE emblem
 * so the magenta-indigo-teal logo pops vividly on purple without blending into edges.
 */
export const AppLaunchSplash: React.FC<AppLaunchSplashProps> = ({
  logoUrl,
  brandThai,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'visible' | 'fading' | 'done'>(() => {
    try {
      if (sessionStorage.getItem(SPLASH_SEEN_SESSION_KEY) === '1') {
        return 'done';
      }
    } catch {
      // Ignore storage access errors
    }
    return 'visible';
  });

  useEffect(() => {
    if (phase === 'done') {
      onComplete();
      return;
    }

    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, 1050);

    const finishTimer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_SEEN_SESSION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      setPhase('done');
      onComplete();
    }, 1380);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(finishTimer);
    };
  }, [phase, onComplete]);

  if (phase === 'done') return null;

  const resolvedLogo = logoUrl || BRAND_ASSETS.logoEmblem;

  const handleSkip = () => {
    try {
      sessionStorage.setItem(SPLASH_SEEN_SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    setPhase('done');
    onComplete();
  };

  return (
    <div
      role="status"
      aria-label={`กำลังเปิดแอป ${brandThai}`}
      onClick={handleSkip}
      className={`fixed inset-0 z-[90] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#160830] via-[#34126B] to-[#13224F] px-6 text-center transition-opacity duration-300 ${
        phase === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle radial cosmic violet & golden aura behind the logo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(255,232,158,0.24)_0%,rgba(168,59,182,0.22)_42%,transparent_72%)] blur-2xl sm:h-[460px] sm:w-[460px]"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Crisp Gold + Pearl Halo Ring so the purple-teal circular logo pops sharply against deep royal purple */}
        <div className="relative flex h-44 w-44 items-center justify-center rounded-full border-[3px] border-[#FFE89E] bg-white p-1 shadow-[0_0_55px_rgba(255,232,158,0.45)] ring-8 ring-white/15 sm:h-52 sm:w-52">
          <div className="h-full w-full overflow-hidden rounded-full bg-white">
            <img
              src={resolvedLogo}
              alt={brandThai}
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.72] object-cover object-center"
            />
          </div>
        </div>

        <p className="mt-6 font-serif-en text-sm font-bold tracking-[0.26em] text-[#FFE89E] uppercase sm:text-base">
          JITDERMTAE
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-wide text-white sm:text-4xl">
          {brandThai}
        </h1>
        <p className="mt-2 text-sm font-medium text-[#E9DDFF] sm:text-base">
          โดย อาจารย์วนีย์ณัท เจริญพันธ์
        </p>
      </div>
    </div>
  );
};
