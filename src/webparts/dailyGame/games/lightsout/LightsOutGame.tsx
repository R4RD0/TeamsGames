import * as React from 'react';
import { IDailyChallenge } from '../../models/IDailyChallenge';
import { LightsGrid, applyToggle, generateLightsOut, isAllOff } from './lightsOutLogic';
import styles from './LightsOutGame.module.scss';

interface ILightsOutGameProps {
  challenge: IDailyChallenge;
  hasSubmittedToday: boolean;
  onSubmit: (attempts: number, durationSeconds: number, resultPayload: object, won: boolean) => Promise<void>;
}

interface IState {
  grid: LightsGrid;
  moves: number;
  gameStatus: 'playing' | 'won';
  startTime: number;
  submitting: boolean;
  submitted: boolean;
  message: string;
}

const SIZE = 5;

export default class LightsOutGame extends React.Component<ILightsOutGameProps, IState> {
  constructor(props: ILightsOutGameProps) {
    super(props);
    const saved = this.loadSaved();
    const isWon = (saved as any)?.gameStatus === 'won';
    this.state = {
      grid: (saved as any)?.grid || generateLightsOut(SIZE, props.challenge.seed),
      moves: (saved as any)?.moves || 0,
      gameStatus: (saved as any)?.gameStatus || 'playing',
      startTime: (saved as any)?.startTime || Date.now(),
      submitting: false,
      submitted: props.hasSubmittedToday || isWon,
      message: isWon ? 'All lights out! Amazing!' : '',
    };
  }

  private key(): string { return `teamsgames-${this.props.challenge.gameId}-${this.props.challenge.challengeDate}`; }
  private loadSaved(): Partial<IState> | null {
    try { const r = localStorage.getItem(this.key()); return r ? JSON.parse(r) : null; } catch { return null; }
  }
  private save(patch: Partial<IState>): void {
    try { localStorage.setItem(this.key(), JSON.stringify({ ...(this.loadSaved() || {}), ...patch })); } catch { /* */ }
  }

  private toggle = (row: number, col: number): void => {
    const { grid, moves, gameStatus } = this.state;
    if (gameStatus !== 'playing') return;
    const newGrid = applyToggle(grid, row, col);
    const newMoves = moves + 1;
    const won = isAllOff(newGrid);
    const newStatus = won ? 'won' : 'playing';

    this.save({ grid: newGrid, moves: newMoves, gameStatus: newStatus });
    this.setState({ grid: newGrid, moves: newMoves, gameStatus: newStatus, message: won ? 'All lights out! Amazing!' : '' });

    if (won) {
      const dur = Math.floor((Date.now() - this.state.startTime) / 1000);
      const payload = { moves: newMoves, won: true, attempts: newMoves };
      this.handleEnd(newMoves, dur, payload);
    }
  }

  private async handleEnd(moves: number, dur: number, payload: object): Promise<void> {
    this.setState({ submitting: true });
    try {
      await this.props.onSubmit(moves, dur, payload, true);
      this.setState({ submitting: false, submitted: true });
    } catch {
      this.setState({ submitting: false });
    }
  }

  public render(): React.ReactElement {
    const { grid, moves, gameStatus, submitted, submitting, message } = this.state;
    const isWon = gameStatus === 'won';

    if (submitted && gameStatus === 'playing') {
      return (
        <div className={styles.wrapper}>
          <div className={styles.alreadyPlayed}><h2>Already played today!</h2><p>Come back tomorrow for the next puzzle.</p></div>
        </div>
      );
    }

    return (
      <div className={styles.wrapper}>
        {isWon && submitted ? <div className={styles.admireBadge}>💡 All out! — Admire your grid below.</div> : null}
        {message ? <div className={styles.message}>{message}</div> : null}

        <div className={styles.grid}>
          {grid.map((row, r) => (
            <div key={r} className={styles.row}>
              {row.map((on, c) => (
                <button
                  key={c}
                  className={`${styles.cell} ${on ? styles.cellOn : styles.cellOff}`}
                  onClick={() => this.toggle(r, c)}
                  disabled={gameStatus !== 'playing'}
                />
              ))}
            </div>
          ))}
        </div>

        <div className={styles.stats}>Moves: {moves}</div>
        {submitting ? <div style={{ fontSize: 13, color: '#999' }}>Saving score...</div> : null}
        {submitted && isWon ? <div className={styles.submittedBadge}>Score saved! Check the Leaderboard.</div> : null}
      </div>
    );
  }
}
