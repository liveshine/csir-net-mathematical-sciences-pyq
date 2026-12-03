export const STORAGE_KEY = 'csir-ms-2011-june-attempt-v1';

export function sectionGroup(sectionCode) {
  if (sectionCode === 'PART A') return 'PART A';
  if (sectionCode === 'PART B') return 'PART B';
  return 'PART C';
}

export function questionIsMultiple(question) {
  return question?.question_type === 'MCQ_MULTIPLE';
}

export function getSectionLimit(group, rules) {
  const rule = rules.find((item) => item.rule_category === 'question_distribution_and_attempt_limits');
  const values = rule?.structured_value ?? {};
  if (group === 'PART A') return values.part_a?.max_attemptable ?? 15;
  if (group === 'PART B') return values.part_b?.max_attemptable ?? 25;
  return values.part_c?.max_attemptable ?? 20;
}

export function getAttemptedIds(answers) {
  return Object.keys(answers).filter((id) => {
    const value = answers[id];
    return Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined && value !== '';
  });
}

export function countAttemptsByGroup(questions, answers) {
  const counts = { 'PART A': 0, 'PART B': 0, 'PART C': 0 };
  const attempted = new Set(getAttemptedIds(answers));
  for (const question of questions) {
    if (attempted.has(question.question_id)) counts[sectionGroup(question.section)] += 1;
  }
  return counts;
}

export function canAttemptQuestion(question, answers, questions, rules) {
  const existing = answers[question.question_id];
  const alreadyAttempted = Array.isArray(existing) ? existing.length > 0 : existing !== null && existing !== undefined && existing !== '';
  if (alreadyAttempted) return { allowed: true, remaining: null };
  const group = sectionGroup(question.section);
  const limit = getSectionLimit(group, rules);
  const counts = countAttemptsByGroup(questions, answers);
  const remaining = Math.max(0, limit - counts[group]);
  return { allowed: remaining > 0, remaining };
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

export function hydrateAttempt(raw, durationMinutes, now = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  const startAt = Number(raw.startAt);
  if (!Number.isFinite(startAt) || !raw.answers || typeof raw.answers !== 'object') return null;
  const deadline = startAt + durationMinutes * 60_000;
  return {
    ...raw,
    startAt,
    answers: raw.answers,
    review: Array.isArray(raw.review) ? raw.review : [],
    submitted: Boolean(raw.submitted) || now >= deadline,
    submittedAt: raw.submittedAt ?? (now >= deadline ? deadline : null),
  };
}
