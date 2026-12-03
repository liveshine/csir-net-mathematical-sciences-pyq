-- ============================================================================
-- CSIR NET Mathematical Sciences — June 2011
-- PostgreSQL / Supabase-Compatible Normalized Database Schema
-- Non-destructive: safe to execute on a new or existing database.
-- Note: No official answer-key table is seeded because no official CSIR
-- June 2011 answer key was provided in the authoritative source set.
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS papers (
    paper_id TEXT PRIMARY KEY,
    exam_authority TEXT NOT NULL,
    exam_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    year INTEGER NOT NULL CHECK (year BETWEEN 2011 AND 2025),
    session TEXT NOT NULL CHECK (session IN ('June', 'December')),
    shift TEXT NOT NULL DEFAULT 'unknown',
    exam_date DATE NULL,
    exam_date_status TEXT NOT NULL,
    original_title TEXT NOT NULL,
    medium TEXT NOT NULL,
    duration_minutes INTEGER NULL CHECK (duration_minutes IS NULL OR duration_minutes > 0),
    maximum_marks NUMERIC(6,2) NULL CHECK (maximum_marks IS NULL OR maximum_marks > 0),
    total_questions INTEGER NOT NULL CHECK (total_questions > 0),
    primary_source_image_count INTEGER NOT NULL CHECK (primary_source_image_count >= 0),
    comparison_source_image_count INTEGER NOT NULL CHECK (comparison_source_image_count >= 0),
    official_answer_key_available BOOLEAN NOT NULL DEFAULT FALSE,
    paper_completeness_status TEXT NOT NULL,
    human_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (exam_authority, subject, year, session, shift)
);

