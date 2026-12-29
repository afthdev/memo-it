import type { GameId } from '../types/brain';
import { CircuitGatesGame } from './CircuitGatesGame';
import { ColorTapGame } from './ColorTapGame';
import { ContextFillGame } from './ContextFillGame';
import { DirectionDashGame } from './DirectionDashGame';
import { EstimateRushGame } from './EstimateRushGame';
import { FlankerArrowsGame } from './FlankerArrowsGame';
import { FlashReflexGame } from './FlashReflexGame';
import { FractionSprintGame } from './FractionSprintGame';
import { GoNoGoGame } from './GoNoGoGame';
import { IconVaultGame } from './IconVaultGame';
import { LetterLinkGame } from './LetterLinkGame';
import { MatrixLogicGame } from './MatrixLogicGame';
import { MemoryPairsGame } from './MemoryPairsGame';
import { MentalRotationGame } from './MentalRotationGame';
import { MissingOperatorGame } from './MissingOperatorGame';
import { NBackPulseGame } from './NBackPulseGame';
import { NumberBalanceGame } from './NumberBalanceGame';
import { NumberSpanGame } from './NumberSpanGame';
import { OddSignalGame } from './OddSignalGame';
import { OddWordGame } from './OddWordGame';
import { OrbitTrackGame } from './OrbitTrackGame';
import { PathRecallGame } from './PathRecallGame';
import { PatternMatrixGame } from './PatternMatrixGame';
import { PatternSequenceGame } from './PatternSequenceGame';
import { PercentPulseGame } from './PercentPulseGame';
import { RuleSwitchGame } from './RuleSwitchGame';
import { SchulteGridGame } from './SchulteGridGame';
import { SequenceEchoGame } from './SequenceEchoGame';
import { SortRushGame } from './SortRushGame';
import { SpeedArithmeticGame } from './SpeedArithmeticGame';
import { SpellingGuardGame } from './SpellingGuardGame';
import { StroopClashGame } from './StroopClashGame';
import { SyllogismCheckGame } from './SyllogismCheckGame';
import { SymbolDigitGame } from './SymbolDigitGame';
import { SymbolSprintGame } from './SymbolSprintGame';
import { SynonymClashGame } from './SynonymClashGame';
import { TargetSumGame } from './TargetSumGame';
import { TowerStackGame } from './TowerStackGame';
import { TwinCheckGame } from './TwinCheckGame';
import type { ActiveGameProps } from './types';
import { VisualSearchGame } from './VisualSearchGame';
import { WordAnalogyGame } from './WordAnalogyGame';
import { WordScrambleGame } from './WordScrambleGame';

interface GameRunnerProps extends ActiveGameProps {
  gameId: GameId;
}

export function GameRunner({ gameId, ...props }: GameRunnerProps) {
  switch (gameId) {
    // Memory
    case 'pattern-matrix':
      return <PatternMatrixGame {...props} />;
    case 'sequence-echo':
      return <SequenceEchoGame {...props} />;
    case 'number-span':
      return <NumberSpanGame {...props} />;
    case 'memory-pairs':
      return <MemoryPairsGame {...props} />;
    case 'n-back-pulse':
      return <NBackPulseGame {...props} />;
    case 'path-recall':
      return <PathRecallGame {...props} />;
    case 'icon-vault':
      return <IconVaultGame {...props} />;
    // Math
    case 'speed-arithmetic':
      return <SpeedArithmeticGame {...props} />;
    case 'number-balance':
      return <NumberBalanceGame {...props} />;
    case 'missing-operator':
      return <MissingOperatorGame {...props} />;
    case 'fraction-sprint':
      return <FractionSprintGame {...props} />;
    case 'target-sum':
      return <TargetSumGame {...props} />;
    case 'percent-pulse':
      return <PercentPulseGame {...props} />;
    case 'estimate-rush':
      return <EstimateRushGame {...props} />;
    // Focus
    case 'stroop-clash':
      return <StroopClashGame {...props} />;
    case 'odd-signal':
      return <OddSignalGame {...props} />;
    case 'flanker-arrows':
      return <FlankerArrowsGame {...props} />;
    case 'go-no-go':
      return <GoNoGoGame {...props} />;
    case 'visual-search':
      return <VisualSearchGame {...props} />;
    case 'orbit-track':
      return <OrbitTrackGame {...props} />;
    case 'schulte-grid':
      return <SchulteGridGame {...props} />;
    // Logic
    case 'pattern-sequence':
      return <PatternSequenceGame {...props} />;
    case 'rule-switch':
      return <RuleSwitchGame {...props} />;
    case 'matrix-logic':
      return <MatrixLogicGame {...props} />;
    case 'syllogism-check':
      return <SyllogismCheckGame {...props} />;
    case 'mental-rotation':
      return <MentalRotationGame {...props} />;
    case 'tower-stack':
      return <TowerStackGame {...props} />;
    case 'circuit-gates':
      return <CircuitGatesGame {...props} />;
    // Speed
    case 'flash-reflex':
      return <FlashReflexGame {...props} />;
    case 'symbol-sprint':
      return <SymbolSprintGame {...props} />;
    case 'symbol-digit':
      return <SymbolDigitGame {...props} />;
    case 'twin-check':
      return <TwinCheckGame {...props} />;
    case 'color-tap':
      return <ColorTapGame {...props} />;
    case 'direction-dash':
      return <DirectionDashGame {...props} />;
    case 'sort-rush':
      return <SortRushGame {...props} />;
    // Language
    case 'word-scramble':
      return <WordScrambleGame {...props} />;
    case 'synonym-clash':
      return <SynonymClashGame {...props} />;
    case 'word-analogy':
      return <WordAnalogyGame {...props} />;
    case 'odd-word':
      return <OddWordGame {...props} />;
    case 'spelling-guard':
      return <SpellingGuardGame {...props} />;
    case 'letter-link':
      return <LetterLinkGame {...props} />;
    case 'context-fill':
      return <ContextFillGame {...props} />;
  }
}
