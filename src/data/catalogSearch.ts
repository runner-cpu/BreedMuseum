import { breeds } from './breeds';
import { categories, endangeredLevels, provinces } from './catalog';
import { getBreedMetadata } from './breedMetadata';
import { findBreedById, matchesBreedQuery, sortBreedsByRelevance } from './breedSearch';
import { visibleBreeds, visibleCategories, visibleEndangeredLevels, visibleProvinces } from './visibleBreeds';

const illustrated = { categories: visibleCategories, provinces: visibleProvinces, levels: visibleEndangeredLevels };
const complete = {
  categories: categories.filter(item => breeds.some(b => b.category === item)),
  provinces: provinces.filter(item => breeds.some(b => b.province === item)),
  levels: endangeredLevels.filter(item => breeds.some(b => b.endangered === item)),
};
export const catalogOptions = (all: boolean) => all ? complete : illustrated;
const valid = (options: readonly string[], value: string | null) => value && options.includes(value) ? value : '';
const national = new Set(breeds.filter(b => getBreedMetadata(b).protectionStatus === 'national-list').map(b => b.id));

export function catalogFilters(params: URLSearchParams) {
  const all = params.get('scope') === 'all';
  const options = catalogOptions(all);
  return {
    all, options, search: params.get('search') || '', protectedOnly: params.get('protected') === '1',
    category: valid(options.categories, params.get('category')),
    province: valid(options.provinces, params.get('province')),
    level: valid(options.levels, params.get('level')),
  };
}

export function filterCatalog(params: URLSearchParams) {
  const { all, search, protectedOnly, category, province, level } = catalogFilters(params);
  const rows = (all ? breeds : visibleBreeds).filter(b =>
    (!category || b.category === category) && (!province || b.province === province) &&
    (!level || b.endangered === level) && (!protectedOnly || national.has(b.id)) && matchesBreedQuery(b, search));
  return sortBreedsByRelevance(rows, search);
}

export function parseComparison(raw: string): string[] {
  const ids = new Set<string>();
  for (const part of raw.split(',')) {
    const row = findBreedById(part.trim());
    if (row) ids.add(row.id);
    if (ids.size === 4) break;
  }
  return [...ids];
}
