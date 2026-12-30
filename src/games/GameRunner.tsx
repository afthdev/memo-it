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

// Extra Cognitive Games (32)
import { ChangeBlinkGame } from './extra/ChangeBlinkGame';
import { ClockMathGame } from './extra/ClockMathGame';
import { ColorGridMemoryGame } from './extra/ColorGridMemoryGame';
import { CountGlimpseGame } from './extra/CountGlimpseGame';
import { DualPositionGame } from './extra/DualPositionGame';
import { EquationBuilderGame } from './extra/EquationBuilderGame';
import { FaceNameMatchGame } from './extra/FaceNameMatchGame';
import { IdiomDecodeGame } from './extra/IdiomDecodeGame';
import { KeySprintGame } from './extra/KeySprintGame';
import { KnightsKnavesGame } from './extra/KnightsKnavesGame';
import { LetterDropGame } from './extra/LetterDropGame';
import { LightsFlipGame } from './extra/LightsFlipGame';
import { MiniSudokuGame } from './extra/MiniSudokuGame';
import { MissingTileGame } from './extra/MissingTileGame';
import { NumberCancelGame } from './extra/NumberCancelGame';
import { OrderCluesGame } from './extra/OrderCluesGame';
import { ParityDashGame } from './extra/ParityDashGame';
import { PrefixForgeGame } from './extra/PrefixForgeGame';
import { PrimeHunterGame } from './extra/PrimeHunterGame';
import { QuickCategoryGame } from './extra/QuickCategoryGame';
import { RatioScaleGame } from './extra/RatioScaleGame';
import { RhymeRushGame } from './extra/RhymeRushGame';
import { RomanNumeralsGame } from './extra/RomanNumeralsGame';
import { ScaleDeduceGame } from './extra/ScaleDeduceGame';
import { SetFinderGame } from './extra/SetFinderGame';
import { SizeClashGame } from './extra/SizeClashGame';
import { SplitWatchGame } from './extra/SplitWatchGame';
import { StopZoneGame } from './extra/StopZoneGame';
import { StoryOrderGame } from './extra/StoryOrderGame';
import { TrailSwitchGame } from './extra/TrailSwitchGame';
import { WordLadderGame } from './extra/WordLadderGame';
import { WordRecallGame } from './extra/WordRecallGame';

// Spatial & Visual Games (13)
import { AngleGaugeGame } from './spatial/AngleGaugeGame';
import { AreaJudgeGame } from './spatial/AreaJudgeGame';
import { ColorGradientGame } from './spatial/ColorGradientGame';
import { CubeFoldGame } from './spatial/CubeFoldGame';
import { EmbeddedShapeGame } from './spatial/EmbeddedShapeGame';
import { IsometricBlocksGame } from './spatial/IsometricBlocksGame';
import { MazeNavigatorGame } from './spatial/MazeNavigatorGame';
import { PaperPunchGame } from './spatial/PaperPunchGame';
import { PathCompassGame } from './spatial/PathCompassGame';
import { ShadowCastGame } from './spatial/ShadowCastGame';
import { ShapeSliceGame } from './spatial/ShapeSliceGame';
import { SymmetryMirrorGame } from './spatial/SymmetryMirrorGame';
import { TangramFitGame } from './spatial/TangramFitGame';

// Almanac Zen Puzzles (13)
import { AlmanacAtomsGame } from './almanac/AlmanacAtomsGame';
import { AlmanacBridgesGame } from './almanac/AlmanacBridgesGame';
import { AlmanacKamiGame } from './almanac/AlmanacKamiGame';
import { AlmanacKingsGame } from './almanac/AlmanacKingsGame';
import { AlmanacLitsGame } from './almanac/AlmanacLitsGame';
import { AlmanacMamboGame } from './almanac/AlmanacMamboGame';
import { AlmanacMosaicGame } from './almanac/AlmanacMosaicGame';
import { AlmanacPipesGame } from './almanac/AlmanacPipesGame';
import { AlmanacPlatesGame } from './almanac/AlmanacPlatesGame';
import { AlmanacSetsGame } from './almanac/AlmanacSetsGame';
import { AlmanacShikakuGame } from './almanac/AlmanacShikakuGame';
import { AlmanacSnapGame } from './almanac/AlmanacSnapGame';
import { AlmanacTowerGame } from './almanac/AlmanacTowerGame';

