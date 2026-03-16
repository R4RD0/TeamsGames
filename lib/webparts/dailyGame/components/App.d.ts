import * as React from 'react';
import { IAppProps } from './IAppProps';
import { IDailyChallenge } from '../models/IDailyChallenge';
import { ILeaderboardEntry } from '../models/ILeaderboardEntry';
import { IUserStats } from '../models/IUserStats';
declare type Tab = 'game' | 'leaderboard' | 'mystats' | 'howtoplay';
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
    private challengeService;
    private leaderboardService;
    private submissionService;
    constructor(props: IAppProps);
    componentDidMount(): Promise<void>;
    private loadData;
    private onSubmit;
    private renderTab;
    render(): React.ReactElement;
}
export {};
//# sourceMappingURL=App.d.ts.map