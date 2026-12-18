/**
 * Role fit: how well a profile's public repos match common developer roles.
 * Evidence comes only from repo languages, names, descriptions and topics.
 * It is a rough guide, not a hiring verdict.
 */

const ROLES = [
  {
    key: 'frontend',
    label: 'Frontend',
    langs: { JavaScript: 1, TypeScript: 1, HTML: 1, CSS: 1, SCSS: 1, Vue: 1, Svelte: 1, Astro: 1 },
    keywords: ['react', 'vue', 'svelte', 'angular', 'nextjs', 'next', 'tailwind', 'css', 'ui', 'frontend', 'vite', 'redux', 'website', 'portfolio', 'landing', 'component', 'components'],
    skills: [
      ['TypeScript', ['typescript']],
      ['React', ['react', 'nextjs', 'next']],
      ['Testing', ['jest', 'vitest', 'cypress', 'playwright', 'testing', 'test']],
      ['Accessibility', ['a11y', 'accessibility', 'aria']],
      ['Next.js', ['nextjs', 'next']],
      ['Tailwind CSS', ['tailwind', 'tailwindcss']]
    ]
  },
  {
    key: 'backend',
    label: 'Backend',
    langs: { Python: 0.8, Go: 1, Java: 1, 'C#': 1, Ruby: 1, PHP: 1, Kotlin: 0.5, Elixir: 1, Scala: 1, Rust: 0.5, JavaScript: 0.3, TypeScript: 0.3 },
    keywords: ['api', 'server', 'backend', 'express', 'django', 'flask', 'fastapi', 'spring', 'nestjs', 'graphql', 'rest', 'microservice', 'microservices', 'database', 'postgres', 'mongodb', 'redis', 'auth', 'node', 'nodejs', 'socket', 'queue'],
    skills: [
      ['Docker', ['docker', 'dockerfile', 'compose']],
      ['PostgreSQL', ['postgres', 'postgresql', 'sql']],
      ['Redis', ['redis']],
      ['Testing', ['jest', 'pytest', 'testing', 'test', 'junit']],
      ['CI/CD', ['ci', 'cicd', 'github-actions', 'workflow', 'actions']],
      ['Go', ['go', 'golang']]
    ]
  },
  {
    key: 'mobile',
    label: 'Mobile',
    langs: { Swift: 1, Kotlin: 1, Dart: 1, 'Objective-C': 1 },
    keywords: ['android', 'ios', 'flutter', 'react-native', 'reactnative', 'expo', 'mobile', 'swiftui', 'jetpack'],
    skills: [
      ['Kotlin', ['kotlin']],
      ['Swift', ['swift', 'swiftui']],
      ['Flutter', ['flutter', 'dart']],
      ['React Native', ['react-native', 'reactnative', 'expo']],
      ['Testing', ['testing', 'test', 'espresso', 'detox']],
      ['CI/CD', ['ci', 'fastlane', 'github-actions', 'eas']]
    ]
  },
  {
    key: 'devops',
    label: 'DevOps',
    langs: { Shell: 1, HCL: 1, Dockerfile: 1, PowerShell: 1, Nix: 1, Makefile: 0.6 },
    keywords: ['docker', 'kubernetes', 'k8s', 'terraform', 'ansible', 'ci', 'cd', 'deploy', 'deployment', 'helm', 'nginx', 'devops', 'aws', 'gcp', 'azure', 'infra', 'infrastructure', 'pipeline', 'github-actions', 'pm2', 'vps', 'monitoring'],
    skills: [
      ['Kubernetes', ['kubernetes', 'k8s', 'helm']],
      ['Terraform', ['terraform', 'hcl']],
      ['Docker', ['docker', 'dockerfile', 'compose']],
      ['Monitoring', ['prometheus', 'grafana', 'monitoring', 'observability']],
      ['Cloud (AWS/GCP)', ['aws', 'gcp', 'azure', 'cloud']],
      ['Ansible', ['ansible']]
    ]
  },
  {
    key: 'data',
    label: 'Data / ML',
    langs: { 'Jupyter Notebook': 1, R: 1, Python: 0.5, Julia: 1 },
    keywords: ['ml', 'ai', 'llm', 'data', 'pandas', 'pytorch', 'tensorflow', 'model', 'dataset', 'analysis', 'analytics', 'nlp', 'gpt', 'gemini', 'openai', 'rag', 'scraper', 'machine', 'learning', 'neural', 'vision', 'chatbot'],
    skills: [
      ['PyTorch', ['pytorch', 'torch']],
      ['SQL', ['sql', 'postgres', 'postgresql', 'sqlite']],
      ['Pandas', ['pandas']],
      ['MLOps', ['mlflow', 'mlops', 'docker']],
      ['Data visualisation', ['matplotlib', 'plotly', 'd3', 'visualization', 'visualisation', 'chart']],
      ['Statistics', ['statistics', 'stats', 'r']]
    ]
  },
  {
    key: 'systems',
    label: 'Systems',
    langs: { C: 1, 'C++': 1, Rust: 1, Zig: 1, Assembly: 1, Go: 0.4 },
    keywords: ['kernel', 'compiler', 'embedded', 'os', 'emulator', 'firmware', 'lowlevel', 'low-level', 'interpreter', 'allocator', 'driver', 'vm'],
    skills: [
      ['Rust', ['rust']],
      ['C++', ['cpp', 'c++']],
      ['Testing', ['testing', 'test', 'fuzz']],
      ['Embedded', ['embedded', 'arduino', 'esp32', 'firmware']],
      ['Concurrency', ['concurrency', 'async', 'threads', 'parallel']],
      ['Profiling', ['profiling', 'benchmark', 'perf']]
    ]
  }
];

