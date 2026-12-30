import type { ActiveGameProps } from '../types';
import {
  PartyGuessDeductionEngine,
  type DeductionCandidate,
  type DeductionTrait,
} from './PartyGuessDeductionEngine';

const ANIMAL_TRAITS: DeductionTrait[] = [
  { key: 'water', label: 'Water Lover?', question: 'Lives in or loves water?' },
  { key: 'wings', label: 'Has Wings?', question: 'Has wings?' },
  { key: 'fourLegs', label: '4 Legs?', question: 'Has 4 legs?' },
  { key: 'carnivore', label: 'Carnivore?', question: 'Eats meat or fish?' },
  { key: 'stripedOrSpotted', label: 'Stripes / Spots?', question: 'Has stripes or spots?' },
  { key: 'large', label: 'Large Size?', question: 'Bigger than a human?' },
  { key: 'petOrFarm', label: 'Pet / Farm?', question: 'Common pet or farm animal?' },
];

// 16 distinct animals — every single one has a mathematically UNIQUE 7-trait signature!
const ANIMALS: DeductionCandidate[] = [
  {
    id: 'tiger',
    name: 'Tiger',
    traits: { water: false, wings: false, fourLegs: true, carnivore: true, stripedOrSpotted: true, large: true, petOrFarm: false },
  },
  {
    id: 'lion',
    name: 'Lion',
    traits: { water: false, wings: false, fourLegs: true, carnivore: true, stripedOrSpotted: false, large: true, petOrFarm: false },
  },
  {
    id: 'giraffe',
    name: 'Giraffe',
    traits: { water: false, wings: false, fourLegs: true, carnivore: false, stripedOrSpotted: true, large: true, petOrFarm: false },
  },
  {
    id: 'elephant',
    name: 'Elephant',
    traits: { water: false, wings: false, fourLegs: true, carnivore: false, stripedOrSpotted: false, large: true, petOrFarm: false },
  },
  {
    id: 'fox',
    name: 'Fox',
    traits: { water: false, wings: false, fourLegs: true, carnivore: true, stripedOrSpotted: false, large: false, petOrFarm: false },
  },
  {
    id: 'dog',
    name: 'Dog',
    traits: { water: false, wings: false, fourLegs: true, carnivore: true, stripedOrSpotted: false, large: false, petOrFarm: true },
  },
  {
    id: 'cat',
    name: 'Cat',
    traits: { water: false, wings: false, fourLegs: true, carnivore: true, stripedOrSpotted: true, large: false, petOrFarm: true },
  },
  {
    id: 'cow',
    name: 'Cow',
    traits: { water: false, wings: false, fourLegs: true, carnivore: false, stripedOrSpotted: true, large: true, petOrFarm: true },
  },
  {
    id: 'rabbit',
    name: 'Rabbit',
    traits: { water: false, wings: false, fourLegs: true, carnivore: false, stripedOrSpotted: false, large: false, petOrFarm: true },
  },
  {
    id: 'eagle',
    name: 'Eagle',
    traits: { water: false, wings: true, fourLegs: false, carnivore: true, stripedOrSpotted: false, large: false, petOrFarm: false },
  },
  {
    id: 'owl',
    name: 'Owl',
    traits: { water: false, wings: true, fourLegs: false, carnivore: true, stripedOrSpotted: true, large: false, petOrFarm: false },
  },
  {
    id: 'duck',
    name: 'Duck',
    traits: { water: true, wings: true, fourLegs: false, carnivore: false, stripedOrSpotted: false, large: false, petOrFarm: true },
  },
  {
    id: 'penguin',
    name: 'Penguin',
    traits: { water: true, wings: true, fourLegs: false, carnivore: true, stripedOrSpotted: false, large: false, petOrFarm: false },
  },
  {
    id: 'shark',
    name: 'Shark',
    traits: { water: true, wings: false, fourLegs: false, carnivore: true, stripedOrSpotted: false, large: true, petOrFarm: false },
  },
  {
    id: 'whale',
    name: 'Whale',
    traits: { water: true, wings: false, fourLegs: false, carnivore: false, stripedOrSpotted: false, large: true, petOrFarm: false },
  },
  {
    id: 'frog',
    name: 'Frog',
    traits: { water: true, wings: false, fourLegs: true, carnivore: true, stripedOrSpotted: true, large: false, petOrFarm: false },
  },
];

