import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

const DEFAULT_STEPS = [
  'Connecting to GitHub…',
  'Extracting data from repositories…',
  'Crunching commit history…',
  'Scoring open source activity…',
  'Generating personality traits…',
  'Wrapping things up…',
];

export default function ProgressLoader({ active, steps = DEFAULT_STEPS, label = 'Working on it…' }) {
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const progressTimer = useRef(null);
  const stepTimer = useRef(null);
  const hideTimer = useRef(null);

  useEffect(() => {
    if (active) {
      clearTimeout(hideTimer.current);
      setVisible(true);
      setProgress(0);
      setStepIndex(0);

      progressTimer.current = setInterval(() => {
        setProgress((p) => {
          if (p >= 92) return p;
          const jump = p < 60 ? 6 : p < 80 ? 3 : 1;
          return Math.min(p + jump, 92);
        });
      }, 220);

      stepTimer.current = setInterval(() => {
        setStepIndex((i) => Math.min(i + 1, steps.length - 1));
      }, 900);
    } else {
      clearInterval(progressTimer.current);
      clearInterval(stepTimer.current);
      setVisible((wasVisible) => {
        if (wasVisible) {
          setProgress(100);
          setStepIndex(steps.length - 1);
          hideTimer.current = setTimeout(() => setVisible(false), 500);
        }
        return wasVisible;
      });
    }
    return () => {
      clearInterval(progressTimer.current);
      clearInterval(stepTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  if (!visible) return null;

  return (
    <View style={card}>
      <View style={styles.topRow}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.label}>{progress}%</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress}%` }]} />
      </View>
      <Text style={styles.step}>{steps[stepIndex]}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  label: { color: colors.textMuted, fontSize: 11 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.inset, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.accent, borderRadius: 4 },
  step: { color: colors.textFaint, fontSize: 11, marginTop: 8 },
});
