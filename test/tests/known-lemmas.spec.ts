import { test, expect } from '../fixtures';
import { createCard, createKnownWords, createSourceGroup, setSourceGroup } from '../utils';

const KNOWN_LEMMAS_URL = 'http://localhost:8172/internal/known-lemmas';

function card(
  cardId: string,
  sourceId: string,
  word: string,
  params: { cardType?: string; readiness?: string } = {}
) {
  return { cardId, sourceId, data: { word, translation: {}, forms: [], examples: [] }, ...params };
}

async function knownLemmas(query: string): Promise<string[]> {
  const response = await fetch(`${KNOWN_LEMMAS_URL}?${query}`);
  expect(response.status).toBe(200);
  return (await response.json()).lemmas;
}

test('lists known words and the group cards of the type in any state as match keys', async ({ page }) => {
  const groupId = await createSourceGroup({ name: 'German' });
  await setSourceGroup('goethe-a1', groupId);
  await setSourceGroup('goethe-a2', groupId);
  await createKnownWords([{ word: 'gehen' }]);
  await createCard(card('goethe-a1_haus', 'goethe-a1', 'das Haus', { readiness: 'DRAFT' }));
  await createCard(card('goethe-a2_freuen', 'goethe-a2', '(sich) freuen'));

  expect(await knownLemmas(`groupId=${groupId}&cardType=VOCABULARY`)).toEqual([
    '(sich) freuen',
    'freuen',
    'gehen',
    'haus',
    'sich freuen',
  ]);
});

test('ignores cards outside the groups and cards of other types', async ({ page }) => {
  const groupId = await createSourceGroup({ name: 'German' });
  await setSourceGroup('goethe-a1', groupId);
  await createCard(card('goethe-a1_haus', 'goethe-a1', 'das Haus'));
  await createCard(card('goethe-a1_grammar', 'goethe-a1', 'Ich gehe nach Hause.', { cardType: 'GRAMMAR' }));
  await createCard(card('goethe-b1_zebra', 'goethe-b1', 'das Zebra'));

  expect(await knownLemmas(`groupId=${groupId}&cardType=VOCABULARY`)).toEqual(['haus']);
});

test('combines several groups', async ({ page }) => {
  const groupA = await createSourceGroup({ name: 'Group A' });
  const groupB = await createSourceGroup({ name: 'Group B' });
  await setSourceGroup('goethe-a1', groupA);
  await setSourceGroup('goethe-a2', groupB);
  await createCard(card('goethe-a1_haus', 'goethe-a1', 'das Haus'));
  await createCard(card('goethe-a2_baum', 'goethe-a2', 'der Baum'));

  expect(await knownLemmas(`groupId=${groupA}&groupId=${groupB}&cardType=VOCABULARY`)).toEqual([
    'baum',
    'haus',
  ]);
});

test('lists a word that is both known and on a card once', async ({ page }) => {
  const groupId = await createSourceGroup({ name: 'German' });
  await setSourceGroup('goethe-a1', groupId);
  await createKnownWords([{ word: 'haus' }]);
  await createCard(card('goethe-a1_haus', 'goethe-a1', 'das Haus'));

  expect(await knownLemmas(`groupId=${groupId}&cardType=VOCABULARY`)).toEqual(['haus']);
});

test('rejects a request without a group or a card type', async () => {
  const statuses = await Promise.all(
    ['cardType=VOCABULARY', 'groupId=german', 'groupId=german&cardType=WORDS'].map(
      async (query) => (await fetch(`${KNOWN_LEMMAS_URL}?${query}`)).status
    )
  );

  expect(statuses).toEqual([400, 400, 400]);
});

test('is not served under the public api path', async ({ request, apiHeaders }) => {
  const response = await request.get('/api/internal/known-lemmas?groupId=german&cardType=VOCABULARY', {
    headers: apiHeaders,
  });

  expect(response.status()).toBe(404);
});
