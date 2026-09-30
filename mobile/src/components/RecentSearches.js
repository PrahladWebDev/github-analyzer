import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors } from '../theme';

const STORAGE_KEY = 'gpa:recent-searches';
const MAX_ITEMS = 8;

export async function addRecentSearch(username) {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const existing = raw ? JSON.parse(raw) : [];
    const next = [username, ...existing.filter((u) => u.toLowerCase() !== username.toLowerCase())].slice(0, MAX_ITEMS);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export default function RecentSearches({ onSelect, refreshKey }) {
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        setRecent(raw ? JSON.parse(raw) : []);
      } catch {
        setRecent([]);
      }
    })();
  }, [refreshKey]);

  async function clearAll() {
    await AsyncStorage.removeItem(STORAGE_KEY);
    setRecent([]);
  }

  if (recent.length === 0) return null;

  return (
    <View style={styles.row}>
      <Text style={styles.label}>Recent:</Text>
      {recent.map((u) => (
        <TouchableOpacity key={u} style={styles.pill} onPress={() => onSelect(u)}>
          <Text style={styles.pillText}>@{u}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity onPress={clearAll}>
        <Text style={styles.clear}>clear</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  label: { color: colors.textFaint, fontSize: 12 },
  pill: {
    backgroundColor: colors.panel, borderColor: colors.border, borderWidth: 1,
    borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12,
  },
  pillText: { color: colors.text, fontSize: 12 },
  clear: { color: colors.textFaint, fontSize: 12, textDecorationLine: 'underline' },
});
