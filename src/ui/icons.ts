/**
 * Uniform custom inline SVG icons (18-20px, 1.75px stroke, rounded caps).
 * Zero emojis anywhere in the application.
 */

function wrap(body: string, size = 18): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const icons = {
  brandMark: `<svg width="22" height="22" viewBox="0 0 128 128" fill="none" aria-hidden="true"><rect width="128" height="128" rx="28" fill="#1B352A"/><rect x="14" y="14" width="100" height="100" rx="20" fill="#10221A" stroke="#36594A" stroke-width="2.5"/><rect x="21" y="21" width="40" height="40" rx="10" fill="#FCF9F3" stroke="#DDA333" stroke-width="2"/><path d="M41 29 L44.5 37.5 L53 41 L44.5 44.5 L41 53 L37.5 44.5 L29 41 L37.5 37.5 Z" fill="#243C5E"/><rect x="67" y="21" width="40" height="40" rx="10" fill="#DDA333"/><rect x="77" y="31" width="8.5" height="8.5" rx="2" fill="#1A2C23"/><rect x="88.5" y="42.5" width="8.5" height="8.5" rx="2" fill="#1A2C23"/><rect x="21" y="67" width="40" height="40" rx="10" fill="#C9453E"/><circle cx="41" cy="87" r="9.5" stroke="#FCF9F3" stroke-width="2.4"/><rect x="67" y="67" width="40" height="40" rx="10" fill="#28466E"/><circle cx="87" cy="87" r="9.5" stroke="#DDA333" stroke-width="2.4"/><circle cx="64" cy="64" r="12.5" fill="#183026" stroke="#DDA333" stroke-width="3.2"/><circle cx="64" cy="64" r="5" fill="#FCF9F3"/></svg>`,
  atlas: wrap('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  calendar: wrap('<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/><circle cx="12" cy="15" r="1.4" fill="currentColor" stroke="none"/>'),
  sliders: wrap('<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.2" fill="var(--hud-card)"/><circle cx="15" cy="17" r="2.2" fill="var(--hud-card)"/>'),
  help: wrap('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .9c0 1.6-2.5 2-2.5 3.4"/><circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none"/>'),
  settings: wrap('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/>'),
  restart: wrap('<path d="M4.5 12a7.5 7.5 0 1 1 2.2 5.3"/><path d="M4.5 7.5v4.5H9"/>'),
  shuffle: wrap('<path d="M3 7h4l10 10h4"/><path d="M3 17h4l3-3M14 10l3-3h4"/><path d="M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"/>'),
  zoomIn: wrap('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/>'),
  zoomOut: wrap('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6"/>'),
  fitView: wrap('<path d="M4 9V5a1 1 0 0 1 1-1h4M20 9V5a1 1 0 0 0-1-1h-4M4 15v4a1 1 0 0 0 1 1h4M20 15v4a1 1 0 0 1-1 1h-4"/>'),
  close: wrap('<path d="M6 6l12 12M18 6L6 18"/>'),
  copy: wrap('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/>'),
  check: wrap('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  lock: wrap('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>', 16),
  chevronRight: wrap('<path d="M9 6l6 6-6 6"/>', 16),
  arrow: wrap('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
  starFilled: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.8l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`,
  starEmpty: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8l2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>`,
  soundOn: wrap('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>'),
  soundOff: wrap('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M16 9l5 6M21 9l-5 6"/>'),
  leaderboard: wrap('<path d="M3 19h18"/><rect x="4" y="12" width="4.5" height="7" rx="1"/><rect x="9.75" y="6" width="4.5" height="13" rx="1"/><rect x="15.5" y="10" width="4.5" height="9" rx="1"/>'),
  link: wrap('<path d="M10 13a4.5 4.5 0 0 0 6.4 0l2.1-2.1a4.5 4.5 0 0 0-6.4-6.4L10.8 5.8"/><path d="M14 11a4.5 4.5 0 0 0-6.4 0L5.5 13.1a4.5 4.5 0 0 0 6.4 6.4l1.3-1.3"/>'),
  install: wrap('<path d="M12 4v11M8 11l4 4 4-4"/><path d="M4 17.5v1A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-1"/>'),
  snowflake: wrap('<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.8L12 7l2.5-2.2M9.5 19.2L12 17l2.5 2.2"/>'),
  fullscreen: wrap('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  exitFullscreen: wrap('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'),
  brainGames: wrap('<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6" fill="var(--match-gold)" stroke="var(--match-gold)"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6" fill="var(--hud-accent)" stroke="var(--hud-accent)"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>'),
  home: wrap('<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5z"/><path d="M9.5 20.5v-6h5v6"/>'),
  user: wrap('<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.2 3.8-4.8 7-4.8s5.8 1.6 7 4.8"/>', 16),
  artPairs: `<svg class="hub-art hub-art-pairs" viewBox="0 0 148 96" fill="none" aria-hidden="true">
    <g transform="translate(36 52) rotate(-13)">
      <rect x="-24" y="-29" width="48" height="60" rx="9" fill="#182B47"/>
      <rect x="-24" y="-33" width="48" height="60" rx="9" fill="#233C60" stroke="#36547F" stroke-width="1.5"/>
      <rect x="-15" y="-24" width="30" height="42" rx="4" stroke="#4D6E9C" stroke-width="1.2"/>
      <path d="M0 -13 L7 -3 L0 7 L-7 -3 Z" stroke="#5A7CAD" stroke-width="1.2"/>
    </g>
    <g transform="translate(75 50) rotate(-3)">
      <rect x="-25" y="-30" width="50" height="62" rx="9" fill="#B66345"/>
      <rect x="-25" y="-34" width="50" height="62" rx="9" fill="#FCF9F3" stroke="#C88A14" stroke-width="2"/>
      <circle cx="0" cy="-3" r="14" stroke="#243C5E" stroke-width="1.6"/>
      <path d="M0 -15 L4 -6 L13 -3 L4 0 L0 9 L-4 0 L-13 -3 L-4 -6 Z" fill="#243C5E"/>
      <circle cx="0" cy="-3" r="3.4" fill="#D6533C"/>
    </g>
    <g transform="translate(113 54) rotate(11)">
      <rect x="-24" y="-29" width="48" height="60" rx="9" fill="#A65539"/>
      <rect x="-24" y="-33" width="48" height="60" rx="9" fill="#F5EFE3" stroke="#DDA333" stroke-width="2"/>
      <circle cx="0" cy="-3" r="13.5" stroke="#243C5E" stroke-width="1.5"/>
      <path d="M0 -14 L3.8 -5.8 L12 -3 L3.8 -0.2 L0 8 L-3.8 -0.2 L-12 -3 L-3.8 -5.8 Z" fill="#243C5E"/>
      <circle cx="0" cy="-3" r="3.2" fill="#D6533C"/>
    </g>
    <path d="M74 12 Q96 2 115 16" stroke="#C88A14" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="74" cy="12" r="2.8" fill="#D6533C"/>
    <circle cx="115" cy="16" r="2.8" fill="#D6533C"/>
  </svg>`,
  artWinter: `<svg class="hub-art" viewBox="0 0 64 48" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="52" height="40" rx="9" fill="#1F4A3A"/>
    <rect x="11" y="8" width="42" height="32" rx="6" fill="#FCF8F0" stroke="#C88A14" stroke-width="1.5"/>
    <path d="M32 13 L39 23 H35 L41 31 H23 L29 23 H25 Z" fill="#215540"/>
    <rect x="30.2" y="31" width="3.6" height="4.5" rx="1" fill="#8C4E32"/>
    <circle cx="32" cy="14" r="2.2" fill="#C88A14"/>
    <circle cx="17" cy="14" r="1.4" fill="#B83B32"/>
    <circle cx="47" cy="17" r="1.4" fill="#B83B32"/>
    <circle cx="46" cy="34" r="1.2" fill="#C88A14"/>
  </svg>`,
  artImprint: `<svg class="hub-art" viewBox="0 0 64 48" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="52" height="40" rx="9" fill="#243854"/>
    <g transform="translate(15 9)">
      <rect x="0" y="0" width="9.5" height="8.5" rx="2" fill="#3B5374"/>
      <rect x="12" y="0" width="9.5" height="8.5" rx="2" fill="#DDA333"/>
      <rect x="24" y="0" width="9.5" height="8.5" rx="2" fill="#3B5374"/>
      <rect x="0" y="10.8" width="9.5" height="8.5" rx="2" fill="#DDA333"/>
      <rect x="12" y="10.8" width="9.5" height="8.5" rx="2" fill="#3B5374"/>
      <rect x="24" y="10.8" width="9.5" height="8.5" rx="2" fill="#DDA333"/>
      <rect x="0" y="21.6" width="9.5" height="8.5" rx="2" fill="#3B5374"/>
      <rect x="12" y="21.6" width="9.5" height="8.5" rx="2" fill="#D6533C"/>
      <rect x="24" y="21.6" width="9.5" height="8.5" rx="2" fill="#3B5374"/>
    </g>
  </svg>`,
  artEcho: `<svg class="hub-art" viewBox="0 0 64 48" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="52" height="40" rx="9" fill="#2F3B36"/>
    <circle cx="32" cy="24" r="15.5" stroke="#698477" stroke-width="1.3"/>
    <circle cx="32" cy="24" r="10.5" stroke="#C88A14" stroke-width="1.6"/>
    <circle cx="32" cy="24" r="5.2" fill="#FCF9F3" stroke="#D6533C" stroke-width="1.8"/>
    <circle cx="19" cy="15" r="2.2" fill="#8FA89B"/>
    <circle cx="45" cy="15" r="2.2" fill="#DDA333"/>
    <circle cx="45" cy="33" r="2.2" fill="#8FA89B"/>
    <circle cx="19" cy="33" r="2.2" fill="#D6533C"/>
  </svg>`,
  artKilnCross: `<svg class="hub-art" viewBox="0 0 64 48" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="52" height="40" rx="9" fill="#1C3329"/>
    <g transform="translate(15 7)">
      <rect x="0" y="0" width="6" height="6" rx="1.4" fill="#2E7D5A"/>
      <rect x="7" y="0" width="6" height="6" rx="1.4" fill="#D69D26"/>
      <rect x="14" y="0" width="6" height="6" rx="1.4" fill="#2E7D5A"/>
      <rect x="21" y="0" width="6" height="6" rx="1.4" fill="#ECE4D6"/>
      <rect x="28" y="0" width="6" height="6" rx="1.4" fill="#2E7D5A"/>
      <rect x="0" y="7" width="6" height="6" rx="1.4" fill="#ECE4D6"/>
      <rect x="14" y="7" width="6" height="6" rx="1.4" fill="#D69D26"/>
      <rect x="28" y="7" width="6" height="6" rx="1.4" fill="#ECE4D6"/>
      <rect x="0" y="14" width="6" height="6" rx="1.4" fill="#D69D26"/>
      <rect x="7" y="14" width="6" height="6" rx="1.4" fill="#ECE4D6"/>
      <rect x="14" y="14" width="6" height="6" rx="1.4" fill="#2E7D5A" stroke="#F0C85B" stroke-width="1"/>
      <rect x="21" y="14" width="6" height="6" rx="1.4" fill="#D69D26"/>
      <rect x="28" y="14" width="6" height="6" rx="1.4" fill="#2E7D5A"/>
      <rect x="0" y="21" width="6" height="6" rx="1.4" fill="#ECE4D6"/>
      <rect x="14" y="21" width="6" height="6" rx="1.4" fill="#ECE4D6"/>
      <rect x="28" y="21" width="6" height="6" rx="1.4" fill="#D69D26"/>
      <rect x="0" y="28" width="6" height="6" rx="1.4" fill="#2E7D5A"/>
      <rect x="7" y="28" width="6" height="6" rx="1.4" fill="#ECE4D6"/>
      <rect x="14" y="28" width="6" height="6" rx="1.4" fill="#2E7D5A"/>
      <rect x="21" y="28" width="6" height="6" rx="1.4" fill="#D69D26"/>
      <rect x="28" y="28" width="6" height="6" rx="1.4" fill="#2E7D5A"/>
    </g>
  </svg>`,
  artGlazeCascade: `<svg class="hub-art" viewBox="0 0 64 48" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="52" height="40" rx="9" fill="#1F2E3E"/>
    <g transform="translate(13 8)">
      <rect x="0" y="0" width="8.5" height="8.5" rx="2.2" fill="#B83935"/>
      <rect x="10" y="0" width="8.5" height="8.5" rx="2.2" fill="#D2921F"/>
      <rect x="20" y="0" width="8.5" height="8.5" rx="2.2" fill="#226649"/>
      <rect x="30" y="0" width="8.5" height="8.5" rx="2.2" fill="#2C4D75"/>
      <rect x="0" y="10.5" width="8.5" height="8.5" rx="2.2" fill="#D2921F"/>
      <rect x="10" y="10.5" width="8.5" height="8.5" rx="2.2" fill="#D2921F" stroke="#F6D169" stroke-width="1.3"/>
      <rect x="20" y="10.5" width="8.5" height="8.5" rx="2.2" fill="#D2921F" stroke="#F6D169" stroke-width="1.3"/>
      <rect x="30" y="10.5" width="8.5" height="8.5" rx="2.2" fill="#6E3B63"/>
      <rect x="0" y="21" width="8.5" height="8.5" rx="2.2" fill="#226649"/>
      <rect x="10" y="21" width="8.5" height="8.5" rx="2.2" fill="#EAE1D2"/>
      <rect x="20" y="21" width="8.5" height="8.5" rx="2.2" fill="#B83935"/>
      <rect x="30" y="21" width="8.5" height="8.5" rx="2.2" fill="#D2921F"/>
      <path d="M4.5 14.8 H34" stroke="#F6D169" stroke-width="1.4" stroke-linecap="round" opacity="0.85"/>
    </g>
  </svg>`,
  artLanternMaze: `<svg class="hub-art" viewBox="0 0 64 48" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="52" height="40" rx="9" fill="#162920"/>
    <g stroke="#E8DFCF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <rect x="14" y="10" width="36" height="28" rx="3" stroke-opacity="0.75"/>
      <path d="M23 10 V24 H32 V17 H41 V30"/>
      <path d="M14 24 H20 M32 38 V30 H41"/>
    </g>
    <circle cx="18.5" cy="15" r="3" fill="#E0534A" stroke="#F6D169" stroke-width="1.3"/>
    <path d="M45.5 31 L48 33.5 L45.5 36 L43 33.5 Z" fill="#DDA333"/>
  </svg>`,
};