function renderAnimalPortrait(cand: DeductionCandidate) {
  const isWater = cand.traits.water;

  return (
    <svg viewBox="0 0 64 64" className="guess-portrait-svg" aria-hidden="true">
      {/* Habitat-coded backdrop */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="12"
        fill={isWater ? 'rgba(3, 105, 161, 0.16)' : 'rgba(21, 128, 61, 0.12)'}
      />
      {isWater && (
        <path
          d="M6 52 Q16 47 26 52 T46 52 T58 52"
          fill="none"
          stroke="#0EA5E9"
          strokeOpacity="0.45"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}

      {cand.id === 'tiger' && (
        <g>
          <circle cx="19" cy="20" r="6" fill="#EA580C" />
          <circle cx="45" cy="20" r="6" fill="#EA580C" />
          <circle cx="32" cy="34" r="17" fill="#F97316" />
          <path d="M25 18 L28 24 M32 17 L32 24 M39 18 L36 24 M16 32 L22 33 M48 32 L42 33" stroke="#181715" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="32" cy="40" rx="8" ry="6" fill="#FFEDD5" />
          <circle cx="26" cy="31" r="2.2" fill="#181715" />
          <circle cx="38" cy="31" r="2.2" fill="#181715" />
          <polygon points="32,37 29,34 35,34" fill="#181715" />
        </g>
      )}

      {cand.id === 'lion' && (
        <g>
          <circle cx="32" cy="33" r="22" fill="#92400E" />
          <circle cx="32" cy="34" r="14.5" fill="#F59E0B" />
          <circle cx="26.5" cy="31" r="2.2" fill="#181715" />
          <circle cx="37.5" cy="31" r="2.2" fill="#181715" />
          <polygon points="32,38 28.5,34.5 35.5,34.5" fill="#78350F" />
        </g>
      )}

      {cand.id === 'giraffe' && (
        <g>
          <line x1="25" y1="12" x2="26" y2="22" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
          <line x1="39" y1="12" x2="38" y2="22" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
          <circle cx="25" cy="11" r="2.5" fill="#78350F" />
          <circle cx="39" cy="11" r="2.5" fill="#78350F" />
          <ellipse cx="32" cy="35" rx="14" ry="18" fill="#FBBF24" />
          <circle cx="24" cy="28" r="3" fill="#92400E" />
          <circle cx="39" cy="26" r="2.6" fill="#92400E" />
          <circle cx="32" cy="22" r="2.4" fill="#92400E" />
          <ellipse cx="32" cy="44" rx="10" ry="7" fill="#FEF3C7" />
          <circle cx="27" cy="34" r="2" fill="#181715" />
          <circle cx="37" cy="34" r="2" fill="#181715" />
        </g>
      )}

      {cand.id === 'elephant' && (
        <g>
          <ellipse cx="14" cy="33" rx="9" ry="13" fill="#64748B" />
          <ellipse cx="50" cy="33" rx="9" ry="13" fill="#64748B" />
          <circle cx="32" cy="32" r="15" fill="#94A3B8" />
          <path d="M32 35 C32 45 33 52 38 52" fill="none" stroke="#94A3B8" strokeWidth="6.5" strokeLinecap="round" />
          <circle cx="26" cy="29" r="2.2" fill="#0F172A" />
          <circle cx="38" cy="29" r="2.2" fill="#0F172A" />
        </g>
      )}

      {cand.id === 'fox' && (
        <g>
          <polygon points="16,14 27,24 15,28" fill="#EA580C" />
          <polygon points="48,14 37,24 49,28" fill="#EA580C" />
          <polygon points="32,50 15,26 49,26" fill="#F97316" />
          <polygon points="32,50 22,36 42,36" fill="#FFFFFF" />
          <circle cx="26" cy="31" r="2.1" fill="#181715" />
          <circle cx="38" cy="31" r="2.1" fill="#181715" />
          <circle cx="32" cy="46" r="3" fill="#181715" />
        </g>
      )}

      {cand.id === 'dog' && (
        <g>
          <ellipse cx="15" cy="33" rx="6" ry="12" fill="#78350F" />
          <ellipse cx="49" cy="33" rx="6" ry="12" fill="#78350F" />
          <circle cx="32" cy="33" r="15.5" fill="#B45309" />
          <ellipse cx="32" cy="40" rx="8" ry="6" fill="#FDE68A" />
          <circle cx="26.5" cy="30" r="2.2" fill="#181715" />
          <circle cx="37.5" cy="30" r="2.2" fill="#181715" />
          <ellipse cx="32" cy="37" rx="3.5" ry="2.5" fill="#181715" />
        </g>
      )}

      {cand.id === 'cat' && (
        <g>
          <polygon points="17,15 26,24 16,29" fill="#64748B" />
          <polygon points="47,15 38,24 48,29" fill="#64748B" />
          <circle cx="32" cy="35" r="15.5" fill="#94A3B8" />
          {/* Tabby stripes */}
          <path d="M27 21 L28 26 M32 20 L32 26 M37 21 L36 26" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="26.5" cy="33" r="2.2" fill="#15803D" />
          <circle cx="37.5" cy="33" r="2.2" fill="#15803D" />
          <polygon points="32,39 29.5,36.5 34.5,36.5" fill="#DB2777" />
        </g>
      )}

      {cand.id === 'cow' && (
        <g>
          <path d="M20 18 Q16 12 22 14" stroke="#D97706" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M44 18 Q48 12 42 14" stroke="#D97706" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <rect x="17" y="18" width="30" height="30" rx="12" fill="#FFFFFF" stroke="#334155" strokeWidth="1.5" />
          <circle cx="24" cy="25" r="5" fill="#1E293B" />
          <circle cx="40" cy="31" r="4.2" fill="#1E293B" />
          <ellipse cx="32" cy="43" rx="11" ry="6.5" fill="#F9A8D4" />
          <circle cx="27" cy="30" r="2" fill="#181715" />
          <circle cx="37" cy="30" r="2" fill="#181715" />
        </g>
      )}

      {cand.id === 'rabbit' && (
        <g>
          <ellipse cx="25" cy="18" rx="4.5" ry="12" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.4" />
          <ellipse cx="39" cy="18" rx="4.5" ry="12" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.4" />
          <ellipse cx="25" cy="18" rx="2" ry="7" fill="#F9A8D4" />
          <ellipse cx="39" cy="18" rx="2" ry="7" fill="#F9A8D4" />
          <circle cx="32" cy="38" r="14.5" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="27" cy="36" r="2" fill="#181715" />
          <circle cx="37" cy="36" r="2" fill="#181715" />
          <circle cx="32" cy="41" r="2.2" fill="#DB2777" />
        </g>
      )}

      {cand.id === 'eagle' && (
        <g>
          <path d="M10 38 Q18 22 32 30 Q46 22 54 38 Q44 46 32 42 Q20 46 10 38 Z" fill="#78350F" />
          <circle cx="32" cy="27" r="11" fill="#FFFFFF" stroke="#78350F" strokeWidth="1.5" />
          <polygon points="32,34 27,28 37,28" fill="#F59E0B" />
          <circle cx="28" cy="25" r="1.9" fill="#181715" />
          <circle cx="36" cy="25" r="1.9" fill="#181715" />
        </g>
      )}

      {cand.id === 'owl' && (
        <g>
          <ellipse cx="32" cy="36" rx="16" ry="18" fill="#7C3AED" />
          <polygon points="18,22 23,14 27,22" fill="#5B21B6" />
          <polygon points="46,22 41,14 37,22" fill="#5B21B6" />
          <circle cx="26" cy="30" r="5.5" fill="#FEF3C7" />
          <circle cx="38" cy="30" r="5.5" fill="#FEF3C7" />
          <circle cx="26" cy="30" r="2.3" fill="#181715" />
          <circle cx="38" cy="30" r="2.3" fill="#181715" />
          <polygon points="32,36 29.5,32.5 34.5,32.5" fill="#F59E0B" />
          {/* Speckled chest spots */}
          <circle cx="26" cy="43" r="2" fill="#DDD6FE" />
          <circle cx="32" cy="45" r="2" fill="#DDD6FE" />
          <circle cx="38" cy="43" r="2" fill="#DDD6FE" />
        </g>
      )}

      {cand.id === 'duck' && (
        <g>
          <ellipse cx="34" cy="41" rx="16" ry="10" fill="#FACC15" />
          <circle cx="26" cy="25" r="10.5" fill="#FACC15" />
          <ellipse cx="15" cy="26" rx="6" ry="3.2" fill="#EA580C" />
          <circle cx="24" cy="23" r="2" fill="#181715" />
          <path d="M30 39 Q40 36 44 43" fill="none" stroke="#CA8A04" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {cand.id === 'penguin' && (
        <g>
          <ellipse cx="32" cy="35" rx="15" ry="19" fill="#0F172A" />
          <ellipse cx="32" cy="39" rx="10" ry="13" fill="#FFFFFF" />
          <circle cx="27" cy="25" r="2" fill="#FFFFFF" />
          <circle cx="37" cy="25" r="2" fill="#FFFFFF" />
          <polygon points="32,32 28,27 36,27" fill="#F97316" />
        </g>
      )}

      {cand.id === 'shark' && (
        <g>
          <polygon points="32,12 40,28 24,28" fill="#475569" />
          <ellipse cx="32" cy="36" rx="20" ry="12" fill="#64748B" />
          <ellipse cx="32" cy="41" rx="14" ry="6" fill="#E2E8F0" />
          <circle cx="22" cy="33" r="2" fill="#0F172A" />
          <path d="M18 40 L21 43 L24 40 L27 43 L30 40" fill="none" stroke="#0F172A" strokeWidth="1.5" />
        </g>
      )}

      {cand.id === 'whale' && (
        <g>
          <path d="M32 14 Q28 10 24 14 M32 14 Q36 10 40 14" stroke="#38BDF8" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <line x1="32" y1="14" x2="32" y2="24" stroke="#38BDF8" strokeWidth="2.2" />
          <path d="M12 36 C12 22 44 22 48 36 L54 30 L54 44 L46 40 C42 46 12 46 12 36 Z" fill="#0369A1" />
          <circle cx="22" cy="35" r="2.2" fill="#FFFFFF" />
        </g>
      )}

      {cand.id === 'frog' && (
        <g>
          <circle cx="22" cy="23" r="6" fill="#16A34A" />
          <circle cx="42" cy="23" r="6" fill="#16A34A" />
          <circle cx="22" cy="23" r="3" fill="#FFFFFF" />
          <circle cx="42" cy="23" r="3" fill="#FFFFFF" />
          <circle cx="22" cy="23" r="1.5" fill="#0F172A" />
          <circle cx="42" cy="23" r="1.5" fill="#0F172A" />
          <ellipse cx="32" cy="37" rx="18" ry="13" fill="#22C55E" />
          {/* Distinct spots */}
          <circle cx="22" cy="36" r="2.5" fill="#14532D" />
          <circle cx="42" cy="36" r="2.5" fill="#14532D" />
          <circle cx="32" cy="31" r="2.2" fill="#14532D" />
          <path d="M24 41 Q32 46 40 41" fill="none" stroke="#14532D" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function PartyGuessAnimalGame(props: ActiveGameProps) {
  return (
    <PartyGuessDeductionEngine
      {...props}
      entityNoun="animal"
      candidates={ANIMALS}
      traits={ANIMAL_TRAITS}
      renderPortrait={renderAnimalPortrait}
    />
  );
}
