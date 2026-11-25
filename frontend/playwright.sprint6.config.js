import baseline from './playwright.config.js';
import process from 'node:process';
process.env.NBAI_E2E_EVIDENCE_DIR='../docs/commercial-experience-v2/sprint-6/assessment-regressions';
export default {...baseline,webServer:baseline.webServer.map(server=>({...server,timeout:240000})),testMatch:['connected-ai.spec.js','connected-ai-boundaries.spec.js','assessment-workspace.spec.js','preparation-boundaries.spec.js'],grep:/Sprint 6|assessment invalidates|newer assessment|Sprint 4 document response/,reporter:'list',use:{...baseline.use,video:'off'}};
