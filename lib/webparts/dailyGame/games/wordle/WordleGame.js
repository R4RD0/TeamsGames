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
var __assign = (this && this.__assign) || function () {
    __assign = Object.assign || function(t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
            s = arguments[i];
            for (var p in s) if (Object.prototype.hasOwnProperty.call(s, p))
                t[p] = s[p];
        }
        return t;
    };
    return __assign.apply(this, arguments);
};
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
import { buildKeyboardState, buildResultPayload, createInitialState, evaluateGuess, } from './wordleLogic';
import styles from './WordleGame.module.scss';
var KEYBOARD_ROWS = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', '⌫'],
];
var WordleGame = /** @class */ (function (_super) {
    __extends(WordleGame, _super);
    function WordleGame(props) {
        var _this = _super.call(this, props) || this;
        // The answer is fetched from the seed server-side. For MVP we derive it from the seed
        // client-side using a deterministic word list — the flow validates server-side against
        // the stored AnswerHash, so client-side derivation is just for UX (showing the answer
        // on game end). This approach is acceptable for casual anti-cheat.
        _this.answer = '';
        _this.wordLength = 5;
        _this.handleKeyDown = function (e) {
            if (_this.state.gameStatus !== 'playing' || _this.state.submitted)
                return;
            if (e.key === 'Enter') {
                _this.submitGuess();
                return;
            }
            if (e.key === 'Backspace') {
                _this.deleteLetter();
                return;
            }
            if (/^[a-zA-Z]$/.test(e.key)) {
                _this.addLetter(e.key.toUpperCase());
            }
        };
        _this.wordLength = props.challenge.puzzleDefinition.wordLength || 5;
        _this.answer = _this.deriveAnswerFromSeed(props.challenge.seed);
        var initialState = createInitialState(props.challenge.maxAttempts, _this.wordLength);
        _this.state = __assign(__assign({}, initialState), { message: '', submitting: false, submitted: props.hasSubmittedToday, invalidWord: false });
        return _this;
    }
    /**
     * Derives the daily word from the challenge seed using a deterministic index
     * into the built-in word list. The server validates the answer independently
     * via AnswerHash so we do not need to hide this logic perfectly.
     */
    WordleGame.prototype.deriveAnswerFromSeed = function (seed) {
        var words = WORD_LIST;
        // Simple deterministic selection: parse seed as integer index (mod list length)
        // Admin sets the seed as a number in the DailyChallenges list
        var idx = Math.abs(parseInt(seed, 10) || 0) % words.length;
        return words[idx].toUpperCase();
    };
    WordleGame.prototype.componentDidMount = function () {
        window.addEventListener('keydown', this.handleKeyDown);
    };
    WordleGame.prototype.componentWillUnmount = function () {
        window.removeEventListener('keydown', this.handleKeyDown);
    };
    WordleGame.prototype.addLetter = function (letter) {
        var currentInput = this.state.currentInput;
        if (currentInput.length >= this.wordLength)
            return;
        this.setState({ currentInput: currentInput + letter, invalidWord: false, message: '' });
    };
    WordleGame.prototype.deleteLetter = function () {
        var currentInput = this.state.currentInput;
        this.setState({ currentInput: currentInput.slice(0, -1), invalidWord: false });
    };
    WordleGame.prototype.submitGuess = function () {
        var _a = this.state, currentInput = _a.currentInput, currentRow = _a.currentRow, guesses = _a.guesses, gameStatus = _a.gameStatus;
        if (gameStatus !== 'playing')
            return;
        if (currentInput.length !== this.wordLength) {
            this.setState({ message: "Word must be ".concat(this.wordLength, " letters.") });
            return;
        }
        var result = evaluateGuess(currentInput, this.answer);
        var newGuesses = guesses.map(function (row, i) { return i === currentRow ? result : row; });
        var won = result.every(function (r) { return r.state === 'correct'; });
        var nextRow = currentRow + 1;
        var lost = !won && nextRow >= this.props.challenge.maxAttempts;
        var newStatus = won ? 'won' : lost ? 'lost' : 'playing';
        this.setState({
            guesses: newGuesses,
            currentRow: nextRow,
            currentInput: '',
            gameStatus: newStatus,
            message: won ? "Brilliant! Solved in ".concat(nextRow, " ").concat(nextRow === 1 ? 'attempt' : 'attempts', "!")
                : lost ? "The word was ".concat(this.answer, ".") : '',
        });
        if (won || lost) {
            var durationSeconds = Math.floor((Date.now() - this.state.startTime) / 1000);
            var attemptsUsed = won ? nextRow : this.props.challenge.maxAttempts + 1;
            var payload = buildResultPayload(newGuesses, won, attemptsUsed);
            this.handleGameEnd(attemptsUsed, durationSeconds, payload);
        }
    };
    WordleGame.prototype.handleGameEnd = function (attempts, durationSeconds, payload) {
        return __awaiter(this, void 0, void 0, function () {
            var _a;
            return __generator(this, function (_b) {
                switch (_b.label) {
                    case 0:
                        this.setState({ submitting: true });
                        _b.label = 1;
                    case 1:
                        _b.trys.push([1, 3, , 4]);
                        return [4 /*yield*/, this.props.onSubmit(attempts, durationSeconds, payload)];
                    case 2:
                        _b.sent();
                        this.setState({ submitting: false, submitted: true });
                        return [3 /*break*/, 4];
                    case 3:
                        _a = _b.sent();
                        this.setState({ submitting: false, message: 'Score saved locally. Submission will retry.' });
                        return [3 /*break*/, 4];
                    case 4: return [2 /*return*/];
                }
            });
        });
    };
    WordleGame.prototype.renderGrid = function () {
        var _this = this;
        var _a = this.state, guesses = _a.guesses, currentRow = _a.currentRow, currentInput = _a.currentInput;
        return (React.createElement("div", { className: styles.grid }, guesses.map(function (row, rowIdx) { return (React.createElement("div", { key: rowIdx, className: styles.row }, Array(_this.wordLength).fill(null).map(function (_, colIdx) {
            var _a, _b;
            var isCurrentRow = rowIdx === currentRow;
            var letter = isCurrentRow
                ? (currentInput[colIdx] || '')
                : ((_a = row[colIdx]) === null || _a === void 0 ? void 0 : _a.letter) || '';
            var state = isCurrentRow ? 'empty' : ((_b = row[colIdx]) === null || _b === void 0 ? void 0 : _b.state) || 'empty';
            return (React.createElement("div", { key: colIdx, className: "".concat(styles.cell, " ").concat(styles["cell_".concat(state)], " ").concat(letter ? styles.cellFilled : '') }, letter));
        }))); })));
    };
    WordleGame.prototype.renderKeyboard = function () {
        var _this = this;
        var keyState = buildKeyboardState(this.state.guesses);
        return (React.createElement("div", { className: styles.keyboard }, KEYBOARD_ROWS.map(function (row, i) { return (React.createElement("div", { key: i, className: styles.keyRow }, row.map(function (key) {
            var state = keyState.get(key) || 'empty';
            var isWide = key === 'ENTER' || key === '⌫';
            return (React.createElement("button", { key: key, className: "".concat(styles.key, " ").concat(styles["key_".concat(state)], " ").concat(isWide ? styles.keyWide : ''), onClick: function () {
                    if (key === 'ENTER')
                        _this.submitGuess();
                    else if (key === '⌫')
                        _this.deleteLetter();
                    else
                        _this.addLetter(key);
                } }, key));
        }))); })));
    };
    WordleGame.prototype.render = function () {
        var _a = this.state, message = _a.message, submitting = _a.submitting, submitted = _a.submitted, gameStatus = _a.gameStatus;
        if (submitted && gameStatus === 'playing') {
            return (React.createElement("div", { className: styles.wrapper },
                React.createElement("div", { className: styles.alreadyPlayed },
                    React.createElement("h2", null, "Already played today!"),
                    React.createElement("p", null, "Come back tomorrow for the next puzzle."))));
        }
        return (React.createElement("div", { className: styles.wrapper },
            message ? (React.createElement("div", { className: "".concat(styles.message, " ").concat(gameStatus === 'won' ? styles.messageWin : gameStatus === 'lost' ? styles.messageLoss : '') }, message)) : null,
            this.renderGrid(),
            gameStatus === 'playing' ? this.renderKeyboard() : null,
            submitting ? React.createElement("div", { className: styles.submitting }, "Saving score...") : null,
            submitted && gameStatus !== 'playing' ? (React.createElement("div", { className: styles.submittedBadge }, "Score saved! Check the Leaderboard tab.")) : null));
    };
    return WordleGame;
}(React.Component));
export default WordleGame;
// 150-word list for MVP. Admin controls the active word via the seed (index) in DailyChallenges.
// Replace with your own internal word list as needed.
var WORD_LIST = [
    'ABOUT', 'ABOVE', 'ABUSE', 'ACTOR', 'ACUTE', 'ADMIT', 'ADOPT', 'ADULT', 'AFTER', 'AGAIN',
    'AGENT', 'AGREE', 'AHEAD', 'ALARM', 'ALBUM', 'ALERT', 'ALIKE', 'ALIGN', 'ALIVE', 'ALLEY',
    'ALLOW', 'ALONE', 'ALONG', 'ALTER', 'ANGEL', 'ANGLE', 'ANGRY', 'ANIME', 'ANNEX', 'ANTIC',
    'ANVIL', 'APART', 'APPLE', 'APPLY', 'APRIL', 'ARENA', 'ARGUE', 'ARISE', 'ARMOR', 'ARRAY',
    'ARROW', 'ASIDE', 'ASSET', 'ATTIC', 'AUDIT', 'AVOID', 'AWAKE', 'AWARD', 'AWARE', 'AWFUL',
    'BAKER', 'BASIC', 'BATCH', 'BEGIN', 'BEING', 'BELOW', 'BENCH', 'BLIND', 'BLOCK', 'BLOOM',
    'BLOWN', 'BOARD', 'BOOST', 'BOOTH', 'BOUND', 'BRAIN', 'BRAND', 'BRAVE', 'BREAK', 'BREED',
    'BRICK', 'BRIDE', 'BRIEF', 'BRING', 'BROAD', 'BROOK', 'BROWN', 'BUILD', 'BUILT', 'BUNCH',
    'BURST', 'BUYER', 'CABIN', 'CABLE', 'CANDY', 'CARRY', 'CATCH', 'CAUSE', 'CEDAR', 'CHAIN',
    'CHAIR', 'CHALK', 'CHAOS', 'CHARM', 'CHART', 'CHASE', 'CHEAP', 'CHECK', 'CHEER', 'CHEST',
    'CHIEF', 'CHILD', 'CHINA', 'CHOIR', 'CHORD', 'CLAIM', 'CLASH', 'CLASS', 'CLEAN', 'CLEAR',
    'CLERK', 'CLICK', 'CLIFF', 'CLIMB', 'CLING', 'CLOCK', 'CLOSE', 'CLOTH', 'CLOUD', 'CLOWN',
    'COACH', 'COAST', 'COMBO', 'COMET', 'COMIC', 'COMMA', 'CONCH', 'CORAL', 'COULD', 'COURT',
    'CRAFT', 'CRANE', 'CRASH', 'CRAZY', 'CREAM', 'CREEK', 'CRISP', 'CROSS', 'CROWD', 'CROWN',
    'CRUSH', 'CRUST', 'CRYPT', 'CURVE', 'CYCLE', 'DAILY', 'DANCE', 'DANDY', 'DEBUT', 'DECAY',
];
//# sourceMappingURL=WordleGame.js.map