from __future__ import annotations

from dataclasses import dataclass
import os
import re
import time
from typing import Any, Optional
from urllib.parse import urlencode, urlparse
from urllib.request import Request, urlopen
import xml.etree.ElementTree as ET

from app.models.profile_model import Profile
from app.schemas.career_match_schema import CareerMatchRequest
from app.services.language_evidence import reported_language_level, valid_benchmark
from app.services.noc_service import lookup_noc_by_code, suggest_noc_matches


PROVINCES = [
    {
        "code": "ON",
        "name": "Ontario",
        "fr": "Ontario",
        "base": 80,
        "pathways": ["OINP", "Express Entry", "Federal Skilled Worker"],
        "strengths": ["business", "administration", "technology", "finance", "health"],
        "wage": (25, 48),
    },
    {
        "code": "BC",
        "name": "British Columbia",
        "fr": "Colombie-Britannique",
        "base": 76,
        "pathways": ["BC PNP", "Express Entry BC"],
        "strengths": ["technology", "health", "trades", "tourism", "education"],
        "wage": (24, 46),
    },
    {
        "code": "AB",
        "name": "Alberta",
        "fr": "Alberta",
        "base": 74,
        "pathways": ["AAIP", "Express Entry"],
        "strengths": ["trades", "construction", "energy", "health", "transport"],
        "wage": (25, 50),
    },
    {
        "code": "QC",
        "name": "Quebec",
        "fr": "Québec",
        "base": 72,
        "pathways": ["Quebec Skilled Worker", "PEQ"],
        "strengths": ["french", "health", "education", "manufacturing", "technology"],
        "wage": (23, 43),
    },
    {
        "code": "MB",
        "name": "Manitoba",
        "fr": "Manitoba",
        "base": 69,
        "pathways": ["MPNP", "Skilled Worker in Manitoba"],
        "strengths": ["transport", "manufacturing", "health", "agriculture", "trades"],
        "wage": (22, 40),
    },
    {
        "code": "SK",
        "name": "Saskatchewan",
        "fr": "Saskatchewan",
        "base": 68,
        "pathways": ["SINP", "Occupation In-Demand"],
        "strengths": ["agriculture", "health", "trades", "transport", "construction"],
        "wage": (22, 41),
    },
    {
        "code": "NS",
        "name": "Nova Scotia",
        "fr": "Nouvelle-Écosse",
        "base": 66,
        "pathways": ["NSNP", "Atlantic Immigration Program"],
        "strengths": ["health", "education", "administration", "hospitality", "technology"],
        "wage": (21, 39),
    },
    {
        "code": "NB",
        "name": "New Brunswick",
        "fr": "Nouveau-Brunswick",
        "base": 64,
        "pathways": ["NBPNP", "Atlantic Immigration Program"],
        "strengths": ["bilingual", "french", "health", "customer service", "manufacturing"],
        "wage": (20, 38),
    },
    {
        "code": "NL",
        "name": "Newfoundland and Labrador",
        "fr": "Terre-Neuve-et-Labrador",
        "base": 61,
        "pathways": ["NLPNP", "Atlantic Immigration Program"],
        "strengths": ["health", "trades", "energy", "hospitality", "transport"],
        "wage": (21, 40),
    },
    {
        "code": "PE",
        "name": "Prince Edward Island",
        "fr": "Île-du-Prince-Édouard",
        "base": 59,
        "pathways": ["PEI PNP", "Atlantic Immigration Program"],
        "strengths": ["hospitality", "health", "agriculture", "food", "customer service"],
        "wage": (19, 35),
    },
]

OCCUPATION_SIGNALS = {
    "technology": ["software", "developer", "programmer", "data", "it", "analyst", "cyber", "system"],
    "business": ["business", "coordinator", "project", "manager", "consultant", "operations"],
    "administration": ["admin", "administrative", "office", "coordinator", "assistant", "clerk"],
    "finance": ["accountant", "bookkeeper", "finance", "payroll", "auditor"],
    "health": ["nurse", "doctor", "care", "health", "medical", "personal support"],
    "trades": ["mechanic", "electrician", "welder", "plumber", "carpenter", "technician"],
    "construction": ["construction", "builder", "site", "foreman", "civil"],
    "education": ["teacher", "instructor", "professor", "education", "trainer"],
    "transport": ["driver", "truck", "logistics", "warehouse", "dispatcher", "transport"],
    "hospitality": ["cook", "food", "hotel", "restaurant", "server", "hospitality"],
    "agriculture": ["farm", "agriculture", "harvest", "greenhouse"],
    "manufacturing": ["manufacturing", "production", "machine", "assembler", "operator"],
    "customer service": ["customer", "service", "sales", "retail", "call centre"],
    "french": ["french", "bilingual", "francais", "français"],
}

