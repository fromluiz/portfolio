/** All visible copy, links, theme colors, and entrance timing live here. */
export const site = {
  meta: {
    title: 'Luiz Miranda',
    description: 'I build web apps and automations people actually use.',
    language: 'en',
    siteUrl: 'https://www.luiz.ink',
    openGraphImage: '/og-image.png?v=3',
  },
  theme: {
    default: 'dark',
    home: 'light',
    light: {
      background: '#faf9f7',
      foreground: '#1b1b1b',
      muted: '#66666a',
      soft: '#858589',
      border: '#e5e3e0',
    },
    dark: {
      background: '#0b0b0b',
      foreground: '#e9e9e9',
      muted: '#929292',
      soft: '#777777',
      border: '#303030',
    },
  },
  motion: {
    entranceDurationMs: 520,
    entranceDistancePx: 12,
    projectStaggerMs: 55,
  },
  ui: {
    themeToggleLabel: 'Toggle color theme',
  },
  profile: {
    image: '/avatar.webp',
    imageAlt: 'Portrait of Luiz Miranda',
    name: 'Luiz Miranda',
    tagline: 'i build web apps and automations people actually use',
    location: 'Fano, Italy',
  },
  work: {
    label: 'Projects',
    projects: [
      {
        name: 'WSIO',
        icon: 'wsio.png',
        href: 'https://wsio.lol?ref=portfolio',
        detail: 'Link‑in‑bio platform',
      },
      {
        name: 'Nine',
        icon: 'nine.svg',
        href: 'https://ninezinho.site',
        detail: 'WhatsApp bot',
      },
      {
        name: 'Pier Dock',
        icon: 'pier-dock.svg',
        href: 'https://pier-dock.vercel.app',
        detail: 'Desktop dock',
      },
      {
        name: 'Orpheus',
        icon: 'orpheus.svg',
        href: 'https://www.theorpheus.dev/',
        detail: 'AI agent workspace',
      },
    ],
  },
  about: {
    label: 'About me',
    text: 'I build web apps and automations with TypeScript and Go.',
    organizationHref: 'https://github.com/morfhq',
    organization: 'I’m part of MorfHQ, an open‑source organization.',
  },
} as const;
