# Feature inventory

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

## Capability preservation register

| Capability | Existing scope | Implementation anchors | Preservation rule |
| --- | --- | --- | --- |
| Explore Canada | Strategy, official finders, processing, career | PlanningStrategyPage, OfficialFindersPage, CareerMatchPage | Informational references; unavailable is not empty |
| Assess My Options / CRS | CRS estimate, evidence gaps, saved inputs, scenarios | OfficialCrsHandoff, CrsReadiness, CommercialCrsWorkspace; current_crs | Deterministic version/effective date; simulator currently unreleased |
| Language & Education | Selected test evidence, test centres, schools/DLI, practice, citizenship | StructuredLanguageEvidence, ProfilePage, OfficialFindersPage, LanguagePracticePage, Citizenship* | Evidence validity separate from optional practice; Premium purchase unavailable |
| My Preparation | Profile, household, cases, forms, drafts, uploads, generation/review/export | HouseholdPage, ApplicationCasesPage, FormsPage, SelfDocumentsPage, SelfApplicationPage, DocumentGeneratorPage, DocumentReviewPage | Owned case revisions, storage ownership, plan gates, free own deletion |
| Immigration Updates | Draw references, processing and source status | ImmigrationUpdates, ProcessingTimesExplorer, official_resource_snapshots | Production source gates and provenance preserved |
| AI Assistant | EN/FR conversation, contextual handoffs, document assistance | ChatPage, AICopilotCard; ai_orchestrator/chat_contract | No AI-authoritative score or eligibility promise |
| Account and commercial | Auth/onboarding, disclosures, feedback, plans, receipts/portal | AuthPage, OnboardingPage, PricingPage, BillingSuccessPage, BetaFeedback | Checkout off; Pro day/30; Premium unsold; cancellation preserved |
| NOC / PNP / career | Occupation matching, informational program references, province jobs, saved jobs | NocMatchPresentation, ProgramReferences, CareerMatchPage, ProvinceJobMatchPage, SavedJobsPage | Preserve provider unavailable and evidence limits |
| Administration | Promo codes, rule-source review and approval | AdminPromoCodesPage, RulesReviewPage | Admin-only backend enforcement; no general user menu exposure |
| Agent/client retained | Client documents, matters, history, simulation pages and ORM tables | Client* pages, ClientsPage, AgentRoute, Matter/Client models | Out of scope; retain unmounted code and data, no silent deletion |

## Frontend modules and state inventory

Every discovered source module is listed below. Imports, state-hook counts, subscriptions and local-storage keys are recorded in inventory.json. A module existing on disk does not imply it is routed.

