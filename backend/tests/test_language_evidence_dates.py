"""Date validity through the existing owned evidence and detached CRS routes."""
from copy import deepcopy
from datetime import date
import json
from pathlib import Path
from types import SimpleNamespace

import pytest
from backend.tests.test_sprint2_language_preparation import sprint_api  # noqa: F401
from app.models.language_assessment_model import LanguageAssessment, LanguageSelection
from app.models.profile_model import Profile
from app.routes import crs_assessment_routes, language_assessment_routes
from app.services import crs_assessment_service, language_assessment_service as service

NOW = date(2026, 11, 25)
BASE = json.loads((Path(__file__).parents[1] / "app/rules/fixtures/crs_vectors.json").read_text())["vectors"][0]["facts"] | {"has_qualifying_offer": False}
HEADERS = {"X-Test-User": "1"}


@pytest.fixture(autouse=True)
def evaluation_clock(monkeypatch):
    for module in (service, language_assessment_routes, crs_assessment_routes, crs_assessment_service):
        monkeypatch.setattr(module, "today", lambda: NOW)


def evidence(language="en", tested=date(2024, 11, 20), **changes):
    exam = dict(language="en", exam="ielts_general", edition="general_training_original",
                raw_scores=dict(listening=8, reading=7, writing=7, speaking=7)) if language == "en" else dict(
        language="fr", exam="tcf_canada", edition="tcf_canada",
        raw_scores=dict(listening=523, reading=524, writing=14, speaking=14))
    return dict(id=1, test_date=tested, mapping_version=service.VERSION, **exam) | changes


@pytest.mark.parametrize("language", ["en", "fr"])
@pytest.mark.parametrize("day,status,usable", [
    (date(2026, 11, 17), "current", True),
    (date(2026, 11, 20), "expired", False),
    (NOW, "expired", False),
    (date(2024, 11, 19), "future_dated", False),
    (date(2024, 11, 20), "current", True),
])
def test_payload_validity_interval(language, day, status, usable):
    item = evidence(language)
    before = deepcopy(item)
    result = service.assessment_payload(SimpleNamespace(**item), as_of=day)
    assert result["status"] == status and result["usable"] is usable
    assert result["raw_scores"] == item["raw_scores"] and item == before


@pytest.mark.parametrize("changes", [
    {"mapping_version": "unsupported.v1"},
    {"raw_scores": dict(listening=8, reading=99, writing=7, speaking=7)},
    {"raw_scores": {"listening": 8}},
    {"raw_scores": None},
])
def test_unsupported_or_invalid_record_stays_unusable(changes):
    item = evidence(tested=date(2026, 11, 17), **changes)
    result = service.assessment_payload(SimpleNamespace(**item), as_of=NOW)
    assert result["status"] == "unsupported_mapping" and result["usable"] is False
    assert all(row["benchmark"] is None for row in result["skills"].values())


def test_default_date_and_leap_anniversary():
    future = SimpleNamespace(**evidence(tested=date(2026, 11, 26)))
    assert service.assessment_payload(future)["status"] == "future_dated"
    assert service.assessment_payload(future)["usable"] is False
    same_day = SimpleNamespace(**evidence(tested=NOW))
    assert service.assessment_payload(same_day)["usable"] is True
    leap = SimpleNamespace(**evidence(tested=date(2024, 2, 29)))
    assert service.assessment_payload(leap, as_of=date(2026, 2, 27))["usable"]
    expired = service.assessment_payload(leap, as_of=date(2026, 2, 28))
    assert expired["expires_on"] == date(2026, 2, 28)
    assert expired["status"] == "expired" and not expired["usable"]


def seed_selected(sessions, language, tested):
    item = evidence(language, tested)
    item.pop("id")
    with sessions() as db:
        record = LanguageAssessment(user_id=1, provenance="user_reported", **item)
        db.add(record)
        db.flush()
        db.add(LanguageSelection(user_id=1, language=language, assessment_id=record.id))
        db.commit()
        return record.id


