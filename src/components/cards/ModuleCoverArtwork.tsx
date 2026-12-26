'use client';

import React, { useId } from 'react';

interface ModuleCoverArtworkProps {
  variantKey: string;
  category: string;
}

/**
 * Bespoke flat-editorial geometric SVG covers inspired by clean SaaS learning studios.
 * Uses calm pastel surfaces (peach, sky, lilac, mint, butter) with cohesive vector props.
 */
export function ModuleCoverArtwork({ variantKey, category }: ModuleCoverArtworkProps) {
  const uid = useId().replace(/:/g, '');

  // Deterministic visual theme selection by module/simulator ID
  const getTheme = () => {
    if (variantKey.includes('kraepelin')) return 'grid-speed';
    if (variantKey.includes('ielts-ws')) return 'studio-mic';
    if (variantKey.includes('gba')) return 'memory-matrix';
    if (variantKey.includes('intray')) return 'inbox-case';
    if (variantKey.startsWith('it-sql')) return 'db-blocks';
    if (variantKey.startsWith('it-netsec')) return 'shield-net';
    if (variantKey.startsWith('it-algosys')) return 'system-nodes';
    if (variantKey.includes('figural')) return 'shapes-ruler';
    if (variantKey.includes('numerik') || variantKey.includes('shl-numerical'))
      return 'analytics-chart';
    if (variantKey.includes('listening')) return 'audio-wave';
    if (variantKey.includes('toefl') || variantKey.includes('ielts') || variantKey.includes('toeic'))
      return 'reading-editorial';
    if (variantKey.includes('tkp') || variantKey.includes('akhlak') || variantKey.includes('sjt'))
      return 'values-cards';
    if (category === 'CPNS') return 'civic-ledger';
    if (category === 'Corporate & BUMN') return 'corp-board';
    if (category === 'Bahasa Inggris') return 'reading-editorial';
    if (category === 'Teknis IT') return 'db-blocks';
    return 'shapes-ruler';
  };

  const theme = getTheme();

  if (theme === 'analytics-chart') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9ED5F8" />
            <stop offset="100%" stopColor="#D6ECFE" />
          </linearGradient>
        </defs>
        <rect width="360" height="128" fill={`url(#bg-${uid})`} />
        <circle cx="322" cy="18" r="46" fill="#BCE3FC" opacity="0.7" />
        <rect x="66" y="24" width="128" height="84" rx="10" fill="#FFFFFF" transform="rotate(-6 130 66)" />
        <rect x="78" y="38" width="44" height="6" rx="3" fill="#CBD5E1" transform="rotate(-6 100 41)" />
        <rect x="79" y="50" width="32" height="5" rx="2.5" fill="#E2E8F0" transform="rotate(-6 95 52)" />
        <rect x="86" y="72" width="14" height="22" rx="3" fill="#A5B4FC" transform="rotate(-6 93 83)" />
        <rect x="106" y="62" width="14" height="32" rx="3" fill="#6366F1" transform="rotate(-6 113 78)" />
        <rect x="126" y="54" width="14" height="40" rx="3" fill="#34D399" transform="rotate(-6 133 74)" />
        <rect x="146" y="42" width="14" height="52" rx="3" fill="#4C3EE8" transform="rotate(-6 153 68)" />
        <rect x="208" y="34" width="96" height="72" rx="10" fill="#FEF3C7" transform="rotate(7 256 70)" />
        <rect x="220" y="52" width="66" height="6" rx="3" fill="#F59E0B" opacity="0.65" transform="rotate(7 253 55)" />
        <rect x="220" y="66" width="52" height="5" rx="2.5" fill="#FCD34D" transform="rotate(7 246 68)" />
        <rect x="220" y="78" width="44" height="5" rx="2.5" fill="#FDE68A" transform="rotate(7 242 80)" />
        <circle cx="290" cy="36" r="18" fill="#4C3EE8" />
        <text x="290" y="41" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">%</text>
        <path d="M40 94 L50 82 L58 94 Z" fill="#FDBA74" />
        <circle cx="326" cy="96" r="7" fill="#34D399" />
      </svg>
    );
  }

  if (theme === 'shapes-ruler') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B8A3F8" />
            <stop offset="100%" stopColor="#DDD6FE" />
          </linearGradient>
        </defs>
        <rect width="360" height="128" fill={`url(#bg-${uid})`} />
        <circle cx="48" cy="112" r="42" fill="#C4B5FD" opacity="0.7" />
        <rect x="64" y="34" width="176" height="32" rx="6" fill="#FCD34D" transform="rotate(14 152 50)" />
        <line x1="88" y1="30" x2="86" y2="40" stroke="#B45309" strokeWidth="2" />
        <line x1="112" y1="36" x2="110" y2="46" stroke="#B45309" strokeWidth="2" />
        <line x1="136" y1="42" x2="134" y2="52" stroke="#B45309" strokeWidth="2" />
        <line x1="160" y1="48" x2="158" y2="58" stroke="#B45309" strokeWidth="2" />
        <line x1="184" y1="54" x2="182" y2="64" stroke="#B45309" strokeWidth="2" />
        <rect x="176" y="20" width="96" height="84" rx="12" fill="#FFFFFF" transform="rotate(-7 224 62)" />
        <polygon points="224,36 248,78 200,78" fill="#A5B4FC" stroke="#4C3EE8" strokeWidth="2.5" />
        <circle cx="292" cy="84" r="20" fill="#34D399" />
        <rect x="278" y="22" width="32" height="32" rx="8" fill="#FDBA74" transform="rotate(16 294 38)" />
        <circle cx="76" cy="88" r="14" fill="#FFFFFF" opacity="0.85" />
      </svg>
    );
  }

  if (theme === 'reading-editorial') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9ED5F8" />
            <stop offset="100%" stopColor="#E0F2FE" />
          </linearGradient>
        </defs>
        <rect width="360" height="128" fill={`url(#bg-${uid})`} />
        <rect x="74" y="22" width="114" height="90" rx="10" fill="#FFFFFF" transform="rotate(-8 131 67)" />
        <rect x="176" y="22" width="114" height="90" rx="10" fill="#FFFFFF" transform="rotate(8 233 67)" />
        <rect x="92" y="42" width="68" height="6" rx="3" fill="#4C3EE8" opacity="0.7" transform="rotate(-8 126 45)" />
        <rect x="92" y="56" width="58" height="5" rx="2.5" fill="#CBD5E1" transform="rotate(-8 121 58)" />
        <rect x="94" y="68" width="62" height="5" rx="2.5" fill="#E2E8F0" transform="rotate(-8 125 70)" />
        <rect x="96" y="80" width="46" height="5" rx="2.5" fill="#E2E8F0" transform="rotate(-8 119 82)" />
        <rect x="200" y="38" width="60" height="22" rx="6" fill="#FDE68A" transform="rotate(8 230 49)" />
        <text x="230" y="54" textAnchor="middle" fill="#92400E" fontSize="14" fontWeight="700">Aa</text>
        <rect x="196" y="70" width="68" height="5" rx="2.5" fill="#CBD5E1" transform="rotate(8 230 72)" />
        <rect x="194" y="82" width="54" height="5" rx="2.5" fill="#E2E8F0" transform="rotate(8 221 84)" />
        <circle cx="52" cy="84" r="14" fill="#FDBA74" />
        <path d="M306 24 L318 42 L294 42 Z" fill="#818CF8" />
      </svg>
    );
  }

  if (theme === 'audio-wave') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#DDD6FE" />
            <stop offset="100%" stopColor="#FDE2E4" />
          </linearGradient>
        </defs>
        <rect width="360" height="128" fill={`url(#bg-${uid})`} />
        <rect x="78" y="34" width="204" height="62" rx="16" fill="#FFFFFF" />
        {[106, 122, 138, 154, 170, 186, 202, 218, 234, 250].map((x, idx) => {
          const heights = [18, 34, 24, 42, 30, 44, 20, 36, 26, 16];
          const h = heights[idx];
          return (
            <rect
              key={x}
              x={x}
              y={65 - h / 2}
              width="8"
              height={h}
              rx="4"
              fill={idx % 3 === 0 ? '#4C3EE8' : idx % 3 === 1 ? '#818CF8' : '#F59E0B'}
            />
          );
        })}
        <circle cx="282" cy="36" r="18" fill="#4C3EE8" />
        <polygon points="278,28 291,36 278,44" fill="#FFFFFF" />
        <circle cx="62" cy="96" r="10" fill="#34D399" />
      </svg>
    );
  }

  if (theme === 'db-blocks') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FED7AA" />
            <stop offset="100%" stopColor="#E0E7FF" />
          </linearGradient>
        </defs>
        <rect width="360" height="128" fill={`url(#bg-${uid})`} />
        <rect x="64" y="24" width="142" height="86" rx="12" fill="#FFFFFF" transform="rotate(-4 135 67)" />
        <rect x="80" y="40" width="52" height="7" rx="3.5" fill="#4C3EE8" />
        <rect x="80" y="55" width="96" height="6" rx="3" fill="#CBD5E1" />
        <rect x="80" y="69" width="76" height="6" rx="3" fill="#93C5FD" />
        <rect x="80" y="83" width="104" height="6" rx="3" fill="#E2E8F0" />
        {/* Cylinder database */}
        <ellipse cx="256" cy="40" rx="36" ry="12" fill="#4C3EE8" />
        <path d="M220 40 V86 A36 12 0 0 0 292 86 V40 Z" fill="#6366F1" />
        <ellipse cx="256" cy="40" rx="36" ry="12" fill="#A5B4FC" />
        <path d="M220 62 A36 12 0 0 0 292 62" fill="none" stroke="#C7D2FE" strokeWidth="2.5" />
        <circle cx="312" cy="30" r="10" fill="#34D399" />
      </svg>
    );
  }

  if (theme === 'shield-net') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="100%" stopColor="#DBEAFE" />
          </linearGradient>
        </defs>
        <rect width="360" height="128" fill={`url(#bg-${uid})`} />
        <path d="M74 86 L140 44 L212 72 L292 36" fill="none" stroke="#4C3EE8" strokeWidth="2.5" strokeDasharray="5 5" opacity="0.5" />
        <circle cx="74" cy="86" r="10" fill="#FFFFFF" stroke="#0D9488" strokeWidth="3" />
        <circle cx="140" cy="44" r="9" fill="#FFFFFF" stroke="#4C3EE8" strokeWidth="3" />
        <circle cx="292" cy="36" r="11" fill="#FCD34D" />
        <path d="M180 20 L226 36 V68 C226 92 204 106 180 114 C156 106 134 92 134 68 V36 Z" fill="#FFFFFF" />
        <path d="M180 29 L217 42 V67 C217 86 199 98 180 105 C161 98 143 86 143 67 V42 Z" fill="#4C3EE8" />
        <path d="M167 66 L176 75 L195 56" fill="none" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (theme === 'system-nodes') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#FBCFE8" />
          </linearGradient>
        </defs>
        <rect width="360" height="128" fill={`url(#bg-${uid})`} />
        <line x1="94" y1="64" x2="180" y2="36" stroke="#FFFFFF" strokeWidth="4" />
        <line x1="94" y1="64" x2="180" y2="92" stroke="#FFFFFF" strokeWidth="4" />
        <line x1="180" y1="36" x2="266" y2="64" stroke="#FFFFFF" strokeWidth="4" />
        <line x1="180" y1="92" x2="266" y2="64" stroke="#FFFFFF" strokeWidth="4" />
        <rect x="66" y="42" width="54" height="44" rx="10" fill="#FFFFFF" />
        <rect x="78" y="54" width="30" height="6" rx="3" fill="#4C3EE8" />
        <rect x="78" y="66" width="22" height="6" rx="3" fill="#94A3B8" />
        <rect x="152" y="16" width="56" height="38" rx="10" fill="#4C3EE8" />
        <circle cx="180" cy="35" r="8" fill="#A5B4FC" />
        <rect x="152" y="74" width="56" height="38" rx="10" fill="#10B981" />
        <circle cx="180" cy="93" r="8" fill="#A7F3D0" />
        <rect x="240" y="42" width="54" height="44" rx="10" fill="#FFFFFF" />
        <circle cx="267" cy="64" r="12" fill="#F59E0B" />
      </svg>
    );
  }

  if (theme === 'values-cards' || theme === 'civic-ledger' || theme === 'corp-board') {
    const start =
      theme === 'civic-ledger' ? '#CCFBF1' : theme === 'corp-board' ? '#C7D2FE' : '#FDE2C4';
    const end =
      theme === 'civic-ledger' ? '#E0F2FE' : theme === 'corp-board' ? '#FEF3C7' : '#FECDD3';
    const accent =
      theme === 'civic-ledger' ? '#0D9488' : theme === 'corp-board' ? '#4C3EE8' : '#E11D48';

    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id={`bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={start} />
            <stop offset="100%" stopColor={end} />
          </linearGradient>
        </defs>
        <rect width="360" height="128" fill={`url(#bg-${uid})`} />
        <rect x="78" y="30" width="136" height="78" rx="12" fill="#FFFFFF" transform="rotate(-5 146 69)" />
        <rect x="96" y="48" width="60" height="7" rx="3.5" fill={accent} opacity="0.85" />
        <rect x="96" y="63" width="90" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="96" y="75" width="76" height="5" rx="2.5" fill="#E2E8F0" />
        <rect x="198" y="24" width="84" height="82" rx="12" fill="#FFFFFF" transform="rotate(6 240 65)" />
        <circle cx="240" cy="54" r="16" fill={accent} opacity="0.16" />
        <path d="M232 54 L238 60 L250 48" fill="none" stroke={accent} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="218" y="78" width="44" height="5" rx="2.5" fill="#CBD5E1" />
        <circle cx="62" cy="94" r="11" fill="#FCD34D" />
        <circle cx="302" cy="30" r="9" fill="#34D399" />
      </svg>
    );
  }

  if (theme === 'grid-speed') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="360" height="128" fill="#E0E7FF" />
        <rect x="64" y="18" width="144" height="92" rx="12" fill="#FFFFFF" transform="rotate(-3 136 64)" />
        {[0, 1, 2, 3].map((col) =>
          [0, 1, 2].map((row) => (
            <rect
              key={`${col}-${row}`}
              x={84 + col * 28}
              y={34 + row * 22}
              width="20"
              height="14"
              rx="4"
              fill={(col + row) % 3 === 0 ? '#4C3EE8' : (col + row) % 2 === 0 ? '#A5B4FC' : '#F1F5F9'}
            />
          ))
        )}
        <path d="M214 90 Q242 52 268 62 T312 28" fill="none" stroke="#10B981" strokeWidth="4" strokeLinecap="round" />
        <circle cx="268" cy="62" r="5" fill="#10B981" />
        <circle cx="312" cy="28" r="6" fill="#4C3EE8" />
      </svg>
    );
  }

  if (theme === 'studio-mic') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="360" height="128" fill="#FCE7F3" />
        <rect x="66" y="26" width="136" height="80" rx="12" fill="#FFFFFF" transform="rotate(-5 134 66)" />
        <rect x="84" y="46" width="68" height="6" rx="3" fill="#EC4899" opacity="0.7" />
        <rect x="84" y="60" width="94" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="84" y="72" width="80" height="5" rx="2.5" fill="#E2E8F0" />
        <rect x="234" y="26" width="32" height="50" rx="16" fill="#4C3EE8" />
        <path d="M222 58 A28 28 0 0 0 278 58" fill="none" stroke="#4C3EE8" strokeWidth="4" strokeLinecap="round" />
        <line x1="250" y1="86" x2="250" y2="104" stroke="#4C3EE8" strokeWidth="4" strokeLinecap="round" />
        <line x1="234" y1="104" x2="266" y2="104" stroke="#4C3EE8" strokeWidth="4" strokeLinecap="round" />
      </svg>
    );
  }

  if (theme === 'memory-matrix') {
    return (
      <svg
        viewBox="0 0 360 128"
        className="w-full h-full object-cover"
        aria-hidden="true"
        preserveAspectRatio="xMidYMid slice"
      >
        <rect width="360" height="128" fill="#CCFBF1" />
        <rect x="116" y="18" width="92" height="92" rx="14" fill="#FFFFFF" />
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => (
            <rect
              key={`${r}-${c}`}
              x={128 + c * 24}
              y={30 + r * 24}
              width="20"
              height="20"
              rx="5"
              fill={
                (r === 0 && c === 1) || (r === 1 && c === 2) || (r === 2 && c === 0)
                  ? '#4C3EE8'
                  : r === 1 && c === 1
                    ? '#10B981'
                    : '#E2E8F0'
              }
            />
          ))
        )}
        <circle cx="268" cy="48" r="18" fill="#FCD34D" />
        <circle cx="72" cy="84" r="16" fill="#A78BFA" opacity="0.8" />
      </svg>
    );
  }

  // inbox-case fallback
  return (
    <svg
      viewBox="0 0 360 128"
      className="w-full h-full object-cover"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="360" height="128" fill="#FEF3C7" />
      <rect x="86" y="24" width="188" height="82" rx="12" fill="#FFFFFF" />
      <path d="M90 30 L180 78 L270 30" fill="none" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="232" y="16" width="54" height="22" rx="11" fill="#EF4444" />
      <text x="259" y="31" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="700">URGENT</text>
      <circle cx="62" cy="88" r="12" fill="#6366F1" />
    </svg>
  );
}
