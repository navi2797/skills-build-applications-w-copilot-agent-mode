import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Ranking = { teamName: string; totalPoints: number; rank: number };

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((data) => setLeaderboard(data.leaderboard))
      .catch(() => setError('Unable to load leaderboard'));
  }, []);

  if (error) return <CapabilityCard title="Leaderboard" description="Compare team point totals." error={error} />;
  if (leaderboard === null) return <CapabilityCard title="Leaderboard" description="Compare team point totals." loading />;
  if (leaderboard.length === 0) return <CapabilityCard title="Leaderboard" description="Compare team point totals." empty="No leaderboard scores yet" />;

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      <ol className="list-group list-group-numbered">{leaderboard.map((entry) => (
        <li className="list-group-item" key={entry.rank}>{entry.teamName}: {entry.totalPoints}</li>
      ))}</ol>
    </CapabilityCard>
  );
}
