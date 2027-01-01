import { site } from '../config';
import { skillLabels } from '../skills';

export const locales = ['en', 'it', 'pt'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export interface Project {
  readonly name: string;
  readonly href: string;
  readonly detail: string;
  readonly icon: string;
}

export interface Copy {
  readonly meta: {
    readonly title: string;
    readonly description: string;
    readonly language: Locale;
    readonly siteUrl: string;
    readonly openGraphImage: string;
  };
  readonly ui: {
    readonly themeToggleLabel: string;
    readonly languageLabel: string;
    readonly board: string;
    readonly rotate: string;
    readonly drag: string;
    readonly flip: string;
    readonly resetView: string;
    readonly reset: string;
    readonly pulse: string;
    readonly memory: string;
    readonly processor: string;
    readonly radio: string;
    readonly matrix: string;
    readonly snake: {
      readonly instructions: string;
      readonly directions: readonly [string, string, string, string];
      readonly again: string;
      readonly exit: string;
      readonly over: string;
      readonly won: string;
    };
    readonly reveal: string;
    readonly signature: string;
    readonly continue: string;
    readonly back: string;
    readonly madeIn: string;
  };
  readonly profile: {
    readonly image: string;
    readonly imageAlt: string;
    readonly name: string;
    readonly tagline: string;
    readonly location: string;
  };
  readonly work: {
    readonly label: string;
    readonly projects: readonly Project[];
  };
  readonly about: {
    readonly label: string;
    readonly text: string;
    readonly organization: string;
    readonly organizationHref: string;
  };
  readonly skillLabels: typeof skillLabels[Locale];
  readonly ilovesarah: {
    readonly title: string;
    readonly description: string;
  };
}

const projects = site.work.projects;

export const copyByLocale: Record<Locale, Copy> = {
  en: {
    meta: { ...site.meta, language: 'en' },
    ui: {
      ...site.ui, languageLabel: 'Language',
      board: '3D circuit board with a scroll-animated signature',
      rotate: 'Drag or use the arrow keys to rotate the board', drag: 'Drag to rotate', flip: 'Flip board', resetView: 'Reset view',
      reset: 'Press RESET', pulse: 'Send a pulse along the circuit',
      memory: 'Memory', processor: 'Processor', radio: 'Wireless module', matrix: 'LED matrix',
      snake: {
        instructions: 'Use the arrow keys or swipe on the LEDs to collect the gold lights. Escape exits.',
        directions: ['Left', 'Up', 'Down', 'Right'],
        again: 'Play again', exit: 'Exit game', over: 'Game over', won: 'You won',
      },
      reveal: 'Scroll to reveal', signature: 'Show signature', back: 'Back to board', continue: 'View portfolio',
      madeIn: 'Made in',
    },
    profile: site.profile,
    work: site.work,
    about: site.about,
    skillLabels: skillLabels.en,
    ilovesarah: {
      title: 'Sarah',
      description: 'An ocean sunset, just for you.',
    },
  },
  it: {
    meta: {
      title: site.meta.title,
      description: 'Costruisco web app e automazioni che le persone usano davvero.',
      language: 'it',
      siteUrl: site.meta.siteUrl,
      openGraphImage: site.meta.openGraphImage,
    },
    ui: {
      themeToggleLabel: 'Cambia tema colori', languageLabel: 'Lingua',
      board: 'Scheda elettronica 3D con firma animata durante lo scorrimento',
      rotate: 'Trascina o usa le frecce per ruotare la scheda', drag: 'Trascina per ruotare', flip: 'Gira scheda', resetView: 'Ripristina',
      reset: 'Premi RESET', pulse: 'Invia un impulso lungo il circuito',
      memory: 'Memoria', processor: 'Processore', radio: 'Modulo wireless', matrix: 'Matrice LED',
      snake: {
        instructions: 'Usa le frecce o scorri sui LED per raccogliere le luci dorate. Premi Esc per uscire.',
        directions: ['Sinistra', 'Su', 'Giù', 'Destra'],
        again: 'Gioca ancora', exit: 'Esci dal gioco', over: 'Fine partita', won: 'Hai vinto',
      },
      reveal: 'Scorri per scoprire', signature: 'Mostra la firma', back: 'Torna alla scheda', continue: 'Vedi portfolio',
      madeIn: 'Realizzato a',
    },
    profile: {
      image: site.profile.image,
      imageAlt: 'Ritratto di Luiz Miranda',
      name: site.profile.name,
      tagline: 'costruisco web app e automazioni che le persone usano davvero',
      location: 'Fano, Italia',
    },
    work: {
      label: 'Progetti',
      projects: [
        { ...projects[0], detail: 'Pagina di link' },
        { ...projects[1], detail: 'Bot per WhatsApp' },
        { ...projects[2], detail: 'Dock per desktop' },
        { ...projects[3], detail: 'Spazio per agenti IA' },
      ],
    },
    about: {
      label: 'Su di me',
      text: 'Sviluppo app web e automazioni con TypeScript e Go.',
      organizationHref: site.about.organizationHref,
      organization: 'Faccio parte di MorfHQ, un’organizzazione open source.',
    },
    skillLabels: skillLabels.it,
    ilovesarah: {
      title: 'Sarah',
      description: 'Un tramonto sull’oceano, solo per te.',
    },
  },
  pt: {
    meta: {
      title: site.meta.title,
      description: 'Construo web apps e automações que as pessoas usam de verdade.',
      language: 'pt',
      siteUrl: site.meta.siteUrl,
      openGraphImage: site.meta.openGraphImage,
    },
    ui: {
      themeToggleLabel: 'Alternar tema de cores', languageLabel: 'Idioma',
      board: 'Placa eletrônica 3D com assinatura animada ao rolar a página',
      rotate: 'Arraste ou use as setas para girar a placa', drag: 'Arraste para girar', flip: 'Virar placa', resetView: 'Restaurar',
      reset: 'Aperte RESET', pulse: 'Envie um pulso pelo circuito',
      memory: 'Memória', processor: 'Processador', radio: 'Módulo sem fio', matrix: 'Matriz de LEDs',
      snake: {
        instructions: 'Use as setas ou deslize sobre os LEDs para coletar as luzes douradas. Esc para sair.',
        directions: ['Esquerda', 'Cima', 'Baixo', 'Direita'],
        again: 'Jogar de novo', exit: 'Sair do jogo', over: 'Fim de jogo', won: 'Você venceu',
      },
      reveal: 'Role para revelar', signature: 'Mostrar assinatura', back: 'Voltar à placa', continue: 'Ver portfólio',
      madeIn: 'Feito em',
    },
    profile: {
      image: site.profile.image,
      imageAlt: 'Retrato de Luiz Miranda',
      name: site.profile.name,
      tagline: 'construo web apps e automações que as pessoas usam de verdade',
      location: 'Fano, Itália',
    },
    work: {
      label: 'Projetos',
      projects: [
        { ...projects[0], detail: 'Página de links' },
        { ...projects[1], detail: 'Bot de WhatsApp' },
        { ...projects[2], detail: 'Dock para desktop' },
        { ...projects[3], href: projects[3].href + 'pt/', detail: 'Painel de agentes' },
      ],
    },
    about: {
      label: 'Sobre mim',
      text: 'Crio aplicações web e automações com TypeScript e Go.',
      organizationHref: site.about.organizationHref,
      organization: 'Faço parte da MorfHQ, uma organização de código aberto.',
    },
    skillLabels: skillLabels.pt,
    ilovesarah: {
      title: 'Sarah',
      description: 'Um pôr do sol sobre o oceano, só para ti.',
    },
  },
};

export function isLocale(value: string | undefined): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

export function getCopy(lang: string | undefined): Copy {
  return isLocale(lang) ? copyByLocale[lang] : copyByLocale[defaultLocale];
}

export function getLocale(lang: string | undefined): Locale {
  return isLocale(lang) ? lang : defaultLocale;
}

export function localePath(lang: Locale, path = '/'): string {
  const normalized = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  return `/${lang}${normalized}/`.replace(/\/{2,}/g, '/');
}
