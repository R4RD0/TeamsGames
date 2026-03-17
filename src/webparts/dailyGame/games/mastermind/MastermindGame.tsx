import * as React from 'react';
import { IDailyChallenge } from '../../models/IDailyChallenge';
import {
  PEG_COLORS, PEG_CSS, PEG_LABELS, PegColor,
  IMastermindGuess, IMastermindState,
  buildMastermindPayload, createInitialMastermindState,
  deriveSecretCode, evaluateMastermindGuess,
} from './mastermindLogic';
import styles from './MastermindGame.module.scss';

interface IMastermindGameProps {
  challenge: IDailyChallenge;
  hasSubmittedToday: boolean;
  onSubmit: (attempts: number, durationSeconds: number, resultPayload: object, won: boolean) => Promise<void>;
}

interface IState extends IMastermindState {
  submitting: boolean;
  submitted: boolean;
  message: string;
}

const CODE_LENGTH = 4;

export default class MastermindGame extends React.Component<IMastermindGameProps, IState> {
  private secret: PegColor[];
  private maxAttempts: number;

  constructor(props: IMastermindGameProps) {
    super(props);
    this.maxAttempts = props.challenge.maxAttempts || 8;
    this.secret = deriveSecretCode(props.challenge.seed, CODE_LENGTH);

    const saved = this.loadSaved();
    let message = '';
    if (saved?.gameStatus === 'won') message = `Cracked it in ${saved.guesses?.length} ${saved.guesses?.length === 1 ? 'guess' : 'guesses'}!`;
    else if (saved?.gameStatus === 'lost') message = `The code was: see above`;

    const base = createInitialMastermindState();
    this.state = {
      ...base,
      ...(saved || {}),
      submitting: false,
      submitted: props.hasSubmittedToday || (saved?.gameStatus !== 'playing' && saved !== null),
      message,
    };
  }

  private key(): string { return `teamsgames-${this.props.challenge.gameId}-${this.props.challenge.challengeDate}`; }
  private loadSaved(): Partial<IState> | null {
    try { const r = localStorage.getItem(this.key()); return r ? JSON.parse(r) : null; } catch { return null; }
  }
  private save(patch: Partial<IState>): void {
    try { localStorage.setItem(this.key(), JSON.stringify({ ...(this.loadSaved() || {}), ...patch })); } catch { /* */ }
  }

  private addPeg = (color: PegColor): void => {
    const { currentGuess, gameStatus } = this.state;
    if (gameStatus !== 'playing' || currentGuess.length >= CODE_LENGTH) return;
    this.setState({ currentGuess: [...currentGuess, color], message: '' });
  }

  private clearGuess = (): void => {
    this.setState({ currentGuess: [], message: '' });
  }

  private removeLast = (): void => {
    const { currentGuess } = this.state;
    if (currentGuess.length === 0) return;
    this.setState({ currentGuess: currentGuess.slice(0, -1) });
  }

  private submit = (): void => {
    const { currentGuess, guesses, gameStatus } = this.state;
    if (gameStatus !== 'playing' || currentGuess.length !== CODE_LENGTH) return;

    const feedback = evaluateMastermindGuess(currentGuess, this.secret);
    const newGuess: IMastermindGuess = { code: [...currentGuess], feedback };
    const newGuesses = [...guesses, newGuess];
    const won = feedback.blacks === CODE_LENGTH;
    const lost = !won && newGuesses.length >= this.maxAttempts;
    const newStatus = won ? 'won' : lost ? 'lost' : 'playing';
    const message = won
      ? `Cracked it in ${newGuesses.length} ${newGuesses.length === 1 ? 'guess' : 'guesses'}!`
      : lost ? `Game over! The code is shown above.` : '';

    this.save({ guesses: newGuesses, currentGuess: [], gameStatus: newStatus });
    this.setState({ guesses: newGuesses, currentGuess: [], gameStatus: newStatus, message });

    if (won || lost) {
      const dur = Math.floor((Date.now() - this.state.startTime) / 1000);
      const att = won ? newGuesses.length : this.maxAttempts + 1;
      const payload = buildMastermindPayload(newGuesses, won, att);
      this.handleEnd(att, dur, payload, won);
    }
  }

  private async handleEnd(attempts: number, dur: number, payload: object, won: boolean): Promise<void> {
    this.setState({ submitting: true });
    try {
      await this.props.onSubmit(attempts, dur, payload, won);
      this.setState({ submitting: false, submitted: true });
    } catch {
      this.setState({ submitting: false });
    }
  }

