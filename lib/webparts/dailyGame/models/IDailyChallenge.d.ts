export interface IDailyChallenge {
    id: string;
    gameId: string;
    challengeDate: string;
    seed: string;
    puzzleDefinition: IPuzzleDefinition;
    maxAttempts: number;
    publishStatus: string;
}
export interface IPuzzleDefinition {
    wordLength: number;
    category?: string;
}
//# sourceMappingURL=IDailyChallenge.d.ts.map