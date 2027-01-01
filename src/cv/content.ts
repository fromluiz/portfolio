import type { Locale } from '../i18n';
import { skillLabels } from '../skills';
import metrics from './metrics.json';

export const contact = {
  email: 'luiz.ai@outlook.com',
  phone: '+39 327 662 4337',
  github: 'https://github.com/fromluiz',
  linkedin: 'https://www.linkedin.com/in/miranda-luiz',
};

export const experience = [
  { id: 'nine', name: 'n9ne', url: 'https://ninezinho.site/', start: '2026-07', role: 'independent' },
  { id: 'wsio', name: 'wsio', url: 'https://wsio.lol/', start: '2026-08', role: 'independent' },
  { id: 'pier', name: 'Pier Dock', url: 'https://github.com/pier-dock/pier-dock', start: '2026', role: 'openSource' },
  { id: 'gb', name: 'G.B. Elettromeccanica', url: 'https://www.gbelettromeccanica.org/', start: '2026-02', end: '2026-03', role: 'intern' },
  { id: 'tecno', name: 'TecnoElettronica', url: 'https://www.tecnoelettronica.it/', start: '2025-01', end: '2025-02', role: 'intern' },
] as const;

export const schools = [
  { id: 'it', name: 'Istituto Tecnico Industriale “Don Luigi Orione”, Fano', end: '2028-06', expected: true },
  { id: 'electrical', name: 'Centro Formazione Professionale Don Orione, Fano', end: '2026-06', expected: false },
] as const;

export function resume(lang: Locale) {
  const intl = { en: 'en-GB', pt: 'pt-BR', it: 'it-IT' }[lang];
  const format = new Intl.NumberFormat(intl, { useGrouping: 'always' });
  const messages = format.format(metrics.messages);
  const commands = format.format(metrics.commands);
  const accounts = format.format(metrics.commandAccounts);
  const views = format.format(metrics.profileViews);
  const clicks = format.format(metrics.linkClicks);
  const date = new Date(metrics.asOf).toLocaleDateString(intl, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  const month = (value: string) => value.length === 4 ? value : new Date(value + '-01T00:00:00Z').toLocaleDateString(intl, {
    month: 'short', year: 'numeric', timeZone: 'UTC',
  });

  const text = {
    en: {
      print: 'Print / Save PDF', hint: 'For a clean PDF, disable headers and footers in the print dialog.',
      title: 'Backend developer & electrical technician',
      availability: 'Open to part-time work alongside school, remote or hybrid.',
      work: 'Projects & experience', asOf: `Usage totals as of ${date}`,
      independent: 'Independent developer', openSource: 'Open-source contributor', intern: 'Electrical intern',
      present: 'Present',
      nine: [
        'A WhatsApp bot for group games, moderation and a shared virtual economy.',
        `The bot recorded ${messages} group messages. In total, ${accounts} accounts ran ${commands} commands.`,
      ],
      wsio: [
        'A platform for personal pages, links and audience analytics.',
        `The platform recorded ${views} profile views and ${clicks} link clicks.`,
      ],
      pier: ['An open-source desktop dock for macOS, Windows and Linux.'],
      gb: ['Industrial machinery, electrical systems and software for business operations in Fano, Italy.'],
      tecno: ['Electrical control panels and industrial automation in Fano, Italy.'],
      utilities: 'Go projects',
      gftp: 'A file transfer tool for the command line.',
      whyslow: 'A Linux performance diagnostics tool.',
      ...skillLabels.en, languages: 'Languages',
      spoken: 'Portuguese (native), Italian (fluent), English (B2)',
      education: 'Education', it: 'Information Technology and Telecommunications', expected: 'Expected',
      electrical: 'Electrical technician qualification, 100/100',
    },
    it: {
      print: 'Stampa / Salva PDF', hint: 'Per il PDF, disattiva intestazioni e piè di pagina nella finestra di stampa.',
      title: 'Sviluppatore backend e tecnico elettricista',
      availability: 'Cerco un lavoro part-time da remoto o ibrido, compatibile con gli studi.',
      work: 'Progetti ed esperienze', asOf: `Dati di utilizzo al ${date}`,
      independent: 'Sviluppatore indipendente', openSource: 'Collaboratore open source', intern: 'Tirocinante elettricista',
      present: 'Oggi',
      nine: [
        'Un bot WhatsApp per giochi di gruppo, moderazione ed economia virtuale condivisa.',
        `Il bot ha registrato ${messages} messaggi di gruppo. In totale, ${accounts} account hanno eseguito ${commands} comandi.`,
      ],
      wsio: [
        'Una piattaforma per pagine personali, link e analisi del pubblico.',
        `La piattaforma ha registrato ${views} visualizzazioni dei profili e ${clicks} clic sui link.`,
      ],
      pier: ['Una dock open source per macOS, Windows e Linux.'],
      gb: ['Macchinari industriali, impianti elettrici e software aziendale a Fano, Italia.'],
      tecno: ['Quadri elettrici e automazione industriale a Fano, Italia.'],
      utilities: 'Progetti in Go',
      gftp: 'Strumento da riga di comando per il trasferimento di file.',
      whyslow: 'Strumento per la diagnosi delle prestazioni di Linux.',
      ...skillLabels.it, languages: 'Lingue',
      spoken: 'Portoghese (madrelingua), italiano (fluente), inglese (B2)',
      education: 'Formazione', it: 'Informatica e telecomunicazioni', expected: 'Diploma previsto',
      electrical: 'Qualifica di tecnico elettricista, 100/100',
    },
    pt: {
      print: 'Imprimir / Salvar PDF', hint: 'Para salvar em PDF, desative os cabeçalhos e rodapés na janela de impressão.',
      title: 'Desenvolvedor backend e técnico eletricista',
      availability: 'Busco trabalho de meio período, remoto ou híbrido, para conciliar com os estudos.',
      work: 'Projetos e experiência', asOf: `Dados de uso até ${date}`,
      independent: 'Desenvolvedor independente', openSource: 'Colaborador de código aberto', intern: 'Estagiário de elétrica',
      present: 'Atual',
      nine: [
        'Um bot de WhatsApp para jogos em grupo, moderação e economia virtual compartilhada.',
        `O bot registrou ${messages} mensagens em grupos. Ao todo, ${accounts} contas executaram ${commands} comandos.`,
      ],
      wsio: [
        'Uma plataforma para páginas pessoais, links e análise de público.',
        `A plataforma registrou ${views} visualizações de perfis e ${clicks} cliques em links.`,
      ],
      pier: ['Um dock de código aberto para macOS, Windows e Linux.'],
      gb: ['Máquinas industriais, sistemas elétricos e software empresarial em Fano, Itália.'],
      tecno: ['Painéis elétricos e automação industrial em Fano, Itália.'],
      utilities: 'Projetos em Go',
      gftp: 'Ferramenta de transferência de arquivos pela linha de comando.',
      whyslow: 'Ferramenta de diagnóstico de desempenho do Linux.',
      ...skillLabels.pt, languages: 'Idiomas',
      spoken: 'Português (nativo), italiano (fluente), inglês (B2)',
      education: 'Formação', it: 'Tecnologia da Informação e Telecomunicações', expected: 'Previsão',
      electrical: 'Qualificação de técnico eletricista, 100/100',
    },
  }[lang];
  return { text, month };
}
