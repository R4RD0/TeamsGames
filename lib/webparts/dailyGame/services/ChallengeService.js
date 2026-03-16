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
var ChallengeService = /** @class */ (function () {
    function ChallengeService(spHttpClient, siteUrl) {
        this.spHttpClient = spHttpClient;
        this.siteUrl = siteUrl;
    }
    ChallengeService.prototype.getTodayChallenge = function (gameId) {
        return __awaiter(this, void 0, void 0, function () {
            var today, select, filter, url, response, data, items, item, puzzleDefinition;
            return __generator(this, function (_a) {
                switch (_a.label) {
                    case 0:
                        today = this.getLocalDateString();
                        select = 'Title,GameId,ChallengeDate,Seed,PuzzleDefinition,MaxAttempts,PublishStatus';
                        filter = "GameId eq '".concat(gameId, "' and PublishStatus eq 'Active' and ChallengeDate eq '").concat(today, "'");
                        url = "".concat(this.siteUrl, "/_api/web/lists/getbytitle('DailyChallenges')/items?$select=").concat(select, "&$filter=").concat(filter, "&$top=1");
                        return [4 /*yield*/, this.spHttpClient.get(url, SPHttpClient.configurations.v1)];
                    case 1:
                        response = _a.sent();
                        if (!response.ok)
                            throw new Error("ChallengeService: ".concat(response.status));
                        return [4 /*yield*/, response.json()];
                    case 2:
                        data = _a.sent();
                        items = data.value;
                        if (!items || items.length === 0)
                            return [2 /*return*/, null];
                        item = items[0];
                        puzzleDefinition = { wordLength: 5 };
                        try {
                            puzzleDefinition = JSON.parse(item.PuzzleDefinition || '{}');
                        }
                        catch (_b) { }
                        return [2 /*return*/, {
                                id: item.Title,
                                gameId: item.GameId,
                                challengeDate: today,
                                seed: item.Seed,
                                puzzleDefinition: puzzleDefinition,
                                maxAttempts: item.MaxAttempts || 6,
                                publishStatus: item.PublishStatus,
                            }];
                }
            });
        });
    };
    ChallengeService.prototype.getLocalDateString = function () {
        var d = new Date();
        return "".concat(d.getFullYear(), "-").concat(String(d.getMonth() + 1).padStart(2, '0'), "-").concat(String(d.getDate()).padStart(2, '0'));
    };
    return ChallengeService;
}());
export { ChallengeService };
//# sourceMappingURL=ChallengeService.js.map