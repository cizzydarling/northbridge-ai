import asyncio
import os
import time
import anyio
from contextlib import asynccontextmanager
from starlette.concurrency import run_in_threadpool
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.data.db import engine
from app.services.document_storage import document_storage_healthcheck
from app.services.observability import configure_error_monitoring, observe_request
from app.services.readiness_observability import ProbeTiming, log_readiness_failure, log_storage_transition
from app.services.security_controls import rate_limiter_healthcheck
from app.services.noc_service import prepare_noc_data

from app.routes import (
    ai_routes,
    app_routes,
    auth_routes,
    billing_routes,
    career_match_routes,
    client_document_routes,
    client_profile_routes,
    client_routes,
    client_simulation_routes,
    client_strategy_routes,
    citizenship_routes,
    crs_routes,
    disclosure_routes,
    document_review_routes,
    express_entry_routes,
    generated_document_routes,
    journey_routes,
    matter_routes,
    noc_routes,
    profile_routes,
    program_routes,
    recommendation_routes,
    self_document_routes,
    strategy_routes,
    forms_routes,
    household_routes,
    immigration_intelligence_routes,
    application_case_routes,
)

import app.models.disclosure_acceptance_model
import app.models.generated_document_model
import app.models.matter_model
import app.models.billing_transaction_model
import app.models.career_match_models
import app.models.citizenship_models
import app.models.promo_code_model
import app.models.profile_model
import app.models.recommendation
import app.models.self_application_model
import app.models.self_document_model
import app.models.user_models

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent.parent
UPLOADS_DIR = BASE_DIR / "uploads"


def validate_runtime_configuration() -> None:
    environment = os.getenv("APP_ENV", os.getenv("ENVIRONMENT", "")).strip().lower()
    if environment not in {"prod", "production"}:
        return

    required = [
        "SECRET_KEY",
        "DATABASE_URL",
        "FRONTEND_URL",
        "OPENAI_API_KEY",
        "STRIPE_SECRET_KEY",
        "STRIPE_WEBHOOK_SECRET",
        "DOCUMENT_STORAGE_BUCKET",
        "DOCUMENT_STORAGE_REGION",
    ]
    missing = [name for name in required if not os.getenv(name, "").strip()]
    if missing:
        raise RuntimeError(
            "Missing required production settings: " + ", ".join(sorted(missing))
        )

    frontend_url = os.getenv("FRONTEND_URL", "").strip().lower()
    if not frontend_url.startswith("https://"):
        raise RuntimeError("FRONTEND_URL must use HTTPS in production.")

    if os.getenv("DOCUMENT_STORAGE_BACKEND", "").strip().lower() != "s3":
        raise RuntimeError(
            "DOCUMENT_STORAGE_BACKEND must be 's3' in production; local document "
            "storage is not durable enough for customer files."
        )


def get_allowed_origins() -> list[str]:
    default_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://northbridgeai.com",
        "https://www.northbridgeai.com",
        "https://northbridgeia.com",
        "https://www.northbridgeia.com",
    ]

    env_origins = os.getenv("CORS_ORIGINS", "").strip()

    parsed_env_origins: list[str] = []
    if env_origins:
        for origin in env_origins.split(","):
            cleaned = origin.strip().rstrip("/")
            if cleaned:
                parsed_env_origins.append(cleaned)

    merged: list[str] = []
    seen = set()

    for origin in default_origins + parsed_env_origins:
        normalized = origin.rstrip("/")
        if normalized and normalized not in seen:
            seen.add(normalized)
            merged.append(normalized)

    return merged


def register_routers(app: FastAPI) -> None:
    # Unverified analytical APIs are deliberately unmounted for individual launch.




    from app.routes.feedback_routes import router as feedback_router
    from app.routes.language_assessment_routes import router as language_router
    from app.routes.preparation_routes import router as preparation_router
    from app.routes.crs_assessment_routes import router as crs_assessment_router
    from app.routes.rule_review_routes import router as rule_review_router
    from app.routes.program_registry_routes import router as program_registry_router
    from app.routes.commercial_workspace_routes import router as commercial_workspace_router
    from app.routes.product_analytics_routes import router as product_analytics_router
    app.include_router(commercial_workspace_router)
    app.include_router(product_analytics_router)
    app.include_router(language_router)
    app.include_router(preparation_router)
    app.include_router(crs_assessment_router)
    app.include_router(rule_review_router)
    app.include_router(program_registry_router)
    app.include_router(feedback_router)
    app.include_router(auth_routes.router)
    app.include_router(app_routes.router)
    app.include_router(household_routes.router)
    app.include_router(application_case_routes.router)
    app.include_router(profile_routes.router)
    app.include_router(strategy_routes.router)
    app.include_router(ai_routes.router)
    app.include_router(journey_routes.router)
    app.include_router(document_review_routes.router)

    app.include_router(career_match_routes.router)
    app.include_router(citizenship_routes.router)

    app.include_router(disclosure_routes.router)
    app.include_router(billing_routes.router)
    app.include_router(self_document_routes.router)
    app.include_router(generated_document_routes.router)
    app.include_router(noc_routes.router)
    app.include_router(forms_routes.router)
    app.include_router(immigration_intelligence_routes.router)


