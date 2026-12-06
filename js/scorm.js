/* =============================================================
   SCORM 1.2 connection (pipwerks wrapper) – see SCORM_SPEC.md
   Milestone 1: connect, learner name, standalone / review mode.
   Milestone 2: one interaction per shift decision.
   Milestone 3: score, status, save and exit.
   Loaded after SCORM_API_wrapper.js and before data.js / app.js.
   ============================================================= */

const SCORM_TEXT = {
  standalone: 'היחידה פועלת מחוץ למערכת הקורס: אפשר לתרגל, אבל התשובות והציון לא יישמרו.',
  review: 'היחידה פתוחה במצב צפייה: אפשר לעבור עליה, אבל התשובות והציון לא יישמרו.',
  nameFromLms: 'השם נלקח ממערכת הקורס. הוא יופיע בכרטיס הסיום.',
  afterSubmit: 'המשמרת כבר נשלחה למערכת הקורס. אפשר לתרגל שוב, אבל התרגול החוזר לא יישמר.',
  // Line on the completion card (#lms-status)
  saved: 'הציון נשמר במערכת הקורס.',
  saveFailed: 'לא הצלחנו לשמור את הציון במערכת הקורס. כדאי לפנות למדריך/ה.',
  notSavedStandalone: 'הציון לא נשמר: היחידה פועלת מחוץ למערכת הקורס.',
  notSavedReview: 'מצב צפייה: הציון לא נשמר.'
};

const PASSING_SCORE = 75; // SCORM_SPEC.md part 5 (plus the core allergy question)
const ALLERGY_OBJECTIVE_ID = 'ALLERGY_CORE_RULE'; // shown in Moodle's objectives report

// Connection state
let isScormConnected = false; // true while the LMS session is open
let canReport = false;        // false outside the LMS and in review/browse mode
let lmsLearnerName = '';      // "First Last", empty when the LMS gave no usable name
let runMode = 'standalone';   // 'standalone' | 'review' | 'normal'
let isFinalized = false;      // true after the shift was sent (once per page load)
let isSessionClosed = false;  // quit() runs once only
const sessionStart = Date.now(); // for cmi.core.session_time

/* --- Guarded data access --- */

// Read a CMI value; returns '' when there is no connection or the call fails.
function scormGet(field) {
  if (!isScormConnected) return '';
  const value = pipwerks.SCORM.get(field);
  const code = pipwerks.SCORM.debug.getCode();
  if (code !== 0) {
    console.warn(`[SCORM] get "${field}" failed – error ${code}: ${pipwerks.SCORM.debug.getInfo(code)}`);
    return '';
  }
  return value == null ? '' : String(value);
}

// Write a CMI value; returns false when there is no connection or the call fails.
// Used from milestone 2 on.
function scormSet(field, value) {
  if (!isScormConnected) return false;
  const ok = pipwerks.SCORM.set(field, String(value));
  if (!ok) {
    const code = pipwerks.SCORM.debug.getCode();
    console.warn(`[SCORM] set "${field}" failed – error ${code}: ${pipwerks.SCORM.debug.getInfo(code)}`);
  }
  return ok;
}

/* --- Milestone 1 --- */

// Open the LMS session once. On a first launch the wrapper itself sets
// lesson_status to "incomplete" (handleCompletionStatus), so we do not.
function initScorm() {
  if (!window.pipwerks || !pipwerks.SCORM) {
    console.warn('[SCORM] Wrapper not found – running in standalone mode.');
    showLmsNotice('standalone');
    return;
  }

  isScormConnected = pipwerks.SCORM.init() === true;
  if (!isScormConnected) {
    console.info('[SCORM] No LMS found – running in standalone mode.');
    showLmsNotice('standalone');
    return;
  }

  // review = looking back at a finished attempt, browse = Moodle preview
  const lessonMode = scormGet('cmi.core.lesson_mode');
  canReport = lessonMode !== 'review' && lessonMode !== 'browse';
  runMode = canReport ? 'normal' : 'review';
  if (!canReport) showLmsNotice('review');

  lmsLearnerName = formatLearnerName(scormGet('cmi.core.student_name'));
  applyLearnerName();
}

// Moodle returns "Last, First" – show it as "First Last".
// Without a comma the name is shown as it is.
function formatLearnerName(rawName) {
  const name = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (!name.includes(',')) return name;
  const parts = name.split(',').map((p) => p.trim()).filter(Boolean);
  return parts.length === 2 ? `${parts[1]} ${parts[0]}` : parts.join(' ');
}

