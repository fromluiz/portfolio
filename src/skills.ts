export const skills = {
  code: ['TypeScript', 'Go', 'JavaScript', 'SQL', 'Java'],
  backend: ['Node.js', 'Bun', 'Express', 'Gin', 'REST', 'WebSockets'],
  data: ['PostgreSQL', 'Redis', 'SQLite', 'Prisma', 'GORM', 'BullMQ'],
  tools: ['Linux', 'Docker', 'GitHub Actions', 'CI/CD', 'Git', 'React', 'Next.js'],
} as const;

export const skillLabels = {
  en: { skills: 'Skills', code: 'Programming', backend: 'Backend', data: 'Data', tools: 'Tools & web' },
  it: { skills: 'Competenze', code: 'Programmazione', backend: 'Backend', data: 'Dati', tools: 'Strumenti e web' },
  pt: { skills: 'Competências', code: 'Programação', backend: 'Backend', data: 'Dados', tools: 'Ferramentas e web' },
} as const;
