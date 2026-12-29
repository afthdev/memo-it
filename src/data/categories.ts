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
    color: '#3F51B5',
    colorLight: '#6374D1',
    gradient: 'linear-gradient(135deg, #3F51B5 0%, #303F9F 100%)',
  },
  math: {
    id: 'math',
    name: 'Math',
    shortName: 'MTH',
    description: 'Mental arithmetic speed, estimation, and quantitative comparison.',
    skillLabel: 'Numerical Agility',
    color: '#D97706',
    colorLight: '#F59E0B',
    gradient: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
  },
  focus: {
    id: 'focus',
    name: 'Focus',
    shortName: 'FOC',
    description: 'Selective attention, distraction resistance, and visual scanning.',
    skillLabel: 'Selective Attention',
    color: '#15803D',
    colorLight: '#22C55E',
    gradient: 'linear-gradient(135deg, #15803D 0%, #166534 100%)',
  },
  logic: {
    id: 'logic',
    name: 'Logic',
    shortName: 'LOG',
    description: 'Deductive reasoning, pattern discovery, and adaptive rule switching.',
    skillLabel: 'Problem Solving',
    color: '#0369A1',
    colorLight: '#0EA5E9',
    gradient: 'linear-gradient(135deg, #0369A1 0%, #075985 100%)',
  },
  speed: {
    id: 'speed',
    name: 'Speed',
    shortName: 'SPD',
    description: 'Millisecond reaction time and rapid perceptual matching.',
    skillLabel: 'Processing Speed',
    color: '#DC2626',
    colorLight: '#EF4444',
    gradient: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)',
  },
  language: {
    id: 'language',
    name: 'Language',
    shortName: 'LNG',
    description: 'Verbal fluency, anagram decoding, and semantic precision.',
    skillLabel: 'Verbal Fluency',
    color: '#7E22CE',
    colorLight: '#A855F7',
    gradient: 'linear-gradient(135deg, #7E22CE 0%, #6B21A8 100%)',
  },
};

