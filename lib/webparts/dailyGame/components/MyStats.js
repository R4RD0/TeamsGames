import * as React from 'react';
import styles from './MyStats.module.scss';
export default function MyStats(_a) {
    var stats = _a.stats, displayName = _a.displayName;
    if (!stats) {
        return (React.createElement("div", { className: styles.empty },
            React.createElement("p", null, "No stats yet \u2014 play today's game to get started!")));
    }
    return (React.createElement("div", { className: styles.wrapper },
        React.createElement("h2", { className: styles.heading }, "My Stats"),
        React.createElement("p", { className: styles.name }, displayName),
        React.createElement("div", { className: styles.statsGrid },
            React.createElement("div", { className: styles.statCard },
                React.createElement("div", { className: styles.statValue }, stats.currentStreak),
                React.createElement("div", { className: styles.statLabel }, "Current Streak")),
            React.createElement("div", { className: styles.statCard },
                React.createElement("div", { className: styles.statValue }, stats.bestStreak),
                React.createElement("div", { className: styles.statLabel }, "Best Streak"))),
        stats.currentStreak > 0 && (React.createElement("p", { className: styles.streakMsg },
            "\uD83D\uDD25 Keep it up \u2014 you've played ",
            stats.currentStreak,
            " day",
            stats.currentStreak !== 1 ? 's' : '',
            " in a row!"))));
}
//# sourceMappingURL=MyStats.js.map