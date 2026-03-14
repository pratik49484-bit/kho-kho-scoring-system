// src/types/navigation.types.ts
// ✅ Added `finalResult` field to MatchData so HomeScreen can read it
//    when opening a completed match's result modal.
// Everything else is identical to the original file.

// ── Domain value types ────────────────────────────────────────────────────────

export type AgeGroup = 'U14' | 'U17' | 'U19';
export type MatchTiming = '3min' | '7min' | '9min';
export type Gender = 'Male' | 'Female' | 'Mixed';
export type TossChoice = 'Attack' | 'Defense';

export type MatchStatus =
  | 'Draft'
  | 'Active'
  | 'Finished'
  | 'in_progress'
  | 'completed'
  | 'incomplete';

// ── Domain model interfaces ───────────────────────────────────────────────────

export interface Player {
  id: number;   // 1–15
  name: string;
  isSubstitute: boolean;
}

export interface MatchForm {
  teamA: string;
  teamB: string;
  ageGroup: AgeGroup | '';
  matchTiming: MatchTiming | '';
  gender: Gender | '';
  venue: string;
}

export interface TossData {
  tossWonBy: string;          // 'teamA' | 'teamB'
  captainChoice: TossChoice | '';
  confirmedAt: string;          // ISO datetime
}

export interface SubstituteData {
  teamA: Player[];   // exactly 15
  teamB: Player[];   // exactly 15
}

// ── Scorer / result data ──────────────────────────────────────────────────────

export interface TurnBreakdown {
  inning: number;
  turn: number;
  attacker: string;
  scoreA: number;
  scoreB: number;
  outs: number;
}

export interface FinalResult {
  winner: string;
  totalA: number;
  totalB: number;
  teamAName: string;
  teamBName: string;
  inning1Breakdown: TurnBreakdown[];
  inning2Breakdown: TurnBreakdown[];
  allTurns: TurnBreakdown[];
  allLogs?: any[];   // full per-turn queue data stored by useScorerState
}

// ── Match document (Firestore / AsyncStorage) ────────────────────────────────

export interface MatchData {
  id: string;
  umpireId?: string | number | null;
  backendMatchId?: number | null;
  hasLocalCopy?: boolean;
  createdAt: string;           // ISO datetime
  matchDateTime: string;           // Firestore document name
  status: MatchStatus;
  form: MatchForm;
  toss: TossData | null;
  substitutes: SubstituteData | null;
  confirmedAt: string | null;
  startInning: 1 | 2 | null;
  startTurn: 1 | 2 | null;
  completedAt?: string | null;
  incompleteReason?: string | null;
  // ✅ Stored after match completes — read by HomeScreen to show result modal
  finalResult?: FinalResult | null;
  // Full turn log stored for Excel export
  matchLog?: any[];
}

// ── React Navigation param list ───────────────────────────────────────────────

export type RootStackParamList = {
  Login: undefined;
  Signup: undefined;
  AppDrawer: undefined;
  Home: undefined;
  Profile: undefined;
  CreateMatch: {
    matchId: string;
    editMode?: boolean;
  };
  Toss: {
    matchId: string;
    editMode?: boolean;
  };
  SelectSubstitutes: {
    matchId: string;
    editMode?: boolean;
  };
  Confirmation: {
    matchId: string;
    resuming?: boolean;   // true when reopening an incomplete/in_progress match
  };
  Scorer: {
    match: MatchData;
    viewMode?: 'result';
  };
  ResultPage: {
    matchId: string;
  };
};
