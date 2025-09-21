// Job related types
export const JOB_STATUS = {
  ACTIVE: 'active',
  ARCHIVED: 'archived'
};

export const JOB_STATUS_LABELS = {
  [JOB_STATUS.ACTIVE]: 'Active',
  [JOB_STATUS.ARCHIVED]: 'Archived'
};

// Candidate related types
export const CANDIDATE_STAGES = {
  APPLIED: 'applied',
  SCREEN: 'screen',
  TECH: 'tech',
  OFFER: 'offer',
  HIRED: 'hired',
  REJECTED: 'rejected'
};

export const CANDIDATE_STAGE_LABELS = {
  [CANDIDATE_STAGES.APPLIED]: 'Applied',
  [CANDIDATE_STAGES.SCREEN]: 'Phone Screen',
  [CANDIDATE_STAGES.TECH]: 'Technical Interview',
  [CANDIDATE_STAGES.OFFER]: 'Offer',
  [CANDIDATE_STAGES.HIRED]: 'Hired',
  [CANDIDATE_STAGES.REJECTED]: 'Rejected'
};

export const CANDIDATE_STAGE_COLORS = {
  [CANDIDATE_STAGES.APPLIED]: '#6b7280',
  [CANDIDATE_STAGES.SCREEN]: '#3b82f6',
  [CANDIDATE_STAGES.TECH]: '#8b5cf6',
  [CANDIDATE_STAGES.OFFER]: '#f59e0b',
  [CANDIDATE_STAGES.HIRED]: '#10b981',
  [CANDIDATE_STAGES.REJECTED]: '#ef4444'
};

// Assessment question types
export const QUESTION_TYPES = {
  SINGLE_CHOICE: 'single_choice',
  MULTI_CHOICE: 'multi_choice',
  SHORT_TEXT: 'short_text',
  LONG_TEXT: 'long_text',
  NUMERIC: 'numeric',
  FILE_UPLOAD: 'file_upload'
};

export const QUESTION_TYPE_LABELS = {
  [QUESTION_TYPES.SINGLE_CHOICE]: 'Single Choice',
  [QUESTION_TYPES.MULTI_CHOICE]: 'Multiple Choice',
  [QUESTION_TYPES.SHORT_TEXT]: 'Short Text',
  [QUESTION_TYPES.LONG_TEXT]: 'Long Text',
  [QUESTION_TYPES.NUMERIC]: 'Numeric',
  [QUESTION_TYPES.FILE_UPLOAD]: 'File Upload'
};

// API response types
export const API_STATUS = {
  SUCCESS: 'success',
  ERROR: 'error',
  LOADING: 'loading'
};

// Pagination
export const DEFAULT_PAGE_SIZE = 20;
export const CANDIDATES_PAGE_SIZE = 50;

// Drag and drop
export const DRAG_TYPES = {
  JOB: 'job',
  CANDIDATE: 'candidate'
};

