import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { colors, card, chartPalette } from '../theme';

const SIZE = 160;
const STROKE = 26;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function LanguageChart({ languages }) {
  if (!languages || languages.length === 0) {
    return (
      <View style={card}>
        <Text style={styles.heading}>📚 Language Breakdown</Text>
        <Text style={styles.muted}>No language data found for this user's repos.</Text>
      </View>
    );
  }

  const top = languages.slice(0, 8);
  let cumulative = 0;

  return (
    <View style={card}>
      <Text style={styles.heading}>📚 Language Breakdown</Text>
      <View style={styles.row}>
        <Svg width={SIZE} height={SIZE}>
          <G rotation="-90" origin={`${SIZE / 2}, ${SIZE / 2}`}>
            {top.map((l, i) => {
              const dash = (l.percentage / 100) * CIRCUMFERENCE;
              const gap = CIRCUMFERENCE - dash;
              const offset = -((cumulative / 100) * CIRCUMFERENCE);
              cumulative += l.percentage;
              return (
                <Circle
                  key={l.language}
                  cx={SIZE / 2} cy={SIZE / 2} r={RADIUS}
                  stroke={chartPalette[i % chartPalette.length]}
                  strokeWidth={STROKE}
                  strokeDasharray={`${dash} ${gap}`}
                  strokeDashoffset={offset}
                  fill="none"
                />
              );
            })}
          </G>
        </Svg>
        <View style={styles.legend}>
          {top.map((l, i) => (
            <View key={l.language} style={styles.legendRow}>
              <View style={styles.legendLeft}>
                <View style={[styles.dot, { backgroundColor: chartPalette[i % chartPalette.length] }]} />
                <Text style={styles.legendLabel}>{l.language}</Text>
              </View>
              <Text style={styles.legendValue}>{l.percentage}%</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2, marginBottom: 12 },
  muted: { color: colors.textMuted, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  legend: { flex: 1, minWidth: 120, gap: 4 },
  legendRow: { flexDirection: 'row', justifyContent: 'space-between' },
  legendLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { color: colors.text, fontSize: 12 },
  legendValue: { color: colors.textMuted, fontSize: 12 },
});
