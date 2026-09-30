import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

export default function TechEvolutionTimeline({ techEvolution }) {
  if (!techEvolution || techEvolution.length < 2) return null;

  return (
    <View style={card}>
      <Text style={styles.heading}>📈 Tech Evolution</Text>
      <Text style={styles.subnote}>Dominant language per year, based on when repos were created</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
          {techEvolution.map((step, i) => (
            <View key={step.year} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
              <View style={styles.step}>
                <Text style={styles.year}>{step.year}</Text>
                <View style={styles.node} />
                <Text style={styles.language}>{step.language}</Text>
                <Text style={styles.category}>{step.category}</Text>
                <Text style={styles.repoCount}>{step.repoCount} repo{step.repoCount === 1 ? '' : 's'}</Text>
              </View>
              {i < techEvolution.length - 1 && <View style={styles.connector} />}
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { color: colors.text, fontWeight: '700', fontSize: 16, letterSpacing: -0.2 },
  subnote: { color: colors.textFaint, fontSize: 11, marginTop: 2, marginBottom: 16 },
  step: { width: 110, alignItems: 'center' },
  year: { color: colors.textFaint, fontSize: 11 },
  node: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent, borderWidth: 3, borderColor: colors.inset, marginVertical: 8 },
  language: { color: colors.text, fontSize: 13, fontWeight: '600' },
  category: { color: colors.textMuted, fontSize: 10, marginTop: 2 },
  repoCount: { color: colors.textFaint, fontSize: 9, marginTop: 4 },
  connector: { width: 30, height: 1, backgroundColor: colors.border, marginTop: 38 },
});
