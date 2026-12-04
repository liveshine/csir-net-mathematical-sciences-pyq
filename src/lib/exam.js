export const DEFAULT_PAPER_ID = 'CSIR-MS-2011-JUNE';

export function getStorageKey(paperId = DEFAULT_PAPER_ID) {
  const normalized = String(paperId || DEFAULT_PAPER_ID).trim().toLowerCase();
  return `${normalized}-attempt-v1`;
}

export const STORAGE_KEY = getStorageKey(DEFAULT_PAPER_ID);

export function sectionGroup(sectionCode) {
  if (sectionCode === 'PART A') return 'PART A';
  if (sectionCode === 'PART B') return 'PART B';
  return 'PART C';
}

export function questionIsMultiple(question) {
  return question?.question_type === 'MCQ_MULTIPLE';
}

export function getAttemptRule(rules = []) {
  return (rules ?? []).find((item) => item.rule_category === 'question_distribution_and_attempt_limits') ?? null;
}

export function getSectionLimit(group, rules = []) {
  const rule = getAttemptRule(rules);
  const values = rule?.structured_value ?? {};
  if (group === 'PART A') return values.part_a?.max_attemptable ?? 15;
  if (group === 'PART B') return values.part_b?.max_attemptable ?? 25;
  return values.part_c?.max_attemptable ?? 20;
}

export function getOverAttemptPolicy(rules = []) {
  const rule = getAttemptRule(rules);
  return rule?.structured_value?.over_attempt_policy ?? 'FIRST_N_EVALUATED';
}

export function isAnswerPresent(value) {
  return Array.isArray(value)
    ? value.length > 0
    : value !== null && value !== undefined && value !== '';
}

export function getAttemptedIds(answers = {}) {
  if (!answers || typeof answers !== 'object') return [];
  return Object.keys(answers).filter((id) => isAnswerPresent(answers[id]));
}

export function countAttemptsByGroup(questions = [], answers = {}) {
  const counts = { 'PART A': 0, 'PART B': 0, 'PART C': 0 };
  const attempted = new Set(getAttemptedIds(answers));
  for (const question of questions) {
    if (attempted.has(question.question_id)) {
      counts[sectionGroup(question.section)] += 1;
    }
  }
  return counts;
}

export function getSectionAttemptStatus(group, questions = [], answers = {}, rules = []) {
  const limit = getSectionLimit(group, rules);
  const counts = countAttemptsByGroup(questions, answers);
  const attempted = counts[group] ?? 0;
  const remaining = Math.max(0, limit - attempted);
  const overLimit = Math.max(0, attempted - limit);
  return {
    group,
    attempted,
    limit,
    remaining,
    overLimit,
    exceedsLimit: overLimit > 0,
    overAttemptPolicy: getOverAttemptPolicy(rules),
  };
}

export function canAttemptQuestion(question, answers = {}, questions = [], rules = []) {
  const existing = answers?.[question.question_id];
  const alreadyAttempted = isAnswerPresent(existing);
  const group = sectionGroup(question.section);
  const status = getSectionAttemptStatus(group, questions, answers, rules);
  const policy = status.overAttemptPolicy;

  if (alreadyAttempted) {
    return {
      allowed: true,
      willExceedLimit: false,
      exceedsLimit: status.exceedsLimit,
      attempted: status.attempted,
      projectedAttempted: status.attempted,
      limit: status.limit,
      remaining: status.remaining,
      overLimit: status.overLimit,
      policy,
    };
  }

  const projectedAttempted = status.attempted + 1;
  const willExceedLimit = projectedAttempted > status.limit;
  // Per June 2011 booklet (RULE-02, FIRST_N_EVALUATED): answering more than N
  // is not blocked and responses are not silently discarded; only the first N
  // are evaluated.
  const allowed = policy === 'HARD_BLOCK' ? status.remaining > 0 : true;

  return {
    allowed,
    willExceedLimit,
    exceedsLimit: status.exceedsLimit,
    attempted: status.attempted,
    projectedAttempted,
    limit: status.limit,
    remaining: status.remaining,
    overLimit: Math.max(0, projectedAttempted - status.limit),
    policy,
  };
}

export function questionMatchesFilter(question, activeFilter) {
  if (!question || !activeFilter) return false;
  if (activeFilter === 'PART A' || activeFilter === 'PART B' || activeFilter === 'PART C') {
    return question.section === activeFilter;
  }
  return question.section === 'PART C' && question.subsection === activeFilter;
}

export function filterQuestions(questions = [], activeFilter = 'PART A') {
  return (questions ?? []).filter((question) => questionMatchesFilter(question, activeFilter));
}

export function getFilterForQuestion(question, currentFilter) {
  if (!question) return currentFilter || 'PART A';
  if (currentFilter && questionMatchesFilter(question, currentFilter)) {
    return currentFilter;
  }
  if (question.section === 'PART C') {
    return question.subsection ?? 'PART C';
  }
  return question.section;
}

