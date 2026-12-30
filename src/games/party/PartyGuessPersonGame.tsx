import type { ActiveGameProps } from '../types';
import {
  PartyGuessDeductionEngine,
  type DeductionCandidate,
  type DeductionTrait,
} from './PartyGuessDeductionEngine';

const PERSON_TRAITS: DeductionTrait[] = [
  { key: 'glasses', label: 'Glasses?', question: 'Wearing glasses?' },
  { key: 'hat', label: 'Hat / Cap?', question: 'Wearing a hat?' },
  { key: 'beard', label: 'Beard?', question: 'Has facial hair?' },
  { key: 'lightHair', label: 'Light Hair?', question: 'Has blonde or silver hair?' },
  { key: 'warmShirt', label: 'Warm Outfit?', question: 'Wearing warm Amber/Rose?' },
  { key: 'earrings', label: 'Earrings?', question: 'Wearing earrings?' },
  { key: 'smiling', label: 'Big Smile?', question: 'Has a big open smile?' },
];

interface PersonProfile extends DeductionCandidate {
  skin: string;
  hairColor: string;
  shirtColor: string;
  hatColor: string;
}

const NAMES = [
  'Maya', 'Leo', 'Nora', 'Omar',
  'Zoe', 'Finn', 'Iris', 'Kian',
  'Ruby', 'Milo', 'Sora', 'Ezra',
  'Cleo', 'Hugo', 'Tessa', 'Jude',
];

const SKINS = ['#FDE2C8', '#F2C6A0', '#D99B6C', '#A96B42'];
const DARK_HAIRS = ['#1E293B', '#4A2C1D', '#27272A', '#5C2D16'];
const LIGHT_HAIRS = ['#F5C451', '#E2E8F0', '#FBBF24', '#CBD5E1'];
const WARM_SHIRTS = ['#DB2777', '#D97706', '#E11D48', '#EA580C'];
const COOL_SHIRTS = ['#3F51B5', '#0F766E', '#0369A1', '#4F46E5'];
const HAT_COLORS = ['#0F172A', '#0369A1', '#15803D', '#7E22CE'];

// 16 portraits covering EVERY unique 4-bit combination of (glasses, hat, beard, lightHair)
// plus evenly balanced (8/8) warmShirt, earrings, and smiling traits!
const PEOPLE: PersonProfile[] = NAMES.map((name, idx) => {
  const glasses = Boolean((idx >> 3) & 1);
  const hat = Boolean((idx >> 2) & 1);
  const beard = Boolean((idx >> 1) & 1);
  const lightHair = Boolean(idx & 1);
  const warmShirt = (idx + Math.floor(idx / 4)) % 2 === 0;
  const earrings = (idx % 4 === 0 || idx % 4 === 3);
  const smiling = idx % 2 === 0;

  return {
    id: `person-${name.toLowerCase()}`,
    name,
    skin: SKINS[idx % SKINS.length],
    hairColor: lightHair ? LIGHT_HAIRS[idx % LIGHT_HAIRS.length] : DARK_HAIRS[idx % DARK_HAIRS.length],
    shirtColor: warmShirt ? WARM_SHIRTS[idx % WARM_SHIRTS.length] : COOL_SHIRTS[idx % COOL_SHIRTS.length],
    hatColor: HAT_COLORS[idx % HAT_COLORS.length],
    traits: {
      glasses,
      hat,
      beard,
      lightHair,
      warmShirt,
      earrings,
      smiling,
    },
  };
});

function renderPersonPortrait(candidate: DeductionCandidate) {
  const p = candidate as PersonProfile;
  const { glasses, hat, beard, earrings, smiling } = p.traits;

  return (
    <svg viewBox="0 0 64 64" className="guess-portrait-svg" aria-hidden="true">
      {/* Soft backdrop */}
      <rect x="2" y="2" width="60" height="60" rx="12" fill="var(--bg-subtle)" />

      {/* Shoulders / Shirt */}
      <path d="M12 62 C12 48 52 48 52 62 Z" fill={p.shirtColor} />

      {/* Hair back silhouette */}
      <circle cx="32" cy="28" r="17" fill={p.hairColor} />

      {/* Earrings */}
      {earrings && (
        <>
          <circle cx="15.5" cy="36" r="3" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
          <circle cx="48.5" cy="36" r="3" fill="#FBBF24" stroke="#B45309" strokeWidth="1" />
        </>
      )}

      {/* Ears */}
      <circle cx="17" cy="31" r="3.4" fill={p.skin} />
      <circle cx="47" cy="31" r="3.4" fill={p.skin} />

      {/* Face */}
      <circle cx="32" cy="32" r="14.5" fill={p.skin} />

      {/* Hair bangs */}
      <path d="M18 27 C20 17 44 17 46 27 C40 22 24 22 18 27 Z" fill={p.hairColor} />

      {/* Hat / Cap */}
      {hat && (
        <g>
          <path d="M16 21 C18 10 46 10 48 21 Z" fill={p.hatColor} />
          <rect x="13" y="19" width="38" height="4.5" rx="2.2" fill={p.hatColor} />
        </g>
      )}

      {/* Eyes */}
      <circle cx="26.5" cy="31" r="2" fill="#0F172A" />
      <circle cx="37.5" cy="31" r="2" fill="#0F172A" />

      {/* Glasses */}
      {glasses && (
        <g fill="none" stroke="#0F172A" strokeWidth="1.9">
          <rect x="21.5" y="27.2" width="9.5" height="7.2" rx="2.5" fill="rgba(255,255,255,0.28)" />
          <rect x="33" y="27.2" width="9.5" height="7.2" rx="2.5" fill="rgba(255,255,255,0.28)" />
          <line x1="31" y1="30.5" x2="33" y2="30.5" />
        </g>
      )}

      {/* Beard / Facial Hair */}
      {beard && (
        <path
          d="M19.5 36 C20 47 44 47 44.5 36 C41 40 23 40 19.5 36 Z"
          fill={p.hairColor}
        />
      )}

      {/* Mouth: Big Open Smile vs Calm Expression */}
      {smiling ? (
        <path d="M26 38.5 Q32 44.5 38 38.5 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.3" />
      ) : (
        <line x1="27.5" y1="39.5" x2="36.5" y2="39.5" stroke={beard ? '#FFFFFF' : '#0F172A'} strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  );
}

export function PartyGuessPersonGame(props: ActiveGameProps) {
  return (
    <PartyGuessDeductionEngine
      {...props}
      entityNoun="person"
      candidates={PEOPLE}
      traits={PERSON_TRAITS}
      renderPortrait={renderPersonPortrait}
    />
  );
}
