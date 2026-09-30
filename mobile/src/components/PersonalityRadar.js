import { View, Text, StyleSheet } from 'react-native';
import Svg, { Polygon, Line, Text as SvgText } from 'react-native-svg';
import { colors, card } from '../theme';

const gradeToScore = { A: 100, B: 80, C: 60, D: 40, F: 20 };
const SIZE = 240;
const CENTER = SIZE / 2;
const MAX_R = 85;

function pointFor(index, total, value) {
  const angle = (Math.PI * 2 * index) / total - Math.PI / 2;
  const r = (Math.max(0, Math.min(100, value)) / 100) * MAX_R;
  return { x: CENTER + r * Math.cos(angle), y: CENTER + r * Math.sin(angle) };
}

export default function PersonalityRadar({ stats, commitTimes }) {
  const metrics = [
    { label: 'Open Source', value: Math.min(100, stats.openSourceScore) },
    { label: 'Docs', value: gradeToScore[stats.documentationGrade] ?? 20 },
    { label: 'Night Owl', value: commitTimes?.nightOwlRatio ?? 0 },
    { label: 'Early Bird', value: commitTimes?.earlyBirdRatio ?? 0 },
    { label: 'Weekend', value: commitTimes?.weekendRatio ?? 0 },
    { label: 'Bug Hunt', value: Math.min(100, stats.bugFixRatio ?? 0) },
  ];
  const n = metrics.length;

  const dataPoints = metrics.map((m, i) => pointFor(i, n, m.value));
  const dataStr = dataPoints.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <View style={card}>
      <Text style={styles.heading}>🧭 Personality Radar</Text>
      <View style={{ alignItems: 'center' }}>
        <Svg width={SIZE} height={SIZE}>
          {/* Grid rings */}
          {[0.25, 0.5, 0.75, 1].map((f) => {
            const ringPoints = metrics.map((_, i) => pointFor(i, n, f * 100));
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
          {/* Spokes */}
          {metrics.map((_, i) => {
            const p = pointFor(i, n, 100);
            return <Line key={i} x1={CENTER} y1={CENTER} x2={p.x} y2={p.y} stroke={colors.border} strokeWidth={1} />;
          })}
          {/* Data shape */}
          <Polygon points={dataStr} fill="rgba(78, 110, 82, 0.22)" stroke={colors.accent} strokeWidth={2} />
          {/* Labels */}
          {metrics.map((m, i) => {
            const p = pointFor(i, n, 122);
            return (
              <SvgText
                key={m.label}
                x={p.x} y={p.y}
                fill={colors.textMuted}
                fontSize="11"
                textAnchor="middle"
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
