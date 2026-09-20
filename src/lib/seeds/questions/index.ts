import { AssessmentQuestion, AssessmentConfig } from '../../../types';
import { JAVASCRIPT_QUESTIONS } from './javascript';
import { REACT_QUESTIONS } from './react';
import { PYTHON_QUESTIONS } from './python';
import { SQL_QUESTIONS } from './sql';
import { GIT_QUESTIONS } from './git';
import { HTML_CSS_QUESTIONS } from './html_css';

export const ALL_ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  ...JAVASCRIPT_QUESTIONS,
  ...REACT_QUESTIONS,
  ...PYTHON_QUESTIONS,
  ...SQL_QUESTIONS,
  ...GIT_QUESTIONS,
  ...HTML_CSS_QUESTIONS,
];

export const ASSESSMENT_CONFIGS: AssessmentConfig[] = [
  {
    id: 'cfg-sk-js',
    skillId: 'sk-js',
    skillName: 'JavaScript (ES2024)',
    version: 'v1',
    status: 'ACTIVE',
    durationMinutes: 15,
    cooldownDays: 14,
    questionMix: {
      mcqCount: 5,
      shortAnswerCount: 2,
      totalQuestions: 7,
    },
  },
  {
    id: 'cfg-sk-react',
    skillId: 'sk-react',
    skillName: 'React & Frontend Architecture',
    version: 'v1',
    status: 'ACTIVE',
    durationMinutes: 15,
    cooldownDays: 14,
    questionMix: {
      mcqCount: 5,
      shortAnswerCount: 2,
      totalQuestions: 7,
    },
  },
  {
    id: 'cfg-sk-py',
    skillId: 'sk-py',
    skillName: 'Python 3',
    version: 'v1',
    status: 'ACTIVE',
    durationMinutes: 12,
    cooldownDays: 14,
    questionMix: {
      mcqCount: 3,
      shortAnswerCount: 1,
      totalQuestions: 4,
    },
  },
  {
    id: 'cfg-sk-sql',
    skillId: 'sk-sql',
    skillName: 'SQL & Relational Databases',
    version: 'v1',
    status: 'ACTIVE',
    durationMinutes: 12,
    cooldownDays: 14,
    questionMix: {
      mcqCount: 3,
      shortAnswerCount: 1,
      totalQuestions: 4,
    },
  },
  {
    id: 'cfg-sk-git',
    skillId: 'sk-git',
    skillName: 'Git & Version Control',
    version: 'v1',
    status: 'ACTIVE',
    durationMinutes: 10,
    cooldownDays: 14,
    questionMix: {
      mcqCount: 3,
      shortAnswerCount: 1,
      totalQuestions: 4,
    },
  },
  {
    id: 'cfg-sk-html-css',
    skillId: 'sk-html-css',
    skillName: 'HTML5, Modern CSS & Semantics',
    version: 'v1',
    status: 'ACTIVE',
    durationMinutes: 10,
    cooldownDays: 14,
    questionMix: {
      mcqCount: 3,
      shortAnswerCount: 1,
      totalQuestions: 4,
    },
  },
];
