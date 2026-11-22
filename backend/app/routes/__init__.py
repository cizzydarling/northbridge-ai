"""Route modules load on demand, including standalone operator entry points."""
from importlib import import_module

__all__ = [
    "ai_routes",
    "app_routes",
    "auth_routes",
    "billing_routes",
    "career_match_routes",
    "client_document_routes",
    "client_profile_routes",
    "client_routes",
    "client_simulation_routes",
    "client_strategy_routes",
    "citizenship_routes",
    "crs_routes",
    "disclosure_routes",
    "document_review_routes",
    "express_entry_routes",
    "forms_routes",
    "generated_document_routes",
    "immigration_intelligence_routes",
    "journey_routes",
    "matter_routes",
    "noc_routes",
    "pnp_routes",
    "profile_routes",
    "program_routes",
    "recommendation_routes",
    "self_document_routes",
    "self_routes",
    "simulation_routes",
    "strategy_routes",
]


def __getattr__(name):
    if name not in __all__:
        raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
    module = import_module(f"{__name__}.{name}")
    globals()[name] = module
    return module
