import { access, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PAPER_ID,
  STORAGE_KEY,
  canAttemptQuestion,
  clearSavedAttempt,
  countAttemptsByGroup,
  createFreshAttempt,
  filterQuestions,
  formatRemaining,
  getAttemptedIds,
  getFilterForQuestion,
  getPartCUnits,
  getRemainingSeconds,
  getSectionAttemptStatus,
  getSectionLimit,
  getStorageKey,
  hydrateAttempt,
  loadSavedAttempt,
  questionIsMultiple,
  saveAttempt,
  updateAnswerValue,
} from './exam.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const publicJsonText = await readFile(resolve(root, 'public/data/CSIR-MS-2011-JUNE-MASTER.json'), 'utf8');
const sourceJsonText = await readFile(resolve(root, 'source-package/CSIR-MS-2011-JUNE-MASTER.json'), 'utf8');
const paper = JSON.parse(publicJsonText);
const questions = paper.questions;
const rules = paper.exam_rules;

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    snapshot() {
      return Object.fromEntries(store.entries());
    },
  };
}

describe('June 2011 master dataset integrity', () => {
  it('preserves source JSON byte-for-byte with 120 questions and 480 options', () => {
    expect(publicJsonText).toBe(sourceJsonText);
    expect(questions).toHaveLength(120);
    expect(new Set(questions.map((q) => q.question_id)).size).toBe(120);
    expect(questions.map((q) => q.question_order)).toEqual(
      Array.from({ length: 120 }, (_, i) => i + 1),
    );
    expect(questions.reduce((sum, q) => sum + q.options.length, 0)).toBe(480);
    expect(questions.every((q) => q.options.length === 4)).toBe(true);
  });

  it('resolves all 24 visual asset references and verifies PNG files exist and match source-package byte-for-byte', async () => {
    expect(paper.visual_assets).toHaveLength(24);
    const assetIds = new Set(paper.visual_assets.map((asset) => asset.asset_id));

    for (const asset of paper.visual_assets) {
      const pubPath = resolve(root, 'public/assets', asset.filename);
      const srcPath = resolve(root, 'source-package/visual_assets/assets', asset.filename);
      await expect(access(pubPath)).resolves.toBeUndefined();
      const [pubBuf, srcBuf] = await Promise.all([readFile(pubPath), readFile(srcPath)]);
      expect(pubBuf.equals(srcBuf)).toBe(true);
    }

    for (const question of questions) {
      for (const link of question.visual_assets ?? []) {
        expect(assetIds.has(link.asset_id)).toBe(true);
      }
      for (const option of question.options) {
        if (option.visual_asset_id) {
          expect(assetIds.has(option.visual_asset_id)).toBe(true);
        }
      }
    }
  });

  it('keeps answer key unavailable, no invented answers, and all 24 verification issues intact', () => {
    expect(paper.answer_key.status).toBe('UNAVAILABLE');
    expect(paper.answer_key.entries).toEqual([]);
    expect(paper.verification_issues).toHaveLength(24);
    expect(paper.paper.human_verified).toBe(false);
    expect(questions.every((q) => q.human_verified === false)).toBe(true);
    expect(questions.every((q) => q.options.every((opt) => opt.is_correct === null))).toBe(true);
  });

  it('provides HD themed SVG assets for all 20 question/option diagrams and leaves the 4 logarithm reference tables untouched', async () => {
    const diagramAssets = paper.visual_assets.filter((a) => a.asset_role !== 'reference_table');
    const referenceTables = paper.visual_assets.filter((a) => a.asset_role === 'reference_table');
    expect(diagramAssets).toHaveLength(20);
    expect(referenceTables).toHaveLength(4);

    for (const asset of diagramAssets) {
      const hdPath = resolve(root, 'public/assets-hd', `${asset.asset_id}.svg`);
      const svgContent = await readFile(hdPath, 'utf8');
      expect(svgContent).toContain('<svg');
      expect(svgContent).toContain('</svg>');
    }

    for (const refAsset of referenceTables) {
      const refHdPath = resolve(root, 'public/assets-hd', `${refAsset.asset_id}.svg`);
      await expect(access(refHdPath)).rejects.toThrow();
    }
  });
});

