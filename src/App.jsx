import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle, ArrowLeft, ArrowRight, BookOpen, CheckCircle2,
  ChevronDown, Clock3, Flag, Info, ListChecks, RotateCcw, Save,
  Send, ShieldAlert, X,
} from 'lucide-react';
import MathText from './components/MathText.jsx';
import QuestionPalette from './components/QuestionPalette.jsx';
import VisualAsset from './components/VisualAsset.jsx';
import {
  DEFAULT_PAPER_ID,
  canAttemptQuestion,
  clearSavedAttempt,
  createFreshAttempt,
  filterQuestions,
  formatRemaining,
  getAttemptedIds,
  getFilterForQuestion,
  getPartCUnits,
  getRemainingSeconds,
  getSectionAttemptStatus,
  isAnswerPresent,
  loadSavedAttempt,
  questionIsMultiple,
  saveAttempt,
  sectionGroup,
  updateAnswerValue,
} from './lib/exam.js';

const DATA_URL = '/data/CSIR-MS-2011-JUNE-MASTER.json';

function getQuestionAssets(question, assetById) {
  return (question.visual_assets ?? [])
    .map((link) => ({ ...link, asset: assetById.get(link.asset_id) }))
    .filter((link) => link.asset);
}

function getQuestionSourceLabel(question) {
  return (question.primary_source_filenames ?? []).join(', ') || 'Source filename not recorded';
}

function getAttemptStatus(question, answers, review) {
  const answered = isAnswerPresent(answers[question.question_id]);
  if (review.includes(question.question_id) && answered) return 'Answered · review';
  if (review.includes(question.question_id)) return 'Marked for review';
  if (answered) return 'Answered';
  return 'Not answered';
}

function MathOption({ option, question, selected, onToggle, visualAsset }) {
  const multiple = questionIsMultiple(question);
  return (
    <label className={`option-row ${selected ? 'selected' : ''}`}>
      <input
        type={multiple ? 'checkbox' : 'radio'}
        name={question.question_id}
        checked={selected}
        onChange={(event) => onToggle(option.label, event.target.checked)}
      />
      <span className="option-label">{option.label}</span>
      <span className="option-content">
        {option.text && !option.text.startsWith('[Graphical') && <MathText>{option.text}</MathText>}
        {visualAsset && <VisualAsset asset={visualAsset} className="option-asset" />}
        {option.text?.startsWith('[Graphical') && !visualAsset && <span className="missing-asset">Graphical option image unavailable in package.</span>}
      </span>
    </label>
  );
}

