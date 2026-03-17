import { SPHttpClient, SPHttpClientResponse } from '@microsoft/sp-http';
import { ILeaderboardEntry } from '../models/ILeaderboardEntry';
import { IUserStats } from '../models/IUserStats';

export class LeaderboardService {
  constructor(private spHttpClient: SPHttpClient, private siteUrl: string) {}

  /**
   * Reads from Submissions list directly for real-time leaderboard.
   * Filters by GameId + ValidationStatus, then client-side filters by today's date.
   * Computes ranks client-side by composite score (attempts×100000 + durationSeconds).
   */
  public async getTodayLeaderboard(gameId: string): Promise<ILeaderboardEntry[]> {
    const today = this.getLocalDateString();
    const select = 'UserId,DisplayName,Department,GameId,ChallengeDate,Attempts,DurationSeconds,Score,ValidationStatus';
    const filter = `GameId eq '${gameId}' and ValidationStatus eq 'Valid'`;
    const url = `${this.siteUrl}/_api/web/lists/getbytitle('Submissions')/items?$select=${select}&$filter=${filter}&$orderby=Modified desc&$top=200`;

    const response: SPHttpClientResponse = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
    if (!response.ok) return [];

    const data = await response.json();
    const all = (data.value || []) as any[];

    // Client-side filter: only today (ChallengeDate is ISO datetime, starts with YYYY-MM-DD)
    const items = all.filter(item => {
      const d: string = item.ChallengeDate || '';
      return d.startsWith(today);
    });

    // Sort by composite score ascending
    items.sort((a, b) => {
      const sa = (a.Attempts || 99) * 100000 + (a.DurationSeconds || 99999);
      const sb = (b.Attempts || 99) * 100000 + (b.DurationSeconds || 99999);
      return sa - sb;
    });

    // Assign ranks (ties share rank)
    let rank = 1;
    return items.map((item, idx): ILeaderboardEntry => {
      if (idx > 0) {
        const prev = items[idx - 1];
        const prevScore = (prev.Attempts || 99) * 100000 + (prev.DurationSeconds || 99999);
        const thisScore = (item.Attempts || 99) * 100000 + (item.DurationSeconds || 99999);
        if (thisScore > prevScore) rank = idx + 1;
      }
      return {
        userId: item.UserId,
        displayName: item.DisplayName,
        department: item.Department,
        rank,
        score: item.Score || 0,
        attempts: item.Attempts,
        durationSeconds: item.DurationSeconds,
        currentStreak: 0,
        challengeDate: today,
      };
    });
  }

  /** Get current streaks for multiple games at once for a user. */
  public async getAllStreaks(gameIds: string[], userId: string): Promise<Record<string, number>> {
    if (!userId) return {};
    const filterParts = gameIds.map(id => `GameId eq '${id}'`).join(' or ');
    const filter = `UserId eq '${userId}' and (${filterParts})`;
    const url = `${this.siteUrl}/_api/web/lists/getbytitle('Streaks')/items?$filter=${filter}&$select=GameId,CurrentStreak&$top=20`;

    const response = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
    if (!response.ok) return {};

    const data = await response.json();
    const result: Record<string, number> = {};
    for (const item of (data.value || [])) {
      result[item.GameId] = item.CurrentStreak || 0;
    }
    return result;
  }

  public async getUserStats(gameId: string, userId: string): Promise<IUserStats | null> {
    const filter = `UserId eq '${userId}' and GameId eq '${gameId}'`;
    const url = `${this.siteUrl}/_api/web/lists/getbytitle('Streaks')/items?$filter=${filter}&$top=1`;
    const response = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
    if (!response.ok) return null;
    const data = await response.json();
    if (!data.value?.length) return null;
    const item = data.value[0];
    return {
      userId: item.UserId, displayName: item.DisplayName,
      currentStreak: item.CurrentStreak || 0, bestStreak: item.BestStreak || 0,
      lastCompletedDate: item.LastCompletedDate, totalPlayed: 0, bestRank: 0, averageAttempts: 0,
    };
  }

  private getLocalDateString(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
