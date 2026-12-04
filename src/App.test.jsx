import React from 'react';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App.jsx';
import { DEFAULT_PAPER_ID, STORAGE_KEY } from './lib/exam.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const masterPaper = JSON.parse(
  readFileSync(resolve(root, 'public/data/CSIR-MS-2011-JUNE-MASTER.json'), 'utf8'),
);

function mockPaperFetch({ delayMs = 0 } = {}) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(
    () => new Promise((resolveFetch) => {
      const reply = () => resolveFetch({
        ok: true,
        status: 200,
        json: async () => structuredClone(masterPaper),
      });
      if (delayMs > 0) setTimeout(reply, delayMs);
      else reply();
    }),
  );
}

beforeEach(() => {
  localStorage.clear();
  mockPaperFetch();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Persistence and hydration lifecycle', () => {
  it('does not delete saved localStorage before paper loads and restores answers, review marks, and original deadline after refresh', async () => {
    const { unmount } = render(<App />);

    const startBtn = await screen.findByRole('button', { name: /start practice attempt/i });
    fireEvent.click(startBtn);

    // Answer Q01 (Part A) and mark for review
    const q1Radios = screen.getAllByRole('radio');
    fireEvent.click(q1Radios[1]); // Option 2
    fireEvent.click(screen.getByRole('button', { name: /mark for review/i }));

    // Jump to Part B (Q21) and answer Option 3
    fireEvent.click(screen.getByRole('button', { name: 'PART B' }));
    const q21Radios = screen.getAllByRole('radio');
    fireEvent.click(q21Radios[2]); // Option 3

    // Jump to Unit II (Q79) in Part C and select multiple options (1 and 4)
    fireEvent.click(screen.getByRole('button', { name: 'Unit II' }));
    const q79Checks = screen.getAllByRole('checkbox');
    fireEvent.click(q79Checks[0]); // Option 1
    fireEvent.click(q79Checks[3]); // Option 4

    // Backdate startAt & deadline by 25 minutes in stored state to verify timer continues from original deadline
    const savedBeforeRefresh = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(savedBeforeRefresh.answers[masterPaper.questions[0].question_id]).toBe('2');
    expect(savedBeforeRefresh.answers[masterPaper.questions[20].question_id]).toBe('3');
    expect(savedBeforeRefresh.answers[masterPaper.questions[78].question_id]).toEqual(['1', '4']);
    expect(savedBeforeRefresh.review).toContain(masterPaper.questions[0].question_id);

    const twentyFiveMinMs = 25 * 60_000;
    const adjustedStart = savedBeforeRefresh.startAt - twentyFiveMinMs;
    const adjustedDeadline = adjustedStart + 180 * 60_000;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...savedBeforeRefresh,
        startAt: adjustedStart,
        deadline: adjustedDeadline,
      }),
    );

    // Unmount and remount with delayed fetch to catch any initialization race condition
    unmount();
    vi.restoreAllMocks();
    mockPaperFetch({ delayMs: 40 });

    render(<App />);

    // Immediately after mount (while loading), localStorage must still hold the saved attempt
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    // After hydration, app should resume directly into exam screen (NOT landing)
    await waitFor(() => {
      expect(screen.getByText('3 / 120 attempted')).toBeTruthy();
    });

    // Timer must continue around 02:35:00, not reset to 03:00:00
    const timer = screen.getByLabelText(/time remaining/i);
    expect(timer.textContent).toMatch(/^02:3[45]:/);

    // Verify Q01 answer and review mark restored
    expect(screen.getAllByRole('radio')[1].checked).toBe(true);
    expect(screen.getByRole('button', { name: /unmark review/i })).toBeTruthy();

    // Verify Q21 answer restored
    fireEvent.click(screen.getByRole('button', { name: 'PART B' }));
    expect(screen.getAllByRole('radio')[2].checked).toBe(true);

    // Verify Q79 multi-select answer restored
    fireEvent.click(screen.getByRole('button', { name: 'Unit II' }));
    const restoredChecks = screen.getAllByRole('checkbox');
    expect(restoredChecks[0].checked).toBe(true);
    expect(restoredChecks[1].checked).toBe(false);
    expect(restoredChecks[2].checked).toBe(false);
    expect(restoredChecks[3].checked).toBe(true);
  });

  it('restores an expired saved attempt as submitted without losing recorded answers', async () => {
    const expiredStart = Date.now() - 200 * 60_000;
    const expiredDeadline = expiredStart + 180 * 60_000;
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        paperId: DEFAULT_PAPER_ID,
        startAt: expiredStart,
        deadline: expiredDeadline,
        answers: {
          [masterPaper.questions[0].question_id]: '1',
          [masterPaper.questions[20].question_id]: '2',
        },
        review: [masterPaper.questions[0].question_id],
        submitted: false,
        submittedAt: null,
      }),
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /attempt summary/i })).toBeTruthy();
    });

    expect(screen.getByText('1 attempted / 15 max evaluated')).toBeTruthy();
    expect(screen.getByText('1 attempted / 25 max evaluated')).toBeTruthy();

    // Intentional restart creates a brand new attempt with empty answers
    fireEvent.click(screen.getByRole('button', { name: /start a new attempt/i }));

    await waitFor(() => {
      expect(screen.getByText('0 / 120 attempted')).toBeTruthy();
    });
    const restarted = JSON.parse(localStorage.getItem(STORAGE_KEY));
    expect(restarted.submitted).toBe(false);
    expect(restarted.answers).toEqual({});
    expect(restarted.startAt).toBeGreaterThan(expiredStart);
  });

  it('handles corrupted localStorage safely without crashing and preserves independent paper keys', async () => {
    localStorage.setItem(STORAGE_KEY, '{corrupted-json');
    localStorage.setItem('csir-ms-2012-dec-attempt-v1', '{"paperId":"CSIR-MS-2012-DEC"}');

    render(<App />);

    const startBtn = await screen.findByRole('button', { name: /start practice attempt/i });
    expect(startBtn).toBeTruthy();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem('csir-ms-2012-dec-attempt-v1')).toBe('{"paperId":"CSIR-MS-2012-DEC"}');
  });
});

