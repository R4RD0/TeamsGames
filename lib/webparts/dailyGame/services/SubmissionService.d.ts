import { SPHttpClient } from '@microsoft/sp-http';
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
export declare class SubmissionService {
    private spHttpClient;
    private siteUrl;
    constructor(spHttpClient: SPHttpClient, siteUrl: string);
    submitScore(payload: ISubmissionPayload): Promise<void>;
    hasSubmittedToday(gameId: string, userId: string): Promise<boolean>;
    private getLocalDateString;
}
//# sourceMappingURL=SubmissionService.d.ts.map