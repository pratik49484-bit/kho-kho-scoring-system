// src/hooks/useScorerState.js — v5 FINAL
// ✅ Toss-based attack/defense (captainChoice: 'Attack' | 'Defense')
// ✅ Time-Up modal with dismiss-to-fill flow (user can fill wickets then re-open)
// ✅ Wicket validation gate — cannot advance until every OUT has wicket details
// ✅ Wicket Review Modal before each turn advances
// ✅ Full scorecard per inning per turn in matchLog
// ✅ Final match result with winner + per-inning per-turn breakdown
// ✅ Batch looping 1→2→3→1→2→3 continuously until turn ends
// ✅ Player outTime = personal run time (NOT global elapsed)
// ✅ Batch visual reset per cycle (fresh elapsed/isOut)
// ✅ Unique stable queue IDs → zero duplicate React keys
// ✅ Single interval, proper cleanup, no memory leaks

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { submitMatchResult } from '../services/api';
import { saveMatch, loadMatchById } from '../services/matchService';
import { isOfflineMode, upsertOfflineMatchResult } from '../services/offline';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

export const WICKET_TYPES = [
  { code: 'S', label: 'SIMPLE\nTOUCH' },
  { code: 'SA', label: 'SUDDEN\nATTACK' },
  { code: 'D', label: 'DIVE' },
  { code: 'T', label: 'TAP' },
  { code: 'P', label: 'POLE\nDIVE' },
  { code: 'O', label: 'OUT OF\nFIELD' },
  { code: 'L', label: 'LATE\nENTRY' },
  { code: 'R', label: 'RETIRED' },
  { code: 'W', label: 'WARNING' },
  { code: 'Y', label: 'YELLOW\nCARD' },
  { code: 'JC', label: 'TURN\nCLOSE' },
  { code: 'F', label: 'RED\nCARD' },
];

const DOUBLE_TAP_MS = 350;

// ─────────────────────────────────────────────────────────────────────────────
// PURE HELPERS
// ─────────────────────────────────────────────────────────────────────────────

export const fmtSecs = (secs) => {
  const v = Math.max(0, secs ?? 0);
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};

const makePlayer = (jersey) => ({
  jersey,
  isOut: false,
  outTime: null,  // player's OWN run seconds when OUT — frozen permanently
  elapsed: 0,     // individual on-court seconds while THIS player is active
  isActive: false,
});

const emptyBatch = () => [null, null, null];

// Monotonically increasing counter — survives re-renders, unique across sessions
let _qid = 0;
const nextQid = () => `q${++_qid}_${Date.now()}`;

// ─────────────────────────────────────────────────────────────────────────────
// TOSS → ATTACK/DEFENSE RESOLUTION
//
// match.toss = { tossWonBy: 'teamA'|'teamB', captainChoice: 'Attack'|'Defense' }
//
// firstAttacker = team that attacks in Inning 1 Turn 1
//
// Turn rotation:
//   I1-T1 → firstAttacker attacks
//   I1-T2 → other team attacks  (swap)
//   I2-T1 → other team attacks  (continues from I1 end)
//   I2-T2 → firstAttacker attacks (swap back)
// ─────────────────────────────────────────────────────────────────────────────

// ✅ FIX: TossScreen sets toss.tossWonBy to the ACTUAL team name string
//         (e.g. "Lions FC"), NOT the literal token 'teamA'/'teamB'.
//         We now accept teamAName as a parameter and compare directly.
const resolveFirstAttacker = (toss, teamAName) => {
  const winnerIsA = toss?.tossWonBy === teamAName;
  const choiceAttack = toss?.captainChoice === 'Attack';
  // Winner chose Attack  → winner attacks first
  // Winner chose Defense → other team attacks first
  if (winnerIsA  && choiceAttack)  return 'A';
  if (winnerIsA  && !choiceAttack) return 'B';
  if (!winnerIsA && choiceAttack)  return 'B';
  /* !winnerIsA && !choiceAttack */ return 'A';
};

