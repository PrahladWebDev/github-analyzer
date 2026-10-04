import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Polygon, Line, Text as SvgText } from 'react-native-svg';
import { colors, card } from '../theme';

const gradeToScore = { A: 100, B: 80, C: 60, D: 40, F: 20 };

function pointFor(index, total, value, center, maxR) {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  const r = (Math.max(0, Math.min(100, value)) / 100) * maxR;
  return { x: center + r * Math.cos(angle), y: center + r * Math.sin(angle), cos: Math.cos(angle), sin: Math.sin(angle) };
}

export default function PersonalityRadar({ stats, commitTimes }) {
  const { width } = useWindowDimensions();
  // Fit the chart inside the card (20px page padding + 18px card padding, each side),
  // so the side labels are never cut off on narrow phones.
  const SIZE = Math.max(240, Math.min(340, width - 84));
  const CENTER = SIZE / 2;
  const MAX_R = SIZE * 0.26;

  // Same full labels as the web version (they used to be shortened on mobile).
  const metrics = [
    { label: 'Open Source', value: Math.min(100, stats.openSourceScore) },
    { label: 'Documentation', value: gradeToScore[stats.documentationGrade] ?? 20 },
    { label: 'Night Owl', value: commitTimes?.nightOwlRatio ?? 0 },
    { label: 'Early Bird', value: commitTimes?.earlyBirdRatio ?? 0 },
    { label: 'Weekend Warrior', value: commitTimes?.weekendRatio ?? 0 },
    { label: 'Bug Hunting', value: Math.min(100, stats.bugFixRatio ?? 0) },
  ];
  const n = metrics.length;

  const dataPoints = metrics.map((m, i) => pointFor(i, n, m.value, CENTER, MAX_R));
  const dataStr = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View style={card}>
      <Text style={styles.heading}>🧭 Personality Radar</Text>
      <View style={{ alignItems: 'center' }}>
        <Svg width={SIZE} height={SIZE}>
          {[0.25, 0.5, 0.75, 1].map((f) => {
            const ringPoints = metrics.map((_, i) => pointFor(i, n, f * 100, CENTER, MAX_R));
            return (
              <Polygon
                key={f}
                points={ringPoints.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke={colors.border}
                strokeWidth={1}
              />
            );
          })}
          {metrics.map((_, i) => {
            const p = pointFor(i, n, 100, CENTER, MAX_R);
            return <Line key={i} x1={CENTER} y1={CENTER} x2={p.x} y2={p.y} stroke={colors.border} strokeWidth={1} />;
          })}
          <Polygon points={dataStr} fill="rgba(78, 110, 82, 0.22)" stroke={colors.accent} strokeWidth={2} />
          {/* Labels sit just outside the outer ring; left/right ones are anchored
              away from the chart so long names grow outward, not into it. */}
          {metrics.map((m, i) => {
            const p = pointFor(i, n, 100, CENTER, MAX_R + 12);
            const anchor = p.cos > 0.3 ? 'start' : p.cos < -0.3 ? 'end' : 'middle';
            const dy = p.sin > 0.3 ? 10 : p.sin < -0.3 ? -2 : 4;
            return (
              <SvgText
                key={m.label}
                x={p.x}
                y={p.y + dy}
                fill={colors.textMuted}
                fontSize="10.5"
                textAnchor={anchor}
              >
                {m.label}
              </SvgText>
            );
          })}
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2, marginBottom: 8 },
});