function tokensFor(repo) {
  const text = `${repo.name || ''} ${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
  const words = text.split(/[^a-z0-9+#-]+/).filter(Boolean);
  // Also split hyphenated names ("react-native-app" → react, native, app) but keep the joined form.
  const parts = words.flatMap((w) => (w.includes('-') ? [w, ...w.split('-')] : [w]));
  return new Set(parts);
}

function computeRoleFit(repos) {
  const list = (repos || []).filter((r) => !r.fork);
  const n = Math.max(3, list.length);
  const evidence = Object.fromEntries(ROLES.map((r) => [r.key, 0]));
  const skillHaystack = new Set();

  list.forEach((repo) => {
    const tokens = tokensFor(repo);
    tokens.forEach((t) => skillHaystack.add(t));
    if (repo.language) skillHaystack.add(repo.language.toLowerCase());
    const weight = 1 + Math.log2(1 + (repo.stargazers_count || 0)) / 4;

    ROLES.forEach((role) => {
      let e = role.langs[repo.language] || 0;
      const kwHits = role.keywords.filter((k) => tokens.has(k)).length;
      if (kwHits) e += Math.min(1, 0.6 + 0.2 * (kwHits - 1));
      evidence[role.key] += e * weight;
    });
  });

  const fit = (key) => Math.round(100 * (1 - Math.exp((-1.4 * evidence[key]) / n)));

  const roles = ROLES.map((r) => ({ key: r.key, label: r.label, score: fit(r.key) }));
  const fe = roles.find((r) => r.key === 'frontend').score;
  const be = roles.find((r) => r.key === 'backend').score;
  roles.push({ key: 'fullstack', label: 'Full-stack', score: Math.round(Math.sqrt(fe * be)) });
  roles.sort((a, b) => b.score - a.score);

  const top = roles[0];
  const skillSource =
    top.key === 'fullstack'
      ? [
          ['TypeScript', ['typescript']],
          ['Docker', ['docker', 'dockerfile', 'compose']],
          ['PostgreSQL', ['postgres', 'postgresql', 'sql']],
          ['Testing', ['jest', 'vitest', 'pytest', 'testing', 'test']],
          ['CI/CD', ['ci', 'cicd', 'github-actions', 'workflow', 'actions']],
          ['GraphQL', ['graphql']]
        ]
      : ROLES.find((r) => r.key === top.key).skills;

  const skills = skillSource.map(([label, keys]) => ({ label, found: keys.some((k) => skillHaystack.has(k)) }));

  return {
    roles,
    topRole: top.score > 0 ? top : null,
    skillsFound: skills.filter((s) => s.found).map((s) => s.label),
    skillsToLearn: skills.filter((s) => !s.found).map((s) => s.label).slice(0, 4)
  };
}

module.exports = { computeRoleFit };
