// Shared evidence helpers. Attempts stay in the append-only listening history;
// nothing here scores a learner or changes the round state machines.
const REVISIT_HOURS = 24;
const HOUR_MS = 3600 * 1000;

function recordAttempt(fields) {
  state.listeningAttempts ||= [];
  const row = { at: new Date().toISOString(), ...fields };
  state.listeningAttempts.push(row);
  return row;
}

// Decide whether the fixed recordings can be revisited. Rows without a phase are
// older practice attempts. A revisit only means "same material", never transfer.
function revisitStatus(rows, now = Date.now()) {
  const usable = (rows || []).filter(row => row && typeof row.at === 'string' && !Number.isNaN(Date.parse(row.at)));
  const practice = usable.filter(row => row.phase !== 'revisit');
  if (!practice.length) return { state: 'none' };
  const first = Math.min(...practice.map(row => Date.parse(row.at)));
  const revisits = usable.filter(row => row.phase === 'revisit').map(row => Date.parse(row.at));
  if (revisits.length) {
    const last = Math.max(...revisits);
    if (now - last < REVISIT_HOURS * HOUR_MS) return { state: 'recent', hours: (now - last) / HOUR_MS };
  }
  const elapsed = now - first;
  if (elapsed >= REVISIT_HOURS * HOUR_MS) return { state: 'due', hours: elapsed / HOUR_MS };
  return { state: 'wait', hours: (REVISIT_HOURS * HOUR_MS - elapsed) / HOUR_MS };
}
