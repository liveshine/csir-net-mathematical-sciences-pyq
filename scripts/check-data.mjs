import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  canAttemptQuestion, countAttemptsByGroup, getAttemptedIds,
  questionIsMultiple, updateAnswerValue,
} from '../src/lib/exam.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const paper = JSON.parse(await readFile(resolve(root, 'public/data/CSIR-MS-2011-JUNE-MASTER.json'), 'utf8'));
const questions = paper.questions;
const rules = paper.exam_rules;

assert.equal(questions.length, 120, 'expected 120 questions');
assert.equal(new Set(questions.map((q) => q.question_id)).size, 120, 'question IDs must be unique');
assert.deepEqual(questions.map((q) => q.question_order), Array.from({ length: 120 }, (_, i) => i + 1), 'question order must be 1..120');
assert.equal(questions.reduce((sum, q) => sum + q.options.length, 0), 480, 'expected 480 options');
assert.equal(paper.visual_assets.length, 24, 'expected 24 visual assets');
assert.equal(paper.verification_issues.length, 24, 'expected 24 unresolved issue records');
assert.equal(paper.answer_key.status, 'UNAVAILABLE', 'official key must remain unavailable');
assert.equal(paper.answer_key.entries.length, 0, 'no answer key entries may be fabricated');
assert.ok(questions.every((q) => q.options.length === 4), 'every question must retain four options');
assert.ok(questions.every((q) => q.options.every((option) => option.is_correct === null)), 'correct answer fields must stay null');
assert.ok(questions.every((q) => q.section !== 'PART C' || questionIsMultiple(q)), 'Part C must be multi-select');
assert.ok(questions.every((q) => q.section === 'PART C' || !questionIsMultiple(q)), 'Parts A and B must be single-select');

const assetIds = new Set(paper.visual_assets.map((asset) => asset.asset_id));
for (const question of questions) {
  for (const link of question.visual_assets ?? []) assert.ok(assetIds.has(link.asset_id), `missing question asset ${link.asset_id}`);
  for (const option of question.options) {
    if (option.visual_asset_id) assert.ok(assetIds.has(option.visual_asset_id), `missing option asset ${option.visual_asset_id}`);
  }
}

const answers = {};
for (let index = 0; index < 15; index += 1) answers[questions[index].question_id] = '1';
assert.equal(canAttemptQuestion(questions[15], answers, questions, rules).allowed, false, 'Part A attempt cap should block a 16th new response');
assert.equal(canAttemptQuestion(questions[0], answers, questions, rules).allowed, true, 'editing an existing answer must remain allowed');
const cQuestion = questions.find((q) => q.section === 'PART C');
const first = updateAnswerValue(cQuestion, [], '1', true);
const second = updateAnswerValue(cQuestion, first, '3', true);
const third = updateAnswerValue(cQuestion, second, '1', false);
assert.deepEqual(first, ['1']);
assert.deepEqual(second, ['1', '3']);
assert.deepEqual(third, ['3']);
assert.deepEqual(countAttemptsByGroup(questions, { [questions[0].question_id]: '1', [cQuestion.question_id]: ['1', '2'] }), { 'PART A': 1, 'PART B': 0, 'PART C': 1 });
assert.equal(getAttemptedIds({ [questions[0].question_id]: [], [questions[1].question_id]: '2' }).length, 1);

console.log('PASS: 120 questions, 480 options, 24 visual assets and 24 issue records.');
console.log('PASS: source order, unique IDs, four options, type rules and visual references.');
console.log('PASS: no answer key or fabricated correct-answer flags.');
console.log('PASS: Part A attempt cap and Part C multi-select state helpers.');