| Source file | Lines | useState | useEffect |
| --- | --- | --- | --- |
| frontend/src/App.css | 52 | 0 | 0 |
| frontend/src/App.jsx | 497 | 3 | 1 |
| frontend/src/api.js | 1208 | 0 | 0 |
| frontend/src/components/AICopilotCard.jsx | 308 | 5 | 0 |
| frontend/src/components/AgentRoute.jsx | 13 | 0 | 0 |
| frontend/src/components/ApplicationContextBanner.jsx | 12 | 2 | 1 |
| frontend/src/components/BetaFeedback.jsx | 130 | 8 | 2 |
| frontend/src/components/CaseDraftWorkspace.jsx | 101 | 7 | 1 |
| frontend/src/components/CommercialCrsWorkspace.jsx | 137 | 5 | 2 |
| frontend/src/components/CrsReadiness.jsx | 73 | 5 | 2 |
| frontend/src/components/CurrentPlanBadge.jsx | 89 | 0 | 1 |
| frontend/src/components/DevPlanSwitcher.jsx | 105 | 2 | 0 |
| frontend/src/components/DisclosureAcceptanceModal.jsx | 167 | 6 | 1 |
| frontend/src/components/EntitlementStatus.jsx | 12 | 0 | 0 |
| frontend/src/components/FamilyDocuments.jsx | 97 | 6 | 1 |
| frontend/src/components/FeatureGuidePopover.jsx | 176 | 3 | 2 |
| frontend/src/components/HomeRedirect.jsx | 93 | 0 | 0 |
| frontend/src/components/ImmigrationUpdates.jsx | 47 | 6 | 1 |
| frontend/src/components/LanguageBenchmarks.jsx | 59 | 0 | 0 |
| frontend/src/components/Layout.jsx | 990 | 7 | 8 |
| frontend/src/components/MarketingShell.jsx | 207 | 0 | 1 |
| frontend/src/components/Navbar.jsx | 131 | 2 | 2 |
| frontend/src/components/NocMatchPresentation.jsx | 42 | 0 | 0 |
| frontend/src/components/OfficialCrsHandoff.jsx | 13 | 0 | 0 |
| frontend/src/components/OfficialResourceCard.jsx | 19 | 0 | 0 |
| frontend/src/components/OnboardingModal.jsx | 880 | 9 | 3 |
| frontend/src/components/PremiumWorkspacePrimitives.jsx | 106 | 1 | 1 |
| frontend/src/components/PreparationJourney.jsx | 12 | 0 | 0 |
| frontend/src/components/PreparationNotice.jsx | 11 | 0 | 0 |
| frontend/src/components/ProcessingTimesExplorer.jsx | 34 | 6 | 1 |
| frontend/src/components/ProgramReferences.jsx | 23 | 5 | 1 |
| frontend/src/components/ProtectedRoute.jsx | 13 | 0 | 0 |
| frontend/src/components/RuleTrust.jsx | 13 | 0 | 0 |
| frontend/src/components/SOPGuideModal.jsx | 156 | 1 | 1 |
| frontend/src/components/SelfRoute.jsx | 13 | 0 | 0 |
| frontend/src/components/SimulationCard.jsx | 137 | 0 | 0 |
| frontend/src/components/SimulationPanel.jsx | 1190 | 8 | 1 |
| frontend/src/components/StatCard.jsx | 81 | 0 | 0 |
| frontend/src/components/StrategyProgressCard.jsx | 142 | 0 | 0 |
| frontend/src/components/StructuredLanguageEvidence.jsx | 109 | 9 | 2 |
| frontend/src/components/UpgradeModal.jsx | 200 | 0 | 1 |
| frontend/src/components/UpgradePrompt.jsx | 99 | 0 | 0 |
| frontend/src/components/ui/Button.jsx | 96 | 0 | 0 |
| frontend/src/components/ui/Card.jsx | 65 | 0 | 0 |
| frontend/src/components/ui/Feedback.jsx | 15 | 0 | 0 |
| frontend/src/components/ui/Input.jsx | 71 | 0 | 0 |
| frontend/src/components/ui/LockBadge.jsx | 47 | 0 | 0 |
| frontend/src/content/premiumWorkspaceCopy.js | 148 | 0 | 0 |
| frontend/src/data/blogArticles.js | 2120 | 0 | 0 |
| frontend/src/data/legalDisclosures.js | 56 | 0 | 0 |
| frontend/src/entitlementStore.js | 38 | 0 | 0 |
| frontend/src/feedbackContext.js | 6 | 0 | 0 |
| frontend/src/hooks/useBillingAccess.js | 6 | 0 | 0 |
| frontend/src/i18n.js | 65 | 0 | 0 |
| frontend/src/index.css | 137 | 0 | 0 |
| frontend/src/locales/en.json | 826 | 0 | 0 |
| frontend/src/locales/fr.json | 826 | 0 | 0 |
| frontend/src/main.jsx | 14 | 0 | 0 |
| frontend/src/pages/AdminPromoCodesPage.jsx | 524 | 7 | 1 |
| frontend/src/pages/ApplicationCasesPage.jsx | 59 | 7 | 1 |
| frontend/src/pages/AuthPage.jsx | 616 | 6 | 1 |
| frontend/src/pages/BillingSuccessPage.jsx | 237 | 3 | 1 |
| frontend/src/pages/BlogPage.jsx | 308 | 0 | 1 |
| frontend/src/pages/BlogPostPage.jsx | 302 | 0 | 1 |
| frontend/src/pages/CareerMatchPage.jsx | 742 | 5 | 3 |
| frontend/src/pages/ChatPage.jsx | 667 | 7 | 2 |
| frontend/src/pages/CitizenshipPracticePage.jsx | 272 | 4 | 1 |
| frontend/src/pages/CitizenshipProgressPage.jsx | 164 | 2 | 1 |
| frontend/src/pages/CitizenshipQuizPage.jsx | 276 | 6 | 1 |
| frontend/src/pages/ClientDocumentsPage.jsx | 791 | 14 | 1 |
| frontend/src/pages/ClientMatterDetailPage.jsx | 1938 | 16 | 1 |
| frontend/src/pages/ClientMattersPage.jsx | 590 | 10 | 1 |
| frontend/src/pages/ClientOverviewPage.jsx | 442 | 4 | 1 |
| frontend/src/pages/ClientProfilePage.jsx | 229 | 6 | 1 |
| frontend/src/pages/ClientSimulationHistoryPage.jsx | 179 | 4 | 1 |
| frontend/src/pages/ClientSimulationPage.jsx | 956 | 14 | 1 |
| frontend/src/pages/ClientStrategyPage.jsx | 683 | 6 | 1 |
| frontend/src/pages/ClientsPage.jsx | 302 | 7 | 1 |
| frontend/src/pages/Dashboard.jsx | 1092 | 8 | 4 |
| frontend/src/pages/DisclosureAcceptancePage.jsx | 426 | 7 | 1 |
| frontend/src/pages/DocumentGeneratorPage.jsx | 2446 | 22 | 3 |
| frontend/src/pages/DocumentReviewPage.jsx | 1250 | 9 | 2 |
| frontend/src/pages/FormsPage.jsx | 1731 | 19 | 4 |
| frontend/src/pages/HouseholdPage.jsx | 59 | 6 | 1 |
| frontend/src/pages/LandingPage.jsx | 411 | 0 | 0 |
| frontend/src/pages/LanguagePracticePage.jsx | 263 | 8 | 1 |
| frontend/src/pages/LegalPage.jsx | 87 | 1 | 1 |
| frontend/src/pages/OfficialFindersPage.jsx | 81 | 16 | 2 |
| frontend/src/pages/OnboardingPage.jsx | 1543 | 15 | 4 |
| frontend/src/pages/PlanningStrategyPage.jsx | 72 | 0 | 0 |
| frontend/src/pages/PricingPage.jsx | 1748 | 15 | 3 |
| frontend/src/pages/ProfilePage.jsx | 1343 | 9 | 2 |
| frontend/src/pages/ProvinceJobMatchPage.jsx | 102 | 0 | 0 |
| frontend/src/pages/RulesReviewPage.jsx | 53 | 4 | 1 |
| frontend/src/pages/SavedJobsPage.jsx | 135 | 2 | 1 |
| frontend/src/pages/SelfApplicationPage.jsx | 211 | 7 | 2 |
| frontend/src/pages/SelfDashboardPage.jsx | 79 | 2 | 1 |
| frontend/src/pages/SelfDocumentsPage.jsx | 2242 | 14 | 3 |
| frontend/src/pages/SimulationComparePage.jsx | 351 | 6 | 1 |
| frontend/src/pages/StrategyPage.jsx | 4144 | 13 | 7 |
| frontend/src/pages/StrategySimulatorPage.jsx | 561 | 4 | 1 |
| frontend/src/styles/premium-workspace.css | 59 | 0 | 0 |
| frontend/src/utils/activeCase.js | 10 | 0 | 0 |
| frontend/src/utils/chatActions.js | 15 | 0 | 0 |
| frontend/src/utils/countries.js | 22 | 0 | 0 |
| frontend/src/utils/documentErrors.js | 10 | 0 | 0 |
| frontend/src/utils/documentPdf.js | 534 | 0 | 0 |
| frontend/src/utils/eligibilityEngine.js | 371 | 0 | 0 |
| frontend/src/utils/featureAccess.js | 88 | 0 | 0 |
| frontend/src/utils/formsAssistant.js | 390 | 0 | 0 |
| frontend/src/utils/frenchLocalization.js | 168 | 0 | 0 |
| frontend/src/utils/frenchText.js | 66 | 0 | 0 |
| frontend/src/utils/languageBenchmarks.js | 26 | 0 | 0 |
| frontend/src/utils/preparationNextAction.js | 107 | 0 | 0 |
| frontend/src/utils/seo.js | 77 | 0 | 0 |

