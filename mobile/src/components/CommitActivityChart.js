import { View, Text, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function MiniBars({ values, labels, color, barHeight = 90 }) {
  const max = Math.max(1, ...values);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: barHeight, gap: 2 }}>
      {values.map((v, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center' }}>
          <View
            style={{
              width: '100%',
              height: Math.max(2, (v / max) * (barHeight - 14)),
              backgroundColor: color,
              borderRadius: 4,
            }}
          />
          {labels && (
            <Text style={styles.tinyLabel} numberOfLines={1}>{labels[i]}</Text>
          )}
        </View>
      ))}
    </View>
  );
}

export default function CommitActivityChart({ commitTimes }) {
  if (!commitTimes || commitTimes.totalSampledPushes === 0) {
    return (
      <View style={card}>
        <Text style={styles.heading}>⏱️ Commit Rhythm</Text>
        <Text style={styles.muted}>Not enough sampled push activity to chart a rhythm yet.</Text>
      </View>
    );
  }

  const { hourBuckets, dayBuckets, nightOwlRatio, earlyBirdRatio, weekendRatio } = commitTimes;

  return (
    <View style={card}>
      <Text style={styles.heading}>⏱️ Commit Rhythm</Text>
      <Text style={styles.subnote}>
        {nightOwlRatio}% night owl · {earlyBirdRatio}% early bird · {weekendRatio}% weekend
      </Text>

      <Text style={styles.sectionLabel}>By hour of day (UTC)</Text>
      <MiniBars values={hourBuckets} color={colors.green2} barHeight={70} />

      <Text style={[styles.sectionLabel, { marginTop: 16 }]}>By day of week</Text>
      <MiniBars values={dayBuckets} labels={DAY_LABELS} color={colors.accent} barHeight={90} />
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2 },
  muted: { color: colors.textMuted, fontSize: 13, marginTop: 6 },
  subnote: { color: colors.textFaint, fontSize: 11, marginTop: 4, marginBottom: 14 },
  sectionLabel: { color: colors.textMuted, fontSize: 11, marginBottom: 8 },
  tinyLabel: { color: colors.textFaint, fontSize: 8, marginTop: 3 },
});
