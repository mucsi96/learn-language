import { test, expect } from '../fixtures';
import { createCard, createKnownWords } from '../utils';

const SERVER_URL = 'http://localhost:8172';

function card(cardId: string, word: string, params: { cardType?: string; readiness?: string } = {}) {
  return {
    cardId,
    sourceId: 'goethe-a1',
    data: { word, translation: {}, forms: [], examples: [] },
    ...params,
  };
}

async function knownLemmas(): Promise<string[]> {
  const response = await fetch(`${SERVER_URL}/internal/known-lemmas`);
  expect(response.status).toBe(200);
  return (await response.json()).lemmas;
}

test('lists known words and vocabulary cards in any state as match keys', async ({ page }) => {
  await createKnownWords([{ word: 'gehen' }]);
  await createCard(card('goethe-a1_haus', 'das Haus', { readiness: 'DRAFT' }));
  await createCard(card('goethe-a1_freuen', '(sich) freuen'));

  expect(await knownLemmas()).toEqual(['(sich) freuen', 'freuen', 'gehen', 'haus', 'sich freuen']);
});

test('lists a word that is both known and on a card once', async ({ page }) => {
  await createKnownWords([{ word: 'haus' }]);
  await createCard(card('goethe-a1_haus', 'das Haus'));

  expect(await knownLemmas()).toEqual(['haus']);
});

test('ignores cards that are not vocabulary', async ({ page }) => {
  await createCard(card('goethe-a1_grammar', 'Ich gehe nach Hause.', { cardType: 'GRAMMAR' }));

  expect(await knownLemmas()).toEqual([]);
});

test('is not served under the public api path', async ({ request, apiHeaders }) => {
  const response = await request.get('/api/internal/known-lemmas', { headers: apiHeaders });

  expect(response.status()).toBe(404);
});
