import { SPHttpClient, SPHttpClientResponse } from '@microsoft/sp-http';

export interface ISubmissionPayload {
  userId: string;
  displayName: string;
  gameId: string;
  challengeId: string;
  challengeDate: string;
  attempts: number;
  durationSeconds: number;
  resultPayload: object;
  clientVersion: string;
}

export class SubmissionService {
  constructor(private spHttpClient: SPHttpClient, private siteUrl: string) {}

  public async submitScore(payload: ISubmissionPayload): Promise<void> {
    const url = `${this.siteUrl}/_api/web/lists/getbytitle('SubmissionQueue')/items`;
    const body = JSON.stringify({
      '__metadata': { 'type': 'SP.Data.SubmissionQueueListItem' },
      Title: `${payload.userId}-${payload.gameId}-${payload.challengeDate}`,
      UserId: payload.userId,
      GameId: payload.gameId,
      ChallengeId: payload.challengeId,
      ChallengeDate: payload.challengeDate,
      Attempts: payload.attempts,
      DurationSeconds: payload.durationSeconds,
      ResultPayload: JSON.stringify(payload.resultPayload),
      ClientVersion: payload.clientVersion,
      SubmittedAt: new Date().toISOString(),
    });

    const response: SPHttpClientResponse = await this.spHttpClient.post(
      url,
      SPHttpClient.configurations.v1,
      {
        headers: {
          'Accept': 'application/json;odata=nometadata',
          'Content-type': 'application/json;odata=verbose',
          'odata-version': '',
        },
        body,
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`SubmissionService: ${response.status} — ${errText}`);
    }
  }

  public async hasSubmittedToday(gameId: string, userId: string): Promise<boolean> {
    const today = this.getLocalDateString();
    // Check LeaderboardSnapshots as a proxy (user read access) — if they have an entry, they submitted
    const filter = `UserId eq '${userId}' and GameId eq '${gameId}' and ChallengeDate eq '${today}'`;
    const url = `${this.siteUrl}/_api/web/lists/getbytitle('LeaderboardSnapshots')/items?$select=Id&$filter=${filter}&$top=1`;

    const response: SPHttpClientResponse = await this.spHttpClient.get(url, SPHttpClient.configurations.v1);
    if (!response.ok) return false;

    const data = await response.json();
    return data.value && data.value.length > 0;
  }

  private getLocalDateString(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
