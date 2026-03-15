import { SPHttpClient, SPHttpClientResponse } from '@microsoft/sp-http';
import { IDailyChallenge, IPuzzleDefinition } from '../models/IDailyChallenge';

export class ChallengeService {
  constructor(private spHttpClient: SPHttpClient, private siteUrl: string) {}

  public async getTodayChallenge(gameId: string): Promise<IDailyChallenge | null> {
    const today = this.getLocalDateString();
    // Query Active challenge for today, excluding AnswerHash
    const select = 'Title,GameId,ChallengeDate,Seed,PuzzleDefinition,MaxAttempts,PublishStatus';
    const filter = `GameId eq '${gameId}' and PublishStatus eq 'Active' and ChallengeDate eq '${today}'`;
    const url = `${this.siteUrl}/_api/web/lists/getbytitle('DailyChallenges')/items?$select=${select}&$filter=${filter}&$top=1`;

    const response: SPHttpClientResponse = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
    if (!response.ok) throw new Error(`ChallengeService: ${response.status}`);

    const data = await response.json();
    const items = data.value;
    if (!items || items.length === 0) return null;

    const item = items[0];
    let puzzleDefinition: IPuzzleDefinition = { wordLength: 5 };
    try {
      puzzleDefinition = JSON.parse(item.PuzzleDefinition || '{}');
    } catch {}

    return {
      id: item.Title,
      gameId: item.GameId,
      challengeDate: today,
      seed: item.Seed,
      puzzleDefinition,
      maxAttempts: item.MaxAttempts || 6,
      publishStatus: item.PublishStatus,
    };
  }

  private getLocalDateString(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
