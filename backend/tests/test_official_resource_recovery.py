"""Observed IRCC source variations; no network and no production writes."""
from copy import deepcopy
import pytest
from backend.tests.test_official_resource_snapshots import draw_payload, draw_bundle
from app.services import official_resource_snapshots as snapshots


@pytest.mark.parametrize('value,expected', [
    ('October 28, 2026 at  10:00:00  UTC', '2026-10-28T10:00:00+00:00'),
    ('October 28th 2026 at10:00:00 UTC', '2026-10-28T10:00:00+00:00'),
    ('October 28,2026 1:00:00 UTC', '2026-10-28T01:00:00+00:00'),
    ('October 28, 2026 at 2026-10-28 10:00:00 UTC', '2026-10-28T10:00:00+00:00'),
    ('October 28, 2026 at 15:00:00 AM UTC', None),
    ('28 octobre 2026 à undefined', None),
    ('Invalid Date à undefined', None),
])
def test_observed_clock_variants_do_not_invent_instants(value, expected):
    payload=draw_payload()
    payload['rounds'][0]['drawDateTime']=value
    _,rows=snapshots.validate_bundle(draw_bundle(payload=payload))
    assert rows[0]['draw_at_utc']==expected


@pytest.mark.parametrize('language',['en','fr'])
def test_historical_contradiction_counted_current_record_retained(language):
    payload=draw_payload(language)
    old=deepcopy(payload['rounds'][0])
    old.update(drawNumber='9001',drawDate='2025-07-22',drawDateTime='July 12, 2025 at 16:27:45 UTC')
    old['DrawText1']=old['DrawText1'].replace('9002','9001')
    payload['rounds'].append(old)
    manifest,rows=snapshots.validate_bundle(draw_bundle(language,payload=payload))
    assert [r['round'] for r in rows]==['9002']
    assert manifest['normalization']=={'source_record_count':2,'collapsed_source_variants':0,'excluded_historical_records':1}
    old['drawDate']='2026-07-22'
    with pytest.raises(snapshots.SnapshotRejected):
        draw_bundle(language,payload=payload)


def test_mismatched_duplicate_iso_clock_rejected():
    payload=draw_payload()
    payload['rounds'][0]['drawDateTime']='October 28, 2026 at 2026-10-27 10:00:00 UTC'
    with pytest.raises(snapshots.SnapshotRejected):
        draw_bundle(payload=payload)
