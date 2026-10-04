import { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, Share, StyleSheet } from 'react-native';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { colors } from '../theme';
import { WEB_BASE_URL } from '../api';

// Web version copied text to the clipboard (navigator.clipboard). Native has
// no persistent OS clipboard-paste-anywhere flow that makes sense the same
// way, so we route the same generated text through the native Share sheet
// instead — the user picks WhatsApp/Twitter/Notes/etc. themselves.
function buildSummaryText(data) {
  const { profile, stats, badges, languages, scorecard } = data;
  const topLangs = languages.slice(0, 3).map((l) => `${l.language} (${l.percentage}%)`).join(', ');
  const badgeLine = badges.map((b) => `${b.icon} ${b.name}`).join(' · ');
  const scoreLine = scorecard
    ? `Developer Profile Score: ${scorecard.overall}/100 (${scorecard.archetype.icon} ${scorecard.archetype.name})`
    : null;

  return [
    `GitHub Developer Report — @${profile.login}`,
    scoreLine,
    `${profile.followers} followers · ${stats.totalRepos} repos · ${stats.totalStars} stars`,
    topLangs ? `Top languages: ${topLangs}` : null,
    badgeLine ? `Badges: ${badgeLine}` : null,
    `Open Source Score: ${stats.openSourceScore}/100 · Docs: ${stats.documentationGrade}`,
    `https://github.com/${profile.login}`,
  ].filter(Boolean).join('\n');
}

// Ported from the web "Copy as Markdown" button — routed through the native
// Share sheet since there is no copy-to-clipboard dependency in this app.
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
    '_Generated with GitHub Personality Analyzer_',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

// `reportRef` is a ref to the View wrapping the whole report — captured as
// an image and shared, replacing the web app's html2canvas + jsPDF export
// buttons. This is more reliable on mobile than assembling a real PDF, and
// still gives the user a shareable image/file, same end result.
export default function ShareExport({ data, reportRef }) {
  const [busy, setBusy] = useState(false);

  async function handleShareText() {
    try {
      await Share.share({ message: buildSummaryText(data) });
    } catch {
      // user cancelled — nothing to do
    }
  }

  async function handleShareLink() {
    try {
      await Share.share({ message: `${WEB_BASE_URL}/profile/${data.profile.login}` });
    } catch {
      // user cancelled — nothing to do
    }
  }

  async function handleShareMarkdown() {
    try {
      await Share.share({ message: buildSummaryMarkdown(data) });
    } catch {
      // user cancelled — nothing to do
    }
  }

  async function handleShareImage() {
    if (!reportRef?.current || busy) return;
    setBusy(true);
    try {
      const uri = await captureRef(reportRef, { format: 'png', quality: 0.95 });
      const available = await Sharing.isAvailableAsync();
      if (available) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share report' });
      } else {
        await Share.share({ url: uri });
      }
    } catch (err) {
      console.warn('Failed to capture/share report image', err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.row}>
      <TouchableOpacity style={styles.btn} onPress={handleShareLink}>
        <Text style={styles.btnText}>🔗 Share link</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn} onPress={handleShareText}>
        <Text style={styles.btnText}>📋 Share summary</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn} onPress={handleShareMarkdown}>
        <Text style={styles.btnText}>📄 Share as Markdown</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.btn} onPress={handleShareImage} disabled={busy}>
        <Text style={styles.btnText}>{busy ? 'Capturing…' : '🖼️ Share as image'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-start' },
  btn: {
    backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingVertical: 9, paddingHorizontal: 14,
  },
  btnText: { color: colors.text, fontSize: 12, fontWeight: '600' },
});
