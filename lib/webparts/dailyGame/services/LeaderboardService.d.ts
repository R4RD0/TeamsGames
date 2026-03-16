import { SPHttpClient } from '@microsoft/sp-http';
import { ILeaderboardEntry } from '../models/ILeaderboardEntry';
import { IUserStats } from '../models/IUserStats';
export declare class LeaderboardService {
    private spHttpClient;
    private siteUrl;
    constructor(spHttpClient: SPHttpClient, siteUrl: string);
    getTodayLeaderboard(gameId: string): Promise<ILeaderboardEntry[]>;
    getUserStats(gameId: string, userId: string): Promise<IUserStats | null>;
    private getLocalDateString;
}
//# sourceMappingURL=LeaderboardService.d.ts.map