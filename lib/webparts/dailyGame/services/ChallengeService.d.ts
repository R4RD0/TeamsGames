import { SPHttpClient } from '@microsoft/sp-http';
import { IDailyChallenge } from '../models/IDailyChallenge';
export declare class ChallengeService {
    private spHttpClient;
    private siteUrl;
    constructor(spHttpClient: SPHttpClient, siteUrl: string);
    getTodayChallenge(gameId: string): Promise<IDailyChallenge | null>;
    private getLocalDateString;
}
//# sourceMappingURL=ChallengeService.d.ts.map