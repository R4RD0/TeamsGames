import * as React from 'react';
import { IAppProps } from './IAppProps';
import { ChallengeService } from '../services/ChallengeService';
import { LeaderboardService } from '../services/LeaderboardService';
import { SubmissionService } from '../services/SubmissionService';
import { IDailyChallenge } from '../models/IDailyChallenge';
import { ILeaderboardEntry } from '../models/ILeaderboardEntry';
import { IUserStats } from '../models/IUserStats';
import WordleGame from '../games/wordle/WordleGame';
import Leaderboard from './Leaderboard';
import MyStats from './MyStats';
import HowToPlay from './HowToPlay';
import styles from './App.module.scss';

type Tab = 'game' | 'leaderboard' | 'mystats' | 'howtoplay';

interface IAppState {
  activeTab: Tab;
  challenge: IDailyChallenge | null;
  leaderboard: ILeaderboardEntry[];
  userStats: IUserStats | null;
  hasSubmittedToday: boolean;
  loading: boolean;
  error: string | null;
}

export default class App extends React.Component<IAppProps, IAppState> {
  private challengeService: ChallengeService;
  private leaderboardService: LeaderboardService;
  private submissionService: SubmissionService;

  constructor(props: IAppProps) {
    super(props);
    this.challengeService = new ChallengeService(props.spHttpClient, props.siteUrl);
    this.leaderboardService = new LeaderboardService(props.spHttpClient, props.siteUrl);
    this.submissionService = new SubmissionService(props.spHttpClient, props.siteUrl);
    this.state = {
      activeTab: 'game',
      challenge: null,
      leaderboard: [],
      userStats: null,
      hasSubmittedToday: false,
      loading: true,
      error: null,
    };
  }

  public async componentDidMount(): Promise<void> {
    await this.loadData();
  }

  private async loadData(): Promise<void> {
    try {
      const [challenge, leaderboard, userStats, hasSubmitted] = await Promise.all([
        this.challengeService.getTodayChallenge(this.props.gameId),
        this.leaderboardService.getTodayLeaderboard(this.props.gameId),
        this.leaderboardService.getUserStats(this.props.gameId, this.props.aadUserId),
        this.submissionService.hasSubmittedToday(this.props.gameId, this.props.aadUserId),
      ]);
      this.setState({ challenge, leaderboard, userStats, hasSubmittedToday: hasSubmitted, loading: false });
    } catch (err) {
      this.setState({ error: 'Failed to load game data. Please refresh.', loading: false });
    }
  }

  private onSubmit = async (attempts: number, durationSeconds: number, resultPayload: object): Promise<void> => {
    const { challenge } = this.state;
    if (!challenge) return;
    await this.submissionService.submitScore({
      userId: this.props.aadUserId,
      displayName: this.props.userDisplayName,
      gameId: this.props.gameId,
      challengeId: challenge.id,
      challengeDate: challenge.challengeDate,
      attempts,
      durationSeconds,
      resultPayload,
      clientVersion: '1.0.0',
    });
    this.setState({ hasSubmittedToday: true });
    // Refresh leaderboard after short delay
    setTimeout(() => {
      this.leaderboardService.getTodayLeaderboard(this.props.gameId).then(leaderboard => {
        this.setState({ leaderboard });
      });
    }, 3000);
  }

  private renderTab(): React.ReactElement {
    const { activeTab, challenge, leaderboard, userStats, hasSubmittedToday, loading, error } = this.state;

    if (loading) return <div className={styles.loading}>Loading today's challenge...</div>;
    if (error) return <div className={styles.error}>{error}</div>;

    switch (activeTab) {
      case 'game':
        return challenge ? (
          <WordleGame
            challenge={challenge}
            hasSubmittedToday={hasSubmittedToday}
            userDisplayName={this.props.userDisplayName}
            onSubmit={this.onSubmit}
          />
        ) : <div className={styles.error}>No challenge available today.</div>;
      case 'leaderboard':
        return <Leaderboard entries={leaderboard} currentUserId={this.props.aadUserId} />;
      case 'mystats':
        return <MyStats stats={userStats} displayName={this.props.userDisplayName} />;
      case 'howtoplay':
        return <HowToPlay />;
    }
  }

  public render(): React.ReactElement {
    const { activeTab } = this.state;
    const tabs: { id: Tab; label: string }[] = [
      { id: 'game', label: "Today's Game" },
      { id: 'leaderboard', label: 'Leaderboard' },
      { id: 'mystats', label: 'My Stats' },
      { id: 'howtoplay', label: 'How to Play' },
    ];

    return (
      <div className={styles.app}>
        <header className={styles.header}>
          <h1 className={styles.title}>Daily Word</h1>
          <nav className={styles.tabs}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ''}`}
                onClick={() => this.setState({ activeTab: tab.id })}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </header>
        <main className={styles.content}>
          {this.renderTab()}
        </main>
      </div>
    );
  }
}