describe('Part and Part C Unit navigation', () => {
  it('filters Part A, Part B, Part C, and Units I-IV accurately and keeps navigation stable on palette clicks', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /start practice attempt/i }));

    const palette = () => screen.getByTestId('question-palette');

    // Part A: 20 questions (1..20)
    expect(within(palette()).getAllByRole('button')).toHaveLength(20);
    expect(screen.getByText('20 questions')).toBeTruthy();

    // Part B: 40 questions (21..60)
    fireEvent.click(screen.getByRole('button', { name: 'PART B' }));
    expect(within(palette()).getAllByRole('button')).toHaveLength(40);
    expect(screen.getByText('Question 21 of 120')).toBeTruthy();

    // Part C: all 60 questions (61..120)
    fireEvent.click(screen.getByRole('button', { name: 'PART C' }));
    expect(within(palette()).getAllByRole('button')).toHaveLength(60);
    expect(screen.getByText('Question 61 of 120')).toBeTruthy();

    // Unit I: 18 questions (61..78)
    const unit1Btn = screen.getByRole('button', { name: 'Unit I' });
    fireEvent.click(unit1Btn);
    expect(unit1Btn.getAttribute('aria-pressed')).toBe('true');
    expect(within(palette()).getAllByRole('button')).toHaveLength(18);
    expect(screen.getByText('Question 61 of 120')).toBeTruthy();

    // Unit II: 12 questions (79..90)
    const unit2Btn = screen.getByRole('button', { name: 'Unit II' });
    fireEvent.click(unit2Btn);
    expect(unit2Btn.getAttribute('aria-pressed')).toBe('true');
    expect(unit1Btn.getAttribute('aria-pressed')).toBe('false');
    expect(within(palette()).getAllByRole('button')).toHaveLength(12);
    expect(screen.getByText('Question 79 of 120')).toBeTruthy();

    // Select a question inside Unit II (Q85) and verify navigation stays in Unit II
    fireEvent.click(within(palette()).getByRole('button', { name: /Question 85,/i }));
    expect(screen.getByText('Question 85 of 120')).toBeTruthy();
    expect(unit2Btn.getAttribute('aria-pressed')).toBe('true');
    expect(within(palette()).getAllByRole('button')).toHaveLength(12);

    // Answer Q85, move to Unit III and Unit IV, then return to Q85 and verify answer preserved
    fireEvent.click(screen.getAllByRole('checkbox')[0]);

    const unit3Btn = screen.getByRole('button', { name: 'Unit III' });
    fireEvent.click(unit3Btn);
    expect(unit3Btn.getAttribute('aria-pressed')).toBe('true');
    expect(within(palette()).getAllByRole('button')).toHaveLength(12);
    expect(screen.getByText('Question 91 of 120')).toBeTruthy();

    const unit4Btn = screen.getByRole('button', { name: 'Unit IV' });
    fireEvent.click(unit4Btn);
    expect(unit4Btn.getAttribute('aria-pressed')).toBe('true');
    expect(within(palette()).getAllByRole('button')).toHaveLength(18);
    expect(screen.getByText('Question 103 of 120')).toBeTruthy();

    // Return to Unit II -> Q85 answer must still be checked
    fireEvent.click(unit2Btn);
    fireEvent.click(within(palette()).getByRole('button', { name: /Question 85,/i }));
    expect(screen.getAllByRole('checkbox')[0].checked).toBe(true);
  });

  it('handles Previous and Next consistently across Part and Unit boundaries', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /start practice attempt/i }));

    const palette = () => screen.getByTestId('question-palette');

    // Boundary: Q20 (Part A) -> Next -> Q21 (Part B) -> Previous -> Q20 (Part A)
    fireEvent.click(within(palette()).getByRole('button', { name: /Question 20,/i }));
    expect(screen.getByText('Question 20 of 120')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /save & next/i }));
    expect(screen.getByText('Question 21 of 120')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'PART B' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /previous/i }));
    expect(screen.getByText('Question 20 of 120')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'PART A' }).getAttribute('aria-pressed')).toBe('true');

    // Boundary: Q60 (Part B) -> Next -> Q61 (Part C · Unit I)
    fireEvent.click(screen.getByRole('button', { name: 'PART B' }));
    fireEvent.click(within(palette()).getByRole('button', { name: /Question 60,/i }));
    fireEvent.click(screen.getByRole('button', { name: /save & next/i }));
    expect(screen.getByText('Question 61 of 120')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Unit I' }).getAttribute('aria-pressed')).toBe('true');

    // Boundary: Q78 (Unit I) -> Next -> Q79 (Unit II) -> Previous -> Q78 (Unit I)
    fireEvent.click(within(palette()).getByRole('button', { name: /Question 78,/i }));
    fireEvent.click(screen.getByRole('button', { name: /save & next/i }));
    expect(screen.getByText('Question 79 of 120')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Unit II' }).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /previous/i }));
    expect(screen.getByText('Question 78 of 120')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Unit I' }).getAttribute('aria-pressed')).toBe('true');
  });
});

