import * as React from 'react';
import { IAppProps } from './IAppProps';
import { ChallengeService } from '../services/ChallengeService';
import { LeaderboardService } from '../services/LeaderboardService';
import { SubmissionService } from '../services/SubmissionService';
import { IDailyChallenge } from '../models/IDailyChallenge';
import { ILeaderboardEntry } from '../models/ILeaderboardEntry';
import WordleGame from '../games/wordle/WordleGame';
import MastermindGame from '../games/mastermind/MastermindGame';
import MazeGame from '../games/maze/MazeGame';
import LightsOutGame from '../games/lightsout/LightsOutGame';
import Leaderboard from './Leaderboard';
import { Confetti } from './Confetti';
import styles from './App.module.scss';

const GAMES = [
  { id: 'wordle',     name: 'Wordle',      icon: '🔤', desc: 'Guess the 5-letter word in 6 tries', how: 'Guess the hidden 5-letter word. Green = right letter, right spot. Yellow = right letter, wrong spot. Each guess must be a valid word.' },
  { id: 'mastermind', name: 'Mastermind',  icon: '🎯', desc: 'Crack the 4-color code', how: 'Guess the secret 4-color code in 8 tries. Black peg = right color, right position. White peg = right color, wrong position. Click colors to build your guess.' },
  { id: 'maze',       name: 'Maze',        icon: '🌀', desc: 'Navigate to the 🚪 exit', how: 'Use arrow keys (or ↑↓←→ buttons) to navigate the blue dot to the door 🚪 in the bottom-right corner. Fewer moves = better score.' },
  { id: 'lightsout',  name: 'Lights Out',  icon: '💡', desc: 'Turn all 25 lights off', how: 'Click any light to toggle it and its neighbours. Goal: turn ALL lights off. Fewer clicks = better score.' },
];

const GAME_COLORS: Record<string, string> = {
  wordle: 'linear-gradient(135deg,#1e4d2b,#2d6a3f)',
  mastermind: 'linear-gradient(135deg,#3d1f5e,#5a2d82)',
  maze: 'linear-gradient(135deg,#0f2d4a,#1a4a72)',
  lightsout: 'linear-gradient(135deg,#4a2800,#7a4200)',
};

interface IAppState {
  challenges: Record<string, IDailyChallenge | null>;
  submitted: Record<string, boolean>;
  leaderboards: Record<string, ILeaderboardEntry[]>;
  streaks: Record<string, number>;
  activeGame: string | null;
  lbGame: string;
  lbLoaded: Record<string, boolean>;
  loading: boolean;
  error: string | null;
  confetti: boolean;
  showHow: Record<string, boolean>;
}

export default class App extends React.Component<IAppProps, IAppState> {
  private challengeSvc: ChallengeService;
  private leaderboardSvc: LeaderboardService;
  private submissionSvc: SubmissionService;

  constructor(props: IAppProps) {
    super(props);
    this.challengeSvc = new ChallengeService(props.spHttpClient, props.siteUrl);
    this.leaderboardSvc = new LeaderboardService(props.spHttpClient, props.siteUrl);
    this.submissionSvc = new SubmissionService(props.spHttpClient, props.siteUrl);

    const emptyChallenges = GAMES.reduce((acc, g) => ({ ...acc, [g.id]: null }), {} as Record<string, null>);
    const emptyBool = GAMES.reduce((acc, g) => ({ ...acc, [g.id]: false }), {} as Record<string, boolean>);

    this.state = {
      challenges: emptyChallenges,
      submitted: emptyBool,
      leaderboards: {},
      streaks: {},
      activeGame: null,
      lbGame: 'wordle',
      lbLoaded: {},
      loading: true,
      error: null,
      confetti: false,
      showHow: {},
    };
  }

  public async componentDidMount(): Promise<void> {
    await this.loadAll();
  }

