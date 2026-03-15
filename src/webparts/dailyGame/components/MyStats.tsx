import * as React from 'react';
import { IUserStats } from '../models/IUserStats';
import styles from './MyStats.module.scss';

interface IMyStatsProps {
  stats: IUserStats | null;
  displayName: string;
}

export default function MyStats({ stats, displayName }: IMyStatsProps): React.ReactElement {
  if (!stats) {
    return (
      <div className={styles.empty}>
        <p>No stats yet — play today's game to get started!</p>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <h2 className={styles.heading}>My Stats</h2>
      <p className={styles.name}>{displayName}</p>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats.currentStreak}</div>
          <div className={styles.statLabel}>Current Streak</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statValue}>{stats.bestStreak}</div>
          <div className={styles.statLabel}>Best Streak</div>
        </div>
      </div>
      {stats.currentStreak > 0 && (
        <p className={styles.streakMsg}>
          🔥 Keep it up — you've played {stats.currentStreak} day{stats.currentStreak !== 1 ? 's' : ''} in a row!
        </p>
      )}
    </div>
  );
}
