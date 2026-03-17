import * as React from 'react';
import { IDailyChallenge } from '../../models/IDailyChallenge';
import { IMazeCell, IPosition, canMove, generateMaze, move } from './mazeLogic';
import styles from './MazeGame.module.scss';

interface IMazeGameProps {
  challenge: IDailyChallenge;
  hasSubmittedToday: boolean;
  onSubmit: (attempts: number, durationSeconds: number, resultPayload: object, won: boolean) => Promise<void>;
}

interface IState {
  maze: IMazeCell[][];
  playerPos: IPosition;
  moves: number;
  gameStatus: 'playing' | 'won';
  startTime: number;
  submitting: boolean;
  submitted: boolean;
  message: string;
}

const ROWS = 9;
const COLS = 9;
const CELL = 32;

export default class MazeGame extends React.Component<IMazeGameProps, IState> {
  private maze: IMazeCell[][];

  constructor(props: IMazeGameProps) {
    super(props);
    this.maze = generateMaze(ROWS, COLS, props.challenge.seed);
    const saved = this.loadSaved();
    const isWon = saved?.gameStatus === 'won';
    this.state = {
      maze: this.maze,
      playerPos: (saved as any)?.playerPos || { row: 0, col: 0 },
      moves: (saved as any)?.moves || 0,
      gameStatus: (saved as any)?.gameStatus || 'playing',
      startTime: (saved as any)?.startTime || Date.now(),
      submitting: false,
      submitted: props.hasSubmittedToday || (isWon),
      message: isWon ? 'You escaped the maze!' : '',
    };
  }

  private key(): string { return `teamsgames-${this.props.challenge.gameId}-${this.props.challenge.challengeDate}`; }
  private loadSaved(): Partial<IState> | null {
    try { const r = localStorage.getItem(this.key()); return r ? JSON.parse(r) : null; } catch { return null; }
  }
  private save(patch: Partial<IState>): void {
    try { localStorage.setItem(this.key(), JSON.stringify({ ...(this.loadSaved() || {}), ...patch })); } catch { /* */ }
  }

  public componentDidMount(): void { window.addEventListener('keydown', this.onKey); }
  public componentWillUnmount(): void { window.removeEventListener('keydown', this.onKey); }

  private onKey = (e: KeyboardEvent): void => {
    if (this.state.gameStatus !== 'playing') return;
    const map: Record<string, 'up' | 'down' | 'left' | 'right'> = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
      w: 'up', s: 'down', a: 'left', d: 'right',
    };
    const dir = map[e.key];
    if (dir) { e.preventDefault(); this.tryMove(dir); }
  }

  private tryMove(dir: 'up' | 'down' | 'left' | 'right'): void {
    const { playerPos, moves, gameStatus } = this.state;
    if (gameStatus !== 'playing') return;
    if (!canMove(this.maze, playerPos, dir)) return;

    const next = move(playerPos, dir);
    const newMoves = moves + 1;
    const won = next.row === ROWS - 1 && next.col === COLS - 1;
    const newStatus = won ? 'won' : 'playing';

    this.save({ playerPos: next, moves: newMoves, gameStatus: newStatus });
    this.setState({ playerPos: next, moves: newMoves, gameStatus: newStatus, message: won ? 'You escaped the maze!' : '' });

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
    const { playerPos, moves, gameStatus, submitted, submitting, message } = this.state;
    const isWon = gameStatus === 'won';

    if (submitted && gameStatus === 'playing') {
      return (
        <div className={styles.wrapper}>
          <div className={styles.alreadyPlayed}><h2>Already played today!</h2><p>Come back tomorrow for the next maze.</p></div>
        </div>
      );
    }

    const wallColor = '#555';
    const emptyBorder = '2px solid transparent';
    const solidBorder = `2px solid ${wallColor}`;

    return (
      <div className={styles.wrapper}>
        {isWon && submitted ? (
          <div className={styles.admireBadge}>🎉 Escaped! — Admire your maze below.</div>
        ) : null}
        {message ? <div className={`${styles.message} ${styles.messageWin}`}>{message}</div> : null}

        <div className={styles.mazeContainer}>
          <div
            className={styles.grid}
            style={{ gridTemplateColumns: `repeat(${COLS}, ${CELL}px)`, gridTemplateRows: `repeat(${ROWS}, ${CELL}px)` }}
          >
            {this.maze.map((row, r) => row.map((cell, c) => {
              const isPlayer = playerPos.row === r && playerPos.col === c;
              const isExit = r === ROWS - 1 && c === COLS - 1;
              const inset = Math.floor(CELL * 0.15);
              const pSize = CELL - inset * 2;
              return (
                <div
                  key={`${r}-${c}`}
                  className={styles.cell}
                  style={{
                    width: CELL, height: CELL,
                    borderTop:    cell.top    ? solidBorder : emptyBorder,
                    borderRight:  cell.right  ? solidBorder : emptyBorder,
                    borderBottom: cell.bottom ? solidBorder : emptyBorder,
                    borderLeft:   cell.left   ? solidBorder : emptyBorder,
                    background: isExit ? 'rgba(83,141,78,0.25)' : 'transparent',
                  }}
                >
                  {isExit && !isPlayer ? <div className={styles.exit}>🚪</div> : null}
                  {isPlayer ? (
                    <div className={styles.player} style={{ top: inset, left: inset, width: pSize, height: pSize }} />
                  ) : null}
                </div>
              );
            }))}
          </div>
        </div>

        <div className={styles.stats}>Moves: {moves}</div>

        {gameStatus === 'playing' ? (
          <div className={styles.controls}>
            <button className={`${styles.dpad} ${styles.dUp}`}    onClick={() => this.tryMove('up')}>↑</button>
            <button className={`${styles.dpad} ${styles.dLeft}`}  onClick={() => this.tryMove('left')}>←</button>
            <button className={`${styles.dpad} ${styles.dDown}`}  onClick={() => this.tryMove('down')}>↓</button>
            <button className={`${styles.dpad} ${styles.dRight}`} onClick={() => this.tryMove('right')}>→</button>
          </div>
        ) : null}

        {submitting ? <div style={{ fontSize: 13, color: '#999' }}>Saving score...</div> : null}
        {submitted && isWon ? <div className={styles.submittedBadge}>Score saved! Check the Leaderboard.</div> : null}
      </div>
    );
  }
}
