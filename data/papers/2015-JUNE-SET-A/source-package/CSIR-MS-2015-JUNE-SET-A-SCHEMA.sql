-- ============================================================================
-- CSIR-UGC NET Mathematical Sciences — June 2015 — Set A
-- Relational Database Schema (ANSI SQL — Compatible with PostgreSQL & SQLite)
-- Security Note: Keep answer_keys and answer_key_options strictly server-side
-- during active examination attempts; never expose them in client question APIs.
-- ============================================================================

CREATE TABLE exams (
    exam_id TEXT PRIMARY KEY,
    exam_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    exam_session TEXT NOT NULL,
    paper_set TEXT NOT NULL,
    subject_code TEXT,
    booklet_serial TEXT,
    duration_minutes INTEGER NOT NULL,
    maximum_marks REAL NOT NULL,
    total_questions_stated INTEGER NOT NULL,
    authoritative_language TEXT NOT NULL,
    instructions_hi_json TEXT,
    instructions_en_json TEXT
);

CREATE TABLE exam_sections (
    section_id TEXT PRIMARY KEY,
    exam_id TEXT NOT NULL REFERENCES exams(exam_id),
    section_code TEXT NOT NULL,
    section_label_en TEXT NOT NULL,
    section_label_hi TEXT NOT NULL,
    question_count_stated INTEGER NOT NULL,
    max_attemptable INTEGER NOT NULL,
    marks_per_correct REAL NOT NULL,
    negative_marking_per_wrong REAL NOT NULL,
    question_type TEXT NOT NULL,
    partial_credit INTEGER NOT NULL CHECK (partial_credit IN (0, 1))
);

CREATE TABLE questions (
    question_id TEXT PRIMARY KEY,
    exam_id TEXT NOT NULL REFERENCES exams(exam_id),
    section_id TEXT NOT NULL REFERENCES exam_sections(section_id),
    original_question_number INTEGER NOT NULL UNIQUE,
    subsection TEXT,
    completeness_status TEXT NOT NULL
);

CREATE TABLE question_translations (
    question_id TEXT NOT NULL REFERENCES questions(question_id),
    language TEXT NOT NULL CHECK (language IN ('en', 'hi')),
    section_label TEXT NOT NULL,
    question_text TEXT NOT NULL,
    source_image_filenames_json TEXT NOT NULL,
    printed_page_numbers_json TEXT NOT NULL,
    transcription_status TEXT NOT NULL,
    PRIMARY KEY (question_id, language)
);

CREATE TABLE question_options (
    question_id TEXT NOT NULL REFERENCES questions(question_id),
    language TEXT NOT NULL CHECK (language IN ('en', 'hi')),
    option_order INTEGER NOT NULL,
    option_label TEXT NOT NULL,
    option_text TEXT NOT NULL,
    PRIMARY KEY (question_id, language, option_label),
    FOREIGN KEY (question_id, language) REFERENCES question_translations(question_id, language)
);

CREATE TABLE visual_assets (
    asset_filename TEXT PRIMARY KEY,
    related_question_id TEXT NOT NULL REFERENCES questions(question_id),
    original_source_image_filename TEXT NOT NULL,
    printed_page_number INTEGER,
    width_px INTEGER NOT NULL,
    height_px INTEGER NOT NULL,
    crop_box_json TEXT NOT NULL,
    short_description TEXT NOT NULL,
    extraction_status TEXT NOT NULL,
    verification_status TEXT NOT NULL
);

CREATE TABLE question_visual_assets (
    question_id TEXT NOT NULL REFERENCES questions(question_id),
    asset_filename TEXT NOT NULL REFERENCES visual_assets(asset_filename),
    display_order INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (question_id, asset_filename)
);

-- Separate Answer Key tables (server-side protected during active exam attempts)
CREATE TABLE answer_keys (
    question_id TEXT PRIMARY KEY REFERENCES questions(question_id),
    original_question_number INTEGER NOT NULL UNIQUE,
    answer_key_notation TEXT NOT NULL,
    option_count_in_key INTEGER NOT NULL,
    evaluation_mode TEXT NOT NULL,
    answer_status TEXT NOT NULL,
    secondary_statuses_json TEXT NOT NULL,
    changed_in_final_key_bold INTEGER NOT NULL CHECK (changed_in_final_key_bold IN (0, 1)),
    verification_status TEXT NOT NULL,
    source_filename TEXT NOT NULL,
    printed_page_number INTEGER,
    remarks TEXT
);

CREATE TABLE answer_key_options (
    question_id TEXT NOT NULL REFERENCES answer_keys(question_id),
    option_label TEXT NOT NULL,
    PRIMARY KEY (question_id, option_label)
);

CREATE TABLE source_files (
    original_filename TEXT PRIMARY KEY,
    exam_id TEXT NOT NULL REFERENCES exams(exam_id),
    document_type TEXT NOT NULL,
    batch_number INTEGER,
    upload_order_in_batch INTEGER,
    printed_page_number INTEGER,
    image_quality_status TEXT NOT NULL,
    notes TEXT
);

CREATE TABLE review_issues (
    issue_id TEXT PRIMARY KEY,
    exam_id TEXT NOT NULL REFERENCES exams(exam_id),
    scope TEXT NOT NULL,
    question_id TEXT REFERENCES questions(question_id),
    applies_to_languages_json TEXT NOT NULL,
    source_filename TEXT,
    printed_page_number INTEGER,
    category TEXT NOT NULL,
    exact_problem TEXT NOT NULL,
    what_is_readable TEXT NOT NULL,
    what_is_uncertain TEXT NOT NULL,
    what_needs_human_checking TEXT NOT NULL,
    resolution_status TEXT NOT NULL
);

CREATE INDEX idx_questions_qnum ON questions(original_question_number);
CREATE INDEX idx_qtrans_lang ON question_translations(language);
CREATE INDEX idx_qopts_q_lang ON question_options(question_id, language);
CREATE INDEX idx_review_qid ON review_issues(question_id);
