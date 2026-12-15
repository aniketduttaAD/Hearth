// Palettes and the CSS they generate. Shared by the content script, the popup and test.js.
// Order of each palette: page, raised surface, sidebar, text, muted text, accent, text on accent, companion hue.
const THEMES = {
  graphite: {
    name: 'Graphite',
    light: ['#f4f4f3', '#fdfdfc', '#e9e9e7', '#1d1d1c', '#565653', '#3b3b38', '#ffffff', '#7d8794'],
    dark: ['#151516', '#202022', '#0f0f10', '#eeeeec', '#a9a9a6', '#dcdcd5', '#141413', '#8e9bb0'],
  },
  obsidian: {
    name: 'Obsidian',
    light: ['#f6f6f7', '#ffffff', '#ebebee', '#121214', '#52525a', '#18181b', '#ffffff', '#8a8a96'],
    dark: ['#08080a', '#141417', '#040405', '#f4f4f5', '#a1a1aa', '#f4f4f5', '#09090b', '#71717f'],
  },
  slate: {
    name: 'Slate',
    light: ['#f1f4f7', '#fbfcfe', '#e4e9ef', '#18212b', '#4d5a69', '#3a5675', '#ffffff', '#8296ad'],
    dark: ['#12171d', '#1b222b', '#0d1116', '#e6ecf2', '#9dabba', '#9fbddc', '#0c1a29', '#6f86a3'],
  },
  mist: {
    name: 'Mist',
    light: ['#f0f4f6', '#fafcfd', '#e3ebef', '#1a2429', '#4f6069', '#3d6a7a', '#ffffff', '#8aa4b0'],
    dark: ['#10181c', '#182228', '#0b1215', '#e6eef1', '#9aafb8', '#8ec4d4', '#062029', '#6f8f9c'],
  },
  arctic: {
    name: 'Arctic',
    light: ['#eef5f9', '#f8fcfe', '#e0ecf3', '#142433', '#4a6273', '#2f6f95', '#ffffff', '#6a9bb8'],
    dark: ['#0b141c', '#14202a', '#070e14', '#e4eef5', '#93a9ba', '#8ec8ea', '#041824', '#5f8eae'],
  },
  rosewood: {
    name: 'Rosewood',
    light: ['#faf2f2', '#fffafa', '#f3e4e6', '#2d1b20', '#72535b', '#9c3552', '#ffffff', '#d08a6e'],
    dark: ['#1c1215', '#281a1f', '#150c0f', '#f6e8ea', '#c2a3aa', '#f08fa6', '#2b0b13', '#d9a07e'],
  },
  blush: {
    name: 'Blush',
    light: ['#faf3f1', '#fffbfa', '#f2e6e2', '#2e201d', '#705851', '#96493c', '#ffffff', '#c98a9a'],
    dark: ['#1c1514', '#271d1c', '#150f0e', '#f4e9e6', '#bda7a1', '#e8a99b', '#2c120c', '#c690a8'],
  },
  coral: {
    name: 'Coral',
    light: ['#faf1ee', '#fff9f7', '#f3e3dd', '#2c1c18', '#73574f', '#a63a28', '#ffffff', '#e09a6a'],
    dark: ['#1b1210', '#271a17', '#140c0a', '#f6e9e4', '#c2a59d', '#ff9a7a', '#3a1008', '#e0a878'],
  },
  ember: {
    name: 'Ember',
    light: ['#faf3ee', '#fffaf6', '#f2e5db', '#2a1c14', '#6f5648', '#9a3a16', '#ffffff', '#d4893c'],
    dark: ['#1a120e', '#261a14', '#120c09', '#f5e8df', '#bda494', '#ff9a5c', '#3a1404', '#e0a25a'],
  },
  amber: {
    name: 'Amber',
    light: ['#faf5ec', '#fffbf4', '#f1e8d6', '#2a2114', '#6e6046', '#7a550c', '#ffffff', '#c9a04a'],
    dark: ['#17130c', '#221c14', '#100d08', '#f4ebdc', '#b8a88a', '#f0c05a', '#2a1c02', '#d4b06a'],
  },
  clay: {
    name: 'Clay',
    light: ['#f7f1ec', '#fdf9f5', '#ebe2d8', '#2a211b', '#6a5b4f', '#8b5a3c', '#ffffff', '#b8896a'],
    dark: ['#171210', '#221a16', '#100c0a', '#f0e6dc', '#b5a498', '#d4a078', '#2a160c', '#c49a72'],
  },
  stone: {
    name: 'Stone',
    light: ['#f5f3f0', '#fdfcfa', '#eae7e2', '#24211d', '#5e574e', '#635446', '#ffffff', '#9a9a82'],
    dark: ['#171513', '#22201d', '#110f0e', '#eeebe6', '#ada69d', '#cfbca6', '#211a12', '#a8ab92'],
  },
  sage: {
    name: 'Sage',
    light: ['#f3f5ee', '#fbfcf7', '#e7ebde', '#1f261b', '#545e4d', '#436537', '#ffffff', '#b09a5c'],
    dark: ['#131711', '#1d221a', '#0e110c', '#e9eee2', '#a4ae9b', '#a6cc90', '#0f1d08', '#d3c58a'],
  },
  moss: {
    name: 'Moss',
    light: ['#f1f4ec', '#f9fbf5', '#e4eadb', '#1c2618', '#52604a', '#3a6b2e', '#ffffff', '#8f9a4a'],
    dark: ['#111711', '#1a2219', '#0c110c', '#e6ede0', '#9fad96', '#95c878', '#0c1e08', '#b8c46a'],
  },
  eucalyptus: {
    name: 'Eucalyptus',
    light: ['#eef5f3', '#f8fdfc', '#e0edea', '#142421', '#47605a', '#23665a', '#ffffff', '#7aa36a'],
    dark: ['#0f1816', '#182421', '#0a1210', '#e2efec', '#97b1ab', '#83ccbb', '#04221c', '#a9cf8f'],
  },
  lagoon: {
    name: 'Lagoon',
    light: ['#eff6f6', '#f9fefe', '#e1eeee', '#10262a', '#456064', '#b03f2c', '#ffffff', '#0f8a8a'],
    dark: ['#08191c', '#102528', '#051214', '#e4f1f1', '#93b3b6', '#ff9c83', '#330b02', '#3fc9c0'],
  },
  dusk: {
    name: 'Dusk',
    light: ['#f4f2f9', '#fcfaff', '#eae6f3', '#221e2d', '#5b5470', '#63429f', '#ffffff', '#c27ba8'],
    dark: ['#14121d', '#1e1b2a', '#0f0d16', '#edeaf6', '#aaa4be', '#bda5f4', '#1b0f35', '#e39ac2'],
  },
  midnight: {
    name: 'Midnight',
    light: ['#f1f3fb', '#fbfcff', '#e4e8f7', '#171c36', '#4c5476', '#3544a8', '#ffffff', '#8a6fd0'],
    dark: ['#0d1020', '#161a2e', '#090b18', '#e8eaf8', '#9ea6c6', '#a3b0ff', '#0a1140', '#b58cf0'],
  },
  ink: {
    name: 'Ink',
    light: ['#f0f2f8', '#fafbfe', '#e3e7f1', '#161c2e', '#4c556e', '#2a3a8a', '#ffffff', '#6a7ab8'],
    dark: ['#0a0e1a', '#13182a', '#060910', '#e6eaf6', '#98a2bc', '#9eb0ff', '#08103a', '#7a8ad0'],
  },
  nocturne: {
    name: 'Nocturne',
    light: ['#f2f4f9', '#fcfdff', '#e6e9f2', '#141b2e', '#4a5370', '#7a5407', '#ffffff', '#3d5aa8'],
    dark: ['#0c1120', '#151c30', '#080c17', '#ecedf4', '#a2a9c2', '#f0c36a', '#241800', '#6f8fe8'],
  },
};