// Put the LMS name on the name tag and lock it. If the LMS name is empty or
// does not pass the module's own name rules, the field stays editable.
// Called again by initModule(), because restarting resets the form.
function applyLearnerName() {
  const input = document.getElementById('learner-name');
  if (!input || !lmsLearnerName) return;

  input.value = lmsLearnerName;
  const fitsRules = typeof validateName === 'function' ? validateName(false) : true;
  if (!fitsRules) {
    input.value = '';
    input.readOnly = false;
    return;
  }
  input.readOnly = true;
  input.classList.add('is-from-lms');
  const help = document.getElementById('name-help');
  if (help) help.textContent = SCORM_TEXT.nameFromLms;
}

// Tell the learner when results are not being saved.
function showLmsNotice(kind) {
  const notice = document.getElementById('lms-notice');
  const text = document.getElementById('lms-notice-text');
  if (!notice || !text || !SCORM_TEXT[kind]) return;
  text.textContent = SCORM_TEXT[kind];
  notice.hidden = false;
  const close = document.getElementById('lms-notice-close');
  if (close) close.addEventListener('click', () => { notice.hidden = true; }, { once: true });
}

/* --- Milestone 2: one interaction per shift decision (SCORM_SPEC.md, part 4) --- */

// Report ids per shift step (no spaces, no Hebrew)
const INTERACTION_IDS = {
  q1: 'Q1_clarify_request',
  q2: 'Q2_incomplete_order_case',
  q3: 'Q3_allergy_critical',
  q4: 'Q4_ticket_check'
};
const OPTION_LETTERS = 'abcdefghijklmnopqrstuvwxyz';
const MAX_RESPONSE_LENGTH = 255; // SCORM 1.2 limit for student_response

let interactionsSent = false; // one set per page load (blocks double clicks and restarts)

// Option indices -> "a,c,e" (sorted, comma separated, as SCORM 1.2 choice expects)
function toLetters(indices) {
  return [...indices].sort((a, b) => a - b).map((i) => OPTION_LETTERS[i]).join(',');
}

