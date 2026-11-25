from datetime import date
from copy import deepcopy
from app.services.crs_assessment_service import review_crs_inputs
from backend.tests.test_current_crs import BASE

def language():
    return {'en':{'id':17,'status':'current','usable':True,'test_date':date(2026,11,1),
                  'skills':{key:{'benchmark':9} for key in ('listening','reading','writing','speaking')}}}

def test_explicit_ranking_declarations_win_without_overwriting_profile():
    profile={'age':28,'education':'bachelor'}
    snapshot=deepcopy(profile)
    result=review_crs_inputs({'ranking_facts':BASE},language(),as_of=date(2026,11,25),profile_context=profile)
    assert result['score']==469
    assert result['input_evidence']['facts']['age']==29
    assert result['input_evidence']['facts']['education']=='master'
    assert result['input_evidence']['origins']=={'age':'crs_declaration','education':'crs_declaration'}
    assert profile==snapshot

def test_profile_fallback_is_identified_not_promoted_to_qualified_education():
    facts=BASE|{'age':None,'education':None,'education_evidence_current':None}
    first=review_crs_inputs({'ranking_facts':facts},language(),as_of=date(2026,11,25),profile_context={'age':28,'education':'bachelor'})
    second=review_crs_inputs({'ranking_facts':facts},language(),as_of=date(2026,11,25),profile_context={'age':30,'education':'master'})
    assert first['score'] is None and second['score'] is None
    assert first['input_evidence']['origins']['education']=='profile_fallback'
    assert first['input_evidence']['facts']['education_evidence_current'] is None
    assert first['snapshot_hash']!=second['snapshot_hash']

def test_identical_explicit_declarations_ignore_irrelevant_profile_updates():
    one=review_crs_inputs({'ranking_facts':BASE},language(),as_of=date(2026,11,25),profile_context={'age':28,'education':'bachelor'})
    two=review_crs_inputs({'ranking_facts':BASE},language(),as_of=date(2026,11,25),profile_context={'age':45,'education':'doctorate'})
    assert one['snapshot_hash']==two['snapshot_hash']
    assert one['score']==two['score']==469

def test_calculation_fingerprint_distinguishes_rule_dates():
    one=review_crs_inputs({'ranking_facts':BASE},language(),as_of=date(2026,11,16))
    two=review_crs_inputs({'ranking_facts':BASE},language(),as_of=date(2026,11,17))
    assert one['ruleset_version']!=two['ruleset_version']
    assert one['snapshot_hash']!=two['snapshot_hash']

def test_empty_specific_declarations_do_not_mislabel_ignored_legacy_fields():
    result=review_crs_inputs({'ranking_facts':{},'age':45},language(),as_of=date(2026,11,25),profile_context={'age':28,'education':'bachelor'})
    assert result['input_evidence']['facts']['age']==28
    assert result['input_evidence']['origins']['age']=='profile_fallback'
    assert result['score'] is None