function Summary({ questions, rules, attempt, onRestart }) {
  const answers = attempt.answers ?? {};
  const review = attempt.review ?? [];
  const attemptedIds = new Set(getAttemptedIds(answers));
  const totalAnswered = attemptedIds.size;
  const unanswered = questions.length - totalAnswered;
  const marked = review.length;
  const submittedAt = attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : 'Not recorded';
  const groupStatuses = ['PART A', 'PART B', 'PART C'].map((group) => (
    getSectionAttemptStatus(group, questions, answers, rules)
  ));
  const hasOverLimit = groupStatuses.some((item) => item.exceedsLimit);

  return (
    <div className="summary-screen">
      <div className="summary-card">
        <div className="summary-icon"><CheckCircle2 size={30} /></div>
        <p className="eyebrow">Practice attempt submitted</p>
        <h1>Attempt summary</h1>
        <p className="muted">Your responses are saved on this device. No score is calculated because the official answer key is not included.</p>
        <div className="summary-metrics">
          <div><strong>{totalAnswered}</strong><span>Attempted</span></div>
          <div><strong>{unanswered}</strong><span>Unanswered</span></div>
          <div><strong>{marked}</strong><span>Marked for review</span></div>
        </div>
        <div className="summary-table">
          {groupStatuses.map((status) => (
            <div className="summary-row" key={status.group}>
              <span>{status.group}</span>
              <strong className={status.exceedsLimit ? 'text-warning' : ''}>
                {status.attempted} attempted / {status.limit} max evaluated
                {status.exceedsLimit ? ` (${status.overLimit} over)` : ''}
              </strong>
            </div>
          ))}
        </div>
        {hasOverLimit && (
          <div className="review-warning summary-overlimit" role="note">
            <AlertCircle size={17} />
            <div>
              <strong>Over-attempt booklet rule applies</strong>
              <p>Per the June 2011 booklet instructions, if more than the required number of questions are answered, only the first 15 (Part A), 25 (Part B), and 20 (Part C) will be evaluated. The source booklet does not specify evaluation ordering beyond that wording, so all recorded responses are preserved here without discarding any.</p>
            </div>
          </div>
        )}
        <div className="summary-note"><Info size={17} /><span>Official answer key unavailable. This is an attempt report, not a marks report.</span></div>
        <p className="fineprint">Submitted: {submittedAt}</p>
        <div className="summary-actions">
          <button type="button" className="button primary" onClick={onRestart}><RotateCcw size={16} /> Start a new attempt</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [paper, setPaper] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [hydratedPaperId, setHydratedPaperId] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [activeFilter, setActiveFilter] = useState('PART A');
  const [currentId, setCurrentId] = useState(null);
  const [remaining, setRemaining] = useState(180 * 60);
  const [showSubmit, setShowSubmit] = useState(false);
  const [toast, setToast] = useState('');
  const [showRules, setShowRules] = useState(false);
  const [showReferences, setShowReferences] = useState(false);
  const [showPalette, setShowPalette] = useState(false);
  const toastTimerRef = useRef(null);

  function showToastMessage(message, durationMs = 4500) {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast('');
      toastTimerRef.current = null;
    }, durationMs);
  }

  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    let mounted = true;
    fetch(DATA_URL)
      .then((response) => {
        if (!response.ok) throw new Error(`Could not load paper data (${response.status}).`);
        return response.json();
      })
      .then((data) => {
        if (!mounted) return;
        const paperId = data.paper?.paper_id ?? DEFAULT_PAPER_ID;
        const duration = data.paper?.duration_minutes ?? 180;
        const { attempt: restored, status } = loadSavedAttempt(window.localStorage, paperId, duration);

        setPaper(data);
        setCurrentId(data.questions?.[0]?.question_id ?? null);
        if (restored) {
          setAttempt(restored);
          setRemaining(getRemainingSeconds(restored, duration));
        } else {
          setAttempt(null);
          setRemaining(duration * 60);
          if (status === 'corrupted') {
            showToastMessage('Saved session data was unreadable and has been reset.');
          }
        }
        setHydratedPaperId(paperId);
      })
      .catch((error) => mounted && setLoadError(error.message))
      .finally(() => mounted && setLoading(false));
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!attempt || attempt.submitted) return undefined;
    const duration = paper?.paper?.duration_minutes ?? 180;
    const update = () => {
      const next = getRemainingSeconds(attempt, duration);
      setRemaining(next);
      if (next <= 0) {
        setAttempt((prev) => (prev && !prev.submitted
          ? { ...prev, submitted: true, submittedAt: prev.submittedAt ?? prev.deadline ?? Date.now() }
          : prev));
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [attempt?.startAt, attempt?.deadline, attempt?.submitted, paper]);

  useEffect(() => {
    if (!hydratedPaperId || !attempt) return;
    saveAttempt(window.localStorage, hydratedPaperId, attempt);
  }, [attempt, hydratedPaperId]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (showSubmit) setShowSubmit(false);
        else if (showPalette) setShowPalette(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showSubmit, showPalette]);

  const paperId = paper?.paper?.paper_id ?? DEFAULT_PAPER_ID;
  const questions = paper?.questions ?? [];
  const rules = paper?.exam_rules ?? [];
  const partCUnits = useMemo(() => getPartCUnits(paper), [paper]);
  const assetById = useMemo(
    () => new Map((paper?.visual_assets ?? []).map((asset) => [asset.asset_id, asset])),
    [paper],
  );
  const currentQuestion = useMemo(
    () => questions.find((question) => question.question_id === currentId) ?? questions[0],
    [questions, currentId],
  );
  const visibleQuestions = useMemo(
    () => filterQuestions(questions, activeFilter),
    [questions, activeFilter],
  );
  const answers = attempt?.answers ?? {};
  const review = attempt?.review ?? [];
  const attemptedCount = getAttemptedIds(answers).length;
  const reviewCount = review.length;
  const currentIndex = questions.findIndex((question) => question.question_id === currentQuestion?.question_id);
  const currentAnswer = currentQuestion ? answers[currentQuestion.question_id] : null;
  const questionAssets = currentQuestion ? getQuestionAssets(currentQuestion, assetById) : [];
  const stemAssets = questionAssets.filter((item) => !item.option_label);
  const isSubmitted = Boolean(attempt?.submitted);
  const remainingLabel = formatRemaining(remaining);

  function clearToast() {
    setToast('');
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
  }

  function startAttempt() {
    if (!paper) return;
    clearToast();
    const duration = paper.paper?.duration_minutes ?? 180;
    const fresh = createFreshAttempt(paperId, duration);
    setAttempt(fresh);
    setRemaining(duration * 60);
    setCurrentId(questions[0]?.question_id ?? null);
    setActiveFilter('PART A');
    setShowPalette(false);
  }

  function restartAttempt() {
    if (!paper) return;
    clearToast();
    clearSavedAttempt(window.localStorage, paperId);
    setShowSubmit(false);
    const duration = paper.paper?.duration_minutes ?? 180;
    const fresh = createFreshAttempt(paperId, duration);
    saveAttempt(window.localStorage, paperId, fresh);
    setAttempt(fresh);
    setRemaining(duration * 60);
    setCurrentId(questions[0]?.question_id ?? null);
    setActiveFilter('PART A');
    setShowPalette(false);
  }

  function selectQuestion(questionOrId) {
    const question = typeof questionOrId === 'string'
      ? questions.find((item) => item.question_id === questionOrId)
      : questionOrId;
    if (!question) return;
    setCurrentId(question.question_id);
    setActiveFilter((previousFilter) => getFilterForQuestion(question, previousFilter));
    setShowPalette(false);
  }

  function chooseSection(filter) {
    setActiveFilter(filter);
    const matching = filterQuestions(questions, filter);
    if (matching.length > 0 && !matching.some((question) => question.question_id === currentQuestion?.question_id)) {
      setCurrentId(matching[0].question_id);
    }
  }

  function changeAnswer(label, checked) {
    if (!attempt || !currentQuestion || isSubmitted) return;
    const gate = canAttemptQuestion(currentQuestion, answers, questions, rules);
    if (!gate.allowed) {
      showToastMessage(`Attempt limit reached for ${sectionGroup(currentQuestion.section)}. Clear another response to answer this question.`);
      return;
    }

    if (checked && gate.willExceedLimit) {
      const group = sectionGroup(currentQuestion.section);
      showToastMessage(
        `${group}: ${gate.projectedAttempted} attempted (${gate.overLimit} over the ${gate.limit}-question limit). Per the June 2011 booklet, only the first ${gate.limit} will be evaluated.`,
      );
    }

    setAttempt((previous) => {
      const before = previous.answers[currentQuestion.question_id];
      const after = updateAnswerValue(currentQuestion, before, label, checked);
      const nextAnswers = { ...previous.answers };
      if (isAnswerPresent(after)) {
        nextAnswers[currentQuestion.question_id] = after;
      } else {
        delete nextAnswers[currentQuestion.question_id];
      }
      return { ...previous, answers: nextAnswers };
    });
  }

  function clearCurrent() {
    if (!attempt || !currentQuestion || isSubmitted) return;
    setAttempt((previous) => {
      const nextAnswers = { ...previous.answers };
      delete nextAnswers[currentQuestion.question_id];
      return { ...previous, answers: nextAnswers };
    });
  }

  function toggleReview() {
    if (!attempt || !currentQuestion || isSubmitted) return;
    setAttempt((previous) => {
      const selected = new Set(previous.review);
      if (selected.has(currentQuestion.question_id)) selected.delete(currentQuestion.question_id);
      else selected.add(currentQuestion.question_id);
      return { ...previous, review: [...selected] };
    });
  }

  function moveQuestion(direction) {
    const target = questions[currentIndex + direction];
    if (target) selectQuestion(target);
  }

  function submitAttempt() {
    setAttempt((previous) => (previous ? { ...previous, submitted: true, submittedAt: Date.now() } : previous));
    setShowSubmit(false);
  }

  if (loading) return <div className="loading-screen"><div className="spinner" /><p>Loading the June 2011 question paper…</p></div>;
  if (loadError) return <div className="loading-screen error-screen"><AlertCircle size={30} /><h1>Paper data could not be loaded</h1><p>{loadError}</p><p>Check that the master JSON is present in <code>public/data/</code>.</p></div>;
  if (!paper) return null;

  if (!attempt) {
    return (
      <div className="landing-shell">
        <header className="brand-bar"><div className="brand-mark">N</div><div><strong>NET Practice</strong><span>Mathematical Sciences</span></div><span className="local-pill">Local practice build</span></header>
        <main className="landing-main">
          <section className="landing-copy">
            <p className="eyebrow">Previous-year examination</p>
            <h1>CSIR NET<br /><em>Mathematical Sciences</em></h1>
            <p className="landing-subtitle">A clean practice interface for the June 2011 test booklet, with the original question order and linked figures.</p>
            <div className="landing-details">
              <div><BookOpen size={18} /><span>120 questions</span></div>
              <div><Clock3 size={18} /><span>3 hours</span></div>
              <div><ListChecks size={18} /><span>3 parts · 6 sections</span></div>
            </div>
            <button type="button" className="button primary start-button" onClick={startAttempt}>Start practice attempt <ArrowRight size={17} /></button>
            <p className="small-muted">Answers are saved in this browser on this device. No sign-in required.</p>
          </section>
          <aside className="landing-side">
            <div className="paper-card">
              <span className="paper-card-label">Selected paper</span>
              <h2>June 2011</h2>
              <p>2011 (I) MATHEMATICAL SCIENCES TEST BOOKLET</p>
              <div className="paper-stat-row"><span>Total questions</span><strong>120</strong></div>
              <div className="paper-stat-row"><span>Maximum marks</span><strong>200</strong></div>
              <div className="paper-stat-row"><span>Duration</span><strong>180 min</strong></div>
              <div className="paper-stat-row"><span>Official answer key</span><strong className="text-warning">Unavailable</strong></div>
            </div>
            <div className="review-warning"><ShieldAlert size={18} /><div><strong>Data review is pending</strong><p>Question transcription and figures have not yet received human verification. This practice mode does not calculate a score.</p></div></div>
          </aside>
        </main>
        <footer className="landing-footer">Built from the supplied June 2011 source package · Data version {paper.schema_version}</footer>
        {toast && <div className="toast-message" role="status"><AlertCircle size={16} />{toast}</div>}
      </div>
    );
  }

  if (isSubmitted) {
    return <Summary questions={questions} rules={rules} attempt={attempt} onRestart={restartAttempt} />;
  }

  const group = sectionGroup(currentQuestion.section);
  const groupStatus = getSectionAttemptStatus(group, questions, answers, rules);
  const allGroupStatuses = ['PART A', 'PART B', 'PART C'].map((item) => (
    getSectionAttemptStatus(item, questions, answers, rules)
  ));
  const currentReview = review.includes(currentQuestion.question_id);
  const selectedLabels = Array.isArray(currentAnswer) ? currentAnswer : currentAnswer ? [currentAnswer] : [];
  const optionVisuals = new Map(questionAssets.filter((item) => item.option_label).map((item) => [String(item.option_label), item.asset]));
  const currentStatus = getAttemptStatus(currentQuestion, answers, review);
  const activeUnitSection = partCUnits.find((section) => section.subsection_code === activeFilter);
  const filteredSectionTitle = activeFilter === 'PART C'
    ? 'Part C · All units'
    : activeUnitSection
      ? `Part C · ${activeUnitSection.subsection_code}`
      : activeFilter;
  const isPartCUnitActive = Boolean(activeUnitSection);

  return (
    <div className="exam-shell">
      <header className="exam-header">
        <div className="header-left"><div className="brand-mark small-mark">N</div><div className="header-title"><strong>NET Practice</strong><span>CSIR · Mathematical Sciences · June 2011</span></div></div>
        <div className={`timer-chip ${remaining < 300 ? 'timer-danger' : ''}`} aria-label={`Time remaining ${remainingLabel}`}><Clock3 size={16} /><span>{remainingLabel}</span></div>
        <button className="button submit-top" type="button" onClick={() => setShowSubmit(true)}><Send size={15} /> Submit</button>
      </header>

      <div className="exam-body">
        {showPalette && (
          <div
            className="sidebar-backdrop mobile-only"
            role="presentation"
            onClick={() => setShowPalette(false)}
          />
        )}
        <aside className={`left-sidebar ${showPalette ? 'palette-open' : 'palette-collapsed'}`} aria-label="Question navigator">
          <div className="side-heading">
            <div><span className="eyebrow">Question navigator</span><strong>{attemptedCount} / 120 attempted</strong></div>
            <button type="button" className="icon-button mobile-only" onClick={() => setShowPalette(false)} aria-label="Hide question palette"><X size={18} /></button>
          </div>
          <div className="progress-track"><span style={{ width: `${(attemptedCount / Math.max(1, questions.length)) * 100}%` }} /></div>
          <div className="part-tabs" role="group" aria-label="Exam parts">
            {['PART A', 'PART B', 'PART C'].map((item) => {
              const isExactActive = activeFilter === item;
              const isParentActive = item === 'PART C' && isPartCUnitActive;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={isExactActive || isParentActive}
                  className={isExactActive ? 'active' : isParentActive ? 'active-parent' : ''}
                  onClick={() => chooseSection(item)}
                >
                  {item}
                </button>
              );
            })}
          </div>
          <div className="unit-filter-row" role="group" aria-label="Part C units">
            {partCUnits.map((section) => {
              const isActive = activeFilter === section.subsection_code;
              return (
                <button
                  key={section.section_id}
                  type="button"
                  aria-pressed={isActive}
                  className={isActive ? 'active' : ''}
                  onClick={() => chooseSection(section.subsection_code)}
                >
                  {section.subsection_code}
                </button>
              );
            })}
          </div>
          <div className="palette-title"><strong>{filteredSectionTitle}</strong><span>{visibleQuestions.length} questions</span></div>
          <QuestionPalette questions={visibleQuestions} answers={answers} review={review} currentId={currentQuestion.question_id} onSelect={selectQuestion} />
          <div className="palette-legend">
            <span><i className="legend-dot answered" /> Answered</span><span><i className="legend-dot review" /> Review</span><span><i className="legend-dot empty" /> Unanswered</span>
          </div>
          <div className={`sidebar-limit ${groupStatus.exceedsLimit ? 'is-over-limit' : ''}`} data-testid="section-limit-box">
            <span>{group} attempt limit</span>
            <strong>{groupStatus.attempted} / {groupStatus.limit}</strong>
            <small>
              {groupStatus.exceedsLimit
                ? `0 remaining · ${groupStatus.overLimit} over limit (first ${groupStatus.limit} evaluated per booklet)`
                : `${groupStatus.remaining} remaining`}
            </small>
          </div>
          <button type="button" className="rules-button" aria-expanded={showRules} onClick={() => setShowRules(!showRules)}><Info size={15} /> Exam instructions <ChevronDown size={15} className={showRules ? 'rotate' : ''} /></button>
          {showRules && <div className="rules-popover">{rules.map((rule) => <div key={rule.rule_id}><strong>{rule.rule_category.replaceAll('_', ' ')}</strong><p>{rule.rule_text}</p></div>)}</div>}
          <button type="button" className="rules-button" aria-expanded={showReferences} onClick={() => setShowReferences(!showReferences)}><BookOpen size={15} /> Reference tables <ChevronDown size={15} className={showReferences ? 'rotate' : ''} /></button>
          {showReferences && <div className="reference-list">{(paper.visual_assets ?? []).filter((asset) => asset.asset_role === 'reference_table').map((asset) => <div key={asset.asset_id}><strong>{asset.purpose}</strong><VisualAsset asset={asset} /></div>)}</div>}
        </aside>

        <main className="question-main">
          <div className="question-toolbar">
            <div className="question-toolbar-left">
              <span className="section-tag">{currentQuestion.section}{currentQuestion.subsection ? ` · ${currentQuestion.subsection}` : ''}</span>
              <span className="question-count">Question {currentQuestion.printed_question_number} of 120</span>
            </div>
            <div className="question-toolbar-right">
              <span className={`status-text ${selectedLabels.length ? 'status-answered' : ''}`}>{currentStatus}</span>
              <button type="button" className="palette-trigger mobile-only" onClick={() => setShowPalette(true)} aria-label="Show question palette">
                <ListChecks size={16} /><span>Palette</span>
              </button>
            </div>
          </div>

          {groupStatus.exceedsLimit && (
            <div className="over-limit-banner" role="status">
              <AlertCircle size={16} />
              <span>
                <strong>{group}: {groupStatus.attempted} / {groupStatus.limit} attempted ({groupStatus.overLimit} over).</strong>{' '}
                Per the June 2011 booklet, if more than {groupStatus.limit} are answered, only the first {groupStatus.limit} will be evaluated. All responses are preserved.
              </span>
            </div>
          )}

          <article className="question-card">
            <div className="question-card-top">
              <span className="question-number">Q{String(currentQuestion.printed_question_number).padStart(2, '0')}</span>
              <span className="question-type">{questionIsMultiple(currentQuestion) ? 'Select one or more' : 'Select one option'}</span>
            </div>
            <MathText className="question-text">{currentQuestion.question_text}</MathText>
            {stemAssets.map((item) => <VisualAsset key={item.asset_id} asset={item.asset} />)}
            <div className="options-heading"><span>Options</span>{questionIsMultiple(currentQuestion) && <small>More than one option may be correct in this original paper.</small>}</div>
            <div className="options-list">
              {currentQuestion.options.map((option) => (
                <MathOption
                  key={option.option_id}
                  option={option}
                  question={currentQuestion}
                  selected={selectedLabels.includes(option.label)}
                  onToggle={changeAnswer}
                  visualAsset={optionVisuals.get(String(option.label)) ?? (option.visual_asset_id ? assetById.get(option.visual_asset_id) : null)}
                />
              ))}
            </div>
            <div className="question-source"><Info size={14} /><span>Primary source: {getQuestionSourceLabel(currentQuestion)}</span><span className="review-pending">Human verification pending</span></div>
          </article>
          <div className="question-actions">
            <button type="button" className="button secondary action-prev" onClick={() => moveQuestion(-1)} disabled={currentIndex <= 0}><ArrowLeft size={16} /> Previous</button>
            <div className="middle-actions">
              <button type="button" className={`button ${currentReview ? 'review-active' : 'secondary'}`} onClick={toggleReview}><Flag size={15} /> {currentReview ? 'Unmark review' : 'Mark for review'}</button>
              <button type="button" className="button subtle" onClick={clearCurrent}><RotateCcw size={15} /> Clear response</button>
            </div>
            <button type="button" className="button primary action-next" onClick={() => moveQuestion(1)} disabled={currentIndex >= questions.length - 1}>Save & Next <ArrowRight size={16} /></button>
          </div>
          <div className="bottom-note"><Save size={14} /> Your selections are automatically saved in this browser.</div>
        </main>
      </div>

      {toast && <div className="toast-message" role="status"><AlertCircle size={16} />{toast}</div>}
      {showSubmit && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowSubmit(false)}>
          <div className="submit-modal" role="dialog" aria-modal="true" aria-labelledby="submit-title" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowSubmit(false)} aria-label="Close"><X size={18} /></button>
            <div className="modal-icon"><Send size={20} /></div>
            <h2 id="submit-title">Submit this attempt?</h2>
            <p>You have attempted <strong>{attemptedCount} of 120</strong> questions and marked <strong>{reviewCount}</strong> for review.</p>
            <div className="modal-stat"><span>Unanswered</span><strong>{questions.length - attemptedCount}</strong></div>
            <div className="modal-part-summary">
              {allGroupStatuses.map((status) => (
                <div key={status.group} className="modal-part-row">
                  <span>{status.group}</span>
                  <strong className={status.exceedsLimit ? 'text-warning' : ''}>
                    {status.attempted} / {status.limit}{status.exceedsLimit ? ` (+${status.overLimit} over)` : ''}
                  </strong>
                </div>
              ))}
            </div>
            <div className="summary-note"><Info size={17} /><span>No score will be calculated because this package does not contain an official answer key.</span></div>
            <div className="modal-actions">
              <button className="button secondary" type="button" onClick={() => setShowSubmit(false)}>Continue practice</button>
              <button className="button primary" type="button" onClick={submitAttempt}>Submit attempt</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