# Discovery includes territories; this does not assert a nomination stream exists.
PROVINCES.extend([
    {"code": "NT", "name": "Northwest Territories", "fr": "Territoires du Nord-Ouest"},
    {"code": "NU", "name": "Nunavut", "fr": "Nunavut"},
    {"code": "YT", "name": "Yukon", "fr": "Yukon"},
])

PROVINCE_NAME_BY_CODE = {item["code"]: item for item in PROVINCES}
JOB_BANK_XML_FEED_URL = os.getenv("JOB_BANK_XML_FEED_URL", "").strip()
JOB_BANK_XML_CACHE_SECONDS = int(os.getenv("JOB_BANK_XML_CACHE_SECONDS", "900") or "900")
JOB_BANK_XML_TIMEOUT_SECONDS = int(os.getenv("JOB_BANK_XML_TIMEOUT_SECONDS", "8") or "8")
_JOB_BANK_XML_CACHE: dict[str, Any] = {
    "expires_at": 0.0,
    "postings": [],
    "status": "not_configured",
    "error": "",
}


@dataclass
class NormalizedCareerInput:
    occupation: str
    noc_code: str
    education: str
    years_of_experience: int
    language_level: Optional[int]
    french_language_level: Optional[int]
    preferred_provinces: list[str]
    current_location: str
    work_authorization_status: str
    language: str


def normalize_language(value: Optional[str]) -> str:
    return "fr" if str(value or "").lower().startswith("fr") else "en"


def _clean(value: Any) -> str:
    return str(value or "").strip()


def _normalize_province(value: str) -> str:
    text = _clean(value).lower()
    for province in PROVINCES:
        if text in {
            province["code"].lower(),
            province["name"].lower(),
            province["fr"].lower(),
        }:
            return province["code"]
    return _clean(value).upper()[:2]


def _profile_defaults(profile: Optional[Profile]) -> dict[str, Any]:
    if not profile:
        return {}
    preferred = []
    if profile.preferred_province:
        preferred = [profile.preferred_province]
    return {
        "occupation": profile.occupation,
        "noc_code": profile.noc_code,
        "education": profile.education,
        "years_of_experience": profile.experience_years,
        "language_level": reported_language_level(profile),
        "preferred_provinces": preferred,
        "current_location": " ".join(
            part for part in [profile.current_city, profile.current_country] if part
        ),
        "work_authorization_status": "has_job_offer" if profile.has_job_offer else "",
    }


def normalize_input(
    payload: CareerMatchRequest,
    profile: Optional[Profile],
) -> NormalizedCareerInput:
    defaults = _profile_defaults(profile) if payload.use_profile_defaults else {}
    preferred = payload.preferred_provinces or defaults.get("preferred_provinces") or []
    preferred_codes = [
        code
        for code in (_normalize_province(item) for item in preferred)
        if code in PROVINCE_NAME_BY_CODE
    ]

    return NormalizedCareerInput(
        occupation=_clean(payload.occupation or defaults.get("occupation") or ""),
        noc_code=_clean(payload.noc_code or defaults.get("noc_code") or ""),
        education=_clean(payload.education or defaults.get("education") or ""),
        years_of_experience=int(payload.years_of_experience if payload.years_of_experience is not None else defaults.get("years_of_experience") or 0),
        language_level=valid_benchmark(payload.language_level if payload.language_level is not None else defaults.get("language_level")),
        french_language_level=valid_benchmark(getattr(profile, "french_language_score", None)) if payload.use_profile_defaults else None,
        preferred_provinces=preferred_codes,
        current_location=_clean(payload.current_location or defaults.get("current_location") or ""),
        work_authorization_status=_clean(payload.work_authorization_status or defaults.get("work_authorization_status") or ""),
        language=normalize_language(payload.language),
    )


def _occupation_categories(occupation: str, noc_title: str = "") -> set[str]:
    text = f"{occupation} {noc_title}".lower()
    categories = set()
    for category, terms in OCCUPATION_SIGNALS.items():
        if any(term in text for term in terms):
            categories.add(category)
    return categories or {"business"}


