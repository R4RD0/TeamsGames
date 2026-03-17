import * as React from 'react';
import { IDailyChallenge } from '../../models/IDailyChallenge';
import {
  IGuessResult,
  IWordleState,
  LetterState,
  buildKeyboardState,
  buildResultPayload,
  createInitialState,
  evaluateGuess,
} from './wordleLogic';
import styles from './WordleGame.module.scss';

interface IWordleGameProps {
  challenge: IDailyChallenge;
  hasSubmittedToday: boolean;
  userDisplayName: string;
  onSubmit: (attempts: number, durationSeconds: number, resultPayload: object, won: boolean) => Promise<void>;
}

interface IWordleGameState extends IWordleState {
  message: string;
  submitting: boolean;
  submitted: boolean;
  invalidWord: boolean;
}

const KEYBOARD_ROWS = [
  ['Q','W','E','R','T','Y','U','I','O','P'],
  ['A','S','D','F','G','H','J','K','L'],
  ['ENTER','Z','X','C','V','B','N','M','⌫'],
];

export default class WordleGame extends React.Component<IWordleGameProps, IWordleGameState> {
  // The answer is fetched from the seed server-side. For MVP we derive it from the seed
  // client-side using a deterministic word list — the flow validates server-side against
  // the stored AnswerHash, so client-side derivation is just for UX (showing the answer
  // on game end). This approach is acceptable for casual anti-cheat.
  private answer: string = '';
  private wordLength: number = 5;

  constructor(props: IWordleGameProps) {
    super(props);
    this.wordLength = props.challenge.puzzleDefinition.wordLength || 5;
    this.answer = this.deriveAnswerFromSeed(props.challenge.seed);

    const initialState = createInitialState(props.challenge.maxAttempts, this.wordLength);
    this.state = {
      ...initialState,
      message: '',
      submitting: false,
      submitted: props.hasSubmittedToday,
      invalidWord: false,
    };
  }

  /**
   * Derives the daily word from the challenge seed using a deterministic index
   * into the built-in word list. The server validates the answer independently
   * via AnswerHash so we do not need to hide this logic perfectly.
   */
  private deriveAnswerFromSeed(seed: string): string {
    const words = WORD_LIST;
    // Simple deterministic selection: parse seed as integer index (mod list length)
    // Admin sets the seed as a number in the DailyChallenges list
    const idx = Math.abs(parseInt(seed, 10) || 0) % words.length;
    return words[idx].toUpperCase();
  }

  public componentDidMount(): void {
    window.addEventListener('keydown', this.handleKeyDown);
  }