// "HH:MM:SS" for cmi.interactions.n.time
function formatTimeOfDay(date) {
  return [date.getHours(), date.getMinutes(), date.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
}

// Build the report rows from the checked shift results.
// Partial answers earn part of the points but are reported as "wrong" (closed list).
// A question with a hint gets an extra true-false row: was the hint opened?
function buildInteractions(results) {
  const rows = [];
  SHIFT.steps.forEach((q, i) => {
    const res = results[i];
    const correctIndices = q.options.map((opt, k) => (opt.correct ? k : -1)).filter((k) => k >= 0);
    rows.push({
      id: INTERACTION_IDS[q.id],
      type: 'choice',
      student_response: toLetters(res.picked).slice(0, MAX_RESPONSE_LENGTH),
      correct_response: toLetters(correctIndices),
      result: res.verdict === 'correct' ? 'correct' : 'wrong',
      weighting: String(q.points)
    });
    if (q.hint) {
      rows.push({
        id: `${q.id.toUpperCase()}_hint_used`,
        type: 'true-false',
        student_response: res.hintUsed ? 't' : 'f',
        result: 'neutral',
        weighting: '0'
      });
    }
  });
  return rows;
}

// Append the interactions after any that already exist (they are write-only in 1.2),
// then save once. Returns true only if every value was accepted.
function sendInteractionsToLMS(interactions) {
  if (!isScormConnected || !canReport || interactionsSent) return false;
  if (!Array.isArray(interactions) || interactions.length === 0) return false;
  interactionsSent = true;

  let index = parseInt(scormGet('cmi.interactions._count'), 10);
  if (!Number.isFinite(index)) index = 0;
  const time = formatTimeOfDay(new Date());
  let allOk = true;

  interactions.forEach((it) => {
    const base = `cmi.interactions.${index}`;
    allOk = scormSet(`${base}.id`, it.id) && allOk;
    allOk = scormSet(`${base}.type`, it.type) && allOk;
    allOk = scormSet(`${base}.time`, time) && allOk;
    allOk = scormSet(`${base}.weighting`, it.weighting) && allOk;
    allOk = scormSet(`${base}.student_response`, it.student_response) && allOk;
    // Only graded questions have a correct pattern (the hint row does not)
    if (it.correct_response !== undefined) {
      allOk = scormSet(`${base}.correct_responses.0.pattern`, it.correct_response) && allOk;
    }
    allOk = scormSet(`${base}.result`, it.result) && allOk;
    index += 1;
  });

  const saved = pipwerks.SCORM.save();
  if (!saved) console.warn('[SCORM] save after interactions failed.');
  return allOk && saved;
}

/* --- Milestone 3: score, status, save and exit --- */

// SCORM 1.2 CMITimeSpan: HHHH:MM:SS.SS
function formatSessionTime(ms) {
  const totalSeconds = Math.max(0, ms) / 1000;
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = (totalSeconds % 60).toFixed(2);
  return `${String(h).padStart(4, '0')}:${String(m).padStart(2, '0')}:${s.padStart(5, '0')}`;
}

// Write session time, save and quit – once. Used after sending and when the page closes.
// cmi.core.exit is left to the wrapper (logout after passed, otherwise suspend).
function closeScormSession() {
  if (!isScormConnected || isSessionClosed) return true;
  isSessionClosed = true;
  let ok = true;
  if (canReport) ok = scormSet('cmi.core.session_time', formatSessionTime(Date.now() - sessionStart));
  const quitOk = pipwerks.SCORM.quit();
  if (!quitOk) console.warn('[SCORM] quit failed.');
  isScormConnected = false;
  return ok && quitOk;
}

// Record the core allergy rule as an objective, so a failure caused by it is visible in the LMS.
// Objectives are addressed by index; reuse the existing entry for this id, otherwise append.
function reportAllergyObjective(allergyOk) {
  const count = parseInt(scormGet('cmi.objectives._count'), 10) || 0;
  let index = count;
  for (let i = 0; i < count; i += 1) {
    if (scormGet(`cmi.objectives.${i}.id`) === ALLERGY_OBJECTIVE_ID) { index = i; break; }
  }
  const base = `cmi.objectives.${index}`;
  let ok = scormSet(`${base}.id`, ALLERGY_OBJECTIVE_ID);
  ok = scormSet(`${base}.score.min`, '0') && ok;
  ok = scormSet(`${base}.score.max`, '100') && ok;
  ok = scormSet(`${base}.score.raw`, allergyOk ? '100' : '0') && ok;
  ok = scormSet(`${base}.status`, allergyOk ? 'passed' : 'failed') && ok;
  return ok;
}

// Score + status after the learner sends the shift. Returns true if everything was saved.
// Passing needs the pass score AND a correct answer to the core allergy question.
function finalizeScorm(score, allergyOk) {
  let ok = scormSet('cmi.core.score.min', '0');
  ok = scormSet('cmi.core.score.max', '100') && ok;
  ok = scormSet('cmi.core.score.raw', String(score)) && ok;
  ok = reportAllergyObjective(allergyOk) && ok;

  // Never downgrade a learner who already passed
  const currentStatus = scormGet('cmi.core.lesson_status');
  const newStatus = score >= PASSING_SCORE && allergyOk ? 'passed' : 'failed';
  if (!(currentStatus === 'passed' && newStatus === 'failed')) {
    ok = scormSet('cmi.core.lesson_status', newStatus) && ok;
  }

  const saved = pipwerks.SCORM.save();
  if (!saved) console.warn('[SCORM] save after score/status failed.');
  return closeScormSession() && ok && saved;
}

// The line under the score on the completion card
function showSaveStatus(key) {
  const line = document.getElementById('lms-status');
  if (!line || !SCORM_TEXT[key]) return;
  line.textContent = SCORM_TEXT[key];
  line.dataset.state = key;
  line.hidden = false;
}

// app.js fires this once the learner sends the shift
document.addEventListener('module:complete', (event) => {
  const detail = event.detail || {};
  const results = detail.results;
  if (isFinalized) return;
  if (!Array.isArray(results) || results.some((r) => !r || !Array.isArray(r.picked))) return;
  isFinalized = true;

  if (!isScormConnected) { showSaveStatus('notSavedStandalone'); return; }
  if (!canReport) { showSaveStatus('notSavedReview'); closeScormSession(); return; }

  const sentOk = sendInteractionsToLMS(buildInteractions(results));
  const finalOk = finalizeScorm(Number(detail.score) || 0, detail.allergyOk !== false);
  showSaveStatus(sentOk && finalOk ? 'saved' : 'saveFailed');
});

// Restarting after the shift was sent: practice only, nothing is reported again
document.addEventListener('click', (event) => {
  if (!isFinalized || !event.target.closest || !event.target.closest('#restart-btn')) return;
  showLmsNotice(runMode === 'normal' ? 'afterSubmit' : runMode);
});

// Closing the tab mid-way: keep session time, status stays incomplete.
// pagehide fires on mobile too; beforeunload is kept for older desktop browsers.
window.addEventListener('pagehide', closeScormSession);
window.addEventListener('beforeunload', closeScormSession);

document.addEventListener('DOMContentLoaded', initScorm);
