const github = require('./githubService');

const DAY_MS = 1000 * 60 * 60 * 24;

const TEST_DIRS = ['test', 'tests', '__tests__', 'spec', 'specs', 'e2e', 'cypress', 'testing'];
const TEST_FILES = /^(jest|vitest|karma|playwright|cypress|mocha|ava|jasmine)\.config\.|^\.mocharc|^pytest\.ini$|^tox\.ini$|^phpunit\.xml|^conftest\.py$|_test\.go$/i;
const CI_FILES = ['.travis.yml', '.gitlab-ci.yml', 'Jenkinsfile', '.circleci', 'azure-pipelines.yml', 'bitbucket-pipelines.yml'];

/**
 * Checks one repo against a plain checklist. Every check reads a real file
 * or field from GitHub — nothing is guessed.
 */
async function checkupRepo(owner, name) {
  const fullName = `${owner}/${name}`;
  const repo = await github.getRepo(fullName);
  const [root, workflows, community, releases, readme] = await Promise.all([
    github.getRepoRootFiles(fullName),
    github.getRepoWorkflows(fullName),
    github.getCommunityProfile(fullName),
    github.getReleasesCount(fullName),
    github.getRepoReadmeInfo(fullName)
  ]);

  const rootNames = root.map((f) => f.name);
  const lower = new Set(rootNames.map((n) => n.toLowerCase()));
  const hasTests =
    root.some((f) => f.type === 'dir' && TEST_DIRS.includes(f.name.toLowerCase())) ||
    rootNames.some((n) => TEST_FILES.test(n));
  const ciFiles = rootNames.filter((n) => CI_FILES.includes(n));
  const hasCI = workflows.length > 0 || ciFiles.length > 0;
  const files = community?.files || {};
  const daysSincePush = Math.round((Date.now() - new Date(repo.pushed_at).getTime()) / DAY_MS);
  const url = repo.html_url;

  const checks = [
    {
      key: 'description',
      label: 'Description',
      ok: Boolean(repo.description && repo.description.trim().length > 10),
      detail: repo.description || 'No description',
      fix: 'Click the gear icon next to "About" on the repo page and add one line.',
      fixUrl: url
    },
    {
      key: 'readme',
      label: 'README',
      ok: readme.exists && readme.size >= 500,
      detail: readme.exists ? (readme.size >= 500 ? `${Math.round(readme.size / 100) / 10} KB` : 'Very short') : 'Missing',
      fix: 'Explain what it does, how to install and run it, and add a screenshot.',
      fixUrl: `${url}/new/${repo.default_branch}?filename=README.md`
    },
    {
      key: 'license',
      label: 'Licence',
      ok: Boolean(repo.license),
      detail: repo.license ? repo.license.spdx_id || repo.license.name : 'None',
      fix: 'Add a LICENSE file. GitHub has a picker when you create it.',
      fixUrl: `${url}/community/license/new?branch=${repo.default_branch}`
    },
    {
      key: 'topics',
      label: 'Topics',
      ok: (repo.topics || []).length > 0,
      detail: (repo.topics || []).length ? repo.topics.slice(0, 5).join(', ') : 'None',
      fix: 'Add 3–5 topics (e.g. "react", "cli") in the About section.',
      fixUrl: url
    },
    {
      key: 'homepage',
      label: 'Demo or website link',
      ok: Boolean(repo.homepage),
      detail: repo.homepage || 'None',
      fix: 'If it is deployed, put the live link in the About section.',
      fixUrl: url
    },
    {
      key: 'tests',
      label: 'Tests',
      ok: hasTests,
      detail: hasTests ? 'Test folder or config found' : 'No test folder or config in the root',
      fix: 'Add a few tests (Jest, Vitest, pytest…) in a tests/ folder.',
      fixUrl: null
    },
    {
      key: 'ci',
      label: 'CI (automatic checks)',
      ok: hasCI,
      detail: hasCI ? [...workflows, ...ciFiles].slice(0, 3).join(', ') : 'No workflows found',
      fix: 'Add a GitHub Actions workflow that runs your build and tests on each push.',
      fixUrl: `${url}/actions/new`
    },
    {
      key: 'releases',
      label: 'Releases',
      ok: releases > 0,
      detail: releases > 0 ? `${releases} release${releases === 1 ? '' : 's'}` : 'None',
      fix: 'Tag a version (v1.0.0) with short release notes.',
      fixUrl: `${url}/releases/new`
    },
    {
      key: 'contributing',
      label: 'Contributing guide',
      ok: Boolean(files.contributing),
      detail: files.contributing ? 'Found' : 'Missing',
      fix: 'Add CONTRIBUTING.md saying how to run it locally and open a PR.',
      fixUrl: `${url}/new/${repo.default_branch}?filename=CONTRIBUTING.md`
    },
    {
      key: 'gitignore',
      label: '.gitignore',
      ok: lower.has('.gitignore'),
      detail: lower.has('.gitignore') ? 'Found' : 'Missing',
      fix: 'Add a .gitignore so build output and secrets are never committed.',
      fixUrl: `${url}/new/${repo.default_branch}?filename=.gitignore`
    },
    {
      key: 'fresh',
      label: 'Updated in the last 6 months',
      ok: daysSincePush <= 182 || repo.archived,
      detail: repo.archived ? 'Archived' : `Last push ${daysSincePush} day${daysSincePush === 1 ? '' : 's'} ago`,
      fix: 'Update dependencies, or archive the repo if you no longer maintain it.',
      fixUrl: `${url}/settings`
    }
  ];

  const passed = checks.filter((c) => c.ok).length;
  return {
    name: repo.name,
    fullName: repo.full_name,
    url,
    description: repo.description,
    language: repo.language,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    archived: repo.archived,
    pushedAt: repo.pushed_at,
    score: Math.round((passed / checks.length) * 100),
    passed,
    total: checks.length,
    checks
  };
}

module.exports = { checkupRepo };
