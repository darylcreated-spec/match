/**
 * Uniform custom inline SVG icons (18-20px, 1.85px stroke, rounded caps) and
 * crisp modern 2026 vector artwork vignettes for PUZZLE HUB.
 * Zero emojis anywhere in the application.
 */

function wrap(body: string, size = 18): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const icons = {
  brandMark: `<svg width="24" height="24" viewBox="0 0 128 128" fill="none" aria-hidden="true"><rect width="128" height="128" rx="30" fill="#0F172A"/><rect x="18" y="18" width="42" height="42" rx="12" fill="#4F46E5"/><path d="M39 27 L42.5 35.5 L51 39 L42.5 42.5 L39 51 L35.5 42.5 L27 39 L35.5 35.5 Z" fill="#FFFFFF"/><rect x="68" y="18" width="42" height="42" rx="12" fill="#F59E0B"/><rect x="78" y="28" width="9" height="9" rx="2.5" fill="#FFFFFF"/><rect x="91" y="41" width="9" height="9" rx="2.5" fill="#0F172A"/><rect x="18" y="68" width="42" height="42" rx="12" fill="#F43F5E"/><circle cx="39" cy="89" r="10" stroke="#FFFFFF" stroke-width="3.2"/><rect x="68" y="68" width="42" height="42" rx="12" fill="#10B981"/><circle cx="89" cy="89" r="11" stroke="#FFFFFF" stroke-width="2.4"/><circle cx="89" cy="89" r="4.5" fill="#FFFFFF"/><circle cx="64" cy="64" r="11" fill="#0F172A" stroke="#FFFFFF" stroke-width="3"/><circle cx="64" cy="64" r="4" fill="#38BDF8"/></svg>`,
  atlas: wrap('<rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/>'),
  calendar: wrap('<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/><circle cx="12" cy="15" r="1.5" fill="currentColor" stroke="none"/>'),
  sliders: wrap('<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.3" fill="var(--hud-card)"/><circle cx="15" cy="17" r="2.3" fill="var(--hud-card)"/>'),
  help: wrap('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.6-2.5 2-2.5 3.4"/><circle cx="12" cy="17" r="0.95" fill="currentColor" stroke="none"/>'),
  settings: wrap('<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>'),
  restart: wrap('<path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3"/><path d="M4.5 7.5v4.5H9"/>'),
  shuffle: wrap('<path d="M3 7h4l10 10h4"/><path d="M3 17h4l3-3M14 10l3-3h4"/><path d="M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"/>'),
  zoomIn: wrap('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/>'),
  zoomOut: wrap('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6"/>'),
  fitView: wrap('<path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4"/>'),
  close: wrap('<path d="M6 6l12 12M18 6L6 18"/>'),
  copy: wrap('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>'),
  check: wrap('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  lock: wrap('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>', 16),
  chevronUp: wrap('<path d="M6 15l6-6 6 6"/>', 20),
  chevronDown: wrap('<path d="M6 9l6 6 6-6"/>', 20),
  chevronLeft: wrap('<path d="M15 6l-6 6 6 6"/>', 20),
  chevronRight: wrap('<path d="M9 6l6 6-6 6"/>', 18),
  arrow: wrap('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
  starFilled: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`,
  starEmpty: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`,
  soundOn: wrap('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>'),
  soundOff: wrap('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M16 9l5 6M21 9l-5 6"/>'),
  leaderboard: wrap('<path d="M3 19h18"/><rect x="4" y="12" width="4.5" height="7" rx="1.2"/><rect x="9.75" y="6" width="4.5" height="13" rx="1.2"/><rect x="15.5" y="10" width="4.5" height="9" rx="1.2"/>'),
  link: wrap('<path d="M10 13a4.5 4.5 0 0 0 6.4 0l2.1-2.1a4.5 4.5 0 0 0-6.4-6.4L10.8 5.8"/><path d="M14 11a4.5 4.5 0 0 0-6.4 0L5.5 13.1a4.5 4.5 0 0 0 6.4 6.4l1.3-1.3"/>'),
  install: wrap('<path d="M12 4v11M8 11l4 4 4-4"/><path d="M4 17.5v1A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-1"/>'),
  snowflake: wrap('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.8L12 7l2.5-2.2M9.5 19.2L12 17l2.5 2.2"/>'),
  sun: wrap('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2.5 12h2M19.5 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>'),
  moon: wrap('<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z"/>'),
  fullscreen: wrap('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  exitFullscreen: wrap('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
  brainGames: wrap('<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8" fill="var(--match-gold)" stroke="var(--match-gold)"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8" fill="var(--hud-accent)" stroke="var(--hud-accent)"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.8"/>'),
  home: wrap('<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5z"/><path d="M9.5 20.5v-6h5v6"/>'),
  user: wrap('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.2 3.8-4.8 7-4.8s5.8 1.6 7 4.8"/>', 16),

  // Vibrant Modern 2026 Bento Card Illustrations
  artPairs: `<svg class="hub-art" viewBox="0 0 148 92" fill="none" aria-hidden="true">
    <g transform="translate(38 50) rotate(-12)">
      <rect x="-24" y="-29" width="48" height="58" rx="12" fill="#312E81"/>
      <rect x="-24" y="-33" width="48" height="58" rx="12" fill="#4F46E5"/>
      <rect x="-15" y="-24" width="30" height="40" rx="6" stroke="#A5B4FC" stroke-width="1.6"/>
      <circle cx="0" cy="-4" r="6" fill="#818CF8"/>
    </g>
    <g transform="translate(76 48) rotate(-2)">
      <rect x="-24" y="-29" width="48" height="58" rx="12" fill="#CBD5E1"/>
      <rect x="-24" y="-33" width="48" height="58" rx="12" fill="#FFFFFF" stroke="#4F46E5" stroke-width="2.2"/>
      <path d="M0 -17 L4.5 -7 L14.5 -4 L4.5 -1 L0 9 L-4.5 -1 L-14.5 -4 L-4.5 -7 Z" fill="#4F46E5"/>
      <circle cx="0" cy="-4" r="3.6" fill="#F43F5E"/>
    </g>
    <g transform="translate(112 52) rotate(11)">
      <rect x="-24" y="-29" width="48" height="58" rx="12" fill="#CBD5E1"/>
      <rect x="-24" y="-33" width="48" height="58" rx="12" fill="#FFFFFF" stroke="#F43F5E" stroke-width="2.2"/>
      <path d="M0 -17 L4.5 -7 L14.5 -4 L4.5 -1 L0 9 L-4.5 -1 L-14.5 -4 L-4.5 -7 Z" fill="#4F46E5"/>
      <circle cx="0" cy="-4" r="3.6" fill="#F43F5E"/>
    </g>
    <path d="M76 11 Q96 2 114 15" stroke="#F59E0B" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="76" cy="11" r="3.2" fill="#F43F5E"/>
    <circle cx="114" cy="15" r="3.2" fill="#F43F5E"/>
  </svg>`,

  artWinter: `<svg class="hub-art" viewBox="0 0 64 48" fill="none" aria-hidden="true">
    <rect x="4" y="4" width="56" height="40" rx="11" fill="#0F2E28"/>
    <path d="M32 10 L40 22 H35.5 L42 32 H22 L28.5 22 H24 Z" fill="#10B981"/>
    <rect x="30" y="32" width="4" height="5" rx="1.2" fill="#F59E0B"/>
    <circle cx="32" cy="11" r="2.6" fill="#FBBF24"/>
    <circle cx="16" cy="15" r="1.8" fill="#F43F5E"/>
    <circle cx="48" cy="16" r="1.8" fill="#38BDF8"/>
    <circle cx="46" cy="34" r="1.6" fill="#FBBF24"/>
  </svg>`,

  artKilnCross: `<svg class="hub-art" viewBox="0 0 112 76" fill="none" aria-hidden="true">
    <rect x="18" y="4" width="76" height="68" rx="14" fill="#0F172A"/>
    <g transform="translate(26 10)">
      <rect x="0" y="0" width="10.5" height="10.5" rx="3" fill="#10B981"/>
      <rect x="12.5" y="0" width="10.5" height="10.5" rx="3" fill="#F59E0B"/>
      <rect x="25" y="0" width="10.5" height="10.5" rx="3" fill="#10B981"/>
      <rect x="37.5" y="0" width="10.5" height="10.5" rx="3" fill="#F8FAFC"/>
      <rect x="50" y="0" width="10.5" height="10.5" rx="3" fill="#10B981"/>
      <rect x="0" y="12.5" width="10.5" height="10.5" rx="3" fill="#F8FAFC"/>
      <rect x="25" y="12.5" width="10.5" height="10.5" rx="3" fill="#F59E0B"/>
      <rect x="50" y="12.5" width="10.5" height="10.5" rx="3" fill="#F8FAFC"/>
      <rect x="0" y="25" width="10.5" height="10.5" rx="3" fill="#F59E0B"/>
      <rect x="12.5" y="25" width="10.5" height="10.5" rx="3" fill="#F8FAFC"/>
      <rect x="25" y="25" width="10.5" height="10.5" rx="3" fill="#10B981" stroke="#FBBF24" stroke-width="1.4"/>
      <rect x="37.5" y="25" width="10.5" height="10.5" rx="3" fill="#F59E0B"/>
      <rect x="50" y="25" width="10.5" height="10.5" rx="3" fill="#10B981"/>
      <rect x="0" y="37.5" width="10.5" height="10.5" rx="3" fill="#F8FAFC"/>
      <rect x="25" y="37.5" width="10.5" height="10.5" rx="3" fill="#F8FAFC"/>
      <rect x="50" y="37.5" width="10.5" height="10.5" rx="3" fill="#F59E0B"/>
      <rect x="0" y="50" width="10.5" height="10.5" rx="3" fill="#10B981"/>
      <rect x="12.5" y="50" width="10.5" height="10.5" rx="3" fill="#F8FAFC"/>
      <rect x="25" y="50" width="10.5" height="10.5" rx="3" fill="#10B981"/>
      <rect x="37.5" y="50" width="10.5" height="10.5" rx="3" fill="#F59E0B"/>
      <rect x="50" y="50" width="10.5" height="10.5" rx="3" fill="#10B981"/>
    </g>
  </svg>`,

  artGlazeCascade: `<svg class="hub-art" viewBox="0 0 112 76" fill="none" aria-hidden="true">
    <rect x="14" y="6" width="84" height="64" rx="14" fill="#0F172A"/>
    <g transform="translate(23 13)">
      <rect x="0" y="0" width="14" height="14" rx="4" fill="#F43F5E"/>
      <rect x="17" y="0" width="14" height="14" rx="4" fill="#F59E0B"/>
      <rect x="34" y="0" width="14" height="14" rx="4" fill="#10B981"/>
      <rect x="51" y="0" width="14" height="14" rx="4" fill="#3B82F6"/>
      <rect x="0" y="17" width="14" height="14" rx="4" fill="#F59E0B"/>
      <rect x="17" y="17" width="14" height="14" rx="4" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1.8"/>
      <rect x="34" y="17" width="14" height="14" rx="4" fill="#F59E0B" stroke="#FFFFFF" stroke-width="1.8"/>
      <rect x="51" y="17" width="14" height="14" rx="4" fill="#A855F7"/>
      <rect x="0" y="34" width="14" height="14" rx="4" fill="#10B981"/>
      <rect x="17" y="34" width="14" height="14" rx="4" fill="#F8FAFC"/>
      <rect x="34" y="34" width="14" height="14" rx="4" fill="#F43F5E"/>
      <rect x="51" y="34" width="14" height="14" rx="4" fill="#F59E0B"/>
      <path d="M7 24 H58" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity="0.9"/>
    </g>
  </svg>`,

  artLanternMaze: `<svg class="hub-art" viewBox="0 0 112 76" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="mmWood" x1="16" y1="6" x2="96" y2="70" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#5C3A21"/>
        <stop offset="100%" stop-color="#2B180C"/>
      </linearGradient>
      <linearGradient id="mmMaple" x1="22" y1="12" x2="90" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#E3C7A0"/>
        <stop offset="100%" stop-color="#BC915E"/>
      </linearGradient>
      <radialGradient id="mmHero" cx="35%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#FFF1F2"/>
        <stop offset="35%" stop-color="#FB7185"/>
        <stop offset="100%" stop-color="#9F1239"/>
      </radialGradient>
      <radialGradient id="mmSteel" cx="32%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="45%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </radialGradient>
    </defs>
    <rect x="16" y="6" width="80" height="64" rx="14" fill="url(#mmWood)" stroke="#D97706" stroke-width="1.4" stroke-opacity="0.55"/>
    <rect x="23" y="13" width="66" height="50" rx="8" fill="url(#mmMaple)" stroke="#78350F" stroke-width="1.2"/>
    <rect x="23" y="29" width="35" height="6" rx="3" fill="#4A2B16" stroke="#FDE68A" stroke-width="0.9" stroke-opacity="0.5"/>
    <rect x="54" y="45" width="35" height="6" rx="3" fill="#4A2B16" stroke="#FDE68A" stroke-width="0.9" stroke-opacity="0.5"/>
    <circle cx="77" cy="55" r="6.4" fill="#064E3B" stroke="#F59E0B" stroke-width="2"/>
    <circle cx="77" cy="55" r="3" fill="#34D399"/>
    <circle cx="57" cy="37" r="5.6" fill="url(#mmSteel)"/>
    <circle cx="34" cy="21" r="5.4" fill="url(#mmHero)"/>
    <circle cx="32.2" cy="19.3" r="1.4" fill="#FFFFFF"/>
  </svg>`,

  artImprint: `<svg class="hub-art" viewBox="0 0 112 76" fill="none" aria-hidden="true">
    <rect x="18" y="6" width="76" height="64" rx="14" fill="#0F172A"/>
    <g transform="translate(29 13)">
      <rect x="0" y="0" width="15" height="14" rx="4" fill="#1E293B"/>
      <rect x="19" y="0" width="15" height="14" rx="4" fill="#38BDF8"/>
      <rect x="38" y="0" width="15" height="14" rx="4" fill="#1E293B"/>
      <rect x="0" y="18" width="15" height="14" rx="4" fill="#38BDF8"/>
      <rect x="19" y="18" width="15" height="14" rx="4" fill="#1E293B"/>
      <rect x="38" y="18" width="15" height="14" rx="4" fill="#6366F1"/>
      <rect x="0" y="36" width="15" height="14" rx="4" fill="#1E293B"/>
      <rect x="19" y="36" width="15" height="14" rx="4" fill="#F43F5E"/>
      <rect x="38" y="36" width="15" height="14" rx="4" fill="#1E293B"/>
    </g>
  </svg>`,

  artEcho: `<svg class="hub-art" viewBox="0 0 112 76" fill="none" aria-hidden="true">
    <rect x="18" y="6" width="76" height="64" rx="14" fill="#0F172A"/>
    <circle cx="56" cy="38" r="24" stroke="#334155" stroke-width="2"/>
    <circle cx="56" cy="38" r="16" stroke="#10B981" stroke-width="2.4"/>
    <circle cx="56" cy="38" r="8" fill="#FFFFFF" stroke="#F43F5E" stroke-width="2.6"/>
    <circle cx="34" cy="24" r="4" fill="#38BDF8"/>
    <circle cx="78" cy="24" r="4" fill="#F59E0B"/>
    <circle cx="78" cy="52" r="4" fill="#A855F7"/>
    <circle cx="34" cy="52" r="4" fill="#10B981"/>
  </svg>`,
};