  private async loadAll(): Promise<void> {
    try {
      const allChallenges = await this.challengeSvc.getAllActiveChallenges();
      const challenges: Record<string, IDailyChallenge | null> = GAMES.reduce((acc, g) => ({
        ...acc, [g.id]: allChallenges.find(c => c.gameId === g.id) || null,
      }), {});

      // Check submission status for all games in parallel
      const submittedArr = await Promise.all(
        GAMES.map(g => this.submissionSvc.hasSubmittedToday(g.id, this.props.aadUserId).catch(() => false))
      );
      const submitted = GAMES.reduce((acc, g, i) => ({ ...acc, [g.id]: submittedArr[i] }), {} as Record<string, boolean>);

      // Load streaks for all games
      const streaks = await this.leaderboardSvc.getAllStreaks(GAMES.map(g => g.id), this.props.aadUserId);

      // Load leaderboard for default (wordle)
      const lbEntries = await this.leaderboardSvc.getTodayLeaderboard('wordle').catch(() => []);

      this.setState({
        challenges, submitted, streaks,
        leaderboards: { wordle: lbEntries },
        lbLoaded: { wordle: true },
        loading: false,
      });
    } catch (err) {
      this.setState({ error: 'Failed to load game data. Please refresh.', loading: false });
    }
  }

  private loadLeaderboard = async (gameId: string): Promise<void> => {
    if (this.state.lbLoaded[gameId]) return;
    const entries = await this.leaderboardSvc.getTodayLeaderboard(gameId).catch(() => []);
    this.setState(prev => ({
      leaderboards: { ...prev.leaderboards, [gameId]: entries },
      lbLoaded: { ...prev.lbLoaded, [gameId]: true },
    }));
  }

  private selectGame = (gameId: string): void => {
    this.setState(prev => ({
      activeGame: prev.activeGame === gameId ? null : gameId,
    }));
  }

  private selectLbTab = (gameId: string): void => {
    this.setState({ lbGame: gameId }, () => this.loadLeaderboard(gameId));
  }

  private makeOnSubmit = (gameId: string) => async (
    attempts: number, durationSeconds: number, resultPayload: object, won: boolean
  ): Promise<void> => {
    const challenge = this.state.challenges[gameId];
    if (!challenge) return;
    await this.submissionSvc.submitScore({
      userId: this.props.aadUserId,
      displayName: this.props.userDisplayName,
      gameId,
      challengeId: challenge.id,
      challengeDate: challenge.challengeDate,
      attempts,
      durationSeconds,
      resultPayload,
      clientVersion: '1.0.0',
    });
    this.setState(prev => ({
      submitted: { ...prev.submitted, [gameId]: true },
      confetti: won,
    }));
    if (won) {
      setTimeout(() => this.setState({ confetti: false }), 5000);
    }
    // Refresh leaderboard after a brief delay
    setTimeout(() => {
      this.leaderboardSvc.getTodayLeaderboard(gameId).catch(() => []).then(entries => {
        this.setState(prev => ({
          leaderboards: { ...prev.leaderboards, [gameId]: entries },
        }));
      });
    }, 4000);
  }

  private renderGame(gameId: string): React.ReactElement | null {
    const { challenges, submitted } = this.state;
    const challenge = challenges[gameId];
    if (!challenge) return <div style={{ padding: 20, color: '#888', textAlign: 'center' }}>No challenge available today for this game.</div>;

    const onSubmit = this.makeOnSubmit(gameId);
    const hasSubmitted = submitted[gameId];
    const commonProps = { challenge, hasSubmittedToday: hasSubmitted, onSubmit };

    switch (gameId) {
      case 'wordle':     return <WordleGame     {...commonProps} userDisplayName={this.props.userDisplayName} />;
      case 'mastermind': return <MastermindGame {...commonProps} />;
      case 'maze':       return <MazeGame       {...commonProps} />;
      case 'lightsout':  return <LightsOutGame  {...commonProps} />;
      default: return null;
    }
  }