const getAttackerForTurn = (firstAttacker, inning, turn) => {
  const second = firstAttacker === 'A' ? 'B' : 'A';
  if (inning === 1 && turn === 1) return firstAttacker;
  if (inning === 1 && turn === 2) return second;
  if (inning === 2 && turn === 1) return second;
  /* inning === 2 && turn === 2 */ return firstAttacker;
};

// Returns next { inning, turn } or null if match is finished
const nextTurnState = (inning, turn) => {
  if (inning === 1 && turn === 1) return { inning: 1, turn: 2 };
  if (inning === 1 && turn === 2) return { inning: 2, turn: 1 };
  if (inning === 2 && turn === 1) return { inning: 2, turn: 2 };
  return null; // after I2-T2 → match over
};

// ─────────────────────────────────────────────────────────────────────────────
// HOOK
// ─────────────────────────────────────────────────────────────────────────────

export const useScorerState = (match, matchId) => {
  const backendMatchId = match?.backendMatchId ?? null;

  const timing = match?.form?.matchTiming;
  const totalSecs = timing === '9min' ? 540 : timing === '7min' ? 420 : 180;

  // ── Team names — declared FIRST so resolveFirstAttacker can use them ──────
  const teamAName = match?.form?.teamA ?? 'Team A';
  const teamBName = match?.form?.teamB ?? 'Team B';

  // ── Toss-derived attacker — computed once from match data ─────────────────
  const firstAttacker = useMemo(
    () => resolveFirstAttacker(match?.toss, teamAName),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [] // match never changes after mount
  );

  // ── Turn timer ────────────────────────────────────────────────────────────
  const [elapsed, setElapsed] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [turnEnded, setTurnEnded] = useState(false);
  const timerRef = useRef(null);

  // ── Phase ─────────────────────────────────────────────────────────────────
  // 'playing'   → normal game
  // 'timeUp'    → turn ended, TimeUp modal visible
  // 'filling'   → TimeUp dismissed so user can fill wickets; "Continue" btn visible
  // 'reviewing' → all wickets filled, Review modal visible
  // 'matchOver' → all 4 turns done, Result screen
  const [phase, setPhase] = useState('playing');

  // ── Inning / Turn ─────────────────────────────────────────────────────────
  const [inning, setInning] = useState(match?.startInning ?? 1);
  const [turn, setTurn] = useState(match?.startTurn ?? 1);

  // ── Scores ────────────────────────────────────────────────────────────────
  // matchLog entries: { inning, turn, attacker, score:{A,B}, queue:[...] }
  const [matchLog, setMatchLog] = useState([]);
  const [turnScores, setTurnScores] = useState({ A: 0, B: 0 });

  const cumulativeScores = useMemo(() => {
    const base = matchLog.reduce(
      (acc, l) => ({ A: acc.A + l.score.A, B: acc.B + l.score.B }),
      { A: 0, B: 0 }
    );
    return { A: base.A + turnScores.A, B: base.B + turnScores.B };
  }, [matchLog, turnScores]);


  // Derived from firstAttacker + current inning/turn — no state needed
  const attackingTeam = getAttackerForTurn(firstAttacker, inning, turn);
  const defendingTeam = attackingTeam === 'A' ? 'B' : 'A';
  const attackingName = attackingTeam === 'A' ? teamAName : teamBName;
  const defendingName = attackingTeam === 'A' ? teamBName : teamAName;

  const attackingPlayers = useMemo(
    () => (attackingTeam === 'A' ? match?.substitutes?.teamA : match?.substitutes?.teamB) ?? [],
    [attackingTeam, match]
  );
  const defendingPlayers = useMemo(
    () => (attackingTeam === 'A' ? match?.substitutes?.teamB : match?.substitutes?.teamA) ?? [],
    [attackingTeam, match]
  );

  // ── Batches ───────────────────────────────────────────────────────────────
  // batchTemplates[i] = jersey string[] chosen for this turn — locked until turn ends
  const [batchTemplates, setBatchTemplates] = useState([[], [], []]);
  // batches[i] = live player objects (elapsed, isOut, isActive, etc.)
  const [batches, setBatches] = useState([emptyBatch(), emptyBatch(), emptyBatch()]);
  const [activeBatchIdx, setActiveBatchIdx] = useState(0);
  const [activeSlotIdx, setActiveSlotIdx] = useState(0);
  // cycleCount = how many complete loops of all 3 batches have happened this turn
  const [cycleCount, setCycleCount] = useState(0);

  // ── Add Defender Modal ────────────────────────────────────────────────────
  const [addModal, setAddModal] = useState({ open: false, batchIdx: null });
  const [pickedJerseys, setPickedJerseys] = useState([]);

  // ── No-batch alert ────────────────────────────────────────────────────────
  // Shown as a popup when user presses START before adding any batch
  const [noBatchAlert, setNoBatchAlert] = useState(false);
  const dismissNoBatchAlert = useCallback(() => setNoBatchAlert(false), []);

  // ── Player Queue ──────────────────────────────────────────────────────────
  // { id, jersey, outTime, batchIdx, slotIdx, cycleNum, wicket }
  const [queue, setQueue] = useState([]);

  // ── Wicket Modal ──────────────────────────────────────────────────────────
  const [wicketModal, setWicketModal] = useState({
    open: false, qId: null, type: null, attacker: null, frozen: false,
  });

  // ── Review Modal ──────────────────────────────────────────────────────────
  const [reviewOpen, setReviewOpen] = useState(false);

  // ── Double-tap ────────────────────────────────────────────────────────────
  const lastTap = useRef({});

  // ─────────────────────────────────────────────────────────────────────────
  // SINGLE INTERVAL TIMER
  // Ticks: (1) global turn elapsed, (2) active player's personal elapsed
  // Re-created whenever isRunning, activeBatchIdx, or activeSlotIdx changes.
  // ─────────────────────────────────────────────────────────────────────────

  useEffect(() => {
    clearInterval(timerRef.current);
    if (!isRunning) return;

    timerRef.current = setInterval(() => {
      // 1. Turn timer
      setElapsed(prev => {
        const next = prev + 1;
        if (next >= totalSecs) {
          clearInterval(timerRef.current);
          setIsRunning(false);
          setTurnEnded(true);
          setPhase('timeUp');        // ← show Time-Up modal
          return totalSecs;
        }
        return next;
      });

      // 2. ONLY the single active slot (activeSlotIdx) in the active batch ticks.
      //    All other players stay frozen — fixes "all timers running" bug.
      setBatches(prev =>
        prev.map((batch, bi) => {
          if (bi !== activeBatchIdx) return batch;
          return batch.map((p, si) => {
            if (!p || p.isOut || si !== activeSlotIdx) return p;
            return { ...p, elapsed: p.elapsed + 1 };
          });
        })
      );
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [isRunning, activeBatchIdx, activeSlotIdx, totalSecs]);

  // Cleanup on unmount
  useEffect(() => () => clearInterval(timerRef.current), []);

  // ─────────────────────────────────────────────────────────────────────────
  // TIMER CONTROLS
  // ─────────────────────────────────────────────────────────────────────────

  const firstConfiguredBatchIdx = useMemo(
    () => batchTemplates.findIndex((b) => b.length === 3),
    [batchTemplates]
  );
  const hasAnyBatch = firstConfiguredBatchIdx !== -1;

  const startTimer = useCallback(() => {
    if (!hasAnyBatch) {
      // No batch can be started yet — show alert popup
      setNoBatchAlert(true);
      return;
    }

    if (hasAnyBatch && activeBatchIdx !== firstConfiguredBatchIdx) {
      setActiveBatchIdx(firstConfiguredBatchIdx);
      setActiveSlotIdx(0);
    }

    if (phase === 'playing' && !turnEnded) setIsRunning(true);
  }, [
    phase,
    turnEnded,
    hasAnyBatch,
    activeBatchIdx,
    firstConfiguredBatchIdx,
  ]);

  const pauseTimer = useCallback(() => setIsRunning(false), []);

  const resetTimer = useCallback(() => {
    setIsRunning(false);
    setElapsed(0);
    setTurnEnded(false);
  }, []);

  // Manual END button — same flow as timer expiry
  const endTurn = useCallback(() => {
    setIsRunning(false);
    setTurnEnded(true);
    setPhase('timeUp');
  }, []);

  const fmt = useCallback(fmtSecs, []);

  // ─────────────────────────────────────────────────────────────────────────
  // TIME-UP FLOW
  //
  //  phase='timeUp'   → TimeUpModal visible
  //    ↓ "Fill Wicket Details" pressed (blocked)
  //  phase='filling'  → TimeUpModal hidden; banner shows "X missing — tap Continue"
  //    ↓ user fills wickets via PlayerQueue → WicketModal
  //    ↓ user taps "Continue" banner button
  //  phase='timeUp'   → TimeUpModal reopens; if all filled → shows green state
  //    ↓ "Review & Continue" pressed
  //  phase='reviewing'→ ReviewModal visible
  //    ↓ "Confirm & Save"
  //  phase='playing'  → reset for next turn   OR   phase='matchOver'
  // ─────────────────────────────────────────────────────────────────────────

  // Missing wicket count — live, recalculates whenever queue changes
  const missingWicketCount = useMemo(
    () => queue.filter(q => !q.wicket).length,
    [queue]
  );

  // "Fill Wicket Details" button → dismiss TimeUp modal, enter filling phase
  const dismissToFill = useCallback(() => {
    setPhase('filling');
  }, []);

  // "Continue" button (shown as banner in filling phase, or inside TimeUp when all done)
  // Re-opens TimeUp modal so user sees the green state & can proceed
  const reopenTimeUp = useCallback(() => {
    setPhase('timeUp');
  }, []);

  // "Review & Continue" inside TimeUp modal (only reachable when missingWicketCount===0)
  const requestReview = useCallback(() => {
    if (missingWicketCount > 0) return; // safety guard
    setReviewOpen(true);
    setPhase('reviewing');
  }, [missingWicketCount]);

  // "← Back / Edit" inside Review modal → go back to filling phase
  const closeReviewModal = useCallback(() => {
    setReviewOpen(false);
    setPhase('filling');
  }, []);

  // "Confirm & Save" inside Review modal → commit turn, advance
  const confirmTurnAndAdvance = useCallback(() => {
    // Snapshot turn data into matchLog
    const logEntry = {
      inning,
      turn,
      attacker: attackingTeam,
      score: { ...turnScores },
      queue: [...queue],
    };

    setMatchLog(prev => {
      const updated = [...prev, logEntry];

      // Determine next turn AFTER log is updated
      const nextState = nextTurnState(inning, turn);
      setReviewOpen(false);

      if (!nextState) {
        // All 4 turns done — match over
        setPhase('matchOver');

        // Compute final result and sync to backend API (non-blocking)
        setTimeout(() => {
          const all = updated;
          const totalA = all.reduce((s, l) => s + (l.score.A ?? 0), 0);
          const totalB = all.reduce((s, l) => s + (l.score.B ?? 0), 0);
          const winner = totalA > totalB ? teamAName
            : totalB > totalA ? teamBName : 'Draw';

          const breakdown = (logs) => logs.map(l => ({
            inning: l.inning,
            turn: l.turn,
            attacker: l.attacker,
            scoreA: l.score.A,
            scoreB: l.score.B,
            outs: l.queue.length,
          }));
          const fr = {
            winner, totalA, totalB, teamAName, teamBName,
            inning1Breakdown: breakdown(all.filter(l => l.inning === 1)),
            inning2Breakdown: breakdown(all.filter(l => l.inning === 2)),
            allTurns: breakdown(all),
          };

          if (backendMatchId) {
            isOfflineMode()
              .then((offline) => {
                if (offline) return null;
                const winnerCode = winner === teamAName ? 1 : winner === teamBName ? 2 : 0;
                return submitMatchResult(backendMatchId, {
                  team_a_score: totalA,
                  team_b_score: totalB,
                  winner: winnerCode,
                  final_result: fr,
                  match_log: updated,
                });
              })
              .catch(e => console.warn('[useScorerState] API submit_result error:', e));
          }

          // Also update AsyncStorage — include finalResult so HomeScreen
          // Offline Mode: also store match result locally in a dedicated bucket.
          if (matchId) {
            isOfflineMode()
              .then((offline) => {
                if (!offline) return null;
                return upsertOfflineMatchResult({
                  match_id: matchId,
                  team_a: teamAName,
                  team_b: teamBName,
                  innings_data: updated,
                  result: fr,
                  timestamp: new Date().toISOString(),
                });
              })
              .catch(() => { });
          }

          // can show the result modal without a server round-trip.
          if (matchId) {
            loadMatchById(matchId).then(m => {
              if (m) saveMatch({
                ...m,
                status:      'completed',
                completedAt: new Date().toISOString(),
                finalResult: fr,          // ← BUG FIX: was missing, caused HomeScreen result modal to never open
                matchLog:    updated,     // ← BUG FIX: also persist matchLog for Excel export from HomeScreen
              }).catch(() => { });
            }).catch(() => { });
          }
        }, 100);

        return updated;
      }

      // Advance to next turn — reset all per-turn state
      setPhase('playing');
      setInning(nextState.inning);
      setTurn(nextState.turn);
      setElapsed(0);
      setTurnEnded(false);
      setIsRunning(false);
      setTurnScores({ A: 0, B: 0 });
      setBatchTemplates([[], [], []]);
      setBatches([emptyBatch(), emptyBatch(), emptyBatch()]);
      setActiveBatchIdx(0);
      setActiveSlotIdx(0);
      setCycleCount(0);
      setQueue([]);
      lastTap.current = {};

      return updated;
    });
  }, [inning, turn, attackingTeam, turnScores, queue, matchId, teamAName, teamBName, backendMatchId]);

  // ─────────────────────────────────────────────────────────────────────────
  // ADD DEFENDER MODAL
  // ─────────────────────────────────────────────────────────────────────────

  const openAddModal = useCallback((batchIdx) => {
    const alreadySet = batchTemplates[batchIdx]?.length === 3;
    if (alreadySet) {
      // Batch already locked — open in view-only mode (no picking)
      setPickedJerseys(batchTemplates[batchIdx]);   // show existing selection
      setAddModal({ open: true, batchIdx, viewOnly: true });
    } else {
      setPickedJerseys([]);
      setAddModal({ open: true, batchIdx, viewOnly: false });
    }
  }, [batchTemplates]);

  const closeAddModal = useCallback(() => {
    setAddModal({ open: false, batchIdx: null });
    setPickedJerseys([]);
  }, []);

  const togglePick = useCallback((jersey) => {
    setPickedJerseys(prev => {
      if (prev.includes(jersey)) return prev.filter(j => j !== jersey);
      if (prev.length >= 3) return prev;
      return [...prev, jersey];
    });
  }, []);

  // Jerseys locked in templates cannot be selected again for another batch
  const usedJerseys = useMemo(
    () => batchTemplates.flat().filter(Boolean),
    [batchTemplates]
  );

  const confirmBatch = useCallback(() => {
    if (pickedJerseys.length !== 3) return;
    const { batchIdx } = addModal;

    // Lock jerseys into template (permanent for this turn)
    setBatchTemplates(prev => {
      const c = [...prev];
      c[batchIdx] = [...pickedJerseys];
      return c;
    });

    // Build fresh live player state
    const players = pickedJerseys.map((j, i) => ({
      ...makePlayer(j),
      isActive: i === 0,
    }));
    setBatches(prev => {
      const c = [...prev];
      c[batchIdx] = players;
      return c;
    });

    if (batchIdx === activeBatchIdx) setActiveSlotIdx(0);
    closeAddModal();
  }, [pickedJerseys, addModal, activeBatchIdx, closeAddModal]);

  // ─────────────────────────────────────────────────────────────────────────
  // BATCH ADVANCE — loops 0→1→2→0→1→2 until turn ends
  // Fresh player objects each cycle (visual reset — isOut=false, elapsed=0)
  // ─────────────────────────────────────────────────────────────────────────

  const advanceToNextBatch = useCallback((currentBatchIdx, currentCycle) => {
    const nextBatchIdx = (currentBatchIdx + 1) % 3;
    const newCycle = nextBatchIdx === 0 ? currentCycle + 1 : currentCycle;
    const nextJerseys = batchTemplates[nextBatchIdx];

    if (!nextJerseys || nextJerseys.length === 0) return; // not yet assigned

    // Visual + state reset for this batch's next cycle
    const freshPlayers = nextJerseys.map((j, i) => ({
      ...makePlayer(j),
      isActive: i === 0,
    }));

    setBatches(prev => {
      const c = [...prev];
      c[nextBatchIdx] = freshPlayers;
      return c;
    });
    setActiveBatchIdx(nextBatchIdx);
    setActiveSlotIdx(0);
    setCycleCount(newCycle);
  }, [batchTemplates]);

  // ─────────────────────────────────────────────────────────────────────────
  // DEFENDER TAP  (single = switch chase target, double = OUT)
  // ─────────────────────────────────────────────────────────────────────────

  const handleDefenderTap = useCallback((slotIdx) => {
    // Only allow taps during active play
    if (!isRunning || phase !== 'playing') return;

    const player = batches[activeBatchIdx]?.[slotIdx];
    if (!player || player.isOut) return;

    const now = Date.now();
    // Key includes cycleCount so same slot in different cycles doesn't share tap state
    const key = `${activeBatchIdx}_${slotIdx}_${cycleCount}`;

    if (now - (lastTap.current[key] ?? 0) < DOUBLE_TAP_MS) {
      // ══════════════════════════════════════════
      // DOUBLE TAP → mark player OUT
      // ══════════════════════════════════════════
      lastTap.current[key] = 0;

      // outTime = player's OWN personal elapsed (NOT global turn timer)
      const personalRunTime = player.elapsed;

      setBatches(prev => {
        const copy = prev.map(b => [...b]);
        const batch = copy[activeBatchIdx];

        // Freeze the out player
        batch[slotIdx] = {
          ...batch[slotIdx],
          isOut: true,
          outTime: personalRunTime,
          isActive: false,
        };

        // Move chase to next alive player
        const nextAlive = batch.findIndex((p, i) => i !== slotIdx && p && !p.isOut);
        if (nextAlive !== -1) {
          batch[nextAlive] = { ...batch[nextAlive], isActive: true };
          setActiveSlotIdx(nextAlive);
        }

        copy[activeBatchIdx] = batch;
        return copy;
      });

      // Add OUT to queue — unique stable ID, no duplicate key issues
      const queueId = nextQid();
      setQueue(prev => [{
        id: queueId,        // ← stable unique React key
        jersey: player.jersey,
        outTime: personalRunTime, // ← personal run time, frozen permanently
        batchIdx: activeBatchIdx,
        slotIdx,
        cycleNum: cycleCount,     // ← which loop cycle this happened in
        wicket: null,
      }, ...prev]);

      // Score +1 for attacking team
      setTurnScores(prev => ({
        ...prev,
        [attackingTeam]: prev[attackingTeam] + 1,
      }));

      // After state settles, check if whole batch is OUT → loop to next
      setTimeout(() => {
        setBatches(prev => {
          const allOut = prev[activeBatchIdx].every(p => !p || p.isOut);
          if (allOut) advanceToNextBatch(activeBatchIdx, cycleCount);
          return prev;
        });
      }, 60);

    } else {
      // ══════════════════════════════════════════
      // SINGLE TAP → switch active chase target
      // Previous player's timer stops; new player's timer resumes from stored elapsed
      // ══════════════════════════════════════════
      lastTap.current[key] = now;

      setActiveSlotIdx(slotIdx);
      setBatches(prev => {
        const c = prev.map(b => [...b]);
        c[activeBatchIdx] = c[activeBatchIdx].map((p, i) =>
          p ? { ...p, isActive: i === slotIdx } : p
        );
        return c;
      });
    }
  }, [isRunning, phase, batches, activeBatchIdx, cycleCount, attackingTeam, advanceToNextBatch]);

  // ─────────────────────────────────────────────────────────────────────────
  // WICKET MODAL
  // Keyed by queue item's stable ID (not array index)
  // ─────────────────────────────────────────────────────────────────────────

  const openWicketModal = useCallback((qId) => {
    const item = queue.find(q => q.id === qId);
    if (!item) return;
    // ✅ FIX: outFrozen=true when a WICKET (not warning) is already saved.
    //   This lets the user add/change a warning AFTER an out is recorded,
    //   while keeping wicket type + attacker fields locked.
    const hasOut      = !!item.wicket;
    const isWarnType  = item.wicket ? WARNING_CODES.has(item.wicket.type) : false;
    // outFrozen = wicket is saved AND it was a real out (not a warning entry)
    const outFrozen   = hasOut && !isWarnType;

    setWicketModal({
      open: true,
      qId,
      type:      item.wicket?.type           ?? null,
      attacker:  item.wicket?.attackerJersey ?? null,
      frozen:    hasOut,      // legacy compat
      outFrozen,              // new split-frozen flag
    });
  }, [queue]);

  const closeWicketModal = useCallback(() =>
    setWicketModal({ open: false, qId: null, type: null, attacker: null, frozen: false, outFrozen: false }),
    []);

  const setWType = useCallback(t => setWicketModal(p => ({ ...p, type: t })), []);
  const setWAttacker = useCallback(a => setWicketModal(p => ({ ...p, attacker: a })), []);
  // Full edit — clears both frozen flags so all fields are editable
  const enableWicketEdit = useCallback(() => setWicketModal(p => ({ ...p, frozen: false, outFrozen: false })), []);

  // Warning-type codes — these do NOT need an attacker selected
  const WARNING_CODES = new Set(['W', 'Y', 'F']);

  const saveWicket = useCallback((warningReason) => {
    const { qId, type, attacker, outFrozen } = wicketModal;
    if (!qId || !type) return;
    const isWarning = WARNING_CODES.has(type);
    // Attacker is required for wickets, but NOT for warnings
    if (!isWarning && !attacker) return;
    setQueue(prev =>
      prev.map(q => {
        if (q.id !== qId) return q;
        // ✅ FIX: if outFrozen and this is a warning being added AFTER an out,
        //   merge warning into existing wicket data instead of replacing it.
        if (outFrozen && isWarning && q.wicket) {
          return {
            ...q,
            wicket: {
              ...q.wicket,   // preserve existing out type + attacker
              warningType: type,
              warningReason: warningReason || undefined,
            },
          };
        }
        return {
          ...q,
          wicket: {
            type,
            attackerJersey: isWarning ? null : attacker,
            ...(isWarning && warningReason ? { warningReason } : {}),
          },
        };
      })
    );
    closeWicketModal();
  }, [wicketModal, closeWicketModal]);

  // ─────────────────────────────────────────────────────────────────────────
  // QUEUE ROWS — grouped by (batchIdx + cycleNum), most recent first
  // rowKey = "batchIdx_cycleNum" — unique, stable React key for each row
  // ─────────────────────────────────────────────────────────────────────────

  const queueRows = useCallback(() => {
    const groups = {};
    queue.forEach(item => {
      const k = `${item.batchIdx}_${item.cycleNum ?? 0}`;
      if (!groups[k]) {
        groups[k] = {
          rowKey: k,
          batchIdx: item.batchIdx,
          cycleNum: item.cycleNum ?? 0,
          items: [],
        };
      }
      groups[k].items.push(item);
    });

    return Object.values(groups)
      .sort((a, b) => b.cycleNum - a.cycleNum || b.batchIdx - a.batchIdx)
      .map(g => ({
        ...g,
        allFilled: g.items.length === 3 && g.items.every(i => i.wicket),
      }));
  }, [queue]);

  // submitBatchRow: called from PlayerQueue SUBMIT button
  // Returns true if all 3 in the row have wicket details
  const submitBatchRow = useCallback((rowKey) => {
    const row = queueRows().find(r => r.rowKey === rowKey);
    return row?.allFilled ?? false;
  }, [queueRows]);

  // ─────────────────────────────────────────────────────────────────────────
  // WARNING INDICATOR — set of jerseys that have received a warning this turn
  // Used by ActiveDefenser / Batches to show a ⚠️ badge
  // ─────────────────────────────────────────────────────────────────────────
  const WARNING_TYPE_SET = new Set(['W', 'Y', 'F']);
  const warningsByJersey = useMemo(() => {
    const set = new Set();
    queue.forEach(item => {
      if (item.wicket && WARNING_TYPE_SET.has(item.wicket.type)) {
        set.add(item.jersey);
      }
    });
    return set;
  }, [queue]);

  // ─────────────────────────────────────────────────────────────────────────
  // FINAL RESULT — computed only when phase === 'matchOver'
  // ─────────────────────────────────────────────────────────────────────────

  const finalResult = useMemo(() => {
    if (phase !== 'matchOver') return null;

    const all = matchLog;
    const inning1L = all.filter(l => l.inning === 1);
    const inning2L = all.filter(l => l.inning === 2);

    const sumScore = (logs, team) =>
      logs.reduce((s, l) => s + (l.score[team] ?? 0), 0);

    const totalA = sumScore(all, 'A');
    const totalB = sumScore(all, 'B');

    const winner = totalA > totalB ? teamAName
      : totalB > totalA ? teamBName
        : 'Draw';

    const breakdown = (logs) => logs.map(l => ({
      inning: l.inning,
      turn: l.turn,
      attacker: l.attacker === 'A' ? teamAName : teamBName,
      scoreA: l.score.A,
      scoreB: l.score.B,
      outs: l.queue.length,
    }));

    return {
      winner,
      totalA,
      totalB,
      teamAName,
      teamBName,
      inning1Breakdown: breakdown(inning1L),
      inning2Breakdown: breakdown(inning2L),
      allTurns: breakdown(all),
      // Include full queue details for each turn (wicket details)
      allLogs: all,
    };
  }, [phase, matchLog, teamAName, teamBName]);

  // ─────────────────────────────────────────────────────────────────────────
  // RETURN — everything the UI needs, nothing else
  // ─────────────────────────────────────────────────────────────────────────

  return {
    // ── Timer ──────────────────────────────────────────────────────────────
    elapsed, isRunning, turnEnded, totalSecs, fmt,
    startTimer, pauseTimer, resetTimer, endTurn,

    // ── Phase & flow ───────────────────────────────────────────────────────
    // phase: 'playing' | 'timeUp' | 'filling' | 'reviewing' | 'matchOver'
    phase,
    missingWicketCount,
    dismissToFill,          // TimeUpModal "Fill Wicket Details" btn
    reopenTimeUp,           // filling-phase "Continue" banner btn
    requestReview,          // TimeUpModal "Review & Continue" btn (when count=0)
    reviewOpen,
    closeReviewModal,       // Review modal "← Back"
    confirmTurnAndAdvance,  // Review modal "Confirm & Save"

    // ── Match meta ─────────────────────────────────────────────────────────
    inning, turn,
    scoreA: cumulativeScores.A,
    scoreB: cumulativeScores.B,
    turnScoreA: turnScores.A,
    turnScoreB: turnScores.B,
    teamAName, teamBName,
    attackingTeam, defendingTeam,
    attackingName, defendingName,
    attackingPlayers, defendingPlayers,

    // ── Batches & active defenders ─────────────────────────────────────────
    batches, activeBatchIdx, activeSlotIdx, cycleCount,

    // ── Add Defender modal ─────────────────────────────────────────────────
    addModal, pickedJerseys, usedJerseys,
    openAddModal, closeAddModal, togglePick, confirmBatch,
    batchTemplates,          // ← needed by screen to detect locked batches
    hasAnyBatch,             // ← used to style/disable START
    noBatchAlert, dismissNoBatchAlert,  // ← no-batch popup

    // ── Tap handler ────────────────────────────────────────────────────────
    handleDefenderTap,

    // ── Queue ──────────────────────────────────────────────────────────────
    queue, queueRows, submitBatchRow,

    // ── Wicket modal ───────────────────────────────────────────────────────
    wicketModal,
    openWicketModal, closeWicketModal,
    setWType, setWAttacker, saveWicket, enableWicketEdit,
    warningsByJersey,        // ← Set<string> of jerseys with warnings this turn

    // ── Final result ───────────────────────────────────────────────────────
    finalResult,
  };
};
