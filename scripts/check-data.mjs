import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canAttemptQuestion,
  countAttemptsByGroup,
  filterQuestions,
  getAttemptedIds,
  getSectionAttemptStatus,
  questionIsMultiple,
  updateAnswerValue,
} from '../src/lib/exam.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicJsonText = await readFile(resolve(root, 'public/data/CSIR-MS-2011-JUNE-MASTER.json'), 'utf8');
const sourceJsonText = await readFile(resolve(root, 'source-package/CSIR-MS-2011-JUNE-MASTER.json'), 'utf8');

assert.equal(
  publicJsonText,
  sourceJsonText,
  'public/data/CSIR-MS-2011-JUNE-MASTER.json must match source-package/CSIR-MS-2011-JUNE-MASTER.json byte-for-byte',
);

const paper = JSON.parse(publicJsonText);
const questions = paper.questions;
const rules = paper.exam_rules;

assert.equal(questions.length, 120, 'expected 120 questions');
assert.equal(new Set(questions.map((q) => q.question_id)).size, 120, 'question IDs must be unique');
assert.deepEqual(
  questions.map((q) => q.question_order),
  Array.from({ length: 120 }, (_, i) => i + 1),
  'question order must be 1..120',
);
assert.equal(questions.reduce((sum, q) => sum + q.options.length, 0), 480, 'expected 480 options');
assert.equal(paper.visual_assets.length, 24, 'expected 24 visual assets');
assert.equal(paper.verification_issues.length, 24, 'expected 24 unresolved issue records');
assert.equal(paper.answer_key.status, 'UNAVAILABLE', 'official key must remain unavailable');
assert.equal(paper.answer_key.entries.length, 0, 'no answer key entries may be fabricated');
assert.equal(paper.paper.human_verified, false, 'paper must remain marked human_verified: false');
assert.ok(questions.every((q) => q.human_verified === false), 'no question may be marked human_verified without human review');
assert.ok(paper.visual_assets.every((a) => a.human_verified === false), 'no visual asset may be marked human_verified without human review');
assert.ok(questions.every((q) => q.options.length === 4), 'every question must retain four options');
assert.ok(questions.every((q) => q.options.every((option) => option.is_correct === null)), 'correct answer fields must stay null');
assert.ok(questions.every((q) => q.section !== 'PART C' || questionIsMultiple(q)), 'Part C must be multi-select');
assert.ok(questions.every((q) => q.section === 'PART C' || !questionIsMultiple(q)), 'Parts A and B must be single-select');

const assetIds = new Set(paper.visual_assets.map((asset) => asset.asset_id));
for (const asset of paper.visual_assets) {
  await access(resolve(root, 'public/assets', asset.filename));
  await access(resolve(root, 'source-package/visual_assets/assets', asset.filename));
}
for (const question of questions) {
  for (const link of question.visual_assets ?? []) {
    assert.ok(assetIds.has(link.asset_id), `missing question asset ${link.asset_id}`);
  }
  for (const option of question.options) {
    if (option.visual_asset_id) {
      assert.ok(assetIds.has(option.visual_asset_id), `missing option asset ${option.visual_asset_id}`);
    }
  }
}

assert.equal(filterQuestions(questions, 'PART A').length, 20, 'Part A should have 20 questions');
assert.equal(filterQuestions(questions, 'PART B').length, 40, 'Part B should have 40 questions');
assert.equal(filterQuestions(questions, 'PART C').length, 60, 'Part C should have 60 questions');
assert.equal(filterQuestions(questions, 'Unit I').length, 18, 'Unit I should have 18 questions');
assert.equal(filterQuestions(questions, 'Unit II').length, 12, 'Unit II should have 12 questions');
assert.equal(filterQuestions(questions, 'Unit III').length, 12, 'Unit III should have 12 questions');
assert.equal(filterQuestions(questions, 'Unit IV').length, 18, 'Unit IV should have 18 questions');

const answers = {};
for (let index = 0; index < 15; index += 1) answers[questions[index].question_id] = '1';
const overGate = canAttemptQuestion(questions[15], answers, questions, rules);
assert.equal(overGate.allowed, true, 'June 2011 FIRST_N_EVALUATED rule should not hard-block over-limit answers');
assert.equal(overGate.willExceedLimit, true, '16th Part A question should flag willExceedLimit');
assert.equal(overGate.overLimit, 1, '16th Part A question should report 1 over limit');
assert.equal(overGate.policy, 'FIRST_N_EVALUATED');

const editGate = canAttemptQuestion(questions[0], answers, questions, rules);
assert.equal(editGate.allowed, true, 'editing an existing answer must remain allowed');
assert.equal(editGate.willExceedLimit, false, 'editing an existing answer must not increment over-limit count');

answers[questions[15].question_id] = '2';
const statusA = getSectionAttemptStatus('PART A', questions, answers, rules);
assert.equal(statusA.attempted, 16);
assert.equal(statusA.limit, 15);
assert.equal(statusA.remaining, 0);
assert.equal(statusA.overLimit, 1);
assert.equal(statusA.exceedsLimit, true);

const cQuestion = questions.find((q) => q.section === 'PART C');
const first = updateAnswerValue(cQuestion, [], '1', true);
const second = updateAnswerValue(cQuestion, first, '3', true);
const third = updateAnswerValue(cQuestion, second, '1', false);
assert.deepEqual(first, ['1']);
assert.deepEqual(second, ['1', '3']);
assert.deepEqual(third, ['3']);
assert.deepEqual(
  countAttemptsByGroup(questions, { [questions[0].question_id]: '1', [cQuestion.question_id]: ['1', '2'] }),
  { 'PART A': 1, 'PART B': 0, 'PART C': 1 },
);
assert.equal(getAttemptedIds({ [questions[0].question_id]: [], [questions[1].question_id]: '2' }).length, 1);

console.log('PASS: public master JSON matches source-package byte-for-byte.');
console.log('PASS: 120 questions, 480 options, 24 visual assets (all PNGs resolved) and 24 issue records.');
console.log('PASS: source order, unique IDs, four options, type rules and Part/Unit section counts.');
console.log('PASS: no answer key or fabricated correct-answer flags; human verification remains pending.');
console.log('PASS: June 2011 FIRST_N_EVALUATED attempt-limit helpers and Part C multi-select state helpers.');