def _job_bank_url(occupation: str, province_code: str, language: str) -> str:
    base = "https://www.guichetemplois.gc.ca/rechercheemplois" if language == "fr" else "https://www.jobbank.gc.ca/jobsearch/jobsearch"
    province = PROVINCE_NAME_BY_CODE.get(province_code, {}).get("name", province_code)
    params = {"searchstring": occupation, "locationstring": province}
    return f"{base}?{urlencode(params)}"


def _occupation_url(noc_code: str, occupation: str, language: str) -> str:
    base = "https://www.guichetemplois.gc.ca/rapportmarche" if language == "fr" else "https://www.jobbank.gc.ca/marketreport"
    params = {"occupation": noc_code or occupation}
    return f"{base}?{urlencode(params)}"


def _xml_text(element: ET.Element | None) -> str:
    if element is None:
        return ""
    return " ".join("".join(element.itertext()).split())


def _local_name(tag: str) -> str:
    return tag.split("}", 1)[-1].lower()


def _find_first_text(parent: ET.Element, names: set[str]) -> str:
    for child in parent.iter():
        if _local_name(child.tag) in names:
            text = _xml_text(child)
            if text:
                return text
    return ""


def _detect_province_code(*values: str) -> str:
    text = " ".join(value or "" for value in values).lower()
    for province in PROVINCES:
        candidates = {
            province["name"].lower(),
            str(province["fr"]).lower(),
        }
        if any(candidate and re.search(rf"\b{re.escape(candidate)}\b", text) for candidate in candidates):
            return province["code"]
    return ""


def _extract_noc(*values: str) -> str:
    match = re.search(r"\b(\d{5})\b", " ".join(value or "" for value in values))
    return match.group(1) if match else ""


def _job_posting_items(root: ET.Element) -> list[ET.Element]:
    items = [element for element in root.iter() if _local_name(element.tag) in {"item", "job", "posting", "jobposting"}]
    return items or [root]


def _parse_job_bank_xml(xml_bytes: bytes) -> list[dict[str, str]]:
    root = ET.fromstring(xml_bytes)
    postings = []
    for item in _job_posting_items(root):
        title = _find_first_text(item, {"title", "jobtitle", "position", "occupation"})
        url = _find_first_text(item, {"link", "url", "joburl", "applyurl"})
        description = _find_first_text(item, {"description", "summary", "jobdescription"})
        location = _find_first_text(item, {"location", "city", "address", "region"})
        province_code = _find_first_text(item, {"provincecode", "province_code", "provincestate"})
        province_code = _normalize_province(province_code) if province_code else ""
        province_code = province_code if province_code in PROVINCE_NAME_BY_CODE else _detect_province_code(title, description, location)
        noc_code = _find_first_text(item, {"noc", "noccode", "noc_code"})
        noc_code = noc_code if re.fullmatch(r"\d{5}", noc_code or "") else _extract_noc(title, description)
        employer = _find_first_text(item, {"employer", "company", "organization"})
        parsed_url = urlparse(url)
        if not title or parsed_url.scheme != "https" or not parsed_url.netloc or parsed_url.username or parsed_url.password:
            continue
        province = PROVINCE_NAME_BY_CODE.get(province_code, {}).get("name", location or "Canada")
        postings.append(
            {
                "title": title,
                "url": url,
                "description": description[:240] if description else "Listing reference from the configured feed; availability must be verified.",
                "province": province,
                "province_code": province_code,
                "noc_code": noc_code,
                "employer": employer,
            }
        )
    return postings


def _load_job_bank_postings() -> tuple[list[dict[str, str]], str, str]:
    if not JOB_BANK_XML_FEED_URL:
        return [], "not_configured", ""

    now = time.time()
    if _JOB_BANK_XML_CACHE["expires_at"] > now:
        return (
            _JOB_BANK_XML_CACHE["postings"],
            _JOB_BANK_XML_CACHE["status"],
            _JOB_BANK_XML_CACHE["error"],
        )

    try:
        request = Request(
            JOB_BANK_XML_FEED_URL,
            headers={"User-Agent": "NorthBridgeAI-CareerMatch/1.0"},
        )
        with urlopen(request, timeout=JOB_BANK_XML_TIMEOUT_SECONDS) as response:
            postings = _parse_job_bank_xml(response.read())
        status = "live" if postings else "empty"
        error = ""
    except Exception as exc:
        postings = []
        status = "failed"
        error = str(exc)[:180]

    _JOB_BANK_XML_CACHE.update(
        {
            "expires_at": now + JOB_BANK_XML_CACHE_SECONDS,
            "postings": postings,
            "status": status,
            "error": error,
        }
    )
    return postings, status, error


