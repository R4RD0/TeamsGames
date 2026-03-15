import { SPHttpClient, SPHttpClientResponse } from '@microsoft/sp-http';
import { ILeaderboardEntry } from '../models/ILeaderboardEntry';
import { IUserStats } from '../models/IUserStats';

export class LeaderboardService {
  constructor(private spHttpClient: SPHttpClient, private siteUrl: string) {}

  public async getTodayLeaderboard(gameId: string): Promise<ILeaderboardEntry[]> {
    const today = this.getLocalDateString();
    const select = 'UserId,DisplayName,Department,Rank,Score,Attempts,DurationSeconds,CurrentStreak,ChallengeDate';
    const filter = `GameId eq '${gameId}' and ChallengeDate eq '${today}'`;
    const orderby = 'Rank asc';
    const url = `${this.siteUrl}/_api/web/lists/getbytitle('LeaderboardSnapshots')/items?$select=${select}&$filter=${filter}&$orderby=${orderby}&$top=100`;

    const response: SPHttpClientResponse = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
    if (!response.ok) return [];

    const data = await response.json();
    return (data.value || []).map((item: any): ILeaderboardEntry => ({
      userId: item.UserId,
      displayName: item.DisplayName,
      department: item.Department,
      rank: item.Rank,
      score: item.Score,
      attempts: item.Attempts,
      durationSeconds: item.DurationSeconds,
      currentStreak: item.CurrentStreak,
      challengeDate: today,
    }));
  }

  public async getUserStats(gameId: string, userId: string): Promise<IUserStats | null> {
    // Get streak info
    const filter = `UserId eq '${userId}' and GameId eq '${gameId}'`;
    const url = `${this.siteUrl}/_api/web/lists/getbytitle('Streaks')/items?$filter=${filter}&$top=1`;

    const response: SPHttpClientResponse = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
    if (!response.ok) return null;

    const data = await response.json();
    const items = data.value;
    if (!items || items.length === 0) return null;

    const item = items[0];
    return {
      userId: item.UserId,
      displayName: item.DisplayName,
      currentStreak: item.CurrentStreak || 0,
      bestStreak: item.BestStreak || 0,
      lastCompletedDate: item.LastCompletedDate,
      totalPlayed: 0, // could query Submissions count if needed
      bestRank: 0,
      averageAttempts: 0,
    };
  }

  private getLocalDateString(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
