import baseline from './playwright.config.js';
import process from 'node:process';
process.env.NBAI_E2E_EVIDENCE_DIR = '../docs/commercial-experience-v2/sprint-5/assessment-regressions';
export default {
  ...baseline,
  testMatch: ['discovery-learning.spec.js', 'discovery-boundaries.spec.js', 'assessment-workspace.spec.js', 'preparation-boundaries.spec.js'],
  grep: /Sprint 5|assessment invalidates|newer assessment|Sprint 4 document response/,
  reporter: 'list',
  use: { ...baseline.use, video: 'off' },
};