## Database model inventory

| Table / class | File | Declared FK targets | ORM relationships |
| --- | --- | --- | --- |
| application_cases / ApplicationCase | backend/app/models/application_case_model.py | See ownership columns / services | No relationship() declaration |
| application_case_members / ApplicationCaseMember | backend/app/models/application_case_model.py | See ownership columns / services | No relationship() declaration |
| beta_feedback / BetaFeedback | backend/app/models/beta_feedback_model.py | ForeignKey('users.id', ondelete='SET NULL') | No relationship() declaration |
| billing_review_events / BillingReviewEvent | backend/app/models/billing_review_model.py | ForeignKey('billing_transactions.id') | No relationship() declaration |
| billing_transactions / BillingTransaction | backend/app/models/billing_transaction_model.py | ForeignKey('users.id') | relationship('User', back_populates='billing_transactions') |
| saved_career_jobs / SavedCareerJob | backend/app/models/career_match_models.py | ForeignKey('users.id') | No relationship() declaration |
| citizenship_questions / CitizenshipQuestion | backend/app/models/citizenship_models.py | See ownership columns / services | No relationship() declaration |
| citizenship_quiz_attempts / CitizenshipQuizAttempt | backend/app/models/citizenship_models.py | ForeignKey('users.id') | relationship('CitizenshipAnswer', back_populates='attempt', cascade='all, delete-orphan') |
| citizenship_answers / CitizenshipAnswer | backend/app/models/citizenship_models.py | ForeignKey('citizenship_quiz_attempts.id'); ForeignKey('citizenship_questions.id') | relationship('CitizenshipQuizAttempt', back_populates='answers'); relationship('CitizenshipQuestion') |
| language_practice_sessions / LanguagePracticeSession | backend/app/models/citizenship_models.py | ForeignKey('users.id') | No relationship() declaration |
| client_documents / ClientDocument | backend/app/models/client_document_model.py | ForeignKey('clients.id'); ForeignKey('users.id'); ForeignKey('matters.id') | relationship('Client', back_populates='documents'); relationship('Matter', back_populates='documents') |
| clients / Client | backend/app/models/client_model.py | ForeignKey('users.id') | relationship('ClientDocument', back_populates='client', cascade='all, delete-orphan'); relationship('SavedSimulationScenario', back_populates='client', cascade='all, delete-orphan'); relationship('Matter', back_populates='client', cascade='all, delete-orphan'); relationship('DisclosureAcceptance', cascade='all, delete-orphan') |
| disclosure_acceptances / DisclosureAcceptance | backend/app/models/disclosure_acceptance_model.py | ForeignKey('users.id'); ForeignKey('clients.id'); ForeignKey('matters.id') | No relationship() declaration |
| generated_documents / GeneratedDocument | backend/app/models/generated_document_model.py | ForeignKey('users.id'); ForeignKey('application_cases.id') | No relationship() declaration |
| household_members / HouseholdMember | backend/app/models/household_member_model.py | ForeignKey('households.id') | No relationship() declaration |
| households / Household | backend/app/models/household_model.py | ForeignKey('users.id') | No relationship() declaration |
| language_assessments / LanguageAssessment | backend/app/models/language_assessment_model.py | ForeignKey('users.id') | No relationship() declaration |
| language_selections / LanguageSelection | backend/app/models/language_assessment_model.py | ForeignKey('users.id') | No relationship() declaration |
| matters / Matter | backend/app/models/matter_model.py | ForeignKey('clients.id'); ForeignKey('users.id') | relationship('Client', back_populates='matters'); relationship('DisclosureAcceptance', cascade='all, delete-orphan'); relationship('ClientDocument', cascade='all, delete-orphan') |
| official_resource_snapshots / OfficialResourceSnapshot | backend/app/models/official_resource_snapshot_model.py | See ownership columns / services | No relationship() declaration |
| official_resource_heads / OfficialResourceHead | backend/app/models/official_resource_snapshot_model.py | See ownership columns / services | No relationship() declaration |
| profiles / Profile | backend/app/models/profile_model.py | ForeignKey('users.id') | relationship('User', back_populates='profile') |
| promo_codes / PromoCode | backend/app/models/promo_code_model.py | See ownership columns / services | relationship('PromoCodeRedemption', back_populates='promo_code', cascade='all, delete-orphan') |
| promo_code_redemptions / PromoCodeRedemption | backend/app/models/promo_code_model.py | ForeignKey('promo_codes.id'); ForeignKey('users.id') | relationship('PromoCode', back_populates='redemptions'); relationship('User', back_populates='promo_code_redemptions') |
| recommendations / Recommendation | backend/app/models/recommendation.py | ForeignKey('users.id'); ForeignKey('profiles.id') | relationship('User'); relationship('Profile') |
| resource_shortlists / ResourceShortlist | backend/app/models/resource_shortlist_model.py | See ownership columns / services | No relationship() declaration |
| rule_source_checks / RuleSourceCheck | backend/app/models/rule_monitor_model.py | See ownership columns / services | No relationship() declaration |
| rule_source_snapshots / RuleSourceSnapshot | backend/app/models/rule_monitor_model.py | See ownership columns / services | No relationship() declaration |
| rule_source_changes / RuleSourceChange | backend/app/models/rule_monitor_model.py | See ownership columns / services | No relationship() declaration |
| rule_review_decisions / RuleReviewDecision | backend/app/models/rule_monitor_model.py | ForeignKey('rule_source_changes.id'); ForeignKey('users.id') | No relationship() declaration |
| self_applications / SelfApplication | backend/app/models/self_application_model.py | ForeignKey('users.id') | No relationship() declaration |
| self_documents / SelfDocument | backend/app/models/self_document_model.py | ForeignKey('users.id') | No relationship() declaration |
| saved_simulation_scenarios / SavedSimulationScenario | backend/app/models/simulation_model.py | ForeignKey('clients.id') | relationship('Client', back_populates='simulation_scenarios') |
| users / User | backend/app/models/user_models.py | See ownership columns / services | relationship('Profile', back_populates='user', uselist=False); relationship('BillingTransaction', back_populates='user', cascade='all, delete-orphan'); relationship('PromoCodeRedemption', back_populates='user', cascade='all, delete-orphan') |