@asynccontextmanager
async def application_lifespan(app):
    app.state.noc_ready = False
    # Uvicorn does not accept application traffic until this succeeds.
    # Exceptions fail startup visibly rather than serving a partially initialized worker.
    await run_in_threadpool(prepare_noc_data)
    app.state.noc_ready = True
    try:
        yield
    finally:
        app.state.noc_ready = False


def create_app() -> FastAPI:
    validate_runtime_configuration()
    configure_error_monitoring()
    app = FastAPI(title="NorthBridgeAI API", lifespan=application_lifespan)
    app.state.noc_ready = False

    allowed_origins = get_allowed_origins()
    print("CORS allowed origins:", allowed_origins)
    print("OPENAI_API_KEY loaded:", bool(os.getenv("OPENAI_API_KEY")))
    print("DATABASE_URL loaded:", bool(os.getenv("DATABASE_URL")))

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.middleware("http")(observe_request)

    @app.middleware("http")
    async def add_security_headers(request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy",
            "camera=(), microphone=(), geolocation=()",
        )
        if request.url.scheme == "https":
            response.headers.setdefault(
                "Strict-Transport-Security",
                "max-age=31536000; includeSubDomains",
            )
        return response

    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)

    register_routers(app)

    @app.get("/")
    def root():
        return {"message": "Welcome to NorthBridgeAI API"}

    @app.get("/health")
    def health():
        return {"status": "ok"}

    @app.get("/health/live", include_in_schema=False)
    def liveness():
        return {"status": "ok"}

    # One in-flight probe per dependency. Storage has its own single token so
    # a diagnostic cannot consume the application's default worker capacity.
    readiness_tasks = {}
    readiness_timings = {}
    storage_limiter = anyio.CapacityLimiter(1)
    storage_degraded = False

    async def storage_probe(timing, check):
        await anyio.to_thread.run_sync(timing.run, check, limiter=storage_limiter)

    def report_storage(task, timing, request_id):
        nonlocal storage_degraded
        if readiness_tasks.get("document_storage") is not task:
            return
        if task.cancelled():
            return  # Worker/event-loop shutdown is not a storage incident.
        now = time.perf_counter()
        if not task.done() and now - timing.enqueued < 1.5:
            return  # Checking is not yet evidence of degradation.
        healthy = task.done() and not task.cancelled() and task.exception() is None
        degraded = not healthy
        if degraded != storage_degraded:
            detail = timing.diagnostic(task, "ok" if healthy else "unavailable", now)
            if not task.done():
                detail["failure_type"] = "diagnostic_deadline_exhausted"
            log_storage_transition(request_id, degraded, detail)
            storage_degraded = degraded

    def database_probe():
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

    @app.get("/health/ready", include_in_schema=False)
    async def readiness(request: Request):
        started = time.perf_counter()
        noc_started = time.perf_counter()
        components = {"noc": "ok" if app.state.noc_ready else "unavailable"}
        noc_duration_ms = round((time.perf_counter() - noc_started) * 1000, 3)
        checks = {"database": database_probe, "rate_limiter": rate_limiter_healthcheck,
                  "document_storage": document_storage_healthcheck}
        for name, check in checks.items():
            task = readiness_tasks.get(name)
            # Storage is deliberately not awaited by core readiness. Retain a
            # recent successful result so each fast request does not discard it
            # and report the replacement probe as unavailable forever. Failures
            # are retried immediately; a hung probe is never duplicated.
            if (name == "document_storage" and task is not None and task.done()
                    and not task.cancelled() and task.exception() is None
                    and time.perf_counter() - readiness_timings[name].enqueued < 5):
                continue
            if task is None or task.done():
                if task is not None and not task.cancelled():
                    task.exception()  # consume any previous failed probe
                timing = ProbeTiming()
                if name == "document_storage":
                    task = asyncio.create_task(storage_probe(timing, check))
                    task.add_done_callback(lambda completed, timing=timing, request_id=request.state.request_id:
                                           report_storage(completed, timing, request_id))
                else:
                    task = asyncio.create_task(run_in_threadpool(timing.run, check))
                readiness_tasks[name] = task
                readiness_timings[name] = timing
        # Capture generations before yielding. Another request may replace a
        # completed probe while this request is still waiting on a different one.
        tasks = dict(readiness_tasks)
        timings = dict(readiness_timings)
        await asyncio.wait([tasks["database"], tasks["rate_limiter"]], timeout=2.5)
        for name, task in tasks.items():
            components[name] = "ok" if task.done() and not task.cancelled() and task.exception() is None else "unavailable"
        storage_task = tasks["document_storage"]
        report_storage(storage_task, timings["document_storage"], request.state.request_id)
        storage_status = "healthy" if components["document_storage"] == "ok" else (
            "degraded" if storage_degraded or storage_task.done()
            or time.perf_counter() - timings["document_storage"].enqueued >= 1.5 else "checking")
        ready = all(components[name] == "ok" for name in ("noc", "database", "rate_limiter"))
        payload = {
            "status": "ready" if ready else "not_ready",
            "components": components,
            "features": {"document_storage": {"status": storage_status, "required_for_readiness": False}},
        }
        if not ready:
            log_readiness_failure(request.state.request_id, started, noc_duration_ms,
                                  components, tasks, timings)
            return JSONResponse(status_code=503, content=payload)
        return payload

    return app


app = create_app()
