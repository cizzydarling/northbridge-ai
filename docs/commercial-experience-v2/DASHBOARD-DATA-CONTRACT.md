# Dashboard data contract

Baseline: `d7fb60d5e7326f4b763b5ffddc00d86ee6dae12d`. Branch: `codex/commercial-experience-v2`. Discovery date: 2026-11-24.

This is a specification, not an implemented redesign. Production public pages were inspected without signing in or submitting data. Signed-in evidence uses isolated local synthetic accounts, English Free and French Pro fixtures. No production customer records, deployments, billing settings or official-resource activation were changed.

## Scope and states

Proposed client DTO `overview.v1`; not an existing endpoint. Compose existing owned reads first. A server aggregator is conditional on measured need. Every panel has `state: known | missing | withheld | unavailable | locked | stale`, `source`, `observed_at`, `reason_code` and safe `action`. Null is unknown, zero is a confirmed empty collection. Do not equate profile_complete with immigration readiness.

| Component | Exact existing source / field family | Proposed view fields | Rules |
| --- | --- | --- | --- |
| Identity/access | GET /app/bootstrap: user, profile_exists, profile_complete, disclosures, access | session epoch, verified access state, required disclosures | Access remains entitlementStore; never grant from DTO cache |
| Objective/context | application-cases/context and owned case | case_id, case_type, family_size, members, calculation status | Objective may be null; family_size is organizational; no invented program intent |
| Profile | getMyProfile and bootstrap completeness | required-fields status, missing field names | No percentage until a documented finite denominator and semantics exist; no legal readiness label |
| Language/evidence | existing language evidence and selection APIs | selected test references, missing/review/expired status | Practice results excluded; preserve ambiguity and date validity |
| CRS | POST /assessments/crs response via current adapter | estimate or null, withheld reason, ruleset/effective date, input fingerprint | Explicit user assessment action or valid keyed result; never infer score from saved facts or AI |
| Pathways | existing strategy/program reference responses | informational references, source/freshness, unavailable reason | No approval probability, eligibility count or recommended pathway count fabricated |
| Saved work | owned saved Forms + preparation case drafts | record IDs/revisions, type, updated_at, safe resume route | GeneratedDocument reused; saved is not verified/submission-ready |
| Documents | owned SelfDocument metadata | confirmed count, available workflow actions | Do not fetch contents for summary; no legal completeness claim |
| Evidence gaps | validated missing inputs + known missing records | coded gap, severity, provenance, edit route | Unknown provider response is not missing evidence |
| Next action | preparationNextAction normalized owned reads | action_id, reason, route, source state | Reuse ranked rules; explain why; no auto-submit or hidden state mutation |
| Roadmap | saved tasks/facts and existing next-action rules | bounded ordered tasks, recorded status | No invented completion percentage, legal deadline or processing-time promise |
| Contextual AI | current chat action allowlist + owned context builder | safe route and explicit user intent | No raw private context in URL, no automatic paid/provider request |

## Proposed envelope example (schema illustration, not observed production data)

```json
{
  "contract_version": "overview.v1",
  "scope": {"case_id": 1, "session_epoch": "opaque-client-epoch"},
  "context": {"state": "known", "case_type": "permanent_residence", "family_size_semantics": "organizational"},
  "crs": {"state": "withheld", "estimate": null, "reason_code": "missing_verified_inputs", "ruleset_version": null},
  "saved_work": {"state": "known", "count": 0, "source": "owned_case_drafts"},
  "resources": {"state": "unavailable", "items": null, "reason_code": "source_not_active"},
  "next_action": {"state": "known", "action_id": "review-evidence", "route": "/profile?section=language#language-evidence"}
}
```

Example case ID and states are illustrative synthetic values. Adapter mapping must use actual OpenAPI schemas; it must not rename backend response fields implicitly. Preserve ruleset metadata only when supplied. Add `observed_at` per successfully read panel rather than inventing a global last-update time. Persist no new personal data for this DTO.

## Concurrency and failure contract

Capture token epoch and selected case before reads, recheck afterward, reject stale results. Key cached state by owner/session/case/locale/evidence revision. Mutation success invalidates relevant panels; failed save must not advance roadmap state. A 403 stays locked, 404 stays absent/not-owned without leaking existence, 409 prompts reload/merge, 503 remains unavailable. Partial read failure cannot turn count into zero. Unknown entitlement blocks paid operations until verified. GET context initialization requires an explicit backend review before declaring the aggregator read-only.

## Required contract tests

Empty new account; complete profile with no language test; expired/ambiguous language evidence; sufficient deterministic assessment; archived/switched case; concurrent save revision; one summary endpoint failure; source unavailable versus zero items; Free/Pro/expired entitlement; logout with delayed response; Account A→B same browser; EN/FR action labels; no PII/prompts in analytics. Test absence of score/progress/probability fields when unsupported.