## Router modules

Mounting is determined by backend/main.py, not merely a prefix. See inventory.json mounted_routers_source and mounted-openapi.json for the active contract.

| Module | Declared prefix |
| --- | --- |
| backend/app/routes/__init__.py |  |
| backend/app/routes/ai_routes.py | /ai |
| backend/app/routes/app_routes.py | /app |
| backend/app/routes/application_case_routes.py | /application-cases |
| backend/app/routes/auth_routes.py | /auth |
| backend/app/routes/billing_routes.py | /billing |
| backend/app/routes/career_match_routes.py | /career-match |
| backend/app/routes/citizenship_routes.py | /citizenship |
| backend/app/routes/client_document_routes.py | /client-documents |
| backend/app/routes/client_profile_routes.py | /clients |
| backend/app/routes/client_routes.py | /clients |
| backend/app/routes/client_simulation_routes.py |  |
| backend/app/routes/client_strategy_routes.py | /client-strategy |
| backend/app/routes/commercial_workspace_routes.py | /preparation/cases |
| backend/app/routes/crs_assessment_routes.py | /assessments/crs |
| backend/app/routes/crs_routes.py |  |
| backend/app/routes/disclosure_routes.py | /disclosures |
| backend/app/routes/document_review_routes.py | /documents |
| backend/app/routes/express_entry_routes.py |  |
| backend/app/routes/feedback_routes.py |  |
| backend/app/routes/forms_routes.py | /forms |
| backend/app/routes/generated_document_routes.py | /documents |
| backend/app/routes/household_routes.py | /households |
| backend/app/routes/immigration_intelligence_routes.py | /immigration-intelligence |
| backend/app/routes/journey_routes.py | /journey |
| backend/app/routes/language_assessment_routes.py | /language-assessments |
| backend/app/routes/matter_routes.py | /clients |
| backend/app/routes/noc_routes.py | /noc |
| backend/app/routes/pnp_routes.py |  |
| backend/app/routes/preparation_routes.py | /preparation |
| backend/app/routes/product_analytics_routes.py | /product |
| backend/app/routes/profile_routes.py | /profiles |
| backend/app/routes/program_registry_routes.py | /program-registry |
| backend/app/routes/program_routes.py |  |
| backend/app/routes/recommendation_routes.py |  |
| backend/app/routes/rule_review_routes.py | /admin/rules-review |
| backend/app/routes/self_document_routes.py | /self-documents |
| backend/app/routes/self_routes.py | /self |
| backend/app/routes/simulation_routes.py |  |
| backend/app/routes/strategy_routes.py | /self |

