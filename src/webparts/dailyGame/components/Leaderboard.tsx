import * as React from 'react';
import { ILeaderboardEntry } from '../models/ILeaderboardEntry';
import styles from './Leaderboard.module.scss';

interface ILeaderboardProps {
  entries: ILeaderboardEntry[];
  currentUserId: string;
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export default function Leaderboard({ entries, currentUserId }: ILeaderboardProps): React.ReactElement {
  if (entries.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No scores yet today. Be the first to play!</p>
        <p className={styles.hint}>The leaderboard refreshes at midnight.</p>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <h2 className={styles.heading}>Today's Leaderboard</h2>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>#</th>
            <th>Name</th>
            <th>Attempts</th>
            <th>Time</th>
            <th>Streak</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(entry => (
            <tr
              key={entry.userId}
              className={entry.userId === currentUserId ? styles.currentUser : ''}
            >
              <td className={styles.rank}>
                {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : entry.rank}
              </td>
              <td className={styles.name}>
                {entry.displayName}
                {entry.userId === currentUserId ? <span className={styles.you}> (you)</span> : null}
              </td>
              <td>{entry.attempts > 6 ? 'X' : entry.attempts}</td>
              <td>{formatDuration(entry.durationSeconds)}</td>
              <td>{entry.currentStreak > 0 ? `🔥 ${entry.currentStreak}` : '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
