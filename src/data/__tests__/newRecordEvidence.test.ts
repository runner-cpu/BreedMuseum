import { expect, test } from 'vitest';
import { getBreedMetadata } from '../breedMetadata';
import { breeds } from '../breeds';

test('name-only new records do not invent threat assessments or performance scores', () => {
  const additions = breeds.filter(b => b.image === '/brand/breed-placeholder.svg' && b.endangered === '待核验');
  expect(additions).toHaveLength(518);
  for (const breed of additions) {
    expect(breed.endangered).toBe('待核验');
    expect(Object.values(breed.radar)).toEqual([null, null, null, null, null]);
    expect(getBreedMetadata(breed).metricBasis).toBe('not-available');
  }
});

test('editorial indicators depend on available scores even when a photo is missing or replaced', () => {
  const goat = breeds.find(b => b.name === '福清山羊')!;
  const bee = breeds.find(b => b.name === '北方中蜂')!;
  expect(getBreedMetadata(goat).metricBasis).toBe('editorial-normalized');
  expect(getBreedMetadata({ ...bee, image: '/images/breeds/example.jpg' }).metricBasis).toBe('not-available');
});
