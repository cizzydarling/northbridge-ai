# Server-authoritative feature and plan matrix

Prepared from the current local source, not marketing promises. Pro means an active or canceling paid period whose end is in the future; existing Premium includes Pro. Expired periods lose paid rights. Ownership and self-user/agent separation apply to every row. Checkout is disabled and Premium has no new-purchase path. The proposed Pro offer remains CAD 39 every 30 days with automatic renewal under the existing versioned agreement. This sprint changes no price, consent, refund policy or entitlement.

## Actual route behavior overrides compatibility flags

| Capability | Free | Pro | Existing Premium | Limits, persistence, export and dependencies |
|---|---|---|---|---|
| Profile, household, cases, onboarding | Yes | Yes | Yes | Owned data only; all five existing case types; four real identity fields for entry, original full-profile/evidence requirements unchanged. No exports implied. |
| Explore and all 13 destination links | Yes | Yes | Yes | Original research prompts and official external references; no suitability ranking, source import or saved immigration recommendation. |
| Deterministic CRS/evidence, NOC and program references | Yes, evidence-dependent | Same | Same | Withhold incomplete/ambiguous evidence; numeric rules and independent-review warnings unchanged; AI never supplies totals. Unsupported strategy PDF remains HTTP 410. |
| Hypothetical simulations | Locked | Yes | Yes | Paid current period; preserve actual/hypothetical separation. No prediction of invitation or approval. |
| Forms answers and package preview | Yes | Yes | Yes | Case-type matching and explicit saved answers; all six form-package types retained (two PR variants). Preview not an official form. |
| Forms package download | No | Yes | Yes | Confirmed email plus current paid rights; original download formats/validation remain. |
| Document checklist/files | Owned records/files | Same | Same | Upload/replace/download/remove-file remain distinct from record deletion; storage readiness/ownership still required; no customer data used. |
| Standalone generated drafts | Preview/create/read/delete owned data | Full edit/duplicate | Same | Creation of owned saved drafts is not Pro-only; updates/duplication are. Case-associated updates require revision API. Actual provider dependency and preview truncation remain. |
| Case drafts from saved Forms | Read/delete existing | Create/edit/review/duplicate | Same | Saved Forms revision required; title 160/content 50,000 chars; no automatic generation on load; explicit review acknowledgement for exports. |
| Draft DOCX | No | Yes | Yes | Confirmed email on AI generation DOCX route; case export paid and revision-aware. No promise of official completeness. |
| Draft PDF | No | No | Existing entitlement | Existing client export gate retained; separate from paid server DOCX authorization. No Premium purchase CTA. |
| Automated document review | Truncated preview | Full preparation observations | Same | Service availability required. Free response truncates concerns/missing support/actions to two; UI free-usage counters are not server quotas. Deterministic saved-case review does not invoke AI. |
| Shared AI Assistant | Basic | Advanced contract | Priority compatibility flag | Explicit send, minimized owned context, no automatic chat history/documents/names/CRS sharing. Provider and rate controls apply; no guarantee of live service or unlimited usage. |
| Career research engine | First two matches | Full research and save/list/delete | Same plus advanced feed gate | Official search links distinguished from postings; numeric match, wages, demand, immigration recommendations remain suppressed. Job Bank XML excluded without Premium; actual configured source may be unavailable. |
| Language evidence / education | Yes | Yes | Yes | Supported IELTS General/CELPIP General/PTE Core/TEF Canada/TCF Canada only; user-reported, independent table review pending; no mapping changes. |
| DLI/test-centre/processing official reference scope | Yes if source available | Same | Same | Route explicitly permits self-users independently of legacy Premium finder/tracker flags; 60 resource requests/minute, pagination max 50. Unapproved draws remain disabled outside authorized local test scope. No permission to redistribute inferred. |
| Saved case resource shortlist | Read owned | Save/delete | Same | Existing Pro gate; 30 saves/minute and 100 records per case; absent source metadata cannot be represented as verified. |
| Citizenship guide/practice quiz | Yes | Yes | Yes | Practice up to 10 questions; not official exam or eligibility assessment. Progress persistence requires Pro. |
| Citizenship full mock / progress | No mock or saved progress | Saved progress, no mock | Mock and progress | Mock 20 questions; existing server guard retained. |
| EN/FR language practice/sessions | Locked | Locked | Yes | Existing Premium server guard; latest 25 saved sessions, actual provider availability; practice is not qualifying evidence. |
| Billing management, cancellation, receipts | Existing customer where applicable | Same | Same | Existing Stripe customer/period requirements; disabled new Checkout does not remove cancellation or paid-period rights. No live calls in this sprint. |