describe('Part and Part C Unit navigation helpers', () => {
  it('reads Part C units directly from the master JSON sections', () => {
    const units = getPartCUnits(paper).map((s) => s.subsection_code);
    expect(units).toEqual(['Unit I', 'Unit II', 'Unit III', 'Unit IV']);
  });

  it('filters Part A, Part B, Part C, and each Unit accurately', () => {
    const partA = filterQuestions(questions, 'PART A');
    const partB = filterQuestions(questions, 'PART B');
    const partC = filterQuestions(questions, 'PART C');
    const unit1 = filterQuestions(questions, 'Unit I');
    const unit2 = filterQuestions(questions, 'Unit II');
    const unit3 = filterQuestions(questions, 'Unit III');
    const unit4 = filterQuestions(questions, 'Unit IV');

    expect(partA).toHaveLength(20);
    expect(partA.every((q) => q.section === 'PART A')).toBe(true);

    expect(partB).toHaveLength(40);
    expect(partB.every((q) => q.section === 'PART B')).toBe(true);

    expect(partC).toHaveLength(60);
    expect(partC.every((q) => q.section === 'PART C')).toBe(true);

    expect(unit1).toHaveLength(18);
    expect(unit1.every((q) => q.section === 'PART C' && q.subsection === 'Unit I')).toBe(true);
    expect(unit1[0].printed_question_number).toBe('61');
    expect(unit1[unit1.length - 1].printed_question_number).toBe('78');

    expect(unit2).toHaveLength(12);
    expect(unit2.every((q) => q.section === 'PART C' && q.subsection === 'Unit II')).toBe(true);
    expect(unit2[0].printed_question_number).toBe('79');
    expect(unit2[unit2.length - 1].printed_question_number).toBe('90');

    expect(unit3).toHaveLength(12);
    expect(unit3.every((q) => q.section === 'PART C' && q.subsection === 'Unit III')).toBe(true);
    expect(unit3[0].printed_question_number).toBe('91');
    expect(unit3[unit3.length - 1].printed_question_number).toBe('102');

    expect(unit4).toHaveLength(18);
    expect(unit4.every((q) => q.section === 'PART C' && q.subsection === 'Unit IV')).toBe(true);
    expect(unit4[0].printed_question_number).toBe('103');
    expect(unit4[unit4.length - 1].printed_question_number).toBe('120');
  });

  it('preserves active unit or Part C filter when navigating within it, and updates on boundary cross', () => {
    const q20 = questions[19];
    const q21 = questions[20];
    const q61 = questions[60];
    const q79 = questions[78];

    expect(getFilterForQuestion(q79, 'PART C')).toBe('PART C');
    expect(getFilterForQuestion(q79, 'Unit II')).toBe('Unit II');
    expect(getFilterForQuestion(q79, 'Unit I')).toBe('Unit II');
    expect(getFilterForQuestion(q21, 'PART A')).toBe('PART B');
    expect(getFilterForQuestion(q20, 'PART B')).toBe('PART A');
    expect(getFilterForQuestion(q61, 'PART B')).toBe('Unit I');
  });
});

describe('Answer selection and June 2011 attempt-limit rules', () => {
  it('enforces single-select in Parts A/B and multi-select in Part C', () => {
    const qA = questions[0];
    const qB = questions[20];
    const qC = questions[60];

    expect(questionIsMultiple(qA)).toBe(false);
    expect(questionIsMultiple(qB)).toBe(false);
    expect(questionIsMultiple(qC)).toBe(true);

    expect(updateAnswerValue(qA, '1', '3', true)).toBe('3');
    expect(updateAnswerValue(qB, '2', '4', true)).toBe('4');

    const c1 = updateAnswerValue(qC, [], '4', true);
    const c2 = updateAnswerValue(qC, c1, '1', true);
    const c3 = updateAnswerValue(qC, c2, '4', false);
    expect(c1).toEqual(['4']);
    expect(c2).toEqual(['1', '4']);
    expect(c3).toEqual(['1']);
  });

  it('reconciles attempt limits across Parts A, B, and C with June 2011 FIRST_N_EVALUATED policy without blocking or discarding', () => {
    expect(getSectionLimit('PART A', rules)).toBe(15);
    expect(getSectionLimit('PART B', rules)).toBe(25);
    expect(getSectionLimit('PART C', rules)).toBe(20);

    const answers = {};
    for (let i = 0; i < 15; i += 1) answers[questions[i].question_id] = '1';

    const gate16 = canAttemptQuestion(questions[15], answers, questions, rules);
    expect(gate16.allowed).toBe(true);
    expect(gate16.willExceedLimit).toBe(true);
    expect(gate16.projectedAttempted).toBe(16);
    expect(gate16.overLimit).toBe(1);
    expect(gate16.policy).toBe('FIRST_N_EVALUATED');

    answers[questions[15].question_id] = '2';
    expect(getSectionAttemptStatus('PART A', questions, answers, rules)).toMatchObject({
      group: 'PART A',
      attempted: 16,
      limit: 15,
      remaining: 0,
      overLimit: 1,
      exceedsLimit: true,
      overAttemptPolicy: 'FIRST_N_EVALUATED',
    });

    // Part B: 26th answer exceeds 25 limit without blocking or discarding
    const partB = filterQuestions(questions, 'PART B');
    for (let i = 0; i < 25; i += 1) answers[partB[i].question_id] = '1';
    const gateB26 = canAttemptQuestion(partB[25], answers, questions, rules);
    expect(gateB26).toMatchObject({ allowed: true, willExceedLimit: true, projectedAttempted: 26, overLimit: 1 });
    answers[partB[25].question_id] = '3';
    expect(getSectionAttemptStatus('PART B', questions, answers, rules)).toMatchObject({
      attempted: 26,
      limit: 25,
      remaining: 0,
      overLimit: 1,
      exceedsLimit: true,
    });

    // Part C: 21st answer (multi-select) exceeds 20 limit without blocking or discarding
    const partC = filterQuestions(questions, 'PART C');
    for (let i = 0; i < 20; i += 1) answers[partC[i].question_id] = ['1', '2'];
    const gateC21 = canAttemptQuestion(partC[20], answers, questions, rules);
    expect(gateC21).toMatchObject({ allowed: true, willExceedLimit: true, projectedAttempted: 21, overLimit: 1 });
    answers[partC[20].question_id] = ['2', '4'];
    expect(getSectionAttemptStatus('PART C', questions, answers, rules)).toMatchObject({
      attempted: 21,
      limit: 20,
      remaining: 0,
      overLimit: 1,
      exceedsLimit: true,
    });

    expect(countAttemptsByGroup(questions, answers)).toEqual({
      'PART A': 16,
      'PART B': 26,
      'PART C': 21,
    });
    expect(getAttemptedIds(answers)).toHaveLength(63);
  });
});

