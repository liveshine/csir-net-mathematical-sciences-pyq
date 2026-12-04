import React from 'react';
import { Check, Flag } from 'lucide-react';
import { getAttemptedIds } from '../lib/exam.js';

export default function QuestionPalette({ questions, answers, review, currentId, onSelect }) {
  const attempted = new Set(getAttemptedIds(answers));
  const reviewSet = new Set(review);
  return (
    <div className="palette-grid" data-testid="question-palette">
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
            onClick={() => onSelect(question)}
            aria-current={current ? 'true' : undefined}
            aria-label={`Question ${question.printed_question_number}${isAnswered ? ', answered' : ', unanswered'}${isReview ? ', marked for review' : ''}`}
          >
            <span className="palette-num">{question.printed_question_number}</span>
            {isAnswered && <Check size={9} strokeWidth={3} className="palette-check" aria-hidden="true" />}
            {isReview && <Flag size={9} className="palette-flag" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
