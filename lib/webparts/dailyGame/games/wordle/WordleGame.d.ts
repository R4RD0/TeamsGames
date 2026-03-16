import * as React from 'react';
import { IDailyChallenge } from '../../models/IDailyChallenge';
import { IWordleState } from './wordleLogic';
interface IWordleGameProps {
    challenge: IDailyChallenge;
    hasSubmittedToday: boolean;
    userDisplayName: string;
    onSubmit: (attempts: number, durationSeconds: number, resultPayload: object) => Promise<void>;
}
interface IWordleGameState extends IWordleState {
    message: string;
    submitting: boolean;
    submitted: boolean;
    invalidWord: boolean;
}
export default class WordleGame extends React.Component<IWordleGameProps, IWordleGameState> {
    private answer;
    private wordLength;
    constructor(props: IWordleGameProps);
    /**
     * Derives the daily word from the challenge seed using a deterministic index
     * into the built-in word list. The server validates the answer independently
     * via AnswerHash so we do not need to hide this logic perfectly.
     */
    private deriveAnswerFromSeed;
    componentDidMount(): void;
    componentWillUnmount(): void;
    private handleKeyDown;
    private addLetter;
    private deleteLetter;
    private submitGuess;
    private handleGameEnd;
    private renderGrid;
    private renderKeyboard;
    render(): React.ReactElement;
}
export {};
//# sourceMappingURL=WordleGame.d.ts.map