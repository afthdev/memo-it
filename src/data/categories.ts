import type { CategoryId, CategoryMeta, GameId, GameMeta } from '../types/brain';

export const CATEGORY_IDS: CategoryId[] = [
  'memory',
  'math',
  'focus',
  'logic',
  'speed',
  'language',
];

export const CATEGORIES: Record<CategoryId, CategoryMeta> = {
  memory: {
    id: 'memory',
    name: 'Memory',
    shortName: 'MEM',
    description: 'Spatial recall, working memory, and sequence retention.',
    skillLabel: 'Working Memory',
    color: '#6366F1',
    colorLight: '#818CF8',
    gradient: 'linear-gradient(135deg, #6366F1 0%, #4F46E5 100%)',
  },
  math: {
    id: 'math',
    name: 'Math',
    shortName: 'MTH',
    description: 'Mental arithmetic speed, estimation, and quantitative comparison.',
    skillLabel: 'Numerical Agility',
    color: '#F59E0B',
    colorLight: '#FBBF24',
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
  },
  focus: {
    id: 'focus',
    name: 'Focus',
    shortName: 'FOC',
    description: 'Selective attention, distraction resistance, and visual scanning.',
    skillLabel: 'Selective Attention',
    color: '#10B981',
    colorLight: '#34D399',
    gradient: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
  },
  logic: {
    id: 'logic',
    name: 'Logic',
    shortName: 'LOG',
    description: 'Deductive reasoning, pattern discovery, and adaptive rule switching.',
    skillLabel: 'Problem Solving',
    color: '#0EA5E9',
    colorLight: '#38BDF8',
    gradient: 'linear-gradient(135deg, #0EA5E9 0%, #0284C7 100%)',
  },
  speed: {
    id: 'speed',
    name: 'Speed',
    shortName: 'SPD',
    description: 'Millisecond reaction time and rapid perceptual matching.',
    skillLabel: 'Processing Speed',
    color: '#F43F5E',
    colorLight: '#FB7185',
    gradient: 'linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)',
  },
  language: {
    id: 'language',
    name: 'Language',
    shortName: 'LNG',
    description: 'Verbal fluency, anagram decoding, and semantic precision.',
    skillLabel: 'Verbal Fluency',
    color: '#A855F7',
    colorLight: '#C084FC',
    gradient: 'linear-gradient(135deg, #A855F7 0%, #9333EA 100%)',
  },
};