CREATE TABLE IF NOT EXISTS exam_rules (
    rule_id TEXT PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    rule_category TEXT NOT NULL,
    rule_text TEXT NOT NULL,
    structured_value JSONB NOT NULL,
    source_image TEXT NOT NULL,
    verified_from_primary BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS source_sets (
    source_set_id TEXT PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    role TEXT NOT NULL CHECK (role IN ('PRIMARY_AUTHORITATIVE', 'SECONDARY_CROSS_VERIFICATION')),
    title TEXT NOT NULL,
    total_images INTEGER NOT NULL CHECK (total_images >= 0),
    filename_pattern TEXT NOT NULL,
    is_authoritative BOOLEAN NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (paper_id, role)
);

CREATE TABLE IF NOT EXISTS source_images (
    source_image_id TEXT PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    source_set_id TEXT NOT NULL REFERENCES source_sets(source_set_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    source_role TEXT NOT NULL CHECK (source_role IN ('PRIMARY_AUTHORITATIVE', 'SECONDARY_CROSS_VERIFICATION')),
    original_filename TEXT NOT NULL,
    upload_sequence_number INTEGER NOT NULL CHECK (upload_sequence_number >= 1),
    printed_page_number INTEGER NULL CHECK (printed_page_number IS NULL OR printed_page_number >= 1),
    content_type TEXT NOT NULL,
    questions_present BOOLEAN NOT NULL,
    question_range TEXT NULL,
    figures_or_tables_present BOOLEAN NOT NULL,
    readability TEXT NOT NULL,
    cropping_or_watermark_issues TEXT NULL,
    width_px INTEGER NOT NULL CHECK (width_px > 0),
    height_px INTEGER NOT NULL CHECK (height_px > 0),
    file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
    sha256 CHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source_set_id, original_filename),
    UNIQUE (source_set_id, upload_sequence_number)
);

CREATE TABLE IF NOT EXISTS sections (
    section_id TEXT PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    section_code TEXT NOT NULL,
    subsection_code TEXT NULL,
    display_name TEXT NOT NULL,
    section_order INTEGER NOT NULL CHECK (section_order >= 1),
    question_type TEXT NOT NULL CHECK (question_type IN ('MCQ_SINGLE', 'MCQ_MULTIPLE')),
    question_count INTEGER NOT NULL CHECK (question_count >= 1),
    max_attemptable INTEGER NULL CHECK (max_attemptable IS NULL OR max_attemptable >= 1),
    marks_correct NUMERIC(5,2) NOT NULL,
    negative_marks NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    question_order_start INTEGER NOT NULL,
    question_order_end INTEGER NOT NULL,
    source_image_header TEXT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (paper_id, section_order),
    CHECK (question_order_end >= question_order_start)
);

CREATE TABLE IF NOT EXISTS questions (
    question_id TEXT PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    section_id TEXT NOT NULL REFERENCES sections(section_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    exam_name TEXT NOT NULL,
    subject TEXT NOT NULL,
    year INTEGER NOT NULL,
    session TEXT NOT NULL,
    shift TEXT NOT NULL DEFAULT 'unknown',
    section_code TEXT NOT NULL,
    subsection_code TEXT NULL,
    section_label_original TEXT NOT NULL,
    printed_question_number TEXT NOT NULL,
    question_order INTEGER NOT NULL CHECK (question_order >= 1),
    question_type TEXT NOT NULL CHECK (question_type IN ('MCQ_SINGLE', 'MCQ_MULTIPLE')),
    question_text TEXT NOT NULL,
    figure_required BOOLEAN NOT NULL DEFAULT FALSE,
    figure_type TEXT NULL,
    figure_description TEXT NULL,
    primary_source_filenames JSONB NOT NULL,
    primary_upload_sequence_numbers JSONB NOT NULL,
    printed_page_numbers JSONB NOT NULL,
    comparison_source_filenames JSONB NOT NULL,
    continued_from_previous_page BOOLEAN NOT NULL DEFAULT FALSE,
    continues_on_next_page BOOLEAN NOT NULL DEFAULT FALSE,
    transcription_uncertainties JSONB NOT NULL DEFAULT '[]'::jsonb,
    ai_verification_status TEXT NOT NULL,
    cross_verification_status TEXT NOT NULL,
    discrepancy_history JSONB NOT NULL DEFAULT '[]'::jsonb,
    human_verification_status TEXT NOT NULL DEFAULT 'PENDING_HUMAN_VERIFICATION',
    human_verified BOOLEAN NOT NULL DEFAULT FALSE,
    official_answer_status TEXT NOT NULL DEFAULT 'UNAVAILABLE',
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (paper_id, question_order),
    UNIQUE (paper_id, printed_question_number)
);

CREATE TABLE IF NOT EXISTS visual_assets (
    asset_id TEXT PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    source_image_id TEXT NOT NULL REFERENCES source_images(source_image_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    filename TEXT NOT NULL UNIQUE,
    relative_path TEXT NOT NULL UNIQUE,
    asset_role TEXT NOT NULL,
    option_label TEXT NULL,
    primary_source_filename TEXT NOT NULL,
    upload_sequence_number INTEGER NOT NULL CHECK (upload_sequence_number >= 1),
    printed_page_number INTEGER NULL,
    visual_region TEXT NOT NULL,
    normalized_bbox JSONB NOT NULL,
    pixel_bbox JSONB NOT NULL,
    source_image_dimensions_px JSONB NOT NULL,
    crop_dimensions_px JSONB NOT NULL,
    file_size_bytes INTEGER NOT NULL CHECK (file_size_bytes > 0),
    mime_type TEXT NOT NULL DEFAULT 'image/png',
    sha256 CHAR(64) NOT NULL,
    purpose TEXT NOT NULL,
    extraction_status TEXT NOT NULL CHECK (extraction_status IN ('EXTRACTED_AI_CHECKED_NEEDS_HUMAN', 'EXTRACTED_NEEDS_REVIEW', 'UNAVAILABLE')),
    human_verified BOOLEAN NOT NULL DEFAULT FALSE,
    quality_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS options (
    option_id TEXT PRIMARY KEY,
    question_id TEXT NOT NULL REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    option_order INTEGER NOT NULL CHECK (option_order >= 1),
    label TEXT NOT NULL,
    option_text TEXT NOT NULL,
    visual_asset_id TEXT NULL REFERENCES visual_assets(asset_id) ON UPDATE CASCADE ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (question_id, option_order),
    UNIQUE (question_id, label)
);

CREATE TABLE IF NOT EXISTS question_visual_assets (
    link_id TEXT PRIMARY KEY,
    question_id TEXT NOT NULL REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    asset_id TEXT NOT NULL REFERENCES visual_assets(asset_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    asset_role TEXT NOT NULL,
    option_label TEXT NULL,
    display_order INTEGER NOT NULL CHECK (display_order >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (question_id, asset_id)
);

CREATE TABLE IF NOT EXISTS verification_issues (
    issue_id TEXT PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    question_id TEXT NULL REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    scope TEXT NOT NULL CHECK (scope IN ('PAPER', 'QUESTION')),
    primary_source_image TEXT NOT NULL,
    printed_page_number INTEGER NULL,
    field_with_problem TEXT NOT NULL,
    observed_problem TEXT NOT NULL,
    first_transcription TEXT NOT NULL,
    second_visual_reading TEXT NOT NULL,
    comparison_corroboration TEXT NULL,
    resolution_status TEXT NOT NULL CHECK (resolution_status IN ('unresolved', 'resolved_human')),
    human_action_required BOOLEAN NOT NULL DEFAULT TRUE,
    human_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cross_verification_records (
    cross_verification_id TEXT PRIMARY KEY,
    paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    question_id TEXT NOT NULL UNIQUE REFERENCES questions(question_id) ON UPDATE CASCADE ON DELETE RESTRICT,
    printed_question_number TEXT NOT NULL,
    primary_source_filenames JSONB NOT NULL,
    comparison_source_filenames JSONB NOT NULL,
    raw_match_status TEXT NOT NULL,
    cross_verification_status TEXT NOT NULL,
    option_order_differs_in_comparison BOOLEAN NOT NULL DEFAULT FALSE,
    notation_differences JSONB NOT NULL DEFAULT '[]'::jsonb,
    wording_differences JSONB NOT NULL DEFAULT '[]'::jsonb,
    missing_or_unclear_in_comparison JSONB NOT NULL DEFAULT '[]'::jsonb,
    figure_or_table_differences JSONB NOT NULL DEFAULT '[]'::jsonb,
    copy_and_layout_differences JSONB NOT NULL DEFAULT '[]'::jsonb,
    impact_on_existing_flags TEXT NULL,
    primary_source_preserved BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for query performance
CREATE INDEX IF NOT EXISTS idx_exam_rules_paper ON exam_rules(paper_id);
CREATE INDEX IF NOT EXISTS idx_source_sets_paper ON source_sets(paper_id);
CREATE INDEX IF NOT EXISTS idx_source_images_paper ON source_images(paper_id);
CREATE INDEX IF NOT EXISTS idx_source_images_set ON source_images(source_set_id);
CREATE INDEX IF NOT EXISTS idx_sections_paper ON sections(paper_id);
CREATE INDEX IF NOT EXISTS idx_questions_paper_order ON questions(paper_id, question_order);
CREATE INDEX IF NOT EXISTS idx_questions_section ON questions(section_id);
CREATE INDEX IF NOT EXISTS idx_questions_ai_status ON questions(ai_verification_status);
CREATE INDEX IF NOT EXISTS idx_questions_human_verified ON questions(human_verified);
CREATE INDEX IF NOT EXISTS idx_options_question ON options(question_id, option_order);
CREATE INDEX IF NOT EXISTS idx_visual_assets_paper ON visual_assets(paper_id);
CREATE INDEX IF NOT EXISTS idx_visual_assets_source_img ON visual_assets(source_image_id);
CREATE INDEX IF NOT EXISTS idx_qva_question ON question_visual_assets(question_id, display_order);
CREATE INDEX IF NOT EXISTS idx_qva_asset ON question_visual_assets(asset_id);
CREATE INDEX IF NOT EXISTS idx_ver_issues_paper ON verification_issues(paper_id);
CREATE INDEX IF NOT EXISTS idx_ver_issues_question ON verification_issues(question_id);
CREATE INDEX IF NOT EXISTS idx_ver_issues_status ON verification_issues(resolution_status);
CREATE INDEX IF NOT EXISTS idx_cv_paper ON cross_verification_records(paper_id);
CREATE INDEX IF NOT EXISTS idx_cv_status ON cross_verification_records(cross_verification_status);

COMMIT;