// Party Local Multiplayer Games (20 — Unscored, For Fun Only)
import { PartyAirHockeyGame } from './party/PartyAirHockeyGame';
import { PartyBluffDiceGame } from './party/PartyBluffDiceGame';
import { PartyColorSlapGame } from './party/PartyColorSlapGame';
import { PartyConnectFourGame } from './party/PartyConnectFourGame';
import { PartyDotsBoxesGame } from './party/PartyDotsBoxesGame';
import { PartyGuessAnimalGame } from './party/PartyGuessAnimalGame';
import { PartyGuessPersonGame } from './party/PartyGuessPersonGame';
import { PartyHotPotatoGame } from './party/PartyHotPotatoGame';
import { PartyImpostorGame } from './party/PartyImpostorGame';
import { PartyMathClashGame } from './party/PartyMathClashGame';
import { PartyMemoryDuelGame } from './party/PartyMemoryDuelGame';
import { PartyNimStonesGame } from './party/PartyNimStonesGame';
import { PartyPenaltyKicksGame } from './party/PartyPenaltyKicksGame';
import { PartyPingPongGame } from './party/PartyPingPongGame';
import { PartyReactionDuelGame } from './party/PartyReactionDuelGame';
import { PartySnakesGame } from './party/PartySnakesGame';
import { PartySpinnerWarGame } from './party/PartySpinnerWarGame';
import { PartySumoGame } from './party/PartySumoGame';
import { PartyTabooClueGame } from './party/PartyTabooClueGame';
import { PartyTugOfWarGame } from './party/PartyTugOfWarGame';
import { PartyUltimateTttGame } from './party/PartyUltimateTttGame';
import { PartyWavelengthGame } from './party/PartyWavelengthGame';

interface GameRunnerProps extends ActiveGameProps {
  gameId: GameId;
}

