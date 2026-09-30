import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

function colorFor(count) {
  if (!count) return colors.base;
  if (count < 2) return '#D9E2C6';
  if (count < 4) return '#B5C99A';
  if (count < 7) return '#83A576';
  return '#4E6E52';
}

export default function CommitHeatmap({ heatmap }) {
  const { days, longestStreak, note } = heatmap;
  const dayMap = new Map(days.map((d) => [d.date, d.count]));

  const cells = [];
  const today = new Date();
  for (let i = 89; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    cells.push({ date: key, count: dayMap.get(key) || 0 });
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }

  return (
    <View style={card}>
      <Text style={styles.heading}>🔥 Commit Heatmap (last ~90 days)</Text>
      {!!note && <Text style={styles.note}>{note}</Text>}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {weeks.map((week, wi) => (
            <View key={wi} style={{ gap: 3 }}>
              {week.map((cell) => (
                <View key={cell.date} style={[styles.cell, { backgroundColor: colorFor(cell.count) }]} />
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      <Text style={styles.streak}>
        Longest streak: {longestStreak} day{longestStreak === 1 ? '' : 's'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2 },
  note: { color: colors.textFaint, fontSize: 11, marginTop: 2 },
  cell: { width: 12, height: 12, borderRadius: 4 },
  streak: { color: colors.textMuted, fontSize: 13, marginTop: 10 },
});
