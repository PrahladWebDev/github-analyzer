export default function ProfileCard({ profile, stats }) {
  return (
    <div className="card flex flex-col sm:flex-row gap-6 items-start sm:items-center">
      <img
        src={profile.avatarUrl}
        alt={profile.login}
        className="w-24 h-24 rounded-full border-4 border-inset shrink-0"
      />
      <div className="flex-1 w-full">
        <h2 className="text-2xl font-extrabold tracking-tight">{profile.name || profile.login}</h2>
        <p className="text-accent font-semibold">@{profile.login}</p>
        {profile.bio && <p className="text-gray-400 mt-1 text-sm leading-relaxed">{profile.bio}</p>}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 mt-5 py-3 bg-inset rounded-2xl text-sm sm:divide-x sm:divide-border">
          <Stat label="Followers" value={profile.followers} />
          <Stat label="Following" value={profile.following} />
          <Stat label="Public repos" value={profile.publicRepos} />
          <Stat label="Total stars" value={stats.totalStars} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="text-center px-3">
      <div className="text-lg font-extrabold">{value}</div>
      <div className="text-gray-500 text-xs">{label}</div>
    </div>
  );
}
