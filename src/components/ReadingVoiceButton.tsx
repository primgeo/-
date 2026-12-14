import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Volume2, VolumeX } from 'lucide-react';
import {
  clearGlobalVoiceStopper,
  registerGlobalVoiceStopper,
  requestMindProgrammingTtsBlobUrl,
  tryBrowserThaiSpeechFallback,
} from '../services/mindProgrammingService';

interface ReadingVoiceButtonProps {
  /** Unique identifier for the current reading; playback resets cleanly if this changes */
  readingKey: string;
  /** Function that returns the full Thai narration text when user opts in to listen */
  getSpeechText: () => string;
  /** Button label when idle */
  idleLabel?: string;
  /** Optional variant style */
  variant?: 'default' | 'banner';
  className?: string;
}

export const ReadingVoiceButton: React.FC<ReadingVoiceButtonProps> = ({
  readingKey,
  getSpeechText,
  idleLabel = 'ฟังเสียงอ่านคำทำนาย',
  variant = 'default',
  className = '',
}) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [errorNote, setErrorNote] = useState<string>('');
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seqRef = useRef<number>(0);

  const stopPlayback = useCallback(() => {
    seqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setStatus('idle');
  }, []);

  useEffect(() => {
    stopPlayback();
    setErrorNote('');
  }, [readingKey, stopPlayback]);

  useEffect(() => {
    return () => {
      clearGlobalVoiceStopper(stopPlayback);
      stopPlayback();
    };
  }, [stopPlayback]);

  const handleToggle = async () => {
    if (status === 'loading' || status === 'playing') {
      clearGlobalVoiceStopper(stopPlayback);
      stopPlayback();
      return;
    }

    const script = getSpeechText().replace(/\s+/g, ' ').trim();
    if (!script) return;

    registerGlobalVoiceStopper(stopPlayback);
    setErrorNote('');
    const currentSeq = ++seqRef.current;
    setStatus('loading');

    try {
      const url = await requestMindProgrammingTtsBlobUrl(script);
      if (currentSeq !== seqRef.current) return;

      const audio = new Audio(url);
      audio.preload = 'auto';
      audioRef.current = audio;

      audio.onended = () => {
        if (currentSeq === seqRef.current) {
          audioRef.current = null;
          clearGlobalVoiceStopper(stopPlayback);
          setStatus('idle');
        }
      };

      audio.onerror = () => {
        if (currentSeq === seqRef.current) {
          audioRef.current = null;
          clearGlobalVoiceStopper(stopPlayback);
          setStatus('idle');
          setErrorNote('ไม่สามารถเล่นเสียงได้ กรุณาตรวจสอบระดับเสียงแล้วลองกดใหม่ค่ะ');
        }
      };

      await audio.play();
      if (currentSeq === seqRef.current) {
        setStatus('playing');
      }
    } catch {
      if (currentSeq !== seqRef.current) return;
      const started = tryBrowserThaiSpeechFallback(script, {
        onStart: () => {
          if (currentSeq === seqRef.current) setStatus('playing');
        },
        onEnd: () => {
          if (currentSeq === seqRef.current) {
            clearGlobalVoiceStopper(stopPlayback);
            setStatus('idle');
          }
        },
        onError: () => {
          if (currentSeq === seqRef.current) {
            clearGlobalVoiceStopper(stopPlayback);
            setStatus('idle');
            setErrorNote('ไม่สามารถเล่นเสียงได้ในขณะนี้ กรุณาลองกดใหม่อีกครั้งค่ะ');
          }
        },
      });
      if (started) {
        setStatus('playing');
      } else {
        clearGlobalVoiceStopper(stopPlayback);
        setStatus('idle');
        setErrorNote('ระบบเสียงอ่านไม่พร้อมชั่วคราว สามารถอ่านข้อความด้วยตนเองได้เลยค่ะ');
      }
    }
  };

  const buttonClasses =
    variant === 'banner'
      ? status === 'playing'
        ? 'bg-[#FFE89E] text-[#3E1063] hover:bg-[#FFD966]'
        : 'bg-white text-[#5B1B88] hover:bg-[#F9EEFF]'
      : status === 'playing'
        ? 'border-2 border-[#A83BB6] bg-[#FDF2FF] text-[#6E188F] hover:bg-[#F7E0FC]'
        : 'border-2 border-[#5846B4] bg-[#F5F1FF] text-[#2F1E7A] hover:bg-[#EAE1FF]';

  return (
    <div className={`inline-flex flex-col items-end gap-1 ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={status === 'playing'}
        className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-extrabold shadow-xs transition-colors whitespace-nowrap shrink-0 sm:text-sm ${buttonClasses}`}
      >
        {status === 'loading' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-[#7A1FA2]" />
            <span>กำลังเตรียมเสียงอ่าน...</span>
          </>
        ) : status === 'playing' ? (
          <>
            <VolumeX className="h-4 w-4 text-[#7A1FA2]" />
            <span>หยุดเสียงอ่าน</span>
          </>
        ) : (
          <>
            <Volume2 className="h-4 w-4 text-[#7A1FA2]" />
            <span>{idleLabel}</span>
          </>
        )}
      </button>
      {errorNote && (
        <p role="alert" className="text-[11px] font-semibold text-[#B91C1C]">
          {errorNote}
        </p>
      )}
    </div>
  );
};
