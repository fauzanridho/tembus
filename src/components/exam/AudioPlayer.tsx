'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Headphones, Pause, Play, RotateCcw, Eye, EyeOff } from 'lucide-react';

interface AudioPlayerProps {
  audioScript?: string | null;
  audioUrl?: string | null;
  allowTranscript?: boolean;
}

export function AudioPlayer({
  audioScript,
  audioUrl,
  allowTranscript = false,
}: AudioPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [audioScript, audioUrl]);

  const handleTogglePlay = () => {
    if (audioUrl && audioRef.current) {
      if (playing) {
        audioRef.current.pause();
        setPlaying(false);
      } else {
        audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      }
      return;
    }

    if (audioScript && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (playing) {
        window.speechSynthesis.cancel();
        setPlaying(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(audioScript);
      utter.lang = 'en-US';
      utter.rate = 0.94;
      utter.onend = () => setPlaying(false);
      utter.onerror = () => setPlaying(false);
      setPlaying(true);
      window.speechSynthesis.speak(utter);
    }
  };

  const handleReplay = () => {
    if (audioUrl && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
      return;
    }
    if (playing) {
      window.speechSynthesis.cancel();
      setPlaying(false);
    }
    setTimeout(handleTogglePlay, 80);
  };

  if (!audioScript && !audioUrl) return null;

  return (
    <div className="rounded-xl border border-[#E0DEFF] bg-[#F4F3FF]/60 p-4 mb-4">
      {audioUrl ? (
        <audio
          ref={audioRef}
          src={audioUrl}
          onEnded={() => setPlaying(false)}
          className="hidden"
        />
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#4C3EE8] text-white flex items-center justify-center">
            <Headphones className="w-4 h-4" />
          </span>
          <div>
            <div className="text-[13px] font-semibold text-[#101828]">
              Audio Listening
            </div>
            <div className="text-[11px] text-[#667085]">
              {audioUrl ? 'MP3 Audio' : 'Web Speech API (en-US)'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4C3EE8] hover:bg-[#4032D4] text-white text-[12px] font-medium transition-colors"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            {playing ? 'Jeda' : 'Putar Audio'}
          </button>
          <button
            type="button"
            onClick={handleReplay}
            title="Putar ulang"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          {allowTranscript && audioScript ? (
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#F9FAFB] text-[#344054] text-[12px] font-medium"
            >
              {showTranscript ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              Transkrip
            </button>
          ) : null}
        </div>
      </div>

      {allowTranscript && showTranscript && audioScript ? (
        <p className="mt-3 pt-3 border-t border-[#E0DEFF] text-[13px] text-[#344054] leading-relaxed italic">
          {audioScript}
        </p>
      ) : null}
    </div>
  );
}
