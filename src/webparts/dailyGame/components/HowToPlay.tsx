import * as React from 'react';
import styles from './HowToPlay.module.scss';

export default function HowToPlay(): React.ReactElement {
  return (
    <div className={styles.wrapper}>
      <h2 className={styles.heading}>How to Play</h2>
      <p>Guess the <strong>5-letter word</strong> in <strong>6 attempts</strong>.</p>
      <p>After each guess, the colour of the tiles changes to show how close your guess was.</p>

      <div className={styles.examples}>
        <div className={styles.example}>
          <div className={styles.exampleTiles}>
            <div className={`${styles.tile} ${styles.tileCorrect}`}>W</div>
            <div className={styles.tile}>E</div>
            <div className={styles.tile}>A</div>
            <div className={styles.tile}>R</div>
            <div className={styles.tile}>Y</div>
          </div>
          <p><strong>W</strong> is in the correct spot.</p>
        </div>
        <div className={styles.example}>
          <div className={styles.exampleTiles}>
            <div className={styles.tile}>P</div>
            <div className={`${styles.tile} ${styles.tilePresent}`}>I</div>
            <div className={styles.tile}>L</div>
            <div className={styles.tile}>L</div>
            <div className={styles.tile}>S</div>
          </div>
          <p><strong>I</strong> is in the word but in the wrong spot.</p>
        </div>
        <div className={styles.example}>
          <div className={styles.exampleTiles}>
            <div className={styles.tile}>V</div>
            <div className={styles.tile}>A</div>
            <div className={styles.tile}>G</div>
            <div className={`${styles.tile} ${styles.tileAbsent}`}>U</div>
            <div className={styles.tile}>E</div>
          </div>
          <p><strong>U</strong> is not in the word.</p>
        </div>
      </div>

      <ul className={styles.rules}>
        <li>A new word is available every day.</li>
        <li>You can only submit one score per day.</li>
        <li>Your streak grows each day you play.</li>
        <li>The leaderboard resets daily at midnight.</li>
      </ul>
    </div>
  );
}