export const GAMES: GameMeta[] = [
  // =========================================================================
  // MEMORY (7 games)
  // =========================================================================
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
    id: 'number-span',
    category: 'memory',
    title: 'Digit Span',
    tagline: 'Retain flashing digit streams — forward and in reverse.',
    instructions: [
      'Watch each digit appear in sequence inside the memory vault.',
      'Enter the digits on the keypad once playback ends.',
      'Watch the banner — advanced rounds require REVERSE order!',
    ],
    estimatedSec: 55,
    scoringHint: 'Longer spans and flawless reverse rounds yield top Memory scores.',
  },
  {
    id: 'memory-pairs',
    category: 'memory',
    title: 'Pair Flip',
    tagline: 'Snapshot emblem locations and match pairs in minimal flips.',
    instructions: [
      'Study the face-up emblem grid during the opening preview.',
      'Flip two cards at a time to clear matching geometric pairs.',
      'Clear boards quickly with few mistakes within 60 seconds.',
    ],
    estimatedSec: 60,
    scoringHint: 'High match accuracy and multiple cleared boards maximize score.',
  },
  {
    id: 'n-back-pulse',
    category: 'memory',
    title: 'N-Back Pulse',
    tagline: 'Track whether each beacon matches the cell shown N steps earlier.',
    instructions: [
      'A glowing beacon steps across the 3×3 spatial grid.',
      'After the initial warm-up steps, decide if the current cell matches N steps ago.',
      'Tap MATCH or NEW POSITION for each of the 18 scored steps.',
    ],
    estimatedSec: 50,
    scoringHint: 'Sustained streaks on 2-Back and 3-Back push peak working memory ratings.',
  },
  {
    id: 'path-recall',
    category: 'memory',
    title: 'Trail Recall',
    tagline: 'Trace stepping-stone paths in exact order across a 4×4 lattice.',
    instructions: [
      'Watch the numbered path snake step-by-step across the lattice.',
      'Tap each node back in the exact same sequential order.',
      'Paths grow longer each round — 3 lives across 8 levels.',
    ],
    estimatedSec: 55,
    scoringHint: 'Exact sequential recall on 7+ node trails awards elite points.',
  },
  {
    id: 'icon-vault',
    category: 'memory',
    title: 'Pair Vault',
    tagline: 'Bind geometric emblems to vault codes and recall them under pressure.',
    instructions: [
      'Memorize each emblem paired with its unique 2-digit vault code.',
      'Answer rapid recall prompts matching codes back to emblems.',
      'Complete 3 escalating waves with 4, 5, and 6 emblem pairs.',
    ],
    estimatedSec: 55,
    scoringHint: 'Clean recall across deeper waves drives strong associative Memory scores.',
  },

  // =========================================================================
  // MATH (7 games)
  // =========================================================================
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
    id: 'missing-operator',
    category: 'math',
    title: 'Operator Forge',
    tagline: 'Deduce the missing +, −, ×, or ÷ symbol to complete the equation.',
    instructions: [
      'Inspect the operands and target result on the equation track.',
      'Tap the exact mathematical operator that makes the equation true.',
      'Maintain streaks across 45 seconds as numbers scale upward.',
    ],
    estimatedSec: 45,
    scoringHint: 'Rapid inverse calculation without slips unlocks high Math ratings.',
  },
  {
    id: 'fraction-sprint',
    category: 'math',
    title: 'Fraction Forge',
    tagline: 'Compare rational proportions at speed — Left, Equal, or Right.',
    instructions: [
      'Compare the two fractions displayed side by side.',
      'Choose whether the Left is larger, both are Equal, or the Right is larger.',
      'Watch the visual proportion bars verify each ratio after you tap.',
    ],
    estimatedSec: 45,
    scoringHint: 'Accurate cross-comparison streaks climb into 850+ territory.',
  },
  {
    id: 'target-sum',
    category: 'math',
    title: 'Sum Grid',
    tagline: 'Combine 2 or 3 number tiles on the grid to hit the exact target.',
    instructions: [
      'Check the bold target total at the top of the arena.',
      'Tap tiles in the 3×3 grid so their values add up to the target.',
      'Tap a selected tile to deselect — clear as many boards as possible in 50s.',
    ],
    estimatedSec: 50,
    scoringHint: 'Quick clean combinations with zero overshoots maximize your score.',
  },
  {
    id: 'percent-pulse',
    category: 'math',
    title: 'Percent Pulse',
    tagline: 'Crack real-world percentages and discounts before time runs out.',
    instructions: [
      'Calculate the exact percentage value shown on the gauge.',
      'Use mental benchmarks like 10%, 25%, and 50% to decompose fast.',
      'Pick from 4 close options over a 45-second sprint.',
    ],
    estimatedSec: 45,
    scoringHint: 'Clean streaks across compound percentages earn top Math scores.',
  },
  {
    id: 'estimate-rush',
    category: 'math',
    title: 'Estimate Rush',
    tagline: 'Gauge dot-cloud quantities and rounded products in a flash.',
    instructions: [
      'Alternate between rapid dot-cloud counts and rounded big-number estimates.',
      'Trust your approximate number sense — exact counting costs time.',
      'Pick the closest estimate among 4 choices for 45 seconds.',
    ],
    estimatedSec: 45,
    scoringHint: 'Sharp intuition and rapid answers build strong estimation scores.',
  },

  // =========================================================================
  // FOCUS (7 games)
  // =========================================================================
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
    id: 'flanker-arrows',
    category: 'focus',
    title: 'Flanker Flow',
    tagline: 'Lock onto the center arrow while filtering out flanking decoys.',
    instructions: [
      'Five directional chevrons appear across the focus reticle.',
      'Ignore the surrounding arrows — tap ONLY the direction of the center arrow.',
      'Stay accurate across congruent and conflicting arrays for 45 seconds.',
    ],
    estimatedSec: 45,
    scoringHint: 'Resisting incongruent flankers at high tempo earns top Focus points.',
  },
  {
    id: 'go-no-go',
    category: 'focus',
    title: 'Signal Gate',
    tagline: 'Strike rapidly on emerald GO signals — freeze on red NO-GO hazards.',
    instructions: [
      'Watch the central radar aperture as signals pulse one by one.',
      'Tap the trigger immediately for solid EMERALD GO beacons.',
      'Do NOT tap when a RED HAZARD triangle appears — complete 26 signals.',
    ],
    estimatedSec: 40,
    scoringHint: 'Fast GO hits combined with zero false alarms score near 1000.',
  },
  {
    id: 'visual-search',
    category: 'focus',
    title: 'Target Hunt',
    tagline: 'Locate every glyph matching both target color and shape.',
    instructions: [
      'Check the target specimen badge at the top of the grid.',
      'Tap every tile matching BOTH the exact shape and exact color.',
      'Ignore distractors that match only one trait — clear boards in 45s.',
    ],
    estimatedSec: 45,
    scoringHint: 'Clean multi-target sweeps without distractor taps maximize Focus.',
  },
  {
    id: 'orbit-track',
    category: 'focus',
    title: 'Orbit Track',
    tagline: 'Keep your eyes on moving target orbs after their glow fades.',
    instructions: [
      'Memorize which orbs pulse emerald at the start of each round.',
      'Track them smoothly as all orbs turn identical and glide across the arena.',
      'When motion halts, tap every original target orb — 6 escalating rounds.',
    ],
    estimatedSec: 55,
    scoringHint: 'Tracking 3–4 fast targets accurately pushes elite Focus ratings.',
  },
  {
    id: 'schulte-grid',
    category: 'focus',
    title: 'Schulte Sprint',
    tagline: 'Expand peripheral vision and tap numbers in ascending order.',
    instructions: [
      'Keep your gaze soft near the center of the numbered table.',
      'Tap every number in strict order from 1 up to the final tile.',
      'Clear two consecutive shuffled tables as cleanly and quickly as possible.',
    ],
    estimatedSec: 45,
    scoringHint: 'Smooth peripheral scanning with minimal mis-taps tops the chart.',
  },

  // =========================================================================
  // LOGIC (7 games)
  // =========================================================================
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
    id: 'matrix-logic',
    category: 'logic',
    title: 'Matrix Logic',
    tagline: 'Solve visual 3×3 Raven-style geometric pattern matrices.',
    instructions: [
      'Study how shape, count, color, or angle transforms across each row.',
      'Choose the missing bottom-right tile from the 4 visual options.',
      'Complete 8 escalating non-verbal reasoning matrices.',
    ],
    estimatedSec: 60,
    scoringHint: 'Solving multi-rule matrices swiftly yields top Logic points.',
  },
  {
    id: 'syllogism-check',
    category: 'logic',
    title: 'Deductive Lab',
    tagline: 'Evaluate whether logical conclusions follow strictly from premises.',
    instructions: [
      'Read both premises carefully — ignore outside assumptions.',
      'Decide if the conclusion is TRUE, FALSE, or UNCERTAIN from the clues.',
      'Clear 10 deductive reasoning trials with speed and precision.',
    ],
    estimatedSec: 55,
    scoringHint: 'Clean deductive accuracy without falling for reversal traps scores highest.',
  },
  {
    id: 'mental-rotation',
    category: 'logic',
    title: 'Mirror Rotate',
    tagline: 'Mentally rotate asymmetric shapes to spot true rotations vs mirrors.',
    instructions: [
      'Compare the reference block figure on the left against the figure on the right.',
      'Tap SAME if it was only rotated, or MIRRORED if it was flipped.',
      'Solve as many spatial transformations as you can in 45 seconds.',
    ],
    estimatedSec: 45,
    scoringHint: 'Rapid, accurate mental rotation streaks build elite spatial Logic.',
  },
  {
    id: 'tower-stack',
    category: 'logic',
    title: 'Tower Sort',
    tagline: 'Transfer the graduated stack to the target peg in minimal moves.',
    instructions: [
      'Tap a peg to lift its top disc, then tap another peg to place it.',
      'You may never place a wider disc on top of a narrower disc.',
      'Rebuild the entire tower on the rightmost peg across 2 escalating stages.',
    ],
    estimatedSec: 60,
    scoringHint: 'Matching or staying close to optimal Par moves awards peak Logic points.',
  },
  {
    id: 'circuit-gates',
    category: 'logic',
    title: 'Logic Gates',
    tagline: 'Trace binary 1/0 signals through AND, OR, XOR, and NOT circuits.',
    instructions: [
      'Follow the glowing 1 (ON) and 0 (OFF) inputs from left to right.',
      'Evaluate each labeled logic gate to predict the final lamp output.',
      'Complete 10 escalating single-stage and chained Boolean circuits.',
    ],
    estimatedSec: 55,
    scoringHint: 'Flawless chained circuit deduction unlocks top Logic mastery.',
  },

  // =========================================================================
  // SPEED (7 games)
  // =========================================================================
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
    id: 'symbol-digit',
    category: 'speed',
    title: 'Cipher Key',
    tagline: 'Decode geometric symbols into digits 1–6 at top processing speed.',
    instructions: [
      'Use the 6-symbol Cipher Key bar pinned at the top of the arena.',
      'Punch the digit matching each incoming target symbol as fast as possible.',
      'Maintain streaks for 45 seconds — watch for key shuffles on Intense!',
    ],
    estimatedSec: 45,
    scoringHint: 'Fast symbol-digit coding throughput maximizes Processing Speed.',
  },
  {
    id: 'twin-check',
    category: 'speed',
    title: 'Twin Check',
    tagline: 'Verify whether parallel alphanumeric codes are identical in a glance.',
    instructions: [
      'Scan the two side-by-side verification codes quickly.',
      'Tap IDENTICAL if every character matches, or DIFFERENT if anything changed.',
      'Stay accurate across 40 seconds as code strings grow longer.',
    ],
    estimatedSec: 40,
    scoringHint: 'Catching subtle single-character swaps at high speed scores near 1000.',
  },
  {
    id: 'color-tap',
    category: 'speed',
    title: 'Rapid Tap',
    tagline: 'Strike flashing targets across the pod grid while dodging X decoys.',
    instructions: [
      'Tap the lit lightning target pod the instant it appears on the grid.',
      'Ignore red X decoy pods — tapping them breaks your streak.',
      'Rack up as many crisp hits as you can in 40 seconds.',
    ],
    estimatedSec: 40,
    scoringHint: 'Sub-550ms target hits with high accuracy drive peak Speed ratings.',
  },
  {
    id: 'direction-dash',
    category: 'speed',
    title: 'Direction Dash',
    tagline: 'Tap with the arrow on MATCH cards — flip opposite on INVERT cards.',
    instructions: [
      'Check both the card badge and the central directional arrow.',
      'Blue MATCH cards: tap the arrow direction. Red INVERT cards: tap the opposite!',
      'Chain rapid directional hits for 40 seconds (arrow keys supported too).',
    ],
    estimatedSec: 40,
    scoringHint: 'Instant mental inversion without slowing down yields top Speed scores.',
  },
  {
    id: 'sort-rush',
    category: 'speed',
    title: 'Number Order',
    tagline: 'Tap scattered integers from smallest to largest at lightning pace.',
    instructions: [
      'Scan the cluster of numbers and find the lowest remaining value.',
      'Tap every tile in strict ascending order to clear the board.',
      'Fresh number clusters deal immediately across a 45-second rush.',
    ],
    estimatedSec: 45,
    scoringHint: 'Clearing 10+ ascending sets cleanly unlocks elite Speed ratings.',
  },

  // =========================================================================
  // LANGUAGE (7 games)
  // =========================================================================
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
  {
    id: 'word-analogy',
    category: 'language',
    title: 'Analogy Bridge',
    tagline: 'Complete proportional word analogies by mapping hidden relations.',
    instructions: [
      'Study how the first word relates to the second word on the bridge.',
      'Pick the option that mirrors that exact same relationship.',
      'Solve 10 escalating verbal analogies quickly and accurately.',
    ],
    estimatedSec: 55,
    scoringHint: 'Fast, accurate relational leaps across all 10 bridges maximize score.',
  },
  {
    id: 'odd-word',
    category: 'language',
    title: 'Odd Word Out',
    tagline: 'Spot the single word that breaks the shared semantic bond.',
    instructions: [
      'Four words appear on tactile editorial plaques.',
      'Three belong to the same category — tap the one outlier that does not fit.',
      'Solve as many semantic sets as you can within 45 seconds.',
    ],
    estimatedSec: 45,
    scoringHint: 'Rapid semantic categorization streaks push high Language scores.',
  },
  {
    id: 'spelling-guard',
    category: 'language',
    title: 'Spelling Guard',
    tagline: 'Audit tricky English words — catch subtle misspellings instantly.',
    instructions: [
      'Inspect each editorial proof card for spelling accuracy.',
      'Tap CORRECT if spelled properly, or MISSPELLED if a letter is off.',
      'Stay sharp for 45 seconds — missed words flash their true spelling.',
    ],
    estimatedSec: 45,
    scoringHint: 'Eagle-eyed proofreading streaks earn top verbal precision points.',
  },
  {
    id: 'letter-link',
    category: 'language',
    title: 'Word Chain',
    tagline: 'Find the single bridging word that forms two compound words.',
    instructions: [
      'Look at the Left and Right anchor words flanking the empty bridge.',
      'Pick the word that completes BOTH compound links (e.g., SUN + LIGHT + BOX).',
      'Solve 10 associative word chains as swiftly as you can.',
    ],
    estimatedSec: 55,
    scoringHint: 'Quick associative insights across all 10 chains score near 1000.',
  },
  {
    id: 'context-fill',
    category: 'language',
    title: 'Context Cloze',
    tagline: 'Select the exact vocabulary word that completes each sentence.',
    instructions: [
      'Read the editorial sentence with its highlighted blank slot.',
      'Tap the word whose meaning and tone fit the context seamlessly.',
      'Complete as many crisp sentences as possible in 45 seconds.',
    ],
    estimatedSec: 45,
    scoringHint: 'Nuanced vocabulary accuracy at brisk reading pace drives peak scores.',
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
