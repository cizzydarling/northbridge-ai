# Route mapping

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

No URL renames are required in the first sprint. Navigation sections are presentation, not five new pages. A later canonical migration must retain old URL aliases, hashes, queries, auth return targets and browser history. My Roadmap is a dashboard/preparation view of recorded tasks, not a new eligibility engine. Help & Feedback reuses BetaFeedback and existing help/guide; Settings reuses profile/account controls until distinct requirements exist.

## Every route declaration

| Current path | Current page / behavior | Proposed destination | Compatibility requirement |
| --- | --- | --- | --- |
| / | ./pages/LandingPage | Entry / onboarding | Retain gate order, return target and disclosure version |
| /auth | ./pages/AuthPage | Entry / onboarding | Retain gate order, return target and disclosure version |
| /pricing | ./pages/PricingPage | Account / Plan & Billing | Preserve public pricing, redirects and success reconciliation; Checkout off |
| /billing | ./pages/PricingPage | Account / Plan & Billing | Preserve public pricing, redirects and success reconciliation; Checkout off |
| /legal | ./pages/LegalPage | Account / legal links | Public stable URLs, versioned agreements unchanged |
| /terms | ./pages/LegalPage | Account / legal links | Public stable URLs, versioned agreements unchanged |
| /privacy | ./pages/LegalPage | Account / legal links | Public stable URLs, versioned agreements unchanged |
| /blog | ./pages/BlogPage | Public editorial / resource links | Preserve locale paths and slugs, canonical SEO |
| /blog/:slug | ./pages/BlogPostPage | Public editorial / resource links | Preserve locale paths and slugs, canonical SEO |
| /fr/blog | ./pages/BlogPage | Public editorial / resource links | Preserve locale paths and slugs, canonical SEO |
| /fr/blog/:slug | ./pages/BlogPostPage | Public editorial / resource links | Preserve locale paths and slugs, canonical SEO |
| /upgrade | <Route path="/upgrade" element={<Navigate to="/pricing?source=app&intent=upgrade" replace /> | Account / Plan & Billing | Preserve public pricing, redirects and success reconciliation; Checkout off |
| /billing/success | ./pages/BillingSuccessPage | Account / Plan & Billing | Preserve public pricing, redirects and success reconciliation; Checkout off |
| /onboarding | ./pages/OnboardingPage | Entry / onboarding | Retain gate order, return target and disclosure version |
| /dashboard | ./pages/SelfDashboardPage | Overview | Improve existing dashboard; no duplicate home |
| /household | ./pages/HouseholdPage | Workspace / Profile & Household / Cases | Retain distinct URLs and server active-case authority |
| /applications | ./pages/ApplicationCasesPage | Workspace / Profile & Household / Cases | Retain distinct URLs and server active-case authority |
| /profile | ./pages/ProfilePage | Workspace / Profile & Household / Cases | Retain distinct URLs and server active-case authority |
| /strategy | ./pages/PlanningStrategyPage | Discover & Assess / assessment and strategy tabs | Keep path and hashes; simulator remains unavailable until separately released |
| /strategy/simulator | ./pages/PlanningStrategyPage | Discover & Assess / assessment and strategy tabs | Keep path and hashes; simulator remains unavailable until separately released |
| /chat | ./pages/ChatPage | Intelligence & Resources / AI Assistant | Preserve context and action allowlist |
| /forms | ./pages/FormsPage | Workspace / My Preparation tabs | Retain paths, case context, revision and plan restrictions |
| /career-match | ./pages/CareerMatchPage | Workspace / Career tabs | Preserve province and saved-job paths and query state |
| /career-match/province | ./pages/ProvinceJobMatchPage | Workspace / Career tabs | Preserve province and saved-job paths and query state |
| /career-match/saved | ./pages/SavedJobsPage | Workspace / Career tabs | Preserve province and saved-job paths and query state |
| /citizenship | ./pages/CitizenshipPracticePage | Discover & Assess / Language & Education / Practice | Retain quiz/progress routes; practice is not official evidence |
| /citizenship/quiz | ./pages/CitizenshipQuizPage | Discover & Assess / Language & Education / Practice | Retain quiz/progress routes; practice is not official evidence |
| /citizenship/progress | ./pages/CitizenshipProgressPage | Discover & Assess / Language & Education / Practice | Retain quiz/progress routes; practice is not official evidence |
| /language-practice | ./pages/LanguagePracticePage | Discover & Assess / Language & Education / Practice | Retain quiz/progress routes; practice is not official evidence |
| /official-finders | ./pages/OfficialFindersPage | Intelligence & Resources / Resource Centre | Retain tests/schools tab queries and saved shortlist |
| /admin/promo-codes | ./pages/AdminPromoCodesPage | Administration / role-restricted | Preserve route and server role checks |
| /admin/rules-review | ./pages/RulesReviewPage | Administration / role-restricted | Preserve route and server role checks |
| /self/application | ./pages/SelfApplicationPage | Workspace / My Preparation tabs | Retain paths, case context, revision and plan restrictions |
| /documents | ./pages/SelfDocumentsPage | Workspace / My Preparation tabs | Retain paths, case context, revision and plan restrictions |
| /self/documents | <Route path="/self/documents" element={<Navigate to="/documents" replace /> | Workspace / My Preparation tabs | Retain paths, case context, revision and plan restrictions |
| /documents/generator | ./pages/DocumentGeneratorPage | Workspace / My Preparation tabs | Retain paths, case context, revision and plan restrictions |
| /documents/review | ./pages/DocumentReviewPage | Workspace / My Preparation tabs | Retain paths, case context, revision and plan restrictions |
| /legal/disclosure | ./pages/DisclosureAcceptancePage | Entry / onboarding | Retain gate order, return target and disclosure version |
| * | <Route path="*" element={<Navigate to="/" replace /> | Compatibility fallback | Retain safe redirect behavior |

## Every existing navigation destination (including aliases)

| Current target | Source line in Layout.jsx | Proposed location |
| --- | --- | --- |
| /dashboard | 517 | Overview |
| /strategy | 519 | Discover & Assess / assessment and strategy tabs |
| /strategy#assess-my-options | 520 | Discover & Assess / assessment and strategy tabs |
| /strategy#immigration-updates | 521 | Discover & Assess / assessment and strategy tabs |
| /strategy#processing-times | 522 | Discover & Assess / assessment and strategy tabs |
| /strategy#official-resources | 523 | Discover & Assess / assessment and strategy tabs |
| /career-match | 524 | Workspace / Career tabs |
| /profile?section=language#language-evidence | 527 | Workspace / Profile & Household / Cases |
| /official-finders?tab=tests | 528 | Intelligence & Resources / Resource Centre |
| /official-finders?tab=schools | 529 | Intelligence & Resources / Resource Centre |
| /language-practice | 530 | Discover & Assess / Language & Education / Practice |
| /citizenship | 531 | Discover & Assess / Language & Education / Practice |
| /profile | 534 | Workspace / Profile & Household / Cases |
| /household | 535 | Workspace / Profile & Household / Cases |
| /applications | 536 | Workspace / Profile & Household / Cases |
| /self/application | 537 | Workspace / My Preparation tabs |
| /documents | 538 | Workspace / My Preparation tabs |
| /forms | 539 | Workspace / My Preparation tabs |
| /strategy#saved-preparation | 540 | Discover & Assess / assessment and strategy tabs |
| /documents/generator | 541 | Workspace / My Preparation tabs |
| /documents/review | 542 | Workspace / My Preparation tabs |
| /admin/promo-codes | 543 | Administration / role-restricted |
| /chat | 546 | Intelligence & Resources / AI Assistant |

## Proposed navigation and EN/FR labels

| Group | French | Contents using existing pages |
| --- | --- | --- |
| Overview | Vue d’ensemble | Active case, recorded facts, one next action, roadmap panel |
| Discover & Assess | Explorer et évaluer | Explore Canada; Assess My Options / Évaluer mes options; Strategy / Stratégie; Language & Education / Langue et études |
| My Immigration Workspace | Mon espace immigration | Profile & Household / Profil et ménage; Cases / Demandes; My Preparation / Ma préparation; Career / Carrière |
| Intelligence & Resources | Informations et ressources | AI Assistant / Assistant IA; Updates / Actualités; Resource Centre / Centre de ressources |
| Account | Compte | Plan & Billing / Forfait et facturation; Settings / Paramètres; Help & Feedback / Aide et commentaires |

Processing times, official resources, saved preparation and language evidence remain reachable as named tabs/anchors. Citizenship and language practice remain explicit within Language & Education, not removed. Generator/review remain explicit Preparation tabs. Admin routes remain role-specific outside ordinary group counts.

Use a single route/navigation registry shared by desktop, mobile, breadcrumbs and command links. Use semantic links with aria-current and matching hash/query selection. Keep focus-on-anchor behavior and focus restoration. Test route matching so `/strategy` does not make every child/anchor appear simultaneously selected. Do not redirect all old links to an unselected workspace landing page.

## Implemented Sprint 1 mapping

The tables above remain the architecture baseline. See [the implemented mapping](sprint-1/NAVIGATION-MAPPING.md) for the actual shared registry, translated groups and deliberate reuse of existing destinations. App.jsx and all 39 route declarations remain unchanged. No URL migration was introduced.

## Sprint 2 refinement

See [Sprint 2 navigation](sprint-2/NAVIGATION-MAPPING.md) for the always-visible primary capabilities and secondary groups. Roadmap is an anchor in the existing dashboard; all historical URLs remain compatible. The architecture and Sprint 1 tables above are retained as baseline evidence.
