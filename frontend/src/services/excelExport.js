// src/services/excelExport.js
//
// ✅ FIX: import from "expo-file-system/legacy" — this is the ONLY change
//         needed to silence the deprecation error in Expo SDK 54.
//         The /legacy sub-path re-exports the classic API (writeAsStringAsync,
//         cacheDirectory, EncodingType) without the deprecation wrapper.
//
// Dependencies (all included in managed Expo — no extra native linking):
//   expo-file-system   expo-sharing   xlsx

import * as XLSX      from 'xlsx';
// ✅ Import from /legacy to avoid Expo SDK 54 deprecation warning.
//    EncodingType enum is NOT reliably exported from /legacy, so we use
//    the string literal 'base64' directly everywhere (fully supported by Expo docs).
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing   from 'expo-sharing';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const fmt = (secs) => {
  const v = Math.max(0, secs ?? 0);
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`;
};

// ─────────────────────────────────────────────────────────────────────────────
// exportMatchToExcel
// Builds the workbook in memory and returns { success, fileName, base64 }.
// Pure data — no file I/O here. Call saveAndShareExcel() afterwards.
// ─────────────────────────────────────────────────────────────────────────────
export const exportMatchToExcel = async ({ match, finalResult, matchLog = [] }) => {
  try {
    const wb        = XLSX.utils.book_new();
    const teamAName = finalResult?.teamAName ?? match?.form?.teamA ?? 'Team A';
    const teamBName = finalResult?.teamBName ?? match?.form?.teamB ?? 'Team B';
    const matchId   = match?.id ?? match?.matchId ?? `match_${Date.now()}`;

    // ── Sheet 1: Match Overview ──────────────────────────────────────────────
    const createdDate = match?.createdAt?.seconds
      ? new Date(match.createdAt.seconds * 1000).toLocaleDateString()
      : match?.createdAt
        ? new Date(match.createdAt).toLocaleDateString()
        : new Date().toLocaleDateString();

    const tossWinner =
      match?.toss?.tossWonBy === 'teamA' ? teamAName : teamBName;

    const overview = [
      ['KHO KHO SCORER — MATCH REPORT'],
      [],
      ['Match ID',             matchId],
      ['Date',                 createdDate],
      [],
      ['Team A',               teamAName],
      ['Team B',               teamBName],
      [],
      ['Toss Won By',          tossWinner],
      ['Toss Decision',        match?.toss?.captainChoice ?? ''],
      ['Match Timing',         match?.form?.matchTiming   ?? ''],
      [],
      ['Total Score — Team A', finalResult?.totalA ?? 0],
      ['Total Score — Team B', finalResult?.totalB ?? 0],
      ['Winner',               finalResult?.winner ?? ''],
    ];
    const ws1 = XLSX.utils.aoa_to_sheet(overview);
    ws1['!cols'] = [{ wch: 26 }, { wch: 32 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Match Overview');

    // ── Sheet 2: Turn Breakdown ──────────────────────────────────────────────
    const turnRows = [[
      'Inning', 'Turn', 'Attacking Team',
      `${teamAName} Score`, `${teamBName} Score`, 'Total Outs',
    ]];
    matchLog.forEach(l => {
      turnRows.push([
        `Inning ${l.inning}`,
        `Turn ${l.turn}`,
        l.attacker === 'A' ? teamAName : teamBName,
        l.score?.A ?? 0,
        l.score?.B ?? 0,
        (l.queue ?? []).length,
      ]);
    });
    turnRows.push([]);
    turnRows.push([
      'TOTAL', '', '',
      finalResult?.totalA ?? 0,
      finalResult?.totalB ?? 0,
      matchLog.reduce((s, l) => s + (l.queue ?? []).length, 0),
    ]);
    const ws2 = XLSX.utils.aoa_to_sheet(turnRows);
    ws2['!cols'] = [
      { wch: 12 }, { wch: 8 }, { wch: 22 },
      { wch: 18 }, { wch: 18 }, { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(wb, ws2, 'Turn Breakdown');

    // ── Sheet 3: Wicket Details ──────────────────────────────────────────────
    const wicketRows = [[
      'Inning', 'Turn', 'Batch', 'Cycle',
      'Jersey', 'Run Time', 'Wicket Type', 'Out By (Attacker)', 'Warning Reason',
    ]];
    matchLog.forEach(l => {
      (l.queue ?? []).forEach(item => {
        wicketRows.push([
          `Inning ${l.inning}`,
          `Turn ${l.turn}`,
          `Batch ${(item.batchIdx ?? 0) + 1}`,
          `Cycle ${(item.cycleNum ?? 0) + 1}`,
          `#${item.jersey}`,
          fmt(item.outTime),
          item.wicket?.type            ?? '—',
          item.wicket?.attackerJersey  ? `#${item.wicket.attackerJersey}` : '—',
          item.wicket?.warningReason   ?? '',
        ]);
      });
    });
    const ws3 = XLSX.utils.aoa_to_sheet(wicketRows);
    ws3['!cols'] = [
      { wch: 12 }, { wch: 8 }, { wch: 10 }, { wch: 8 },
      { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 22 }, { wch: 22 },
    ];
    XLSX.utils.book_append_sheet(wb, ws3, 'Wicket Details');

    // ── Sheet 4: Players ─────────────────────────────────────────────────────
    const playerRows = [['Team', 'Jersey', 'Name', 'Type']];
    (match?.substitutes?.teamA ?? []).forEach(p => {
      playerRows.push([
        teamAName, p.id, p.name ?? '',
        p.isSubstitute ? 'Substitute' : 'Main',
      ]);
    });
    (match?.substitutes?.teamB ?? []).forEach(p => {
      playerRows.push([
        teamBName, p.id, p.name ?? '',
        p.isSubstitute ? 'Substitute' : 'Main',
      ]);
    });
    const ws4 = XLSX.utils.aoa_to_sheet(playerRows);
    ws4['!cols'] = [{ wch: 22 }, { wch: 8 }, { wch: 24 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws4, 'Players');

    // ── Generate base64 ──────────────────────────────────────────────────────
    const safeId   = String(matchId).replace(/[^a-zA-Z0-9_-]/g, '_');
    const today    = new Date().toISOString().slice(0, 10);
    const fileName = `KhoKho_${safeId}_${today}.xlsx`;
    const base64   = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });

    return { success: true, fileName, base64 };

  } catch (err) {
    console.error('[ExcelExport] exportMatchToExcel failed:', err);
    return { success: false, error: String(err?.message ?? err) };
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// saveAndShareExcel
// Writes base64 to the app cache dir then opens the native share sheet.
// Uses expo-file-system/legacy (no deprecation) + expo-sharing.
// ─────────────────────────────────────────────────────────────────────────────
export const saveAndShareExcel = async ({ base64, fileName }) => {
  try {
    // cacheDirectory is writable without any permissions on both iOS & Android
    const cacheUri = `${FileSystem.cacheDirectory}${fileName}`;

    await FileSystem.writeAsStringAsync(cacheUri, base64, {
      encoding: 'base64',   // ← BUG FIX: FileSystem.EncodingType is undefined from /legacy
                            //   String literal 'base64' is always safe (Expo docs confirm this)
    });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      return { success: false, error: 'Sharing is not available on this device.' };
    }

    await Sharing.shareAsync(cacheUri, {
      mimeType:    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      dialogTitle: 'Save or share match report',
      UTI:         'com.microsoft.excel.xlsx', // iOS hint
    });

    return { success: true, path: cacheUri };

  } catch (err) {
    // User dismissed the share sheet — treat as success
    const msg = String(err?.message ?? err ?? '');
    if (
      msg.includes('User did not share') ||
      msg.toLowerCase().includes('cancel') ||
      err?.code === 'ERR_SHARING_FAILED'
    ) {
      return { success: true };
    }
    console.error('[ExcelExport] saveAndShareExcel failed:', err);
    return { success: false, error: msg };
  }
};