describe('Answer selection, Clear Response, Review, and over-limit booklet rules', () => {
  it('enforces single-select in Part A/B, multi-select in Part C, and Clear Response only clears current question', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /start practice attempt/i }));

    // Part A single-select: switching option replaces previous
    const q1Radios = screen.getAllByRole('radio');
    fireEvent.click(q1Radios[0]);
    expect(q1Radios[0].checked).toBe(true);
    fireEvent.click(q1Radios[2]);
    expect(q1Radios[0].checked).toBe(false);
    expect(q1Radios[2].checked).toBe(true);

    // Move to Q02 and answer, then clear ONLY Q02
    fireEvent.click(screen.getByRole('button', { name: /save & next/i }));
    const q2Radios = screen.getAllByRole('radio');
    fireEvent.click(q2Radios[1]);
    expect(q2Radios[1].checked).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /clear response/i }));
    expect(screen.getAllByRole('radio').every((input) => !input.checked)).toBe(true);

    // Return to Q01: answer must still be preserved
    fireEvent.click(screen.getByRole('button', { name: /previous/i }));
    expect(screen.getAllByRole('radio')[2].checked).toBe(true);

    // Part B single-select
    fireEvent.click(screen.getByRole('button', { name: 'PART B' }));
    const q21Radios = screen.getAllByRole('radio');
    fireEvent.click(q21Radios[0]);
    fireEvent.click(q21Radios[3]);
    expect(q21Radios[0].checked).toBe(false);
    expect(q21Radios[3].checked).toBe(true);

    // Part C multi-select
    fireEvent.click(screen.getByRole('button', { name: 'PART C' }));
    const q61Checks = screen.getAllByRole('checkbox');
    fireEvent.click(q61Checks[0]);
    fireEvent.click(q61Checks[1]);
    fireEvent.click(q61Checks[3]);
    expect(q61Checks[0].checked).toBe(true);
    expect(q61Checks[1].checked).toBe(true);
    expect(q61Checks[2].checked).toBe(false);
    expect(q61Checks[3].checked).toBe(true);
  });

  it('allows recording more than 15 Part A answers per June 2011 booklet rule without silently discarding and displays accurate over-limit counts', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /start practice attempt/i }));

    // Answer Q01 through Q16 in Part A
    for (let i = 0; i < 16; i += 1) {
      const radios = screen.getAllByRole('radio');
      fireEvent.click(radios[0]);
      if (i < 15) {
        fireEvent.click(screen.getByRole('button', { name: /save & next/i }));
      }
    }

    // 16th answer is saved (NOT blocked or discarded)
    expect(screen.getAllByRole('radio')[0].checked).toBe(true);
    expect(screen.getByText('16 / 120 attempted')).toBeTruthy();

    const limitBox = screen.getByTestId('section-limit-box');
    expect(limitBox.textContent).toContain('16 / 15');
    expect(limitBox.textContent).toContain('1 over limit');

    // Submit and verify summary reports 16 attempted / 15 max evaluated (1 over) with no score calculated
    fireEvent.click(screen.getByRole('button', { name: /^submit$/i }));
    fireEvent.click(screen.getByRole('button', { name: /submit attempt/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /attempt summary/i })).toBeTruthy();
    });
    expect(screen.getByText('16 attempted / 15 max evaluated (1 over)')).toBeTruthy();
    expect(screen.getByText(/official answer key unavailable/i)).toBeTruthy();
  });

  it('renders HD themed SVGs for question/option figures with an original scan toggle while keeping logarithm reference tables as original PNGs', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /start practice attempt/i }));

    // Jump to Q04 (which has 2 stem figures and 4 option figures)
    const palette = screen.getByTestId('question-palette');
    fireEvent.click(within(palette).getByRole('button', { name: /Question 4,/i }));

    const stem1Meta = masterPaper.visual_assets.find((a) => a.asset_id === 'CSIR-MS-2011-JUNE-FIG-Q004-STEM-01');
    const stemImg1 = screen.getByAltText(stem1Meta.purpose || stem1Meta.visual_region);
    expect(stemImg1.getAttribute('src')).toBe('/assets-hd/CSIR-MS-2011-JUNE-FIG-Q004-STEM-01.svg');

    const opt1Meta = masterPaper.visual_assets.find((a) => a.asset_id === 'CSIR-MS-2011-JUNE-FIG-Q004-OPT-1');
    const opt1Img = screen.getByAltText(opt1Meta.purpose || opt1Meta.visual_region);
    expect(opt1Img.getAttribute('src')).toBe('/assets-hd/CSIR-MS-2011-JUNE-FIG-Q004-OPT-1.svg');

    // Toggle Option 1 to original scan and verify it does NOT select Option 1's radio input
    const toggleOpt1Btn = screen.getByRole('button', {
      name: /View original scan for CSIR-MS-2011-JUNE-FIG-Q004-OPT-1/i,
    });
    fireEvent.click(toggleOpt1Btn);
    expect(opt1Img.getAttribute('src')).toBe('/assets/CSIR-MS-2011-JUNE-FIG-Q004-OPT-1.png');
    expect(screen.getAllByRole('radio')[0].checked).toBe(false);

    // Open Reference tables and verify all 4 logarithm/antilogarithm tables use original PNGs with no HD toggle
    fireEvent.click(screen.getByRole('button', { name: /reference tables/i }));
    const ref1Meta = masterPaper.visual_assets.find((a) => a.asset_id === 'CSIR-MS-2011-JUNE-REF-001');
    const ref1Img = screen.getByAltText(ref1Meta.purpose || ref1Meta.visual_region);
    expect(ref1Img.getAttribute('src')).toBe('/assets/CSIR-MS-2011-JUNE-REF-001.png');
    expect(
      screen.queryByRole('button', { name: /CSIR-MS-2011-JUNE-REF-001/i }),
    ).toBeNull();
  });
});
