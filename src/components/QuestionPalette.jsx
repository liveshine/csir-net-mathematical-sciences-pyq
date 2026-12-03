import React from 'react';
import { Check, Flag } from 'lucide-react';
import { getAttemptedIds } from '../lib/exam.js';

export default function QuestionPalette({ questions, answers, review, currentId, onSelect }) {
  const attempted = new Set(getAttemptedIds(answers));
  const reviewSet = new Set(review);
  return (
    <div className="palette-grid">
      {questions.map((question) => {
        const id = question.question_id;
        const isAnswered = attempted.has(id);
        const isReview = reviewSet.has(id);
        const current = currentId === id;
        return (
          <button
            key={id}
            type="button"
            className={`palette-number ${current ? 'is-current' : ''} ${isAnswered ? 'is-answered' : ''} ${isReview ? 'is-review' : ''}`}
            onClick={() => onSelect(id)}
            aria-label={`Question ${question.printed_question_number}${isAnswered ? ', answered' : ', unanswered'}${isReview ? ', marked for review' : ''}`}
          >
            {isAnswered ? <Check size={13} strokeWidth={3} /> : question.printed_question_number}
            {isReview && <Flag size={10} className="palette-flag" />}
          </button>
        );
      })}
    </div>
  );
}
