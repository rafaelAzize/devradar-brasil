/**
 * Catálogo de tecnologias reconhecidas. `slug` é o valor persistido em Job.technologies.
 * `patterns` são aplicados sobre texto normalizado (minúsculo, sem acentos).
 */
export type Technology = { slug: string; label: string; category: string; patterns: RegExp[] };

const w = (term: string) => new RegExp(`(^|[^a-z0-9])${term}([^a-z0-9]|$)`);

export const TECHNOLOGIES: Technology[] = [
  { slug: 'javascript', label: 'JavaScript', category: 'Linguagem', patterns: [w('javascript'), w('js'), w('es6')] },
  { slug: 'typescript', label: 'TypeScript', category: 'Linguagem', patterns: [w('typescript'), w('ts')] },
  { slug: 'python', label: 'Python', category: 'Linguagem', patterns: [w('python')] },
  { slug: 'java', label: 'Java', category: 'Linguagem', patterns: [w('java')] },
  { slug: 'kotlin', label: 'Kotlin', category: 'Linguagem', patterns: [w('kotlin')] },
  { slug: 'csharp', label: 'C#', category: 'Linguagem', patterns: [/(^|[^a-z0-9])c#/, w('csharp'), w('c sharp')] },
  { slug: 'dotnet', label: '.NET', category: 'Framework', patterns: [/\.net([^a-z0-9]|$)/, w('dotnet'), w('asp\\.net')] },
  { slug: 'php', label: 'PHP', category: 'Linguagem', patterns: [w('php')] },
  { slug: 'go', label: 'Go', category: 'Linguagem', patterns: [w('golang'), /(^|[^a-z0-9])go\s?lang/, /\bgo\s\(golang\)/] },
  { slug: 'ruby', label: 'Ruby', category: 'Linguagem', patterns: [w('ruby')] },
  { slug: 'rust', label: 'Rust', category: 'Linguagem', patterns: [w('rust')] },
  { slug: 'swift', label: 'Swift', category: 'Linguagem', patterns: [w('swift')] },
  { slug: 'dart', label: 'Dart', category: 'Linguagem', patterns: [w('dart')] },
  { slug: 'react', label: 'React', category: 'Front-end', patterns: [w('react'), w('reactjs'), w('react\\.js')] },
  { slug: 'react-native', label: 'React Native', category: 'Mobile', patterns: [w('react native'), w('react-native')] },
  { slug: 'nextjs', label: 'Next.js', category: 'Front-end', patterns: [w('next\\.js'), w('nextjs')] },
  { slug: 'vue', label: 'Vue.js', category: 'Front-end', patterns: [w('vue'), w('vuejs'), w('vue\\.js'), w('nuxt')] },
  { slug: 'angular', label: 'Angular', category: 'Front-end', patterns: [w('angular'), w('angularjs')] },
  { slug: 'svelte', label: 'Svelte', category: 'Front-end', patterns: [w('svelte')] },
  { slug: 'html-css', label: 'HTML/CSS', category: 'Front-end', patterns: [w('html'), w('css'), w('html5'), w('css3')] },
  { slug: 'tailwind', label: 'Tailwind CSS', category: 'Front-end', patterns: [w('tailwind'), w('tailwindcss')] },
  { slug: 'nodejs', label: 'Node.js', category: 'Back-end', patterns: [w('node'), w('nodejs'), w('node\\.js')] },
  { slug: 'nestjs', label: 'NestJS', category: 'Back-end', patterns: [w('nestjs'), w('nest\\.js')] },
  { slug: 'express', label: 'Express', category: 'Back-end', patterns: [w('express'), w('expressjs')] },
  { slug: 'django', label: 'Django', category: 'Back-end', patterns: [w('django')] },
  { slug: 'flask', label: 'Flask', category: 'Back-end', patterns: [w('flask')] },
  { slug: 'fastapi', label: 'FastAPI', category: 'Back-end', patterns: [w('fastapi')] },
  { slug: 'spring', label: 'Spring', category: 'Back-end', patterns: [w('spring'), w('spring boot'), w('springboot')] },
  { slug: 'laravel', label: 'Laravel', category: 'Back-end', patterns: [w('laravel')] },
  { slug: 'rails', label: 'Ruby on Rails', category: 'Back-end', patterns: [w('rails'), w('ruby on rails')] },
  { slug: 'flutter', label: 'Flutter', category: 'Mobile', patterns: [w('flutter')] },
  { slug: 'android', label: 'Android', category: 'Mobile', patterns: [w('android')] },
  { slug: 'ios', label: 'iOS', category: 'Mobile', patterns: [w('ios')] },
  { slug: 'sql', label: 'SQL', category: 'Dados', patterns: [w('sql')] },
  { slug: 'postgresql', label: 'PostgreSQL', category: 'Dados', patterns: [w('postgres'), w('postgresql')] },
  { slug: 'mysql', label: 'MySQL', category: 'Dados', patterns: [w('mysql')] },
  { slug: 'mongodb', label: 'MongoDB', category: 'Dados', patterns: [w('mongodb'), w('mongo')] },
  { slug: 'redis', label: 'Redis', category: 'Dados', patterns: [w('redis')] },
  { slug: 'data-science', label: 'Ciência de Dados', category: 'Dados', patterns: [w('ciencia de dados'), w('data science'), w('cientista de dados'), w('data scientist')] },
  { slug: 'machine-learning', label: 'Machine Learning', category: 'Dados', patterns: [w('machine learning'), w('aprendizado de maquina'), w('ml engineer')] },
  { slug: 'power-bi', label: 'Power BI', category: 'Dados', patterns: [w('power bi'), w('powerbi')] },
  { slug: 'aws', label: 'AWS', category: 'Cloud', patterns: [w('aws'), w('amazon web services')] },
  { slug: 'azure', label: 'Azure', category: 'Cloud', patterns: [w('azure')] },
  { slug: 'gcp', label: 'Google Cloud', category: 'Cloud', patterns: [w('gcp'), w('google cloud')] },
  { slug: 'docker', label: 'Docker', category: 'DevOps', patterns: [w('docker')] },
  { slug: 'kubernetes', label: 'Kubernetes', category: 'DevOps', patterns: [w('kubernetes'), w('k8s')] },
  { slug: 'devops', label: 'DevOps', category: 'DevOps', patterns: [w('devops'), w('ci/cd'), w('sre')] },
  { slug: 'git', label: 'Git', category: 'Ferramentas', patterns: [w('git'), w('github'), w('gitlab')] },
  { slug: 'qa', label: 'QA / Testes', category: 'Qualidade', patterns: [w('qa'), w('quality assurance'), w('testes automatizados'), w('cypress'), w('selenium')] },
  { slug: 'ui-ux', label: 'UI/UX', category: 'Design', patterns: [w('ui/ux'), w('ux'), w('figma'), w('product designer')] },
  { slug: 'security', label: 'Segurança', category: 'Segurança', patterns: [w('seguranca da informacao'), w('cybersecurity'), w('ciberseguranca'), w('appsec'), w('pentest')] },
];

export const TECHNOLOGY_BY_SLUG = new Map(TECHNOLOGIES.map((t) => [t.slug, t]));
