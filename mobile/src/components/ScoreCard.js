import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, card, scoreColor } from '../theme';

const SIZE = 120;
const STROKE = 11;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function ScoreCard({ scorecard }) {
  const { width } = useWindowDimensions();
  if (!scorecard) return null;
  const { overall, categories, explanation, archetype } = scorecard;
  const dashOffset = CIRCUMFERENCE - (overall / 100) * CIRCUMFERENCE;
  // Web stacks ring above the bars on small screens; side-by-side only when wide.
  const stacked = width < 520;

  return (
    <View style={card}>
      <View style={[styles.row, stacked && styles.rowStacked]}>
        <View style={[styles.ringWrap, stacked && styles.ringWrapStacked]}>
          <View style={{ width: SIZE, height: SIZE }}>
            <Svg width={SIZE} height={SIZE}>
              <Circle
                cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
                stroke={colors.inset} strokeWidth={STROKE} fill="none"
              />
              <Circle
                cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
                stroke={colors.accent} strokeWidth={STROKE} fill="none"
                strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="round"
                rotation="-90"
                origin={`${SIZE / 2}, ${SIZE / 2}`}
              />
            </Svg>
            <View style={styles.ringLabel} pointerEvents="none">
              <Text style={styles.overall}>{overall}</Text>
              <Text style={styles.overallOf}>/ 100</Text>
            </View>
          </View>
          <Text style={styles.scoreCaption}>Developer Profile Score</Text>
          {!!archetype && (
            <Text style={styles.archetype}>{archetype.icon} {archetype.name}</Text>
          )}
        </View>

        <View style={styles.categories}>
          {categories.map((c) => (
            <View key={c.key} style={{ marginBottom: 12 }}>
              <View style={styles.catRow}>
                <Text style={styles.catLabel}>{c.icon} {c.label}</Text>
                <Text style={[styles.catScore, { color: scoreColor(c.score) }]}>{c.score}</Text>
              </View>
              <View style={styles.barTrack}>
                <View style={[styles.barFill, { width: `${c.score}%`, backgroundColor: scoreColor(c.score) }]} />
              </View>
            </View>
          ))}
        </View>
      </View>

      {!!explanation && <Text style={styles.explanation}>{explanation}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 20 },
  rowStacked: { flexDirection: 'column', gap: 18 },
  ringWrap: { alignItems: 'center', width: 130 },
  ringWrapStacked: { width: '100%' },
  ringLabel: {
    position: 'absolute', top: 0, left: 0, width: SIZE, height: SIZE,
    alignItems: 'center', justifyContent: 'center',
  },
  overall: { color: colors.text, fontSize: 34, fontWeight: '800', letterSpacing: -1, lineHeight: 38 },
  overallOf: { color: colors.textFaint, fontSize: 10 },
  scoreCaption: { color: colors.textFaint, fontSize: 12, marginTop: 8, textAlign: 'center' },
  archetype: { color: colors.accent, fontSize: 14, fontWeight: '700', marginTop: 4, textAlign: 'center' },
  categories: { flex: 1, alignSelf: 'stretch' },
  catRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5, gap: 8 },
  catLabel: { color: colors.text, fontSize: 12, flexShrink: 1 },
  catScore: { fontSize: 12, fontWeight: '700' },
  barTrack: { height: 7, borderRadius: 4, backgroundColor: colors.inset, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  explanation: {
    color: colors.textMuted, fontSize: 13, lineHeight: 20, marginTop: 8, paddingTop: 14,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
});
