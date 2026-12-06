import type { GameId } from '../types/brain';
import { FlashReflexGame } from './FlashReflexGame';
import { NumberBalanceGame } from './NumberBalanceGame';
import { OddSignalGame } from './OddSignalGame';
import { PatternMatrixGame } from './PatternMatrixGame';
import { PatternSequenceGame } from './PatternSequenceGame';
import { RuleSwitchGame } from './RuleSwitchGame';
import { SequenceEchoGame } from './SequenceEchoGame';
import { SpeedArithmeticGame } from './SpeedArithmeticGame';
import { StroopClashGame } from './StroopClashGame';
import { SymbolSprintGame } from './SymbolSprintGame';
import { SynonymClashGame } from './SynonymClashGame';
import type { ActiveGameProps } from './types';
import { WordScrambleGame } from './WordScrambleGame';

interface GameRunnerProps extends ActiveGameProps {
  gameId: GameId;
}

export function GameRunner({ gameId, ...props }: GameRunnerProps) {
  switch (gameId) {
    case 'pattern-matrix':
      return <PatternMatrixGame {...props} />;
    case 'sequence-echo':
      return <SequenceEchoGame {...props} />;
    case 'speed-arithmetic':
      return <SpeedArithmeticGame {...props} />;
    case 'number-balance':
      return <NumberBalanceGame {...props} />;
    case 'stroop-clash':
      return <StroopClashGame {...props} />;
    case 'odd-signal':
      return <OddSignalGame {...props} />;
    case 'pattern-sequence':
      return <PatternSequenceGame {...props} />;
    case 'rule-switch':
      return <RuleSwitchGame {...props} />;
    case 'flash-reflex':
      return <FlashReflexGame {...props} />;
    case 'symbol-sprint':
      return <SymbolSprintGame {...props} />;
    case 'word-scramble':
      return <WordScrambleGame {...props} />;
    case 'synonym-clash':
      return <SynonymClashGame {...props} />;
  }
}