const DEFAULTS = {
  enabled: true,
  theme: 'graphite',
  mode: 'auto',
  motion: true,
  intensity: 70,
  wallpaper: 'waves',
  strength: 70,
  artifacts: 'full',
};

// Wallpapers blend from the accent to its companion hue.
function sceneColors(themeId, isDark) {
  const p = (THEMES[themeId] || THEMES[DEFAULTS.theme])[isDark ? 'dark' : 'light'];
  return [p[5], p[7]];
}

// claude.ai's older tokens are bare "H S% L%" triplets.
function hsl(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d + 6) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return `${(h * 60).toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}

function buildCss(themeId, isDark) {
  const theme = THEMES[themeId] || THEMES[DEFAULTS.theme];
  const [page, raised, side, text, muted, accent, onAccent, companion] = theme[isDark ? 'dark' : 'light'];
  const mix = (a, pct, b = 'transparent') => `color-mix(in srgb, ${a} ${pct}%, ${b})`;

  // Current design system: each token exists bare and with a --cds- prefix.
  const modern = {
    'surface-0': side,
    'surface-1': page,
    'surface-2': raised,
    'surface-3': raised,
    'surface-popover': raised,
    'ground': page,
    'page-bg': page,
    'text-primary': text,
    'text-secondary': mix(text, 80),
    'text-muted': muted,
    'text-accent': accent,
    'border': mix(text, 11),
    'border-strong': mix(text, 22),
    'fill-primary': accent,
    'fill-primary-hover': mix(accent, 86, text),
    'fill-accent': accent,
    'fill-accent-hover': mix(accent, 86, text),
    'on-primary': onAccent,
    'role-accent-fill': accent,
    'role-accent-on': onAccent,
    'fill-secondary': mix(accent, 9),
    'fill-ghost-hover': mix(accent, 11),
    'fill-button-ghost-hover': mix(accent, 14),
    'fill-ghost-selected': mix(accent, 17),
    'fill-field': raised,
    'bg-accent': mix(accent, 13),
  };

  const legacy = {
    'bg-000': raised,
    'bg-100': page,
    'bg-200': side,
    'bg-300': side,
    'bg-400': side,
    'bg-500': side,
    'text-000': text,
    'text-100': text,
    'text-200': text,
    'text-300': muted,
    'text-400': muted,
    'text-500': muted,
    'accent-brand': accent,
    'accent-main-000': accent,
    'accent-main-100': accent,
    'accent-main-200': accent,
    'accent-secondary-100': accent,
    'accent-secondary-200': accent,
    'border-100': text,
    'border-200': text,
    'border-300': text,
    'border-400': text,
  };

  const lines = [
    ...Object.entries(modern).flatMap(([k, v]) => [`--${k}:${v}`, `--cds-${k}:${v}`]),
    ...Object.entries(legacy).map(([k, v]) => `--${k}:${hsl(v)}`),
    `--cwu-page:${page}`,
    `--cwu-raised:${raised}`,
    `--cwu-side:${side}`,
    `--cwu-text:${text}`,
    `--cwu-muted:${muted}`,
    `--cwu-accent:${accent}`,
    `--cwu-on-accent:${onAccent}`,
    `--cwu-companion:${companion}`,
  ];
  const opposite = isDark ? 'light' : 'dark';
  return `html[data-cwu][data-cwu],
html[data-cwu] [data-mode]:not([data-mode="${opposite}"]),
html[data-cwu] [data-cds-theme]:not([data-mode="${opposite}"]){${lines.join(' !important;')} !important;color-scheme:${isDark ? 'dark' : 'light'}}`;
}

if (typeof module !== 'undefined') module.exports = { THEMES, DEFAULTS, buildCss, hsl, sceneColors };
