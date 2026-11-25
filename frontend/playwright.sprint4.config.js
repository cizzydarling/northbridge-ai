import {defineConfig} from '@playwright/test';
import baseline from './playwright.config.js';

// Loopback-only services and synthetic accounts inherit the existing network guard.
// A text reporter avoids serializing inherited process environment into evidence.
export default defineConfig({...baseline,
 testMatch:['assessment-workspace.spec.js','forms-preservation.spec.js','household-v1.spec.js','premium-workspace.spec.js','sprint2.spec.js','preparation-boundaries.spec.js','preparation-workspace.spec.js','preparation-source-status.spec.js'],
 grep:/Sprint 4|Household V1|Forms|My Preparation|language to case draft|Free cannot create case drafts|35 dashboard samples/,
 reporter:'list',use:{...baseline.use,video:'off'},
});