export function getPartCUnits(paper) {
  return (paper?.sections ?? []).filter(
    (section) => section.section_code === 'PART C' && Boolean(section.subsection_code),
  );
}

export function updateAnswerValue(question, previousValue, optionLabel, checked) {
  if (questionIsMultiple(question)) {
    const current = Array.isArray(previousValue) ? previousValue : [];
    const next = checked
      ? [...new Set([...current, optionLabel])]
      : current.filter((value) => value !== optionLabel);
    return next.sort((a, b) => Number(a) - Number(b));
  }
  return checked ? optionLabel : null;
}

export function formatRemaining(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return [hours, minutes, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function createFreshAttempt(paperId = DEFAULT_PAPER_ID, durationMinutes = 180, now = Date.now()) {
  const startAt = Number(now);
  return {
    paperId: paperId || DEFAULT_PAPER_ID,
    startAt,
    deadline: startAt + durationMinutes * 60_000,
    answers: {},
    review: [],
    submitted: false,
    submittedAt: null,
  };
}

export function getRemainingSeconds(attempt, durationMinutes = 180, now = Date.now()) {
  if (!attempt || !Number.isFinite(Number(attempt.startAt))) {
    return Math.max(0, Math.floor(durationMinutes * 60));
  }
  const startAt = Number(attempt.startAt);
  const deadline = Number.isFinite(Number(attempt.deadline))
    ? Number(attempt.deadline)
    : startAt + durationMinutes * 60_000;
  const remainingMs = Math.max(0, deadline - now);
  return Math.ceil(remainingMs / 1000);
}

function sanitizeAnswers(rawAnswers) {
  const sanitized = {};
  for (const [key, value] of Object.entries(rawAnswers)) {
    if (typeof value === 'string' && value.length > 0) {
      sanitized[key] = value;
    } else if (Array.isArray(value)) {
      const cleaned = [...new Set(value.filter((item) => typeof item === 'string' && item.length > 0))]
        .sort((a, b) => Number(a) - Number(b));
      if (cleaned.length > 0) sanitized[key] = cleaned;
    }
  }
  return sanitized;
}

export function hydrateAttempt(raw, durationMinutes = 180, now = Date.now(), expectedPaperId = null) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (expectedPaperId && raw.paperId && raw.paperId !== expectedPaperId) return null;

  const startAt = Number(raw.startAt);
  if (!Number.isFinite(startAt) || startAt <= 0) return null;
  if (!raw.answers || typeof raw.answers !== 'object' || Array.isArray(raw.answers)) return null;

  const rawDeadline = raw.deadline !== undefined && raw.deadline !== null ? Number(raw.deadline) : NaN;
  const deadline = Number.isFinite(rawDeadline) && rawDeadline >= startAt
    ? rawDeadline
    : startAt + durationMinutes * 60_000;

  const expired = now >= deadline;
  const submitted = Boolean(raw.submitted) || expired;
  const rawSubmittedAt = raw.submittedAt !== undefined && raw.submittedAt !== null ? Number(raw.submittedAt) : NaN;
  const submittedAt = submitted
    ? (Number.isFinite(rawSubmittedAt) ? rawSubmittedAt : deadline)
    : null;

  const review = Array.isArray(raw.review)
    ? [...new Set(raw.review.filter((item) => typeof item === 'string' && item.length > 0))]
    : [];

  return {
    paperId: typeof raw.paperId === 'string' && raw.paperId.length > 0
      ? raw.paperId
      : (expectedPaperId || DEFAULT_PAPER_ID),
    startAt,
    deadline,
    answers: sanitizeAnswers(raw.answers),
    review,
    submitted,
    submittedAt,
  };
}

export function saveAttempt(storage, paperId, attempt) {
  if (!storage || !attempt) return false;
  try {
    storage.setItem(getStorageKey(paperId || attempt.paperId), JSON.stringify(attempt));
    return true;
  } catch {
    return false;
  }
}

export function clearSavedAttempt(storage, paperId = DEFAULT_PAPER_ID) {
  if (!storage) return false;
  try {
    storage.removeItem(getStorageKey(paperId));
    return true;
  } catch {
    return false;
  }
}

export function loadSavedAttempt(storage, paperId = DEFAULT_PAPER_ID, durationMinutes = 180, now = Date.now()) {
  if (!storage) return { attempt: null, status: 'empty' };
  let rawText = null;
  try {
    rawText = storage.getItem(getStorageKey(paperId));
  } catch {
    return { attempt: null, status: 'error' };
  }
  if (!rawText) return { attempt: null, status: 'empty' };

  try {
    const parsed = JSON.parse(rawText);
    const restored = hydrateAttempt(parsed, durationMinutes, now, paperId);
    if (!restored) {
      clearSavedAttempt(storage, paperId);
      return { attempt: null, status: 'corrupted' };
    }
    return {
      attempt: restored,
      status: restored.submitted ? 'submitted' : 'active',
    };
  } catch {
    clearSavedAttempt(storage, paperId);
    return { attempt: null, status: 'corrupted' };
  }
}
