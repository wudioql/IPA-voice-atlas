// Display slots for fixed-choice questions. Progress always stores the canonical
// option index and its text, never the letter a learner happened to see.
// New questions must register a slot here; the browser test checks the balance.
const QUIZ_SLOTS = {
  q1: 2, q2: 0, q3: 1, q4: 0, q5: 2, q6: 1, q7: 0,
  codaq1: 1, codaq2: 2, codaq3: 0,
  qzh1: 2, qzh2: 1, qzh3: 0, qzh4: 2,
  en1: 0, en2: 1,
  qja1: 2, qja2: 0, qja3: 1, qja4: 2, qja5: 0,
  zf1: 1, zf2: 2, zf3: 0,
  jr1: 2, jr2: 0, jr3: 1,
  er1: 0, er2: 2, er3: 1, er4: 0,
  xc1: 1, xc2: 2,
  nt1: 1, nt2: 2, nt3: 0,
  ts1: 1, ts2: 2, ts3: 0,
  wf1: 2, wf2: 0, wf3: 1,
  ipaF1a: 0, ipaF1b: 1, ipaF2a: 1, ipaF2b: 0,
  ipaF3a: 0, ipaF3b: 2, ipaV1a: 0, ipaV1b: 1,
  ipaV2a: 2, ipaV2b: 0, ipaV3a: 1, ipaV3b: 0,
  ipaC1a: 1, ipaC1b: 0, ipaC2a: 1, ipaC2b: 0,
  ipaC3a: 0, ipaC3b: 1, ipaC4a: 2, ipaC4b: 2,
  ipaS1a: 2, ipaS1b: 2, ipaS2a: 2, ipaS2b: 2,
  ipaS3a: 1, ipaS3b: 2, ipaX1a: 1, ipaX1b: 2
};
// Three-question module diagnostics use each slot once, so no slot is a free pass.
const MODULE_SLOTS = {
  v1a: 1, v1b: 2, v1c: 0,
  c2a: 2, c2b: 0, c2c: 1,
  y2a: 1, y2b: 0, y2c: 2
};

function fallbackSlot(id, count) {
  let hash = 0;
  for (const char of String(id)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % count;
}

// Place the correct option at `slot`; keep the remaining options in stored order.
function optionOrder(count, correct, slot) {
  const position = ((slot % count) + count) % count;
  const others = [];
  for (let i = 0; i < count; i += 1) if (i !== correct) others.push(i);
  const order = [];
  let next = 0;
  for (let p = 0; p < count; p += 1) {
    order.push(p === position ? correct : others[next++]);
  }
  return order;
}

function quizOrder(id, question) {
  const count = question.options.length;
  const slot = QUIZ_SLOTS[id] ?? fallbackSlot(id, count);
  return optionOrder(count, question.correct, slot);
}

function moduleOrder(question) {
  const count = question.options.length;
  const slot = MODULE_SLOTS[question.id] ?? fallbackSlot(question.id, count);
  return optionOrder(count, question.correct, slot);
}