export const GAMES: GameMeta[] = [
  {
    id: 'pattern-matrix',
    category: 'memory',
    title: 'Pattern Matrix',
    tagline: 'Memorize glowing tile layouts before they vanish.',
    instructions: [
      'Watch the highlighted tiles on the grid for a brief moment.',
      'Tap every tile that lit up once they fade away.',
      'Each cleared round expands the pattern — 3 lives total.',
    ],
    estimatedSec: 55,
    scoringHint: 'Higher levels & flawless rounds multiply your score.',
  },
  {
    id: 'sequence-echo',
    category: 'memory',
    title: 'Sequence Echo',
    tagline: 'Repeat escalating color-tone sequences from memory.',
    instructions: [
      'Observe the order in which the 4 resonance pads light up.',
      'Tap the pads back in the exact same order.',
      'Each round adds one more step and increases playback tempo.',
    ],
    estimatedSec: 50,
    scoringHint: 'Longer chains earn exponentially higher brain points.',
  },
  {
    id: 'speed-arithmetic',
    category: 'math',
    title: 'Speed Arithmetic',
    tagline: 'Rapid-fire mental calculations under a 45s clock.',
    instructions: [
      'Solve each equation as quickly and accurately as possible.',
      'Choose the right answer from the 4 choices below.',
      'Consecutive right answers build streaks and raise difficulty.',
    ],
    estimatedSec: 45,
    scoringHint: 'Combo streaks boost points and unlock harder equations.',
  },
  {
    id: 'number-balance',
    category: 'math',
    title: 'Number Balance',
    tagline: 'Judge which side holds the greater value in a split second.',
    instructions: [
      'Compare the left expression against the right expression.',
      'Tap Left (>), Equal (=), or Right (<) as fast as you can.',
      'You have 45 seconds — accuracy keeps your multiplier alive.',
    ],
    estimatedSec: 45,
    scoringHint: 'Fast, error-free streaks push you past 800+ points.',
  },
  {
    id: 'stroop-clash',
    category: 'focus',
    title: 'Stroop Clash',
    tagline: 'Override reading instinct and match the true ink color.',
    instructions: [
      'A color word appears in a conflicting ink color.',
      'Follow the active rule banner: match either INK COLOR or WORD.',
      'Stay sharp — the rule can flip mid-session!',
    ],
    estimatedSec: 45,
    scoringHint: 'High accuracy through rule flips earns top Focus points.',
  },
  {
    id: 'odd-signal',
    category: 'focus',
    title: 'Odd Signal',
    tagline: 'Spot the single outlier hidden in a crowded grid.',
    instructions: [
      'Scan the grid and tap the one tile that differs in shade, shape, or angle.',
      'Grids grow denser and differences become subtler as you climb.',
      'Finish as many boards as possible in 45 seconds.',
    ],
    estimatedSec: 45,
    scoringHint: 'Quick detections without mis-taps maximize your Focus rating.',
  },
  {
    id: 'pattern-sequence',
    category: 'logic',
    title: 'Pattern Sequence',
    tagline: 'Crack the hidden rule and predict the next number.',
    instructions: [
      'Inspect the number sequence to spot the mathematical rule.',
      'Select the missing value that completes the progression.',
      'Clear 10 escalating puzzles — speed and accuracy both count.',
    ],
    estimatedSec: 60,
    scoringHint: 'Solving complex multi-step rules quickly gives maximum Logic score.',
  },
  {
    id: 'rule-switch',
    category: 'logic',
    title: 'Rule Switch',
    tagline: 'Adapt instantly when the card classification rule mutates.',
    instructions: [
      'Each card shows a shape, color, and number.',
      'Decide YES or NO based on the active rule shown at the top.',
      'Watch closely — the rule rotates every few cards!',
    ],
    estimatedSec: 45,
    scoringHint: 'Smooth transitions after rule switches unlock high multipliers.',
  },
  {
    id: 'flash-reflex',
    category: 'speed',
    title: 'Flash Reflex',
    tagline: 'Strike the instant the beacon turns green — resist decoys.',
    instructions: [
      'Wait for the central arena to flash GREEN, then tap immediately.',
      'Do NOT tap on amber or red decoy flashes — early taps penalize you.',
      'Complete 8 trials for your average reaction speed.',
    ],
    estimatedSec: 35,
    scoringHint: 'Sub-260ms average with zero false starts scores near 1000.',
  },
  {
    id: 'symbol-sprint',
    category: 'speed',
    title: 'Symbol Sprint',
    tagline: 'Compare incoming cards against the previous symbol at top speed.',
    instructions: [
      'Look at the first card, then compare each new card to the one right before it.',
      'Tap MATCH if it is identical, or DIFFERENT if it changed.',
      'You have 40 seconds — build rapid rhythm without slipping.',
    ],
    estimatedSec: 40,
    scoringHint: 'High throughput + 90%+ accuracy drives peak Speed ratings.',
  },
  {
    id: 'word-scramble',
    category: 'language',
    title: 'Word Scramble',
    tagline: 'Unscramble shuffled letter tiles before time runs out.',
    instructions: [
      'Tap letter tiles in order to form the hidden English word.',
      'Use the category clue if you need a nudge, or tap a placed letter to undo.',
      'Solve as many words as you can in 60 seconds.',
    ],
    estimatedSec: 60,
    scoringHint: 'Longer words and consecutive solves boost Language score.',
  },
  {
    id: 'synonym-clash',
    category: 'language',
    title: 'Synonym Clash',
    tagline: 'Classify rapid word pairs as Synonyms or Antonyms.',
    instructions: [
      'Two words appear on screen with a quick timer.',
      'Tap SYNONYM if they mean roughly the same, or ANTONYM if opposite.',
      'Stay accurate for 45 seconds to reach high vocabulary tiers.',
    ],
    estimatedSec: 45,
    scoringHint: 'Long streaks across advanced vocabulary push top scores.',
  },
];

export const GAMES_BY_ID: Record<GameId, GameMeta> = GAMES.reduce(
  (acc, game) => {
    acc[game.id] = game;
    return acc;
  },
  {} as Record<GameId, GameMeta>,
);

export const GAMES_BY_CATEGORY: Record<CategoryId, GameMeta[]> = CATEGORY_IDS.reduce(
  (acc, cat) => {
    acc[cat] = GAMES.filter((g) => g.category === cat);
    return acc;
  },
  {} as Record<CategoryId, GameMeta[]>,
);
