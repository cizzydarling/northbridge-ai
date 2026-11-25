import test from 'node:test';
import assert from 'node:assert/strict';
import { preparationDestination, preparationSections, filterDocumentRecords, participantCounts, documentRecordKind } from './src/utils/preparationWorkspace.js';
test('preparation navigation preserves case and unrelated deep links without passing sensitive text', () => {
  const location = {
    search: '?case_id=9&pathway=study&source=profile&content=private&context=private&additional_instructions=private&preparation=tools'
  };
  const next = new URL(preparationDestination(location, '/documents/review', 11), 'https://test.invalid');
  assert.equal(next.searchParams.get('case_id'), '11');
  assert.equal(next.searchParams.get('pathway'), 'study');
  assert.equal(next.searchParams.get('source'), 'profile');
  for (const key of ['content', 'context', 'additional_instructions', 'preparation']) assert.equal(next.searchParams.has(key), false);
  assert.equal(preparationSections.length, 7);
});
test('roadmap is a view of the existing preparation route', () => {
  assert.equal(preparationDestination({
    search: '?case_id=3&source=dashboard'
  }, '/self/application?preparation=roadmap'), '/self/application?case_id=3&source=dashboard&preparation=roadmap');
});
test('document checklist rows never imply a file or verified evidence', () => {
  assert.equal(documentRecordKind({
    completed: true,
    file_name: null
  }), 'checklist');
  assert.equal(documentRecordKind({
    file_name: 'synthetic.pdf'
  }), 'file');
  const rows = [{
    id: 1,
    document_name: 'Identity',
    file_name: null,
    completed: true,
    member_id: 4,
    category: 'participant'
  }, {
    id: 2,
    document_name: 'Study note',
    file_name: 'synthetic.pdf',
    completed: false,
    member_id: null,
    category: 'general'
  }];
  assert.deepEqual(filterDocumentRecords(rows, {
    status: 'file'
  }).map(r => r.id), [2]);
  assert.deepEqual(filterDocumentRecords(rows, {
    status: 'checklist'
  }).map(r => r.id), [1]);
  assert.deepEqual(filterDocumentRecords(rows, {
    status: 'marked',
    participant: '4',
    category: 'participant',
    query: ' identity '
  }).map(r => r.id), [1]);
  assert.deepEqual(filterDocumentRecords(rows, {
    query: 'not present'
  }), []);
  assert.equal(rows.length, 2);
});
test('selected participants are explicit; legal family size is never derived', () => {
  const counts = participantCounts({
    family_size: 99,
    members: [{
      participation: 'self'
    }, {
      participation: 'accompanying'
    }, {
      participation: 'non_accompanying'
    }, {
      participation: 'unknown'
    }]
  });
  assert.deepEqual(counts, {
    selected: 4,
    accompanying: 1,
    nonAccompanying: 1,
    unknown: 1
  });
  assert.equal(Object.hasOwn(counts, 'familySize'), false);
  assert.equal(participantCounts({
    family_size: 4
  }), null);
});
