export type PegColor = 'R' | 'O' | 'Y' | 'G' | 'B' | 'P';
export const PEG_COLORS: PegColor[] = ['R', 'O', 'Y', 'G', 'B', 'P'];
export const PEG_CSS: Record<PegColor, string> = {
  R: '#e74c3c', O: '#e67e22', Y: '#f1c40f', G: '#27ae60', B: '#2980b9', P: '#9b59b6',
};
export const PEG_LABELS: Record<PegColor, string> = {
  R: 'Red', O: 'Orange', Y: 'Yellow', G: 'Green', B: 'Blue', P: 'Purple',
};

export interface IMastermindFeedback { blacks: number; whites: number; }
export interface IMastermindGuess { code: PegColor[]; feedback: IMastermindFeedback; }
export interface IMastermindState {
  guesses: IMastermindGuess[];
  currentGuess: PegColor[];
  gameStatus: 'playing' | 'won' | 'lost';
  startTime: number;
}

function xorshift32(seed: number): () => number {
  let s = ((seed ^ 0x1234abcd) >>> 0) || 1;
  return () => { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s >>> 0) / 0x100000000; };
}

export function deriveSecretCode(seed: string, length = 4): PegColor[] {
  const rng = xorshift32(Math.abs(parseInt(seed, 10) || 42));
  return Array.from({ length }, () => PEG_COLORS[Math.floor(rng() * PEG_COLORS.length)]);
}

export function evaluateMastermindGuess(guess: PegColor[], secret: PegColor[]): IMastermindFeedback {
  const sc = [...secret] as (PegColor | null)[];
  const gc = [...guess] as (PegColor | null)[];
  let blacks = 0; let whites = 0;
  for (let i = 0; i < gc.length; i++) {
    if (gc[i] === sc[i]) { blacks++; sc[i] = null; gc[i] = null; }
  }
  for (let i = 0; i < gc.length; i++) {
    if (!gc[i]) continue;
    const j = sc.indexOf(gc[i]!);
    if (j !== -1) { whites++; sc[j] = null; }
  }
  return { blacks, whites };
}

export function createInitialMastermindState(): IMastermindState {
  return { guesses: [], currentGuess: [], gameStatus: 'playing', startTime: Date.now() };
}

export function buildMastermindPayload(guesses: IMastermindGuess[], won: boolean, attempts: number): object {
  return { rows: guesses.map(g => `${g.feedback.blacks}B${g.feedback.whites}W`), won, attempts };
}
