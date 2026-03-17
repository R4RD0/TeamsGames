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
      <div style={{ padding: '20px 0', color: '#888', fontSize: 13, textAlign: 'center' }}>
        <p>No scores yet today.</p>
        <p style={{ marginTop: 4, fontSize: 12 }}>Scores appear within ~1 minute of submission.</p>
      </div>
    );
  }

  return (
    <div>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr style={{ color: '#888', textAlign: 'left', borderBottom: '1px solid #2a2a2c' }}>
            <th style={{ padding: '4px 8px', width: 32 }}>#</th>
            <th style={{ padding: '4px 8px' }}>Name</th>
            <th style={{ padding: '4px 8px' }}>Tries</th>
            <th style={{ padding: '4px 8px' }}>Time</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, i) => (
            <tr
              key={`${entry.userId}-${i}`}
              style={{
                background: entry.userId === currentUserId ? 'rgba(0,120,212,0.12)' : i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)',
                borderBottom: '1px solid #1e1e20',
              }}
            >
              <td style={{ padding: '6px 8px', fontWeight: 700, color: entry.rank <= 3 ? '#f1c40f' : '#ccc' }}>
                {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : entry.rank}
              </td>
              <td style={{ padding: '6px 8px', color: entry.userId === currentUserId ? '#4db8ff' : '#fff' }}>
                {entry.displayName}
                {entry.userId === currentUserId ? <span style={{ color: '#888', fontSize: 11, marginLeft: 4 }}>(you)</span> : null}
              </td>
              <td style={{ padding: '6px 8px', color: '#ccc' }}>
                {entry.attempts > 20 ? `${entry.attempts} moves` : entry.attempts > 6 ? 'X' : `${entry.attempts}`}
              </td>
              <td style={{ padding: '6px 8px', color: '#888' }}>{formatDuration(entry.durationSeconds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