  private today(): string {
    const d = new Date();
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  public render(): React.ReactElement {
    const { challenges, submitted, streaks, leaderboards, activeGame, lbGame, loading, error, confetti, showHow } = this.state;

    if (loading) return <div className={styles.app}><div className={styles.loading}>Loading Daily Games...</div></div>;
    if (error) return <div className={styles.app}><div className={styles.error}>{error}</div></div>;

    const completedToday = GAMES.filter(g => submitted[g.id]).length;
    const bestStreak = Math.max(0, ...Object.values(streaks));
    const activeGameDef = activeGame ? GAMES.find(g => g.id === activeGame) : null;

    return (
      <div className={styles.app}>
        <Confetti active={confetti} />

        {/* Header */}
        <header className={styles.header}>
          <h1 className={styles.title}>🎮 Daily Games</h1>
          <span className={styles.userInfo}>{this.props.userDisplayName} · {this.today()}</span>
        </header>

        {/* Stats bar */}
        <div className={styles.statsBar}>
          <div className={styles.statItem}><strong>{completedToday}</strong>/<strong>{GAMES.length}</strong> today ✅</div>
          {bestStreak > 0 ? <div className={styles.statItem}>🔥 Best streak: <strong>{bestStreak}</strong> days</div> : null}
          {GAMES.filter(g => streaks[g.id] > 0).map(g => (
            <div key={g.id} className={styles.statItem}>{g.icon} <strong>{streaks[g.id]}</strong>d</div>
          ))}
        </div>

        {/* Game cards */}
        <section className={styles.cardsSection}>
          <p className={styles.sectionLabel}>Today's Challenges</p>
          <div className={styles.cards}>
            {GAMES.map(game => {
              const done = submitted[game.id];
              const hasChallenge = !!challenges[game.id];
              const isActive = activeGame === game.id;
              const streak = streaks[game.id] || 0;
              const howOpen = showHow[game.id];

              return (
                <div key={game.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div
                    className={[
                      styles.card,
                      isActive ? styles.cardActive : '',
                      done ? styles.cardDone : '',
                      !hasChallenge ? styles.cardDisabled : '',
                    ].join(' ')}
                    style={{ background: GAME_COLORS[game.id] }}
                    onClick={() => hasChallenge && this.selectGame(game.id)}
                    title={hasChallenge ? (done ? 'Click to admire your result' : 'Click to play') : 'No challenge today'}
                  >
                    <span className={styles.cardStatus}>{done ? '✅' : hasChallenge ? '▶' : '—'}</span>
                    <span className={styles.cardIcon}>{game.icon}</span>
                    <span className={styles.cardName}>{game.name}</span>
                    <span className={styles.cardDesc}>{game.desc}</span>
                    {streak > 0 ? <span className={styles.cardStreak}>🔥 {streak} day streak</span> : null}
                  </div>
                  {/* How to play toggle */}
                  <div>
                    <button
                      className={styles.howToggle}
                      onClick={() => this.setState(prev => ({ showHow: { ...prev.showHow, [game.id]: !prev.showHow[game.id] } }))}
                    >
                      {howOpen ? '▾ hide rules' : '? how to play'}
                    </button>
                    {howOpen ? <div className={styles.howContent}>{game.how}</div> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active game area */}
        {activeGame && activeGameDef ? (
          <div className={styles.gameArea}>
            <div className={styles.gameAreaHeader}>
              <span className={styles.gameAreaTitle}>{activeGameDef.icon} {activeGameDef.name}</span>
              <button className={styles.closeBtn} onClick={() => this.setState({ activeGame: null })}>✕</button>
            </div>
            {this.renderGame(activeGame)}
          </div>
        ) : null}

        {/* Leaderboard */}
        <section className={styles.lbSection}>
          <p className={styles.sectionLabel}>🏆 Leaderboard</p>
          <div className={styles.lbTabs}>
            {GAMES.map(g => (
              <button
                key={g.id}
                className={`${styles.lbTab} ${lbGame === g.id ? styles.lbTabActive : ''}`}
                onClick={() => this.selectLbTab(g.id)}
              >
                {g.icon} {g.name}
              </button>
            ))}
          </div>
          <Leaderboard
            entries={leaderboards[lbGame] || []}
            currentUserId={this.props.aadUserId}
          />
        </section>
      </div>
    );
  }
}
