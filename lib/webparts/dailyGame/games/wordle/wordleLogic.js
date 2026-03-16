/**
 * Evaluate a guess against the target word.
 * Uses standard Wordle rules: correct position first, then yellow for remaining.
 */
export function evaluateGuess(guess, target) {
    var result = Array(guess.length).fill(null).map(function (_, i) { return ({
        letter: guess[i],
        state: 'absent',
    }); });
    var targetLetters = target.split('');
    var guessLetters = guess.split('');
    // First pass: mark correct positions
    guessLetters.forEach(function (letter, i) {
        if (letter === targetLetters[i]) {
            result[i].state = 'correct';
            targetLetters[i] = '#'; // consumed
        }
    });
    // Second pass: mark present letters
    guessLetters.forEach(function (letter, i) {
        if (result[i].state === 'correct')
            return;
        var targetIdx = targetLetters.indexOf(letter);
        if (targetIdx !== -1) {
            result[i].state = 'present';
            targetLetters[targetIdx] = '#'; // consumed
        }
    });
    return result;
}
export function buildKeyboardState(guesses) {
    var keyState = new Map();
    var priority = { correct: 3, present: 2, absent: 1, empty: 0 };
    for (var _i = 0, guesses_1 = guesses; _i < guesses_1.length; _i++) {
        var guess = guesses_1[_i];
        for (var _a = 0, guess_1 = guess; _a < guess_1.length; _a++) {
            var _b = guess_1[_a], letter = _b.letter, state = _b.state;
            var current = keyState.get(letter);
            if (!current || priority[state] > priority[current]) {
                keyState.set(letter, state);
            }
        }
    }
    return keyState;
}
export function createInitialState(maxAttempts, wordLength) {
    return {
        guesses: Array(maxAttempts).fill(null).map(function () {
            return Array(wordLength).fill(null).map(function () { return ({ letter: '', state: 'empty' }); });
        }),
        currentRow: 0,
        currentInput: '',
        gameStatus: 'playing',
        startTime: Date.now(),
    };
}
/**
 * Build the share-friendly result payload (no answer revealed).
 * Encodes each row as a string of emoji-like codes.
 */
export function buildResultPayload(guesses, won, attempts) {
    var rows = guesses
        .filter(function (row) { return row.some(function (c) { return c.letter !== ''; }); })
        .map(function (row) { return row.map(function (c) { return c.state; }).join(','); });
    return { rows: rows, won: won, attempts: attempts };
}
//# sourceMappingURL=wordleLogic.js.map