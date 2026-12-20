import React, { useEffect, useState } from 'react';
import { BRAND_ASSETS } from '../data/assets';

interface AppLaunchSplashProps {
  logoUrl?: string;
  brandThai: string;
  onComplete: () => void;
}

const SPLASH_SEEN_SESSION_KEY = 'jitdermtae_launch_splash_seen_v2';
const SPLASH_HOLD_MS = 3000;
const SPLASH_FADE_MS = 350;

/**
 * Branded 3-second launch splash overlay on a deep cosmic royal-purple backdrop.
 * Displays the JITDERMTAE circular emblem cleanly edge-to-edge with no white ring or border.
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
    }, SPLASH_HOLD_MS);

    const finishTimer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(SPLASH_SEEN_SESSION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      setPhase('done');
      onComplete();
    }, SPLASH_HOLD_MS + SPLASH_FADE_MS);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(finishTimer);
    };
    // Schedule once on initial mount while splash is visible
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onComplete]);

  if (phase === 'done') return null;

  const isDefaultEmblem = !logoUrl;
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
      {/* Soft radial purple-gold glow behind the floating circular emblem */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(196,72,199,0.28)_0%,rgba(98,61,168,0.22)_44%,transparent_72%)] blur-2xl sm:h-[460px] sm:w-[460px]"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* Borderless circular emblem cropped tightly so zero white rim appears */}
        <div className="h-48 w-48 overflow-hidden rounded-full shadow-[0_18px_50px_rgba(12,4,32,0.65)] sm:h-56 sm:w-56">
          <img
            src={resolvedLogo}
            alt={brandThai}
            referrerPolicy="no-referrer"
            className={
              isDefaultEmblem
                ? 'h-full w-full translate-x-[4.5%] scale-[2.02] object-cover object-center'
                : 'h-full w-full object-cover object-center'
            }
          />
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