Source anchors: `app/core/access_control.py`; `routes/{app,profile,household,application_case,crs_assessment,strategy,forms,ai,generated_document,document_review,preparation,career_match,citizenship,immigration_intelligence,self_document}_routes.py`; `services/{chat_contract,content_scope,career_match_service}.py`. Provider success browser fixtures are synthetic, never genuine-provider acceptance. No monthly allowance was inferred where no server quota exists. UI-only preview counters and query pagination are not paid billing limits.

## Complete compatibility flag evaluation

This is machine-evaluated from the actual helper, with synthetic users. **Read the route exceptions above before treating any flag as commercial availability.** Agent/client flags are recorded only for preservation; their workspaces were not redesigned.

| Flag | Free | Pro | Existing Premium |
|---|---|---|---|
| basic_strategy | Yes | Yes | Yes |
| full_strategy | No | Yes | Yes |
| forms_preview | Yes | Yes | Yes |
| forms_download | No | Yes | Yes |
| forms_ai_assistant | No | Yes | Yes |
| document_generator_preview | Yes | Yes | Yes |
| document_generator_full | No | Yes | Yes |
| document_docx_download | No | Yes | Yes |
| document_review_preview | Yes | Yes | Yes |
| document_review_full | No | Yes | Yes |
| basic_ai | Yes | Yes | Yes |
| advanced_ai | No | Yes | Yes |
| priority_ai | No | No | Yes |
| pdf_export | No | No | Yes |
| exports | No | No | Yes |
| live_ircc_draws | No | No | Yes |
| processing_time_tracker | No | No | Yes |
| job_opportunity_matching | No | No | Yes |
| official_finders | No | No | Yes |
| career_match_preview | Yes | Yes | Yes |
| career_match_full | No | Yes | Yes |
| career_saved_jobs | No | Yes | Yes |
| career_advanced_intelligence | No | No | Yes |
| citizenship_study_guide | Yes | Yes | Yes |
| citizenship_practice_quiz | Yes | Yes | Yes |
| citizenship_progress | No | Yes | Yes |
| citizenship_mock_exam | No | No | Yes |
| language_practice | No | No | Yes |
| self_workspace | No | Yes | Yes |
| client_workspace | No | No | No |
| agent_workspace | No | No | No |
| decision_engine | No | Yes | Yes |
| document_generator | Yes | Yes | Yes |
| unlimited_document_generation | No | Yes | Yes |
| document_review | No | Yes | Yes |
| advanced_ai_copilot | No | Yes | Yes |
| simulation_access | No | Yes | Yes |

## Explicit input and UI counters

The existing standalone generator UI counts three Free generations and review UI counts two Free reviews in browser storage. These are presentation counters, not server-enforced purchase allowances or reliable anti-abuse quotas. Free generation returns a truncated preview; paid modes retain existing backend checks. Upload security limits files to 15 MB and the existing signature/MIME/extension allowlist. Document-review input requires at least 20 characters; the shared assistant composer caps input at 6,000 characters. Provider calls can fail or fall back; no paid unlimited-service promise is inferred from a compatibility flag. Existing retained case-draft review runs locally from saved answers, independently of the AI review endpoint.

Standalone generation now explicitly declares `draft_scope=standalone`, rejects any simultaneous case ID, excludes saved case/family/intake facts and saves with no case association. Legacy case behavior remains the default. This changes no entitlement or provider policy.
