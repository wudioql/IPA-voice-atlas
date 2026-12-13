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
// older practice attempts. Eligibility is spacing from the last exposure of this
// material, so a round done just now never invites an immediate "revisit".
// A revisit only means "same material", never transfer.
function revisitStatus(rows, now = Date.now()) {
  const usable = (rows || []).filter(row => row && typeof row.at === 'string' && !Number.isNaN(Date.parse(row.at)));
  const practice = usable.filter(row => row.phase !== 'revisit');
  if (!practice.length) return { state: 'none' };
  const practiceAt = Math.max(...practice.map(row => Date.parse(row.at)));
  const revisits = usable.filter(row => row.phase === 'revisit').map(row => Date.parse(row.at));
  const revisitAt = revisits.length ? Math.max(...revisits) : null;
  const last = revisitAt === null ? practiceAt : Math.max(practiceAt, revisitAt);
  const elapsed = now - last;
  if (elapsed >= REVISIT_HOURS * HOUR_MS) return { state: 'due', hours: elapsed / HOUR_MS };
  if (revisitAt === last) return { state: 'recent', hours: elapsed / HOUR_MS };
  return { state: 'wait', hours: (REVISIT_HOURS * HOUR_MS - elapsed) / HOUR_MS };
}
