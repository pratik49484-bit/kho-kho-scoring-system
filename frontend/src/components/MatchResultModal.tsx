// src/components/MatchResultModal.tsx
//
// ✅ Fixed crash: "Text strings must be rendered within a <Text> component"
//    Cause: stray {/* comment */} node after )} inside JSX — removed.
// ✅ Fixed slow load: when displayResult is missing (completed match opened from
//    HomeScreen), we now lazily fetch the scorer document from backend API so the
//    result is always shown without making the user wait on the list screen.
// ✅ Export to Excel still works from both Scorer (live) and HomeScreen (stored).

import React, { useState, useEffect } from 'react';
import {
  Modal, View, Text, TouchableOpacity,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { downloadMatchExcel, fetchScorerByMatchId } from '../services/api';
import { isOfflineMode } from '../services/offline';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface TurnBreakdown {
  inning:   number;
  turn:     number;
  attacker: string;
  scoreA:   number;
  scoreB:   number;
  outs:     number;
}

interface FinalResult {
  winner:            string;
  totalA:            number;
  totalB:            number;
  teamAName:         string;
  teamBName:         string;
  inning1Breakdown:  TurnBreakdown[];
  inning2Breakdown:  TurnBreakdown[];
  allTurns:          TurnBreakdown[];
  allLogs?:          any[];
}

interface MatchResultModalProps {
  visible:  boolean;
  result:   FinalResult | null;   // populated when called from live Scorer
  match?:   any;                  // full match object (HomeScreen path)
  onGoHome: () => void;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers — build FinalResult from a scorer backend API document
// The scorer doc shape: { winner, totalScoreA, totalScoreB, teamAName, teamBName,
//                         fullTurnBreakdown[], finalResult?, matchLog? }
// ─────────────────────────────────────────────────────────────────────────────

function buildResultFromScorerDoc(doc: any, match?: any): FinalResult | null {
  if (!doc) return null;

  const teamAName = doc.teamAName ?? match?.form?.teamA ?? 'Team A';
  const teamBName = doc.teamBName ?? match?.form?.teamB ?? 'Team B';

  // ── Prefer the pre-built breakdown arrays saved by api service ────────
  // api service stores inning1Breakdown / inning2Breakdown directly on the
  // scorer doc (set from finalResult when the match completes).
  const inning1 = (doc.inning1Breakdown ?? []) as TurnBreakdown[];
  const inning2 = (doc.inning2Breakdown ?? []) as TurnBreakdown[];

  // If those are empty, reconstruct from fullTurnBreakdown.
  // ✅ FIX: api service stores the field as 'outs', not 'totalOuts'.
  // ✅ FIX: attacker in fullTurnBreakdown is already a team-name string (not 'A'/'B')
  //         because api service maps it via log.attacker directly.
  const rebuildTurns = (inning1.length === 0 && inning2.length === 0)
    ? (doc.fullTurnBreakdown ?? []).map((t: any) => ({
        inning:   t.inning,
        turn:     t.turn,
        attacker: t.attacker === 'A' ? teamAName   // handle both raw 'A'/'B' and full names
                : t.attacker === 'B' ? teamBName
                : t.attacker,
        scoreA:   t.scoreA ?? 0,
        scoreB:   t.scoreB ?? 0,
        outs:     t.outs ?? t.totalOuts ?? 0,       // ✅ FIX: field is 'outs' not 'totalOuts'
      }))
    : [];

  const builtInning1 = inning1.length > 0 ? inning1 : rebuildTurns.filter((t: any) => t.inning === 1);
  const builtInning2 = inning2.length > 0 ? inning2 : rebuildTurns.filter((t: any) => t.inning === 2);
  const allTurns     = [...builtInning1, ...builtInning2];

  // ── matchLog for Excel / PlayerOutBlock ───────────────────────────────────
  // ✅ FIX: scorer doc has no 'matchLog' field. The queue data lives in
  //         batchHistory[].queue — reconstruct allLogs from it.
  const allLogs = (doc.batchHistory ?? []).map((b: any) => ({
    inning:   b.inning,
    turn:     b.turn,
    attacker: b.attacker ?? '',
    queue:    b.queue ?? [],
    score:    { A: 0, B: 0 },   // score not stored per-turn in batchHistory; use breakdown
  }));

  return {
    winner:            doc.winner            ?? 'Unknown',
    totalA:            doc.totalScoreA       ?? 0,
    totalB:            doc.totalScoreB       ?? 0,
    teamAName,
    teamBName,
    inning1Breakdown:  builtInning1,
    inning2Breakdown:  builtInning2,
    allTurns,
    allLogs,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function InningBlock({
  title, turns, teamAName, teamBName,
}: {
  title: string; turns: TurnBreakdown[];
  teamAName: string; teamBName: string;
}) {
  if (!turns || turns.length === 0) return null;
  return (
    <View className="mb-5">
      <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-500">
        {title}
      </Text>
      {turns.map(t => (
        <View key={`${t.inning}-${t.turn}`} className="mb-2 rounded-xl bg-gray-50 p-3">
          <View className="mb-1 flex-row items-center justify-between">
            <Text className="text-xs font-semibold text-gray-500">
              Turn {t.turn} · {t.attacker} attacks
            </Text>
            <Text className="text-xs text-gray-400">{t.outs} outs</Text>
          </View>
          <View className="flex-row gap-3">
            <View className="flex-1 items-center rounded-lg bg-white p-2">
              <Text style={{ fontSize: 9 }} className="text-gray-500">{teamAName}</Text>
              <Text className="text-lg font-black text-gray-800">
                {String(t.scoreA).padStart(2, '0')}
              </Text>
            </View>
            <View className="flex-1 items-center rounded-lg bg-white p-2">
              <Text style={{ fontSize: 9 }} className="text-gray-500">{teamBName}</Text>
              <Text className="text-lg font-black text-gray-800">
                {String(t.scoreB).padStart(2, '0')}
              </Text>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

function PlayerOutBlock({ allLogs }: { allLogs: any[] }) {
  if (!allLogs || allLogs.length === 0) return null;
  const relevantLogs = allLogs.filter(l => l.queue && l.queue.length > 0);
  if (relevantLogs.length === 0) return null;

  return (
    <View className="mb-5 mt-2">
      <Text className="mb-2 text-xs font-bold uppercase tracking-widest text-gray-500">
        Player Wicket Details
      </Text>
      {relevantLogs.map((log, i) => (
        <View key={`log-${i}`} className="mb-3 rounded-xl bg-gray-50 p-3">
          <Text className="mb-2 text-xs font-semibold text-gray-500">
            Inning {log.inning} · Turn {log.turn} ({log.attacker} attacks)
          </Text>
          {log.queue.map((q: any, j: number) => (
            <View
              key={`q-${j}`}
              className="flex-row items-center justify-between border-b border-gray-200/50 py-1.5"
            >
              <View className="flex-row items-center gap-2">
                <View className="h-7 w-7 items-center justify-center rounded-full bg-red-100">
                  <Text className="text-xs font-black text-red-600">{q.jersey}</Text>
                </View>
                <View>
                  <Text className="text-xs font-semibold text-gray-700">
                    {q.wicket?.attackerJersey
                      ? `Out by #${q.wicket.attackerJersey}`
                      : q.wicket?.type ?? 'Pending'}
                  </Text>
                  <Text style={{ fontSize: 9 }} className="text-gray-400">
                    {q.wicket?.type ?? '—'}
                    {q.wicket?.warningReason ? `  ·  ${q.wicket.warningReason}` : ''}
                  </Text>
                </View>
              </View>
              <Text className="text-xs font-medium text-gray-500">
                {q.outTime != null ? `${q.outTime}s` : '—'}
              </Text>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────

export default function MatchResultModal({
  visible, result, match, onGoHome,
}: MatchResultModalProps) {

  const [exporting, setExporting]       = useState(false);
  const [fetchedResult, setFetchedResult] = useState<FinalResult | null>(null);
  const [fetching, setFetching]         = useState(false);
  const [fetchError, setFetchError]     = useState<string | null>(null);

  // ── Resolve which result to display ────────────────────────────────────────
  // Priority: live `result` prop → match.finalResult → fetched from backend API
  const displayResult: FinalResult | null =
    result ??
    (match?.finalResult as FinalResult | null) ??
    fetchedResult;

  // ── Fetch from backend API when modal opens and we don't have result data ────
  useEffect(() => {
    if (!visible) return;
    if (displayResult) return;            // already have data — no fetch needed

    const matchId =
      typeof match?.backendMatchId === 'number'
        ? match.backendMatchId
        : match?.id ?? match?.matchId;
    if (!matchId) {
      setFetchError('Match ID not found.');
      return;
    }

    let cancelled = false;
    setFetching(true);
    setFetchError(null);

    isOfflineMode()
      .then((offline) => {
        if (offline) {
          setFetchError('Result not available offline for this match.');
          return null;
        }
        return fetchScorerByMatchId(matchId);
      })
      .then(scorerDoc => {
        if (cancelled) return;
        if (!scorerDoc) return;
        const built = buildResultFromScorerDoc(scorerDoc, match);
        if (built) {
          setFetchedResult(built);
        } else {
          setFetchError('Result data not found for this match.');
        }
      })
      .catch(err => {
        if (cancelled) return;
        console.error('[MatchResultModal] backend API fetch error:', err);
        setFetchError('Failed to load result. Please check your connection.');
      })
      .finally(() => {
        if (!cancelled) setFetching(false);
      });

    return () => { cancelled = true; };
  }, [visible, match?.backendMatchId, match?.id, match?.matchId]);

  // Reset fetched state when modal closes so next open re-fetches cleanly
  useEffect(() => {
    if (!visible) {
      setFetchedResult(null);
      setFetchError(null);
    }
  }, [visible]);

  // ── Export handler ─────────────────────────────────────────────────────────
  const matchLogForExport: any[] =
    (displayResult as any)?.allLogs ?? match?.matchLog ?? [];

  const toNumericId = (value: any): number | null => {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return null;
    return n;
  };

  const handleExport = async () => {
    if (!displayResult) return;
    setExporting(true);
    try {
      const offline = await isOfflineMode();
      const backendMatchId = offline ? null : (toNumericId(match?.backendMatchId) ?? toNumericId(match?.id));
      console.log('[MatchResultModal] Export clicked', {
        offline,
        backendMatchId,
        localMatchId: match?.id,
      });

      if (backendMatchId) {
        const res = await downloadMatchExcel(backendMatchId);
        console.log('[MatchResultModal] Backend export completed', res);
        if (res?.mode === 'saved-only') {
          Alert.alert(
            'Excel Saved',
            `File saved to cache:\n${res.path ?? ''}\nOpen it from your file manager.`
          );
        }
        return;
      }

      // Lazy-load local XLSX fallback only when absolutely needed.
      // This avoids loading xlsx at app startup on Android.
      const { exportMatchToExcel, saveAndShareExcel } = await import('../services/excelExport');
      const buildRes = await exportMatchToExcel({
        match,
        finalResult: displayResult,
        matchLog:    matchLogForExport,
      });
      if (!buildRes.success) {
        Alert.alert('Export Failed', buildRes.error ?? 'Could not build Excel file.');
        return;
      }
      const shareRes = await saveAndShareExcel({
        base64:   buildRes.base64!,
        fileName: buildRes.fileName!,
      });
      if (!shareRes.success) {
        Alert.alert('Share Failed', shareRes.error ?? 'Could not share the file.');
      }
    } catch (err: any) {
      Alert.alert('Export Error', err?.message ?? 'Something went wrong.');
    } finally {
      setExporting(false);
    }
  };

  const isDraw = displayResult?.winner === 'Draw';

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onGoHome}
    >
      <View className="flex-1 bg-white">

        {/* ── Loading state ──────────────────────────────────────────────── */}
        {fetching && (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#0ea5e9" />
            <Text className="mt-3 text-sm text-gray-400">Loading match result…</Text>
          </View>
        )}

        {/* ── Error state ────────────────────────────────────────────────── */}
        {!fetching && fetchError && (
          <View className="flex-1 items-center justify-center px-8">
            <Text className="text-4xl">😕</Text>
            <Text className="mt-3 text-center text-base font-bold text-gray-700">
              Could not load result
            </Text>
            <Text className="mt-1 text-center text-sm text-gray-400">{fetchError}</Text>
            <TouchableOpacity
              onPress={onGoHome}
              className="mt-6 rounded-xl bg-sky-500 px-8 py-3"
              activeOpacity={0.85}
            >
              <Text className="font-bold text-white">Go Back</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ── Result content ─────────────────────────────────────────────── */}
        {!fetching && !fetchError && displayResult && (
          <ScrollView
            contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
            showsVerticalScrollIndicator={false}
          >
            {/* Trophy */}
            <Text className="mt-4 text-center text-6xl">🏆</Text>

            {/* Winner */}
            <Text className="mt-3 text-center text-2xl font-black text-gray-900">
              {isDraw ? "It's a Draw!" : 'Match Complete!'}
            </Text>
            {!isDraw && (
              <Text className="mt-1 text-center text-lg font-bold text-green-600">
                Winner: {displayResult.winner}
              </Text>
            )}

            {/* Total scores */}
            <View className="my-6 flex-row gap-4">
              <View className={`flex-1 items-center rounded-2xl p-4 ${
                displayResult.totalA > displayResult.totalB ? 'bg-green-500' : 'bg-gray-100'
              }`}>
                <Text
                  style={{ fontSize: 10 }}
                  className={`font-bold uppercase ${
                    displayResult.totalA > displayResult.totalB
                      ? 'text-white/80' : 'text-gray-500'
                  }`}
                >
                  {displayResult.teamAName}
                </Text>
                <Text className={`mt-1 text-4xl font-black ${
                  displayResult.totalA > displayResult.totalB
                    ? 'text-white' : 'text-gray-800'
                }`}>
                  {String(displayResult.totalA).padStart(2, '0')}
                </Text>
                <Text
                  style={{ fontSize: 9 }}
                  className={
                    displayResult.totalA > displayResult.totalB
                      ? 'text-white/70' : 'text-gray-400'
                  }
                >
                  total points
                </Text>
              </View>

              <View className={`flex-1 items-center rounded-2xl p-4 ${
                displayResult.totalB > displayResult.totalA ? 'bg-green-500' : 'bg-gray-100'
              }`}>
                <Text
                  style={{ fontSize: 10 }}
                  className={`font-bold uppercase ${
                    displayResult.totalB > displayResult.totalA
                      ? 'text-white/80' : 'text-gray-500'
                  }`}
                >
                  {displayResult.teamBName}
                </Text>
                <Text className={`mt-1 text-4xl font-black ${
                  displayResult.totalB > displayResult.totalA
                    ? 'text-white' : 'text-gray-800'
                }`}>
                  {String(displayResult.totalB).padStart(2, '0')}
                </Text>
                <Text
                  style={{ fontSize: 9 }}
                  className={
                    displayResult.totalB > displayResult.totalA
                      ? 'text-white/70' : 'text-gray-400'
                  }
                >
                  total points
                </Text>
              </View>
            </View>

            {/* Per-inning breakdown */}
            <InningBlock
              title="Inning 1"
              turns={displayResult.inning1Breakdown ?? []}
              teamAName={displayResult.teamAName}
              teamBName={displayResult.teamBName}
            />
            <InningBlock
              title="Inning 2"
              turns={displayResult.inning2Breakdown ?? []}
              teamAName={displayResult.teamAName}
              teamBName={displayResult.teamBName}
            />

            {/* Per-player wicket details */}
            <PlayerOutBlock allLogs={(displayResult as any).allLogs ?? []} />

            {/* Actions */}
            <View className="mt-4 gap-3">
              <TouchableOpacity
                onPress={handleExport}
                disabled={exporting}
                className={`flex-row items-center justify-center rounded-2xl py-4 ${
                  exporting ? 'bg-emerald-300' : 'bg-emerald-500'
                }`}
                activeOpacity={0.85}
              >
                {exporting ? (
                  <View className="flex-row items-center gap-2">
                    <ActivityIndicator color="white" size="small" />
                    <Text className="text-base font-bold text-white">Exporting…</Text>
                  </View>
                ) : (
                  <Text className="text-base font-bold text-white">
                    📊 Export to Excel
                  </Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onGoHome}
                className="rounded-2xl bg-sky-500 py-4"
                activeOpacity={0.85}
              >
                <Text className="text-center text-base font-bold text-white">
                  🏠 Go to Home
                </Text>
              </TouchableOpacity>
            </View>

          </ScrollView>
        )}

      </View>
    </Modal>
  );
}
