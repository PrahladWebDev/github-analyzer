import { useState } from 'react';
import Icon from './Icon';

function buildSummaryText(data) {
  const { profile, stats, badges, languages, scorecard } = data;
  const topLangs = languages.slice(0, 3).map((l) => `${l.language} (${l.percentage}%)`).join(', ');
  const badgeLine = badges.map((b) => `${b.icon} ${b.name}`).join(' · ');
  const scoreLine = scorecard ? `Developer Profile Score: ${scorecard.overall}/100 (${scorecard.archetype.icon} ${scorecard.archetype.name})` : null;

  return [
    `GitHub Developer Report — @${profile.login}`,
    scoreLine,
    `${profile.followers} followers · ${stats.totalRepos} repos · ${stats.totalStars} stars`,
    topLangs ? `Top languages: ${topLangs}` : null,
    badgeLine ? `Badges: ${badgeLine}` : null,
    `Open Source Score: ${stats.openSourceScore}/100 · Docs: ${stats.documentationGrade}`,
    `Full report: ${window.location.origin}/profile/${profile.login}`
  ]
    .filter(Boolean)
    .join('\n');
}

function buildSummaryMarkdown(data) {
  const { profile, stats, badges, languages, scorecard } = data;
  const topLangs = languages.slice(0, 5).map((l) => `\`${l.language}\` ${l.percentage}%`).join(' · ');
  const badgeLines = badges.map((b) => `- ${b.icon} **${b.name}**${b.detail ? ` — ${b.detail}` : ''}`).join('\n');
  const categoryLines = scorecard
    ? scorecard.categories.map((c) => `- ${c.icon} ${c.label}: **${c.score}**/100`).join('\n')
    : null;

  return [
    `### 🧬 GitHub Developer Report — [@${profile.login}](https://github.com/${profile.login})`,
    '',
    scorecard
      ? `**Developer Profile Score: ${scorecard.overall}/100** — ${scorecard.archetype.icon} ${scorecard.archetype.name}`
      : null,
    scorecard ? scorecard.explanation : null,
    '',
    categoryLines ? '**Scorecard:**' : null,
    categoryLines || null,
    '',
    `${profile.followers} followers · ${stats.totalRepos} repos · ⭐ ${stats.totalStars} stars · 📖 Docs: ${stats.documentationGrade} · 🧠 OSS Score: ${stats.openSourceScore}/100`,
    '',
    topLangs ? `**Top languages:** ${topLangs}` : null,
    '',
    badgeLines ? '**Badges:**' : null,
    badgeLines || null,
    '',
    `_Generated with [GitHub Personality Analyzer](${window.location.origin}/profile/${profile.login})_`
  ]
    .filter((line) => line !== null)
    .join('\n');
}

export default function ShareSummary({ data }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mdCopied, setMdCopied] = useState(false);
  const [mdFailed, setMdFailed] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [linkFailed, setLinkFailed] = useState(false);

  async function handleCopyLink() {
    const url = `${window.location.origin}/profile/${data.profile.login}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setLinkFailed(false);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      setLinkFailed(true);
      setTimeout(() => setLinkFailed(false), 2000);
    }
  }

  async function handleCopy() {
    const text = buildSummaryText(data);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setFailed(false);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setFailed(true);
      setTimeout(() => setFailed(false), 2000);
    }
  }

  async function handleCopyMarkdown() {
    const md = buildSummaryMarkdown(data);
    try {
      await navigator.clipboard.writeText(md);
      setMdCopied(true);
      setMdFailed(false);
      setTimeout(() => setMdCopied(false), 2000);
    } catch {
      setMdFailed(true);
      setTimeout(() => setMdFailed(false), 2000);
    }
  }

  return (
    <>
      <button onClick={handleCopyLink} className="menu-item" role="menuitem">
        <Icon name={linkCopied ? 'check' : 'link'} size={16} />
        {linkCopied ? 'Link copied' : linkFailed ? 'Copy failed — try again' : 'Copy link to this report'}
      </button>
      <button onClick={handleCopy} className="menu-item" role="menuitem">
        <Icon name={copied ? 'check' : 'copy'} size={16} />
        {copied ? 'Summary copied' : failed ? 'Copy failed — try again' : 'Copy text summary'}
      </button>
      <button onClick={handleCopyMarkdown} className="menu-item" role="menuitem">
        <Icon name={mdCopied ? 'check' : 'markdown'} size={16} />
        {mdCopied ? 'Markdown copied' : mdFailed ? 'Copy failed — try again' : 'Copy as Markdown'}
      </button>
    </>
  );
}