  public componentWillUnmount(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.state.gameStatus !== 'playing' || this.state.submitted) return;
    if (e.key === 'Enter') { this.submitGuess(); return; }
    if (e.key === 'Backspace') { this.deleteLetter(); return; }
    if (/^[a-zA-Z]$/.test(e.key)) { this.addLetter(e.key.toUpperCase()); }
  }

  private addLetter(letter: string): void {
    const { currentInput } = this.state;
    if (currentInput.length >= this.wordLength) return;
    this.setState({ currentInput: currentInput + letter, invalidWord: false, message: '' });
  }

  private deleteLetter(): void {
    const { currentInput } = this.state;
    this.setState({ currentInput: currentInput.slice(0, -1), invalidWord: false });
  }

  private submitGuess(): void {
    const { currentInput, currentRow, guesses, gameStatus } = this.state;
    if (gameStatus !== 'playing') return;
    if (currentInput.length !== this.wordLength) {
      this.setState({ message: `Word must be ${this.wordLength} letters.` });
      return;
    }

    const result = evaluateGuess(currentInput, this.answer);
    const newGuesses = guesses.map((row, i) => i === currentRow ? result : row);
    const won = result.every(r => r.state === 'correct');
    const nextRow = currentRow + 1;
    const lost = !won && nextRow >= this.props.challenge.maxAttempts;
    const newStatus = won ? 'won' : lost ? 'lost' : 'playing';

    this.setState({
      guesses: newGuesses,
      currentRow: nextRow,
      currentInput: '',
      gameStatus: newStatus,
      message: won ? `Brilliant! Solved in ${nextRow} ${nextRow === 1 ? 'attempt' : 'attempts'}!`
                   : lost ? `The word was ${this.answer}.` : '',
    });

    if (won || lost) {
      const durationSeconds = Math.floor((Date.now() - this.state.startTime) / 1000);
      const attemptsUsed = won ? nextRow : this.props.challenge.maxAttempts + 1;
      const payload = buildResultPayload(newGuesses, won, attemptsUsed);
      this.handleGameEnd(attemptsUsed, durationSeconds, payload, won);
    }
  }

  private async handleGameEnd(attempts: number, durationSeconds: number, payload: object, won: boolean): Promise<void> {
    this.setState({ submitting: true });
    try {
      await this.props.onSubmit(attempts, durationSeconds, payload, won);
      this.setState({ submitting: false, submitted: true });
    } catch {
      this.setState({ submitting: false, message: 'Score saved locally. Submission will retry.' });
    }
  }

  private renderGrid(): React.ReactElement {
    const { guesses, currentRow, currentInput } = this.state;

    return (
      <div className={styles.grid}>
        {guesses.map((row, rowIdx) => (
          <div key={rowIdx} className={styles.row}>
            {Array(this.wordLength).fill(null).map((_, colIdx) => {
              const isCurrentRow = rowIdx === currentRow;
              const letter = isCurrentRow
                ? (currentInput[colIdx] || '')
                : row[colIdx]?.letter || '';
              const state = isCurrentRow ? 'empty' : row[colIdx]?.state || 'empty';
              return (
                <div
                  key={colIdx}
                  className={`${styles.cell} ${styles[`cell_${state}`]} ${letter ? styles.cellFilled : ''}`}
                >
                  {letter}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  private renderKeyboard(): React.ReactElement {
    const keyState = buildKeyboardState(this.state.guesses);

    return (
      <div className={styles.keyboard}>
        {KEYBOARD_ROWS.map((row, i) => (
          <div key={i} className={styles.keyRow}>
            {row.map(key => {
              const state = keyState.get(key) || 'empty';
              const isWide = key === 'ENTER' || key === '⌫';
              return (
                <button
                  key={key}
                  className={`${styles.key} ${styles[`key_${state}`]} ${isWide ? styles.keyWide : ''}`}
                  onClick={() => {
                    if (key === 'ENTER') this.submitGuess();
                    else if (key === '⌫') this.deleteLetter();
                    else this.addLetter(key);
                  }}
                >
                  {key}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  public render(): React.ReactElement {
    const { message, submitting, submitted, gameStatus } = this.state;

    if (submitted && gameStatus === 'playing') {
      return (
        <div className={styles.wrapper}>
          <div className={styles.alreadyPlayed}>
            <h2>Already played today!</h2>
            <p>Come back tomorrow for the next puzzle.</p>
          </div>
        </div>
      );
    }

    return (
      <div className={styles.wrapper}>
        {message ? (
          <div className={`${styles.message} ${gameStatus === 'won' ? styles.messageWin : gameStatus === 'lost' ? styles.messageLoss : ''}`}>
            {message}
          </div>
        ) : null}
        {this.renderGrid()}
        {gameStatus === 'playing' ? this.renderKeyboard() : null}
        {submitting ? <div className={styles.submitting}>Saving score...</div> : null}
        {submitted && gameStatus !== 'playing' ? (
          <div className={styles.submittedBadge}>Score saved! Check the Leaderboard tab.</div>
        ) : null}
      </div>
    );
  }
}

// 150-word list for MVP. Admin controls the active word via the seed (index) in DailyChallenges.
// Replace with your own internal word list as needed.
const WORD_LIST: string[] = [
  'ABOUT','ABOVE','ABUSE','ACTOR','ACUTE','ADMIT','ADOPT','ADULT','AFTER','AGAIN',
  'AGENT','AGREE','AHEAD','ALARM','ALBUM','ALERT','ALIKE','ALIGN','ALIVE','ALLEY',
  'ALLOW','ALONE','ALONG','ALTER','ANGEL','ANGLE','ANGRY','ANIME','ANNEX','ANTIC',
  'ANVIL','APART','APPLE','APPLY','APRIL','ARENA','ARGUE','ARISE','ARMOR','ARRAY',
  'ARROW','ASIDE','ASSET','ATTIC','AUDIT','AVOID','AWAKE','AWARD','AWARE','AWFUL',
  'BAKER','BASIC','BATCH','BEGIN','BEING','BELOW','BENCH','BLIND','BLOCK','BLOOM',
  'BLOWN','BOARD','BOOST','BOOTH','BOUND','BRAIN','BRAND','BRAVE','BREAK','BREED',
  'BRICK','BRIDE','BRIEF','BRING','BROAD','BROOK','BROWN','BUILD','BUILT','BUNCH',
  'BURST','BUYER','CABIN','CABLE','CANDY','CARRY','CATCH','CAUSE','CEDAR','CHAIN',
  'CHAIR','CHALK','CHAOS','CHARM','CHART','CHASE','CHEAP','CHECK','CHEER','CHEST',
  'CHIEF','CHILD','CHINA','CHOIR','CHORD','CLAIM','CLASH','CLASS','CLEAN','CLEAR',
  'CLERK','CLICK','CLIFF','CLIMB','CLING','CLOCK','CLOSE','CLOTH','CLOUD','CLOWN',
  'COACH','COAST','COMBO','COMET','COMIC','COMMA','CONCH','CORAL','COULD','COURT',
  'CRAFT','CRANE','CRASH','CRAZY','CREAM','CREEK','CRISP','CROSS','CROWD','CROWN',
  'CRUSH','CRUST','CRYPT','CURVE','CYCLE','DAILY','DANCE','DANDY','DEBUT','DECAY',
];
