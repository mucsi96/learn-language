import { test, expect } from '../fixtures';
import { createSourceGroup } from '../utils';

test('lists the source groups by name and the card types', async ({ page }) => {
  await createSourceGroup({ id: 'swiss', name: 'Swiss German' });
  await createSourceGroup({ id: 'german', name: 'German' });

  const response = await fetch('http://localhost:8172/internal/word-sources');

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    sourceGroups: [
      { id: 'german', name: 'German' },
      { id: 'swiss', name: 'Swiss German' },
    ],
    cardTypes: ['VOCABULARY', 'SPEECH', 'GRAMMAR', 'SIMPLE'],
  });
});

test('is not served under the public api path', async ({ request, apiHeaders }) => {
  const response = await request.get('/api/internal/word-sources', { headers: apiHeaders });

  expect(response.status()).toBe(404);
});