## Domain services and rules

| Module | Top-level definitions |
| --- | --- |
| backend/app/rules/__init__.py |  |
| backend/app/rules/crs_versions.py | candidate_for, noc_level, _provisional_lmi, policy_metadata |
| backend/app/rules/deterministic_validation.py | validation_report |
| backend/app/rules/monitor_cli.py | safe_local_database, main |
| backend/app/rules/official_sources.py | OfficialSource |
| backend/app/rules/program_registry.py | criteria_records, jurisdiction, Program, reference_context, active_streams, catalog |
| backend/app/rules/registry.py | ValidationStatus, RuleUnavailable, Rule, ReleaseApproval, RuleRegistry |
| backend/app/rules/source_monitor.py | RetrievalFailure, PageText, normalize, effective_date_candidate, _public_host, retrieve, _utc, run_due, source_status |
| backend/app/rules/source_review.py | official_url, SourceProposal, detect_change, record_human_review, activation_eligible |
| backend/app/services/__init__.py |  |
| backend/app/services/ai_advisor.py | _normalize_language, _get_openai_client, get_openai_client, _t, _safe_join, _safe_get, _extract_profile_context, _ensure_list, _extract_strategy_context, _extract_chat_history, _extract_application_context, _extract_decision_context, _extract_feature_context, _build_chat_system_prompt, _build_strategy_system_prompt, _build_user_context_block, _build_strategy_prompt, _default_actions, _detect_document_type_from_text, _build_document_route, _infer_route_from_action_label, _normalize_action, _normalize_chat_response, _normalize_strategy_response, _build_contextual_fallback_chat_response, _fallback_strategy_response, _unfiltered_generate_ai_chat_reply, generate_ai_strategy, generate_ai_chat_reply |
| backend/app/services/ai_context_builder.py | build_user_context |
| backend/app/services/ai_orchestrator.py | _normalize_language, _t, _safe_model_dump, _serialize_chat_history, _resolve_ai_plan, _build_profile_snapshot, _build_application_snapshot, build_user_context, _extract_actions, _extract_insights, _extract_risks, _extract_optimizations, _build_free_upgrade_payload, _inject_monetization_actions, format_ai_response, get_latest_self_application, get_self_profile, build_self_user_ai_context, build_self_user_summary_cards, _coerce_ai_result, _build_contextual_fallback_reply, _build_contextual_fallback_actions, _build_contextual_fallback_insights, ask_self_user_copilot, build_dashboard_copilot_prompt, build_strategy_copilot_prompt, build_documents_copilot_prompt, build_self_user_access_payload, _build_feature_context |
| backend/app/services/ai_response_formatter.py | format_ai_response, extract_actions, extract_insights, extract_risks, extract_optimizations |
| backend/app/services/analyzer_service.py | analyze_profile |
| backend/app/services/billing_reconciliation.py | record_financial_review, record_refund_review, reconciliation_summary, provider_comparison |
| backend/app/services/billing_reconciliation_cli.py | validate_environment, StripeReader, main |
| backend/app/services/billing_revenue_monitoring.py | warning_thresholds, quarter_index, revenue_summary |
| backend/app/services/career_match_service.py | NormalizedCareerInput, normalize_language, _clean, _normalize_province, _profile_defaults, normalize_input, _occupation_categories, _job_bank_url, _occupation_url, _xml_text, _local_name, _find_first_text, _detect_province_code, _extract_noc, _job_posting_items, _parse_job_bank_xml, _load_job_bank_postings, _occupation_terms, _matching_live_jobs, _score_province, _demand_level, _next_action, _localize_demand, build_career_match |
| backend/app/services/chat_contract.py | ProviderReply, actions, official_topics, folded, boundary_intent, topic_limitations, boundary_response, fallback, system_prompt, unsafe_prose, provider_context, recorded_experience_note, serialize_context_date, generate |
| backend/app/services/checklist_engine.py | normalize_language, t, build_study_permit_checklist, build_work_permit_checklist, build_spousal_sponsorship_checklist, build_checklist |
| backend/app/services/citizenship_service.py | normalize_language, normalize_french_text, ensure_seed_questions, shuffled_option_order, normalize_option_order, serialize_question, question_explanation, compute_progress |
| backend/app/services/client_simulation_report_service.py | _list_items, _scenario_cards, build_client_simulation_report_html |
| backend/app/services/computation_context.py | ComputationContext, computation_scope, scoped_computation, reuse |
| backend/app/services/content_scope.py | crs_disclosure, notice, planning_result, safe_strategy_context, context_text, application_context_text, safe_application, guard_generated_text |
| backend/app/services/crs_assessment_service.py | authoritative_ranking_facts, review_crs_inputs |
| backend/app/services/crs_calculator.py | _safe_int, get_effective_language_score, calculate_crs_breakdown, calculate_crs, build_recommendation_result |
| backend/app/services/crs_service.py | calculate_age_points, calculate_education_points, calculate_language_points, calculate_experience_points, calculate_crs |
| backend/app/services/current_crs.py | calculate_current_crs |
| backend/app/services/decision_engine.py | normalize_language, t, _dedupe_keep_order, _coerce_readiness_bucket, _build_priority_label, _build_priority_reason, _build_primary_recommendation, _build_unverified_decision_context, build_user_decision_context |
| backend/app/services/document_generator_service.py | normalize_language, t, safe_get, document_title, document_filename, build_profile_context, build_application_context, build_decision_context, fallback_document, _unfiltered_generate_document_draft, generate_document_draft |
| backend/app/services/document_review_service.py | normalize_language, t, safe_get, document_type_label, build_profile_context, build_strategy_context, fallback_review, _trim_list, _unfiltered_review_document_with_ai, review_document_with_ai |
| backend/app/services/document_storage.py | get_storage_backend, _s3_settings, _s3_client, _s3_locator, _parse_s3_locator, store_document, read_document, delete_document, _resolve_local_or_legacy_path, document_download_response, document_storage_healthcheck |
| backend/app/services/docx_export_service.py | build_generated_document_docx |
| backend/app/services/draw_analysis.py | analyze_draws |
| backend/app/services/eligibility_engine.py | normalize_language, t, _build_default_result, evaluate_study_permit_eligibility, evaluate_work_permit_eligibility, evaluate_spousal_sponsorship_eligibility, _evaluate_unverified_matter_eligibility, evaluate_matter_eligibility |
| backend/app/services/email_service.py | EmailSendResult, email_configured, get_email_settings_summary, _env_bool, _format_sender, _sender_email, _sender_domain, _message_headers, _frontend_url, _brand_logo_url, _brand_icon_html, _branded_html, _support_line, send_email, _send_email_with_resend, build_payment_confirmation_email, build_subscription_cancellation_email, build_billing_issue_email, build_onboarding_email, build_email_confirmation_email, build_password_reset_email, _localized_billing, build_refund_status_email |
| backend/app/services/express_entry_draw_predictor_service.py | predict_express_entry_draw |
| backend/app/services/express_entry_service.py | evaluate_express_entry |
| backend/app/services/feedback_service.py | create_feedback |
| backend/app/services/forms_assistant.py | normalize_language, t, yes_no, build_study_permit_forms_assistant, build_work_permit_forms_assistant, build_spousal_sponsorship_forms_assistant, build_forms_assistant |
| backend/app/services/forms_catalog_service.py | normalize_application_type, get_supported_application_types, get_application_type_label, get_forms_for_application_type |
| backend/app/services/forms_mapping_service.py | _safe_str, _safe_int, _bool_label, _get_first_non_empty, _get_nested, normalize_profile_data, normalize_application_data, build_applicant_context, map_fields_for_application_type |
| backend/app/services/forms_package_service.py | _required_missing_fields_for_form, _missing_fields, _completion_score, _should_include_conditional_form, build_forms_package |
| backend/app/services/household_service.py | lock_owner, initialize_household, owned_case, set_active_case, resolve_application_context, get_household_members, context_snapshot, replace_participation, invalidate_family_results, refresh_case_sizes, contextual_intake |
| backend/app/services/immigration_intelligence_service.py | _normalize_language, _t, _now_iso, _cache_get, _cache_set, _safe_get, _fetch_text, _fetch_json, _retrieve_json, _clean_html, _extract_digits, _extract_href, _absolute_canada_url, _normalize_province, _profile_occupation, _profile_noc, _profile_country, _build_official_status, _parse_draws_from_json, _parse_draws_from_text, get_latest_ircc_draws, _category_definitions, _build_category_profile_fit, _get_processing_data, _normalize_lookup, _resolve_country_code, _processing_applications, get_processing_time_catalog, get_processing_time_snapshot, _job_bank_link, build_job_opportunity_matches, build_profile_processing_targets, _build_unverified_immigration_intelligence, build_locked_immigration_intelligence_preview, build_immigration_intelligence, normalize_official_processing, official_processing_reference, normalize_official_draws, official_draw_reference |
| backend/app/services/journey_service.py | _normalize_language, _safe_stage, _safe_action, get_user_journey |
| backend/app/services/language_assessment_service.py | today, expires_on, convert, assessment_payload |
| backend/app/services/language_evidence.py | valid_benchmark, reported_language_level |
| backend/app/services/live_billing_setup.py | configuration, validate_approval, matches, one_or_none, pages, encrypt_for_windows_user, outside_repository, execute, main |
| backend/app/services/noc_service.py | NocMatch, _normalize_text, _normalize_phrase, _normalize_token, _tokenize, _token_set, _deduplicate_preserve_order, _extract_numeric_noc, _split_bilingual_title, _normalize_language, _localized_noc_title, _strip_seniority_tokens, _title_similarity, _contains_phrase, _expand_occupation_variants, load_noc_dataset, load_french_noc_index, _build_search_blob, _build_french_search_blob, _starts_with_same_core, _is_weakly_related, _prepare_duties, _compact_duty_tokens, _duty_alignment_score, _prepare_record, prepare_noc_data, _prepare_query, _score_record, _build_noc_summary, _raw_noc_scores, suggest_noc_matches, lookup_noc_by_code |
| backend/app/services/observability.py | configure_error_monitoring, resolve_request_id, route_label, observe_request |
| backend/app/services/occupation_utils.py | normalize_text, classify_occupation_group |
| backend/app/services/official_crs.py | Skills, WorkPeriod, RankingFacts, normalize_work_periods, qualified_facts, missing_evidence, _values, evaluate_candidate |
| backend/app/services/official_resource_snapshot_cli.py | environment, _fetch, collect, load_bundle, write_bundle, import_database, main |
| backend/app/services/official_resource_snapshots.py | SnapshotRejected, PromotionConflict, utcnow, stamp, date_value, canonical, checksum, _pairs, loads, component_keys, _publisher_date, _validate_processing_feeds, _parse, build_bundle, validate_bundle, promote, read_snapshot |
| backend/app/services/official_resources.py | now, _read_source, plain, Rows, record, parse_dli, parse_centres, _refresh, _finished, _snapshot_reader, resource_data, search, find_record |
| backend/app/services/pathway_matcher.py | _check_pathway, match_pathways |
| backend/app/services/pathway_ranker.py | rank_pathway |
| backend/app/services/pdf_service.py | _clean_text, _compact_text, _safe_number, _as_dict, _profile_get, _display_text, _display_list, _build_styles, _p, _draw_page_chrome, _make_doc, _add_rule, _add_section, _metric_card, _add_metric_grid, _add_table, _build_cover, generate_pdf_from_text, generate_pdf_from_sections, _probability_display, _timeline_display, _profile_name, _format_noc_line, generate_strategy_pdf |
| backend/app/services/pnp_service.py | _safe_get, _normalize_text, _extract_teer, _is_tech_noc, _is_healthcare_noc, _is_trade_noc, _score_match, _chance_label, _match_unverified_pnp_programs, match_pnp_programs |
| backend/app/services/pro_billing_contract.py | pilot_id, checkout_identity_allowed, terms, require_pilot, validate_price, reserve_consent, consent_details, reference, idempotency_key |
| backend/app/services/probability_engine_service.py | _clamp, _safe_get, _safe_int, _safe_bool, _confidence_label, estimate_immigration_probabilities |
| backend/app/services/probability_service.py | calculate_success_probability |
| backend/app/services/product_analytics.py | Activity, emit, cohort_summary, usage_scope, record_provider_usage |
| backend/app/services/profile_service.py | create_profile |
| backend/app/services/program_service.py | load_programs, evaluate_programs |
| backend/app/services/promo_code_service.py | normalize_promo_code, _aware, _validate_promo_code, redeem_promo_code |
| backend/app/services/province_targeting_service.py | _safe_get, _normalize_text, _extract_digits, _extract_teer, _is_tech_noc, _is_healthcare_noc, _is_trade_noc, _score_match, _chance_label, _resolve_noc, _match_unverified_pnp_programs, match_pnp_programs |
| backend/app/services/readiness_observability.py | ProbeTiming, log_readiness_failure, log_storage_transition |
| backend/app/services/recommendation_engine.py | recommend_programs |
| backend/app/services/recommendation_service.py | generate_advice |
| backend/app/services/report_builder_service.py | _normalize_language, _t, _safe_text, _safe_list, _list_items, _render_key_value_grid, _render_profile_summary, _render_noc_section, _render_province_recommendations, _render_roadmap, _render_improvement_scenarios, _render_risk_analysis, _render_french_advantage, _render_best_pathway, _render_top_snapshot, _render_generic_json_block, build_strategy_report_html |
| backend/app/services/security_controls.py | _environment, _redis_url, _get_redis_client, privacy_safe_identifier, request_ip, _rate_limit_key, _enforce_local, _enforce_redis, enforce_rate_limit, log_security_event, reset_local_rate_limits, rate_limiter_healthcheck |
| backend/app/services/simulation_comparison_report_service.py | _safe, _yes_no, _format_change_label, _build_recommendation_text, build_simulation_comparison_report_pdf |
| backend/app/services/simulation_report_service.py | _yes_no, _safe, build_simulation_report_pdf |
| backend/app/services/simulator_service.py | simulate_crs_improvements, estimate_crs, get_eligible_pathways |
| backend/app/services/strategy_engine.py | generate_strategy |
| backend/app/services/strategy_service.py | calculate_crs_from_profile, _safe_get, _normalize_language, _t, build_household_strategy_context, _safe_int, _safe_float, _safe_bool, _get_language_score, _get_english_language_score, _get_french_language_score, _get_experience_years, _get_age, _get_education, _get_bool, _get_preferred_province, _get_noc_code, _get_occupation, _get_job_description, _get_job_duties, _extract_teer_from_noc, _is_high_demand_noc, deduplicate_programs, _resolve_noc_profile, prioritize_french_programs, prioritize_next_steps, detect_french_advantage, detect_noc_advantage, _translate_province_matches, rank_provinces_for_profile, _rank_provinces_for_profile, recommend_programs, generate_strategy_roadmap, _translate_list_items, _build_crs_band, _build_strategy_headline, score_pathways, _build_best_pathway_from_scores, _build_risk_analysis, _build_profile_snapshot, _compute_profile_snapshot, _build_timeline_summary, _build_unverified_strategy, build_strategy |
| backend/app/services/timeline_estimator_service.py | estimate_pr_timeline |