def _occupation_terms(occupation: str, noc_title: str = "") -> set[str]:
    stop_words = {"and", "or", "the", "for", "with", "de", "du", "des", "la", "le", "les"}
    terms = set()
    for word in re.findall(r"[a-zA-Z][a-zA-Z+-]{2,}", f"{occupation} {noc_title}".lower()):
        if word not in stop_words:
            terms.add(word)
    return terms


def _matching_live_jobs(
    occupation: str,
    noc_title: str,
    noc_code: str,
    province_code: str,
    language: str,
) -> tuple[list[dict[str, str]], str, str]:
    postings, status, error = _load_job_bank_postings()
    if not postings:
        return [], status, error

    terms = _occupation_terms(occupation, noc_title)
    scored = []
    for posting in postings:
        if posting.get("province_code") != province_code:
            continue

        haystack = f"{posting.get('title', '')} {posting.get('description', '')}".lower()
        score = 0
        if noc_code and posting.get("noc_code") == noc_code:
            score += 8
        score += sum(1 for term in terms if term in haystack)
        if score <= 0:
            continue
        scored.append((score, posting))

    scored.sort(key=lambda item: item[0], reverse=True)
    province = PROVINCE_NAME_BY_CODE.get(province_code, {}).get("fr" if language == "fr" else "name", province_code)
    links = []
    for _, posting in scored[:3]:
        title = posting["title"]
        if posting.get("employer"):
            title = f"{title} - {posting['employer']}"
        links.append(
            {
                "title": title,
                "province": province,
                "source": "Job Bank XML",
                "url": posting["url"],
                "description": posting["description"]
                if language == "en"
                else "Offre en direct provenant du flux XML configure.",
            }
        )
    return links, status, error


def _score_province(
    province: dict[str, Any],
    career_input: NormalizedCareerInput,
    categories: set[str],
) -> tuple[Optional[int], list[str]]:
    if "base" not in province:
        return None, []  # No unsupported weights are assigned to newly covered territories.
    score = int(province["base"])
    why = []

    category_hits = categories.intersection(set(province["strengths"]))
    if category_hits:
        score += 8 + min(len(category_hits) * 3, 9)
        why.append(f"Occupation signals align with {', '.join(sorted(category_hits))}.")

    if province["code"] in career_input.preferred_provinces:
        score += 8
        why.append("This province is in your preferred locations.")

    if career_input.language_level is not None and career_input.language_level >= 7:
        score += 6
        why.append("Votre niveau déclaré sert à cette comparaison exploratoire; il ne confirme pas votre admissibilité." if career_input.language == "fr" else "Your user-reported benchmark informs this exploratory career comparison; it is not verified eligibility.")
    elif career_input.language_level is not None and career_input.language_level >= 4:
        score += 3
        why.append("Votre niveau déclaré est inclus dans cette comparaison exploratoire." if career_input.language == "fr" else "Your user-reported benchmark is included in this exploratory career comparison.")

    if career_input.years_of_experience >= 5:
        score += 6
        why.append("Your experience level supports stronger job-market credibility.")
    elif career_input.years_of_experience >= 2:
        score += 3
        why.append("Your experience is relevant for entry-to-intermediate opportunities.")

    if province["code"] in {"QC", "NB"} and career_input.french_language_level is not None and career_input.french_language_level >= 7:
        score += 4
        why.append("Votre niveau de français déclaré sert à cette comparaison; il n’est pas vérifié indépendamment." if career_input.language == "fr" else "Your user-reported French benchmark informs this comparison; proficiency is not independently verified.")

    auth = career_input.work_authorization_status.lower()
    if any(term in auth for term in ["citizen", "pr", "permanent", "work permit", "authorized"]):
        score += 5
        why.append("Work authorization can reduce hiring friction.")
    elif any(term in auth for term in ["need", "sponsor", "lmia", "outside"]):
        score -= 5
        why.append("Work authorization may require more targeted employer outreach.")

    return max(35, min(score, 98)), why[:4]


def _demand_level(score: int) -> str:
    if score >= 82:
        return "High"
    if score >= 70:
        return "Moderate"
    return "Emerging"


