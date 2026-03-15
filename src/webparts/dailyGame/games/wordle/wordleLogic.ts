export type LetterState = 'correct' | 'present' | 'absent' | 'empty';

export interface IGuessResult {
  letter: string;
  state: LetterState;
}

export interface IWordleState {
  guesses: IGuessResult[][];
  currentRow: number;
  currentInput: string;
  gameStatus: 'playing' | 'won' | 'lost';
  startTime: number;
}

/**
 * Evaluate a guess against the target word.
 * Uses standard Wordle rules: correct position first, then yellow for remaining.
 */
export function evaluateGuess(guess: string, target: string): IGuessResult[] {
  const result: IGuessResult[] = Array(guess.length).fill(null).map((_, i) => ({
    letter: guess[i],
    state: 'absent' as LetterState,
  }));

  const targetLetters = target.split('');
  const guessLetters = guess.split('');

  // First pass: mark correct positions
  guessLetters.forEach((letter, i) => {
    if (letter === targetLetters[i]) {
      result[i].state = 'correct';
      targetLetters[i] = '#'; // consumed
    }
  });

  // Second pass: mark present letters
  guessLetters.forEach((letter, i) => {
    if (result[i].state === 'correct') return;
    const targetIdx = targetLetters.indexOf(letter);
    if (targetIdx !== -1) {
      result[i].state = 'present';
      targetLetters[targetIdx] = '#'; // consumed
    }
  });

  return result;
}

export function buildKeyboardState(guesses: IGuessResult[][]): Map<string, LetterState> {
  const keyState = new Map<string, LetterState>();
  const priority: Record<LetterState, number> = { correct: 3, present: 2, absent: 1, empty: 0 };

  for (const guess of guesses) {
    for (const { letter, state } of guess) {
      const current = keyState.get(letter);
      if (!current || priority[state] > priority[current]) {
        keyState.set(letter, state);
      }
    }
  }
  return keyState;
}

export function createInitialState(maxAttempts: number, wordLength: number): IWordleState {
  return {
    guesses: Array(maxAttempts).fill(null).map(() =>
      Array(wordLength).fill(null).map(() => ({ letter: '', state: 'empty' as LetterState }))
    ),
    currentRow: 0,
    currentInput: '',
    gameStatus: 'playing',
    startTime: Date.now(),
  };
}

/**
 * Build the share-friendly result payload (no answer revealed).
 * Encodes each row as a string of emoji-like codes.
 */
export function buildResultPayload(guesses: IGuessResult[][], won: boolean, attempts: number): object {
  const rows = guesses
    .filter(row => row.some(c => c.letter !== ''))
    .map(row => row.map(c => c.state).join(','));
  return { rows, won, attempts };
}
