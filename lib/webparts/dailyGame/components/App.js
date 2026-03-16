var __extends = (this && this.__extends) || (function () {
    var extendStatics = function (d, b) {
        extendStatics = Object.setPrototypeOf ||
            ({ __proto__: [] } instanceof Array && function (d, b) { d.__proto__ = b; }) ||
            function (d, b) { for (var p in b) if (Object.prototype.hasOwnProperty.call(b, p)) d[p] = b[p]; };
        return extendStatics(d, b);
    };
    return function (d, b) {
        if (typeof b !== "function" && b !== null)
            throw new TypeError("Class extends value " + String(b) + " is not a constructor or null");
        extendStatics(d, b);
        function __() { this.constructor = d; }
        d.prototype = b === null ? Object.create(b) : (__.prototype = b.prototype, new __());
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g;
    return g = { next: verb(0), "throw": verb(1), "return": verb(2) }, typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (_) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
import * as React from 'react';
import { ChallengeService } from '../services/ChallengeService';
import { LeaderboardService } from '../services/LeaderboardService';
import { SubmissionService } from '../services/SubmissionService';
import WordleGame from '../games/wordle/WordleGame';
import Leaderboard from './Leaderboard';
import MyStats from './MyStats';
import HowToPlay from './HowToPlay';
import styles from './App.module.scss';
var App = /** @class */ (function (_super) {
    __extends(App, _super);
    function App(props) {
        var _this = _super.call(this, props) || this;
        _this.onSubmit = function (attempts, durationSeconds, resultPayload) { return __awaiter(_this, void 0, void 0, function () {
            var challenge;
            var _this = this;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        challenge = this.state.challenge;
                        if (!challenge)
                            return [2 /*return*/];
                        return [4 /*yield*/, this.submissionService.submitScore({
                                userId: this.props.aadUserId,
                                displayName: this.props.userDisplayName,
                                gameId: this.props.gameId,
                                challengeId: challenge.id,
                                challengeDate: challenge.challengeDate,
                                attempts: attempts,
                                durationSeconds: durationSeconds,
                                resultPayload: resultPayload,
                                clientVersion: '1.0.0',
                            })];
                    case 1:
                        _a.sent();
                        this.setState({ hasSubmittedToday: true });
                        // Refresh leaderboard after short delay
                        setTimeout(function () {
                            _this.leaderboardService.getTodayLeaderboard(_this.props.gameId).then(function (leaderboard) {
                                _this.setState({ leaderboard: leaderboard });
                            });
                        }, 3000);
                        return [2 /*return*/];
                }
            });
        }); };
        _this.challengeService = new ChallengeService(props.spHttpClient, props.siteUrl);
        _this.leaderboardService = new LeaderboardService(props.spHttpClient, props.siteUrl);
        _this.submissionService = new SubmissionService(props.spHttpClient, props.siteUrl);
        _this.state = {
            activeTab: 'game',
            challenge: null,
            leaderboard: [],
            userStats: null,
            hasSubmittedToday: false,
            loading: true,
            error: null,
        };
        return _this;
    }
    App.prototype.componentDidMount = function () {
        return __awaiter(this, void 0, void 0, function () {
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0: return [4 /*yield*/, this.loadData()];
                    case 1:
                        _a.sent();
                        return [2 /*return*/];
                }
            });
        });
    };
    App.prototype.loadData = function () {
        return __awaiter(this, void 0, void 0, function () {
            var _a, challenge, leaderboard, userStats, hasSubmitted, err_1;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        _b.trys.push([0, 2, , 3]);
                        return [4 /*yield*/, Promise.all([
                                this.challengeService.getTodayChallenge(this.props.gameId),
                                this.leaderboardService.getTodayLeaderboard(this.props.gameId),
                                this.leaderboardService.getUserStats(this.props.gameId, this.props.aadUserId),
                                this.submissionService.hasSubmittedToday(this.props.gameId, this.props.aadUserId),
                            ])];
                    case 1:
                        _a = _b.sent(), challenge = _a[0], leaderboard = _a[1], userStats = _a[2], hasSubmitted = _a[3];
                        this.setState({ challenge: challenge, leaderboard: leaderboard, userStats: userStats, hasSubmittedToday: hasSubmitted, loading: false });
                        return [3 /*break*/, 3];
                    case 2:
                        err_1 = _b.sent();
                        this.setState({ error: 'Failed to load game data. Please refresh.', loading: false });
                        return [3 /*break*/, 3];
                    case 3: return [2 /*return*/];
                }
            });
        });
    };
    App.prototype.renderTab = function () {
        var _a = this.state, activeTab = _a.activeTab, challenge = _a.challenge, leaderboard = _a.leaderboard, userStats = _a.userStats, hasSubmittedToday = _a.hasSubmittedToday, loading = _a.loading, error = _a.error;
        if (loading)
            return React.createElement("div", { className: styles.loading }, "Loading today's challenge...");
        if (error)
            return React.createElement("div", { className: styles.error }, error);
        switch (activeTab) {
            case 'game':
                return challenge ? (React.createElement(WordleGame, { challenge: challenge, hasSubmittedToday: hasSubmittedToday, userDisplayName: this.props.userDisplayName, onSubmit: this.onSubmit })) : React.createElement("div", { className: styles.error }, "No challenge available today.");
            case 'leaderboard':
                return React.createElement(Leaderboard, { entries: leaderboard, currentUserId: this.props.aadUserId });
            case 'mystats':
                return React.createElement(MyStats, { stats: userStats, displayName: this.props.userDisplayName });
            case 'howtoplay':
                return React.createElement(HowToPlay, null);
        }
    };
    App.prototype.render = function () {
        var _this = this;
        var activeTab = this.state.activeTab;
        var tabs = [
            { id: 'game', label: "Today's Game" },
            { id: 'leaderboard', label: 'Leaderboard' },
            { id: 'mystats', label: 'My Stats' },
            { id: 'howtoplay', label: 'How to Play' },
        ];
        return (React.createElement("div", { className: styles.app },
            React.createElement("header", { className: styles.header },
                React.createElement("h1", { className: styles.title }, "Daily Word"),
                React.createElement("nav", { className: styles.tabs }, tabs.map(function (tab) { return (React.createElement("button", { key: tab.id, className: "".concat(styles.tab, " ").concat(activeTab === tab.id ? styles.tabActive : ''), onClick: function () { return _this.setState({ activeTab: tab.id }); } }, tab.label)); }))),
            React.createElement("main", { className: styles.content }, this.renderTab())));
    };
    return App;
}(React.Component));
export default App;
//# sourceMappingURL=App.js.map