## Contracts, translations and tests

The checked-in inventory.json includes all AST endpoint signatures, dependencies, schema classes, api.js exports and source hashes. mounted-openapi.json captures actual local HTTP request/response schemas. EN/FR locale JSON has 672 leaf keys each with no missing-key differences. Inline ternaries, premiumWorkspaceCopy and legalDisclosures remain additional terminology sources; key parity is not a rendered translation audit.

| Backend test source | Static test functions |
| --- | --- |
| backend/tests/__init__.py | 0 |
| backend/tests/performance_cases.py | 0 |
| backend/tests/test_beta_feedback.py | 8 |
| backend/tests/test_billing_entitlements.py | 37 |
| backend/tests/test_chat_contract.py | 13 |
| backend/tests/test_chat_targeted.py | 8 |
| backend/tests/test_ci_warning_policy.py | 2 |
| backend/tests/test_commercial_billing_release.py | 22 |
| backend/tests/test_computation_context.py | 3 |
| backend/tests/test_content_containment.py | 14 |
| backend/tests/test_crs_job_offer.py | 3 |
| backend/tests/test_current_crs.py | 10 |
| backend/tests/test_documents_sprint1.py | 3 |
| backend/tests/test_final_hardening.py | 5 |
| backend/tests/test_household_v1.py | 6 |
| backend/tests/test_individual_launch_postgres.py | 10 |
| backend/tests/test_language_phase1.py | 15 |
| backend/tests/test_launch_security.py | 1 |
| backend/tests/test_login_rate_limits.py | 3 |
| backend/tests/test_official_resource_recovery.py | 3 |
| backend/tests/test_official_resource_snapshots.py | 38 |
| backend/tests/test_official_resource_snapshots_postgres.py | 11 |
| backend/tests/test_official_resources.py | 30 |
| backend/tests/test_p1_uat_hotfix.py | 6 |
| backend/tests/test_password_reset_sessions.py | 4 |
| backend/tests/test_performance_parity.py | 2 |
| backend/tests/test_pro_billing_contract.py | 26 |
| backend/tests/test_profile_launch_flow.py | 2 |
| backend/tests/test_program_intelligence.py | 6 |
| backend/tests/test_public_checkout_scope.py | 7 |
| backend/tests/test_readiness_observability.py | 13 |
| backend/tests/test_recovery_privacy.py | 3 |
| backend/tests/test_recovery_rate_limits.py | 5 |
| backend/tests/test_resource_shortlist_postgres.py | 2 |
| backend/tests/test_rules_registry.py | 7 |
| backend/tests/test_s3_readiness_storage.py | 6 |
| backend/tests/test_simulation_authorization.py | 7 |
| backend/tests/test_soft_launch_isolation.py | 4 |
| backend/tests/test_sprint2_billing_reconciliation.py | 8 |
| backend/tests/test_sprint2_jurisdiction_crs.py | 12 |
| backend/tests/test_sprint2_language_preparation.py | 8 |
| backend/tests/test_sprint2_postgres.py | 2 |
| backend/tests/test_sprint2_rule_monitor.py | 7 |
| backend/tests/test_sprint3_commercial.py | 57 |
| backend/tests/test_sprint3_postgres.py | 5 |
| backend/tests/test_strategy_performance.py | 13 |
| backend/tests/test_strategy_request_security.py | 1 |

Frontend e2e files and all other tracked source/test paths are in inventory.json.files. Static counts are not new test pass counts. Discovery only ran the four capture sessions. Preserve existing historical production acceptance separately.