  private renderRow(row: IMastermindGuess, rowIdx: number): React.ReactElement {
    return (
      <div key={rowIdx} className={styles.row}>
        <div className={styles.pegsGroup}>
          {row.code.map((c, i) => (
            <div key={i} className={styles.peg} style={{ background: PEG_CSS[c] }} title={PEG_LABELS[c]} />
          ))}
        </div>
        <div className={styles.feedback}>
          {Array.from({ length: CODE_LENGTH }, (_, i) => {
            const cls = i < row.feedback.blacks ? styles.fbBlack : i < row.feedback.blacks + row.feedback.whites ? styles.fbWhite : styles.fbNone;
            return <div key={i} className={`${styles.fbPeg} ${cls}`} />;
          })}
        </div>
      </div>
    );
  }

  private renderCurrentRow(): React.ReactElement {
    return (
      <div className={styles.row}>
        <div className={styles.pegsGroup}>
          {Array.from({ length: CODE_LENGTH }, (_, i) => {
            const c = this.state.currentGuess[i];
            return c
              ? <div key={i} className={styles.peg} style={{ background: PEG_CSS[c] }} title={PEG_LABELS[c]} />
              : <div key={i} className={`${styles.peg} ${styles.pegEmpty}`} />;
          })}
        </div>
        <div className={styles.feedback} />
      </div>
    );
  }

  private renderEmpty(idx: number): React.ReactElement {
    return (
      <div key={idx} className={styles.row}>
        <div className={styles.pegsGroup}>
          {Array.from({ length: CODE_LENGTH }, (_, i) => <div key={i} className={`${styles.peg} ${styles.pegEmpty}`} />)}
        </div>
        <div className={styles.feedback} />
      </div>
    );
  }

  public render(): React.ReactElement {
    const { guesses, currentGuess, gameStatus, submitted, submitting, message } = this.state;
    const isFinished = gameStatus === 'won' || gameStatus === 'lost';

    if (submitted && gameStatus === 'playing') {
      return (
        <div className={styles.wrapper}>
          <div className={styles.alreadyPlayed}><h2>Already played today!</h2><p>Come back tomorrow for the next puzzle.</p></div>
        </div>
      );
    }

    return (
      <div className={styles.wrapper}>
        {isFinished && submitted ? (
          <div className={styles.admireBadge}>
            {gameStatus === 'won' ? '🎉 Well done!' : '😔 Better luck tomorrow!'} — Admire your puzzle below.
          </div>
        ) : null}

        {/* Reveal secret when game over */}
        {isFinished ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <span style={{ fontSize: 12, color: '#999' }}>Code: </span>
            <div className={styles.secret}>
              {this.secret.map((c, i) => <div key={i} className={styles.peg} style={{ background: PEG_CSS[c], width: 28, height: 28 }} title={PEG_LABELS[c]} />)}
            </div>
          </div>
        ) : null}

        {message ? (
          <div className={`${styles.message} ${gameStatus === 'won' ? styles.messageWin : gameStatus === 'lost' ? styles.messageLoss : styles.messagePlaying}`}>
            {message}
          </div>
        ) : null}

        <div className={styles.board}>
          {guesses.map((g, i) => this.renderRow(g, i))}
          {gameStatus === 'playing' ? this.renderCurrentRow() : null}
          {gameStatus === 'playing'
            ? Array.from({ length: this.maxAttempts - guesses.length - 1 }, (_, i) => this.renderEmpty(i + guesses.length + 1))
            : null}
        </div>

        {gameStatus === 'playing' ? (
          <>
            <div className={styles.palette}>
              {PEG_COLORS.map(c => (
                <div
                  key={c}
                  className={styles.palettePeg}
                  style={{ background: PEG_CSS[c] }}
                  title={PEG_LABELS[c]}
                  onClick={() => this.addPeg(c)}
                />
              ))}
            </div>
            <div className={styles.controls}>
              <button className={`${styles.btn} ${styles.btnSubmit}`} onClick={this.submit} disabled={currentGuess.length !== CODE_LENGTH}>Submit</button>
              <button className={`${styles.btn} ${styles.btnClear}`} onClick={this.removeLast}>⌫</button>
              <button className={`${styles.btn} ${styles.btnClear}`} onClick={this.clearGuess}>Clear</button>
            </div>
          </>
        ) : null}

        {submitting ? <div style={{ fontSize: 13, color: '#999' }}>Saving score...</div> : null}
        {submitted && isFinished ? <div className={styles.submittedBadge}>Score saved! Check the Leaderboard.</div> : null}
      </div>
    );
  }
}
