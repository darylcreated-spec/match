/**
 * Uniform custom inline SVG icons (18-20px, 1.75px stroke, rounded caps).
 * Zero emojis anywhere in the application.
 */

function wrap(body: string, size = 18): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const icons = {
  brandMark: `<svg width="22" height="22" viewBox="0 0 128 128" fill="none" aria-hidden="true"><rect width="128" height="128" rx="28" fill="#1E3352"/><g transform="translate(46 66) rotate(-10)"><rect x="-26" y="-31" width="52" height="66" rx="11" fill="#A8573B"/><rect x="-26" y="-35" width="52" height="66" rx="11" fill="#F5EFE3" stroke="#C88A14" stroke-width="3"/><path d="M0 -18 L5 -6 L17 -1 L5 4 L0 16 L-5 4 L-17 -1 L-5 -6 Z" fill="#243C5E"/><circle cx="0" cy="-1" r="4.5" fill="#D6533C"/></g><g transform="translate(80 68) rotate(9)"><rect x="-26" y="-31" width="52" height="66" rx="11" fill="#C46F4E"/><rect x="-26" y="-35" width="52" height="66" rx="11" fill="#FCF9F3" stroke="#DDA333" stroke-width="3.2"/><path d="M0 -18 L5 -6 L17 -1 L5 4 L0 16 L-5 4 L-17 -1 L-5 -6 Z" fill="#243C5E"/><circle cx="0" cy="-1" r="4.5" fill="#D6533C"/></g><path d="M36 27 Q64 10 92 27" stroke="#DDA333" stroke-width="5" stroke-linecap="round"/><circle cx="36" cy="27" r="5" fill="#D6533C"/><circle cx="92" cy="27" r="5" fill="#D6533C"/></svg>`,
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
};
