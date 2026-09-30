import { View, Text, Image, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

function Stat({ label, value, last }) {
  return (
    <View style={[styles.stat, !last && styles.statDivider]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function ProfileCard({ profile, stats }) {
  return (
    <View style={card}>
      <View style={styles.top}>
        <Image source={{ uri: profile.avatarUrl }} style={styles.avatar} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>{profile.name || profile.login}</Text>
          <Text style={styles.login}>@{profile.login}</Text>
          {!!profile.bio && <Text style={styles.bio} numberOfLines={3}>{profile.bio}</Text>}
        </View>
      </View>
      <View style={styles.statBar}>
        <Stat label="Followers" value={profile.followers} />
        <Stat label="Following" value={profile.following} />
        <Stat label="Repos" value={profile.publicRepos} />
        <Stat label="Stars" value={stats.totalStars} last />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  avatar: { width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: colors.inset },
  name: { color: colors.text, fontSize: 20, fontWeight: '800', letterSpacing: -0.4 },
  login: { color: colors.accent, fontWeight: '600', marginTop: 1 },
  bio: { color: colors.textMuted, fontSize: 13, lineHeight: 19, marginTop: 6 },
  statBar: {
    flexDirection: 'row', marginTop: 18, backgroundColor: colors.inset,
    borderRadius: 18, paddingVertical: 12,
  },
  stat: { flex: 1, alignItems: 'center' },
  statDivider: { borderRightWidth: 1, borderRightColor: colors.border },
  statValue: { color: colors.text, fontSize: 17, fontWeight: '800' },
  statLabel: { color: colors.textFaint, fontSize: 11, marginTop: 2 },
});
