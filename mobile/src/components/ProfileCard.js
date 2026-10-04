import { View, Text, Image, StyleSheet } from 'react-native';
import { colors, card } from '../theme';

function Stat({ label, value, index }) {
  return (
    <View
      style={[
        styles.stat,
        index % 2 === 0 && styles.statDividerRight,
        index < 2 && styles.statDividerBottom,
      ]}
    >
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
        <View style={styles.info}>
          {/* No numberOfLines: web shows the full name and bio, so mobile does too. */}
          <Text style={styles.name}>{profile.name || profile.login}</Text>
          <Text style={styles.login}>@{profile.login}</Text>
          {!!profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}
        </View>
      </View>
      <View style={styles.statBar}>
        <Stat index={0} label="Followers" value={profile.followers} />
        <Stat index={1} label="Following" value={profile.following} />
        <Stat index={2} label="Public repos" value={profile.publicRepos} />
        <Stat index={3} label="Total stars" value={stats.totalStars} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Avatar sits above the text on phones (same as the web's stacked layout),
  // so long names/bios get the full card width instead of being squeezed.
  top: { gap: 14, alignItems: 'flex-start' },
  avatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 4, borderColor: colors.inset },
  info: { alignSelf: 'stretch' },
  name: { color: colors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.4, lineHeight: 28 },
  login: { color: colors.accent, fontWeight: '600', marginTop: 2, fontSize: 14 },
  bio: { color: colors.textMuted, fontSize: 13, lineHeight: 20, marginTop: 8 },
  statBar: {
    flexDirection: 'row', flexWrap: 'wrap', marginTop: 18, backgroundColor: colors.inset,
    borderRadius: 18, paddingVertical: 4,
  },
  stat: { width: '50%', alignItems: 'center', paddingVertical: 12 },
  statDividerRight: { borderRightWidth: 1, borderRightColor: colors.border },
  statDividerBottom: { borderBottomWidth: 1, borderBottomColor: colors.border },
  statValue: { color: colors.text, fontSize: 18, fontWeight: '800' },
  statLabel: { color: colors.textFaint, fontSize: 12, marginTop: 2 },
});