describe('Persistence, hydration, deadline, and paper isolation', () => {
  it('saves and restores answers, review marks, startAt, and deadline accurately', () => {
    const storage = createMemoryStorage();
    const startAt = 1_700_000_000_000;
    const fresh = createFreshAttempt(DEFAULT_PAPER_ID, 180, startAt);
    fresh.answers[questions[0].question_id] = '2';
    fresh.answers[questions[60].question_id] = ['1', '3'];
    fresh.review = [questions[0].question_id];

    expect(saveAttempt(storage, DEFAULT_PAPER_ID, fresh)).toBe(true);
    expect(storage.getItem(STORAGE_KEY)).toBeTruthy();

    const thirtyMinutesLater = startAt + 30 * 60_000;
    const { attempt, status } = loadSavedAttempt(storage, DEFAULT_PAPER_ID, 180, thirtyMinutesLater);

    expect(status).toBe('active');
    expect(attempt.answers).toEqual(fresh.answers);
    expect(attempt.review).toEqual([questions[0].question_id]);
    expect(attempt.startAt).toBe(startAt);
    expect(attempt.deadline).toBe(startAt + 180 * 60_000);
    expect(attempt.submitted).toBe(false);
    expect(getRemainingSeconds(attempt, 180, thirtyMinutesLater)).toBe(150 * 60);
    expect(formatRemaining(getRemainingSeconds(attempt, 180, thirtyMinutesLater))).toBe('02:30:00');
  });

  it('restores an expired attempt as submitted using its original deadline', () => {
    const startAt = 1_700_000_000_000;
    const deadline = startAt + 180 * 60_000;
    const stored = {
      paperId: DEFAULT_PAPER_ID,
      startAt,
      deadline,
      answers: { [questions[0].question_id]: '1' },
      review: [],
      submitted: false,
      submittedAt: null,
    };

    const hydrated = hydrateAttempt(stored, 180, deadline + 5_000, DEFAULT_PAPER_ID);
    expect(hydrated.submitted).toBe(true);
    expect(hydrated.submittedAt).toBe(deadline);
    expect(hydrated.answers).toEqual({ [questions[0].question_id]: '1' });
    expect(getRemainingSeconds(hydrated, 180, deadline + 5_000)).toBe(0);
  });

  it('handles malformed or invalid stored data safely without crashing', () => {
    const badJsonStorage = createMemoryStorage({ [STORAGE_KEY]: '{not-valid-json' });
    const res1 = loadSavedAttempt(badJsonStorage, DEFAULT_PAPER_ID, 180);
    expect(res1).toEqual({ attempt: null, status: 'corrupted' });
    expect(badJsonStorage.getItem(STORAGE_KEY)).toBeNull();

    const invalidShapeStorage = createMemoryStorage({ [STORAGE_KEY]: JSON.stringify({ startAt: 'nope', answers: [] }) });
    const res2 = loadSavedAttempt(invalidShapeStorage, DEFAULT_PAPER_ID, 180);
    expect(res2).toEqual({ attempt: null, status: 'corrupted' });
    expect(invalidShapeStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('isolates June 2011 storage independently from other papers and supports intentional clear', () => {
    const storage = createMemoryStorage();
    const otherPaperId = 'CSIR-MS-2012-DEC';
    const juneAttempt = createFreshAttempt(DEFAULT_PAPER_ID, 180, 1_700_000_000_000);
    const otherAttempt = createFreshAttempt(otherPaperId, 180, 1_700_000_000_000);
    juneAttempt.answers[questions[0].question_id] = '1';
    otherAttempt.answers['OTHER-Q001'] = '4';

    saveAttempt(storage, DEFAULT_PAPER_ID, juneAttempt);
    saveAttempt(storage, otherPaperId, otherAttempt);

    expect(getStorageKey(DEFAULT_PAPER_ID)).not.toBe(getStorageKey(otherPaperId));
    clearSavedAttempt(storage, DEFAULT_PAPER_ID);
    expect(storage.getItem(getStorageKey(DEFAULT_PAPER_ID))).toBeNull();
    expect(storage.getItem(getStorageKey(otherPaperId))).toBeTruthy();
  });
});
