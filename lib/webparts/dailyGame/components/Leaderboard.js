import * as React from 'react';
import styles from './Leaderboard.module.scss';
function formatDuration(seconds) {
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    return m > 0 ? "".concat(m, "m ").concat(s, "s") : "".concat(s, "s");
}
export default function Leaderboard(_a) {
    var entries = _a.entries, currentUserId = _a.currentUserId;
    if (entries.length === 0) {
        return (React.createElement("div", { className: styles.empty },
            React.createElement("p", null, "No scores yet today. Be the first to play!"),
            React.createElement("p", { className: styles.hint }, "The leaderboard refreshes at midnight.")));
    }
    return (React.createElement("div", { className: styles.wrapper },
        React.createElement("h2", { className: styles.heading }, "Today's Leaderboard"),
        React.createElement("table", { className: styles.table },
            React.createElement("thead", null,
                React.createElement("tr", null,
                    React.createElement("th", null, "#"),
                    React.createElement("th", null, "Name"),
                    React.createElement("th", null, "Attempts"),
                    React.createElement("th", null, "Time"),
                    React.createElement("th", null, "Streak"))),
            React.createElement("tbody", null, entries.map(function (entry) { return (React.createElement("tr", { key: entry.userId, className: entry.userId === currentUserId ? styles.currentUser : '' },
                React.createElement("td", { className: styles.rank }, entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : entry.rank),
                React.createElement("td", { className: styles.name },
                    entry.displayName,
                    entry.userId === currentUserId ? React.createElement("span", { className: styles.you }, " (you)") : null),
                React.createElement("td", null, entry.attempts > 6 ? 'X' : entry.attempts),
                React.createElement("td", null, formatDuration(entry.durationSeconds)),
                React.createElement("td", null, entry.currentStreak > 0 ? "\uD83D\uDD25 ".concat(entry.currentStreak) : '-'))); })))));
}
//# sourceMappingURL=Leaderboard.js.map