def _next_action(score: int, province: dict[str, Any], language: str) -> str:
    if language == "fr":
        if score >= 82:
            return f"Priorisez {province['fr']} : adaptez votre CV et vérifiez le programme {province['pathways'][0]}."
        if score >= 70:
            return f"Comparez les offres à {province['fr']} et renforcez les éléments faibles du profil."
        return f"Gardez {province['fr']} comme option secondaire pendant que vous améliorez langue, CV ou autorisation de travail."
    if score >= 82:
        return f"Prioritize {province['name']}: tailor your resume and review {province['pathways'][0]}."
    if score >= 70:
        return f"Compare active roles in {province['name']} and strengthen any weaker profile signals."
    return f"Keep {province['name']} as a secondary option while improving language, resume, or work authorization."


def _localize_demand(value: str, language: str) -> str:
    if language != "fr":
        return value
    return {"High": "Élevée", "Moderate": "Modérée", "Emerging": "Émergente"}.get(value, value)


def build_career_match(payload: CareerMatchRequest, profile: Optional[Profile]) -> dict[str, Any]:
    """Owned occupational research and configured listings, never a suitability score.

    The legacy arithmetic helpers remain import-compatible but are not used here:
    static province weights and wage ranges are not evidence of market conditions.
    """
    career_input = normalize_input(payload, profile)
    fr = career_input.language == "fr"
    noc_code = career_input.noc_code
    noc_record = lookup_noc_by_code(noc_code) if noc_code else None
    noc_title = (noc_record or {}).get("title") or ""
    suggested = False
    if not noc_code and career_input.occupation:
        suggestion = suggest_noc_matches(occupation=career_input.occupation, job_description="", top_k=1, language=career_input.language)
        noc_code = suggestion.get("suggested_noc") or ""
        noc_title = suggestion.get("suggested_title") or ""
        suggested = bool(noc_code)
    query = career_input.occupation or noc_title
    provinces = sorted(PROVINCES, key=lambda item: (item["code"] not in career_input.preferred_provinces, item["fr"] if fr else item["name"]))
    matches = []
    if query:
        for province in provinces[:6]:
            name = province["fr"] if fr else province["name"]
            live_links, live_status, _error = _matching_live_jobs(query, noc_title, noc_code, province["code"], career_input.language)
            # Technical failures are not customer-facing source descriptions.
            if live_status not in {"live", "empty", "not_configured", "failed"}: live_status = "unavailable"
            for link in live_links:
                link["kind"] = "posting"
                if fr: link["description"] = "Annonce provenant du flux configuré ; disponibilité actuelle à vérifier."
            matches.append({
                "province": name, "province_code": province["code"], "occupation": query, "noc_code": noc_code,
                "match_score": None, "demand_level": "unverified", "estimated_wage_range": "unverified", "related_pathway": "",
                "why": ["Lieu sélectionné pour vos recherches." if fr else "Location selected for occupational research."],
                "suggested_next_action": "Vérifiez les annonces et les exigences actuelles auprès des sources officielles." if fr else "Check actual listings and current requirements with the official sources.",
                "available_jobs_count": len(live_links), "live_data_status": live_status,
                "job_links": [*live_links,
                    {"title": "Recherche Guichet-Emplois" if fr else "Job Bank search", "province": name, "source": "Job Bank", "kind": "official_search", "url": _job_bank_url(query, province["code"], career_input.language), "description": "Lien de recherche externe ; aucune annonce n’est reproduite." if fr else "External search link; no job posting is reproduced."},
                    {"title": "Recherche sur la profession" if fr else "Occupation research", "province": name, "source": "Job Bank", "kind": "occupation_reference", "url": _occupation_url(noc_code, query, career_input.language), "description": "Consultez les salaires et les exigences dans la source officielle." if fr else "Check wages and requirements in the official source."},
                ],
            })
    return {"occupation": career_input.occupation, "noc_code": noc_code, "noc_title": noc_title, "noc_suggested": suggested,
        "metrics_verified": False,
        "profile_used": {"education": career_input.education, "years_of_experience": career_input.years_of_experience,
            "language_level": career_input.language_level, "preferred_provinces": career_input.preferred_provinces,
            "current_location": career_input.current_location, "work_authorization_status": career_input.work_authorization_status},
        "official_sources": [{"name": "Job Bank", "url": "https://www.guichetemplois.gc.ca/" if fr else "https://www.jobbank.gc.ca/", "description": "Référence officielle externe." if fr else "External official reference."}],
        "matches": matches}
