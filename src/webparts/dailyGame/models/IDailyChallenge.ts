export interface IDailyChallenge {
  id: string;
  gameId: string;
  challengeDate: string; // ISO date string YYYY-MM-DD
  seed: string;
  puzzleDefinition: IPuzzleDefinition;
  maxAttempts: number;
  publishStatus: string;
}

export interface IPuzzleDefinition {
  wordLength: number;
  category?: string;
  // hint is optional and set by admin; answer is NEVER sent to client
}
