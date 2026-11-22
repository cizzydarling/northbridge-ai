from app.models.household_model import Household
from app.models.beta_feedback_model import BetaFeedback
from app.models.household_member_model import HouseholdMember
from app.models.application_case_model import ApplicationCase
from app.models.billing_transaction_model import BillingTransaction
from app.models.promo_code_model import PromoCode, PromoCodeRedemption
from app.models.language_assessment_model import LanguageAssessment, LanguageSelection
from app.models.billing_review_model import BillingReviewEvent
from app.models.rule_monitor_model import RuleSourceCheck, RuleSourceSnapshot, RuleSourceChange, RuleReviewDecision

from app.models.resource_shortlist_model import ResourceShortlist

from app.models.official_resource_snapshot_model import OfficialResourceSnapshot, OfficialResourceHead

# Register relationship targets explicitly instead of relying on route imports.
from app.models.user_models import User
from app.models.profile_model import Profile
from app.models.client_model import Client
from app.models.client_document_model import ClientDocument
from app.models.matter_model import Matter
from app.models.simulation_model import SavedSimulationScenario
from app.models.disclosure_acceptance_model import DisclosureAcceptance
from app.models.recommendation import Recommendation
from app.models.self_application_model import SelfApplication
from app.models.self_document_model import SelfDocument
from app.models.generated_document_model import GeneratedDocument
from app.models.career_match_models import SavedCareerJob
from app.models.citizenship_models import (
    CitizenshipQuestion, CitizenshipQuizAttempt, CitizenshipAnswer, LanguagePracticeSession,
)
