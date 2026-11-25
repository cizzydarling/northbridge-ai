import baseline from './playwright.config.js';
import process from 'node:process';
process.env.NBAI_E2E_EVIDENCE_DIR='../docs/commercial-experience-v2/sprint-7/assessment-regressions';
process.env.NBAI_PREPARATION_EVIDENCE_DIR='../docs/commercial-experience-v2/sprint-7/preparation-regressions';
process.env.NBAI_AI_EVIDENCE_DIR='../docs/commercial-experience-v2/sprint-7';
export default {...baseline,timeout:120000,webServer:baseline.webServer.map(server=>({...server,timeout:240000})),testMatch:['commercial-standalone.spec.js','commercial-review.spec.js','preparation-workspace.spec.js','commercial-experience.spec.js','commercial-journeys.spec.js','connected-ai.spec.js','connected-ai-boundaries.spec.js','assessment-workspace.spec.js','preparation-boundaries.spec.js'],grep:/connected assessment (en|fr) 390|Sprint 4 keyboard navigation|Sprint 4 connected preparation|Sprint 7|Sprint 6|assessment invalidates|newer assessment|Sprint 4 document response/,reporter:[['list'],['json',{outputFile:'../../sprint7-browser-results.json'}]],use:{...baseline.use,video:'off'}};