@pytest.mark.parametrize("language,score", [("en", 469), ("fr", 494)])
def test_historical_expired_today_evidence_uses_requested_date(sprint_api, language, score):
    client, sessions = sprint_api
    selected = seed_selected(sessions, language, date(2024, 11, 20))
    facts = deepcopy(BASE) | {"first_language": language}
    def assess(day):
        response = client.post("/assessments/crs", headers=HEADERS, json={
            "as_of": day, "baseline": {"ranking_facts": facts},
            "scenario": {"ranking_facts": facts | {"age": 30}},
        })
        assert response.status_code == 200, response.text
        return response.json()
    valid = assess("2026-11-17")
    assert valid["baseline"]["score"] == score
    assert valid["scenario"]["score"] == score - 5 and valid["score_difference"] == -5
    assert valid["scenario"]["evidence_status"] == "hypothetical_not_actual_evidence"
    assert valid["writes"] is False
    for day in ("2026-11-20", "2026-11-25"):
        expired = assess(day)
        assert expired["baseline"]["score"] is None and expired["scenario"]["score"] is None
    history = client.get("/language-assessments", headers=HEADERS).json()
    assert history["assessments"][0]["status"] == "expired"
    assert not history["assessments"][0]["usable"] and history["selected"][language] == selected
    assert client.put("/language-assessments/current/" + language, headers=HEADERS,
                      json={"assessment_id": selected}).status_code == 409
    foreign = client.post("/assessments/crs", headers={"X-Test-User": "2"}, json={
        "as_of": "2026-11-17", "baseline": {"ranking_facts": facts}}).json()
    assert foreign["baseline"]["score"] is None
    with sessions() as db:
        assert db.get(LanguageSelection, (1, language)).assessment_id == selected
        assert db.query(Profile).filter_by(user_id=1).one().english_language_score == 40


@pytest.mark.parametrize("language,score", [("en", 469), ("fr", 494)])
def test_current_and_before_test_date_assessments(sprint_api, language, score):
    client, _ = sprint_api
    item = evidence(language, date(2026, 11, 20))
    body = {k: v.isoformat() if isinstance(v, date) else v for k, v in item.items() if k not in ("id", "mapping_version")}
    created = client.post("/language-assessments", headers=HEADERS, json=body)
    assert created.status_code == 201
    identifier = created.json()["id"]
    assert created.json()["usable"]
    assert client.put("/language-assessments/current/" + language, headers=HEADERS,
                      json={"assessment_id": identifier}).status_code == 200
    facts = deepcopy(BASE) | {"first_language": language}
    def assess(day=None):
        payload = {"baseline": {"ranking_facts": facts}}
        if day: payload["as_of"] = day
        response = client.post("/assessments/crs", headers=HEADERS, json=payload)
        assert response.status_code == 200
        return response.json()["baseline"]
    assert assess()["score"] == score
    assert assess()["calculation_date"] == NOW.isoformat()
    assert assess("2026-11-20")["score"] == score
    assert assess("2026-11-17")["score"] is None


@pytest.mark.parametrize("change,status", [
    ({"test_date": date(2026, 11, 26)}, "future_dated"),
    ({"mapping_version": "unsupported.v1"}, "unsupported_mapping"),
    ({"raw_scores": dict(listening=8, reading=99, writing=7, speaking=7)}, "unsupported_mapping"),
])
def test_list_selection_reject_invalid_stored_evidence_and_preserve_ownership(sprint_api, change, status):
    client, sessions = sprint_api
    item = evidence(tested=NOW, **change)
    item.pop("id")
    with sessions() as db:
        record = LanguageAssessment(user_id=1, provenance="user_reported", **item)
        db.add(record)
        db.commit()
        identifier = record.id
    history = client.get("/language-assessments", headers=HEADERS).json()["assessments"]
    assert history[0]["status"] == status and history[0]["usable"] is False
    assert client.get("/language-assessments", headers={"X-Test-User": "2"}).json()["assessments"] == []
    assert client.put("/language-assessments/current/en", headers=HEADERS,
                      json={"assessment_id": identifier}).status_code == 409
    assert client.put("/language-assessments/current/en", headers={"X-Test-User": "2"},
                      json={"assessment_id": identifier}).status_code == 404
    with sessions() as db:
        assert db.get(LanguageSelection, (1, "en")) is None


def test_public_creation_rejects_future_test_and_assumptions_stay_detached(sprint_api):
    client, sessions = sprint_api
    body = {k: v.isoformat() if isinstance(v, date) else v for k, v in evidence(tested=date(2026, 11, 26)).items()
            if k not in ("id", "mapping_version")}
    assert client.post("/language-assessments", headers=HEADERS, json=body).status_code == 422
    selected = seed_selected(sessions, "en", date(2024, 11, 20))
    response = client.post("/assessments/crs", headers=HEADERS, json={
        "baseline": {"ranking_facts": BASE}, "scenario": {"ranking_facts": BASE},
        "assumed_first_language": dict.fromkeys(service.SKILLS, 9),
    })
    assert response.status_code == 200, response.text
    result = response.json()
    assert result["baseline"]["score"] is None and result["scenario"]["score"] == 469
    assert result["scenario"]["input_evidence"]["language_source"] == "hypothetical_benchmarks"
    assert result["scenario"]["evidence_status"] == "hypothetical_not_actual_evidence" and not result["writes"]
    with sessions() as db:
        assert db.get(LanguageSelection, (1, "en")).assessment_id == selected
        assert db.query(LanguageAssessment).filter_by(user_id=1).count() == 1