export function GameRunner({ gameId, ...props }: GameRunnerProps) {
  switch (gameId) {
    // Memory (13)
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
    case 'word-recall':
      return <WordRecallGame {...props} />;
    case 'color-grid-memory':
      return <ColorGridMemoryGame {...props} />;
    case 'story-order':
      return <StoryOrderGame {...props} />;
    case 'missing-tile':
      return <MissingTileGame {...props} />;
    case 'dual-position':
      return <DualPositionGame {...props} />;
    case 'face-name-match':
      return <FaceNameMatchGame {...props} />;

    // Math (12)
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
    case 'prime-hunter':
      return <PrimeHunterGame {...props} />;
    case 'equation-builder':
      return <EquationBuilderGame {...props} />;
    case 'roman-numerals':
      return <RomanNumeralsGame {...props} />;
    case 'ratio-scale':
      return <RatioScaleGame {...props} />;
    case 'clock-math':
      return <ClockMathGame {...props} />;

    // Focus (12)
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
    case 'change-blink':
      return <ChangeBlinkGame {...props} />;
    case 'count-glimpse':
      return <CountGlimpseGame {...props} />;
    case 'number-cancel':
      return <NumberCancelGame {...props} />;
    case 'split-watch':
      return <SplitWatchGame {...props} />;
    case 'trail-switch':
      return <TrailSwitchGame {...props} />;

    // Logic (13)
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
    case 'lights-flip':
      return <LightsFlipGame {...props} />;
    case 'scale-deduce':
      return <ScaleDeduceGame {...props} />;
    case 'knights-knaves':
      return <KnightsKnavesGame {...props} />;
    case 'mini-sudoku':
      return <MiniSudokuGame {...props} />;
    case 'order-clues':
      return <OrderCluesGame {...props} />;
    case 'set-finder':
      return <SetFinderGame {...props} />;

    // Speed (12)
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
    case 'parity-dash':
      return <ParityDashGame {...props} />;
    case 'stop-zone':
      return <StopZoneGame {...props} />;
    case 'quick-category':
      return <QuickCategoryGame {...props} />;
    case 'key-sprint':
      return <KeySprintGame {...props} />;
    case 'size-clash':
      return <SizeClashGame {...props} />;

    // Language (12)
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
    case 'prefix-forge':
      return <PrefixForgeGame {...props} />;
    case 'rhyme-rush':
      return <RhymeRushGame {...props} />;
    case 'idiom-decode':
      return <IdiomDecodeGame {...props} />;
    case 'letter-drop':
      return <LetterDropGame {...props} />;
    case 'word-ladder':
      return <WordLadderGame {...props} />;

    // Spatial & Visual (13)
    case 'cube-fold':
      return <CubeFoldGame {...props} />;
    case 'symmetry-mirror':
      return <SymmetryMirrorGame {...props} />;
    case 'tangram-fit':
      return <TangramFitGame {...props} />;
    case 'isometric-blocks':
      return <IsometricBlocksGame {...props} />;
    case 'paper-punch':
      return <PaperPunchGame {...props} />;
    case 'angle-gauge':
      return <AngleGaugeGame {...props} />;
    case 'maze-navigator':
      return <MazeNavigatorGame {...props} />;
    case 'shadow-cast':
      return <ShadowCastGame {...props} />;
    case 'shape-slice':
      return <ShapeSliceGame {...props} />;
    case 'color-gradient':
      return <ColorGradientGame {...props} />;
    case 'embedded-shape':
      return <EmbeddedShapeGame {...props} />;
    case 'path-compass':
      return <PathCompassGame {...props} />;
    case 'area-judge':
      return <AreaJudgeGame {...props} />;

    // Almanac Zen Puzzles (13)
    case 'almanac-kings':
      return <AlmanacKingsGame {...props} />;
    case 'almanac-mambo':
      return <AlmanacMamboGame {...props} />;
    case 'almanac-tower':
      return <AlmanacTowerGame {...props} />;
    case 'almanac-shikaku':
      return <AlmanacShikakuGame {...props} />;
    case 'almanac-lits':
      return <AlmanacLitsGame {...props} />;
    case 'almanac-mosaic':
      return <AlmanacMosaicGame {...props} />;
    case 'almanac-pipes':
      return <AlmanacPipesGame {...props} />;
    case 'almanac-sets':
      return <AlmanacSetsGame {...props} />;
    case 'almanac-kami':
      return <AlmanacKamiGame {...props} />;
    case 'almanac-plates':
      return <AlmanacPlatesGame {...props} />;
    case 'almanac-bridges':
      return <AlmanacBridgesGame {...props} />;
    case 'almanac-atoms':
      return <AlmanacAtomsGame {...props} />;
    case 'almanac-snap':
      return <AlmanacSnapGame {...props} />;

    // Party — Local Multiplayer, Unscored (20)
    case 'party-reaction-duel':
      return <PartyReactionDuelGame {...props} />;
    case 'party-tug-of-war':
      return <PartyTugOfWarGame {...props} />;
    case 'party-hot-potato':
      return <PartyHotPotatoGame {...props} />;
    case 'party-impostor':
      return <PartyImpostorGame {...props} />;
    case 'party-wavelength':
      return <PartyWavelengthGame {...props} />;
    case 'party-dots-boxes':
      return <PartyDotsBoxesGame {...props} />;
    case 'party-connect-four':
      return <PartyConnectFourGame {...props} />;
    case 'party-memory-duel':
      return <PartyMemoryDuelGame {...props} />;
    case 'party-math-clash':
      return <PartyMathClashGame {...props} />;
    case 'party-taboo-clue':
      return <PartyTabooClueGame {...props} />;
    case 'party-color-slap':
      return <PartyColorSlapGame {...props} />;
    case 'party-nim-stones':
      return <PartyNimStonesGame {...props} />;
    case 'party-bluff-dice':
      return <PartyBluffDiceGame {...props} />;
    case 'party-air-hockey':
      return <PartyAirHockeyGame {...props} />;
    case 'party-ping-pong':
      return <PartyPingPongGame {...props} />;
    case 'party-spinner-war':
      return <PartySpinnerWarGame {...props} />;
    case 'party-sumo':
      return <PartySumoGame {...props} />;
    case 'party-penalty-kicks':
      return <PartyPenaltyKicksGame {...props} />;
    case 'party-snakes':
      return <PartySnakesGame {...props} />;
    case 'party-ultimate-ttt':
      return <PartyUltimateTttGame {...props} />;
    case 'party-guess-person':
      return <PartyGuessPersonGame {...props} />;
    case 'party-guess-animal':
      return <PartyGuessAnimalGame {...props} />;
  }
}
