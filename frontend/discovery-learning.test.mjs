import test from 'node:test';
import assert from 'node:assert/strict';
import { canadaDestinations, destinationFor } from './src/content/canadaDestinations.js';
import { careerRecordKind, discoveryDestination, practiceSummary, safeOfficialLink } from './src/utils/discoveryWorkspace.js';
import { activeNavigation, workspaceNavigation } from './src/navigation/workspaceNavigation.js';
test('all thirteen destinations have original labels and explicit official settlement references', () => {
  assert.equal(canadaDestinations.length, 13);
  assert.equal(new Set(canadaDestinations.map(p => p.code)).size, 13);
  assert.deepEqual(canadaDestinations.filter(p => p.territory).map(p => p.code).sort(), ['NT', 'NU', 'YT']);
  for (const p of canadaDestinations) {
    assert.ok(p.en && p.fr);
    assert.equal(new URL(p.source).hostname, 'www.canada.ca');
    for (const key of ['score', 'salary', 'livingCost', 'eligibility']) assert.equal(Object.hasOwn(p, key), false);
  }
  assert.equal(destinationFor('Colombie-Britannique').code, 'BC');
  assert.equal(destinationFor('QC').code, 'QC');
  assert.equal(destinationFor('unknown'), null);
});
test('learning hub is an alternate entry; historical evidence link and active matching remain available', () => {
  const item = workspaceNavigation.flatMap(g => g.items).find(i => i.id === 'language');
  assert.equal(item.path, '/profile?section=language#language-evidence');
  assert.equal(item.workspacePath, '/profile?section=learning');
  assert.equal(activeNavigation({
    pathname: '/profile',
    search: '?section=learning&learning=education&case_id=7',
    hash: ''
  }).id, 'language');
  assert.equal(activeNavigation({
    pathname: '/profile',
    search: '?section=language',
    hash: '#language-evidence'
  }).id, 'language');
});
test('discovery handoffs retain case and unrelated query state while excluding private text and old panel state', () => {
  const target = new URL(discoveryDestination({
    search: '?case_id=4&source=profile&learning=education&section=learning&content=private&context=private'
  }, '/official-finders?tab=schools'), 'https://local.invalid');
  assert.equal(target.searchParams.get('case_id'), '4');
  assert.equal(target.searchParams.get('source'), 'profile');
  assert.equal(target.searchParams.get('tab'), 'schools');
  for (const key of ['learning', 'section', 'content', 'context']) assert.equal(target.searchParams.has(key), false);
});
test('official searches and occupational references are never counted as job postings', () => {
  assert.equal(careerRecordKind({
    kind: 'official_search',
    source: 'Job Bank'
  }), 'official_search');
  assert.equal(careerRecordKind({
    kind: 'occupation_reference'
  }), 'occupation_reference');
  assert.equal(careerRecordKind({
    kind: 'posting',
    source: 'Job Bank XML'
  }), 'posting');
  assert.equal(safeOfficialLink('javascript:alert(1)'), null);
  assert.equal(safeOfficialLink('https://user:secret@example.invalid/'), null);
  assert.equal(safeOfficialLink('/relative'), null);
  assert.equal(safeOfficialLink('https://www.jobbank.gc.ca/'), 'https://www.jobbank.gc.ca/');
});
test('practice summaries count actual recent records without inventing level, streak or benchmark', () => {
  assert.equal(practiceSummary(null), null);
  assert.deepEqual(practiceSummary([]), {
    recorded: 0,
    english: 0,
    french: 0
  });
  const rows = [{
    target_language: 'en',
    self_score: 100
  }, {
    target_language: 'fr',
    self_score: null
  }];
  assert.deepEqual(practiceSummary(rows), {
    recorded: 2,
    english: 1,
    french: 1
  });
  assert.equal(Object.hasOwn(practiceSummary(rows), 'clb'), false);
});
