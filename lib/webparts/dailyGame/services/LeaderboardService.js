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
import { SPHttpClient } from '@microsoft/sp-http';
var LeaderboardService = /** @class */ (function () {
    function LeaderboardService(spHttpClient, siteUrl) {
        this.spHttpClient = spHttpClient;
        this.siteUrl = siteUrl;
    }
    LeaderboardService.prototype.getTodayLeaderboard = function (gameId) {
        return __awaiter(this, void 0, void 0, function () {
            var today, select, filter, orderby, url, response, data;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        today = this.getLocalDateString();
                        select = 'UserId,DisplayName,Department,Rank,Score,Attempts,DurationSeconds,CurrentStreak,ChallengeDate';
                        filter = "GameId eq '".concat(gameId, "' and ChallengeDate eq '").concat(today, "'");
                        orderby = 'Rank asc';
                        url = "".concat(this.siteUrl, "/_api/web/lists/getbytitle('LeaderboardSnapshots')/items?$select=").concat(select, "&$filter=").concat(filter, "&$orderby=").concat(orderby, "&$top=100");
                        return [4 /*yield*/, this.spHttpClient.get(url, SPHttpClient.configurations.v1)];
                    case 1:
                        response = _a.sent();
                        if (!response.ok)
                            return [2 /*return*/, []];
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        return [2 /*return*/, (data.value || []).map(function (item) { return ({
                                userId: item.UserId,
                                displayName: item.DisplayName,
                                department: item.Department,
                                rank: item.Rank,
                                score: item.Score,
                                attempts: item.Attempts,
                                durationSeconds: item.DurationSeconds,
                                currentStreak: item.CurrentStreak,
                                challengeDate: today,
                            }); })];
                }
            });
        });
    };
    LeaderboardService.prototype.getUserStats = function (gameId, userId) {
        return __awaiter(this, void 0, void 0, function () {
            var filter, url, response, data, items, item;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        filter = "UserId eq '".concat(userId, "' and GameId eq '").concat(gameId, "'");
                        url = "".concat(this.siteUrl, "/_api/web/lists/getbytitle('Streaks')/items?$filter=").concat(filter, "&$top=1");
                        return [4 /*yield*/, this.spHttpClient.get(url, SPHttpClient.configurations.v1)];
                    case 1:
                        response = _a.sent();
                        if (!response.ok)
                            return [2 /*return*/, null];
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        items = data.value;
                        if (!items || items.length === 0)
                            return [2 /*return*/, null];
                        item = items[0];
                        return [2 /*return*/, {
                                userId: item.UserId,
                                displayName: item.DisplayName,
                                currentStreak: item.CurrentStreak || 0,
                                bestStreak: item.BestStreak || 0,
                                lastCompletedDate: item.LastCompletedDate,
                                totalPlayed: 0,
                                bestRank: 0,
                                averageAttempts: 0,
                            }];
                }
            });
        });
    };
    LeaderboardService.prototype.getLocalDateString = function () {
        var d = new Date();
        return "".concat(d.getFullYear(), "-").concat(String(d.getMonth() + 1).padStart(2, '0'), "-").concat(String(d.getDate()).padStart(2, '0'));
    };
    return LeaderboardService;
}());
export { LeaderboardService };
//# sourceMappingURL=LeaderboardService.js.map