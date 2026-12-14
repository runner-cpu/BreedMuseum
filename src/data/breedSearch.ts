import { breeds, type Breed } from './breeds';
import { getBreedMetadata, hasProfileText } from './breedMetadata';

const byId = new Map(breeds.map((breed) => [breed.id, breed]));

/**
 * Normalise user input once at the search boundary. NFKC handles full-width
 * latin characters and removing whitespace makes pasted names predictable.
 * We intentionally do not invent pinyin or simplified/traditional aliases;
 * only names present in the reviewed metadata are searchable.
 */
export const normalizeBreedQuery = (value: string) =>
  value.normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/\s+/gu, '').trim();

const searchIndex = new Map<string, string[]>();
const contentIndex = new Map<string, string[]>();
for (const breed of breeds) {
  const metadata = getBreedMetadata(breed);
  searchIndex.set(
    breed.id,
    [breed.name, breed.englishName, metadata.officialName, ...metadata.aliases]
      .map(normalizeBreedQuery)
      .filter(Boolean),
  );
  contentIndex.set(
    breed.id,
    hasProfileText(breed) ? [breed.appearance, breed.performance, breed.story].map(normalizeBreedQuery).filter(Boolean) : [],
  );
}

export function findBreedById(id: string | null): Breed | null {
  if (!id) return null;
  return byId.get(id) ?? null;
}

/** CSV 中的完整 ID 可以回查，短片段只查真实名称，避免把 ID 拼音当作别名。 */
function nameRank(breed: Breed, needle: string): number {
  if (breed.id === needle) return 3;
  const values = searchIndex.get(breed.id) ?? (() => {
    const metadata = getBreedMetadata(breed);
    return [breed.name, breed.englishName, metadata.officialName, ...metadata.aliases]
      .map(normalizeBreedQuery)
      .filter(Boolean);
  })();
  if (values.includes(needle)) return 2;
  return values.some((value) => value.includes(needle)) ? 1 : 0;
}

/**
 * 名称/别名/英文名命中。
 */
export function matchesBreedNameQuery(breed: Breed, query: string): boolean {
  const needle = normalizeBreedQuery(query);
  if (!needle) return true;
  return nameRank(breed, needle) > 0;
}

/**
 * 搜索范围与《网站说明书》一致：名称命中之外，特征、性能与文化故事
 * 参与全文匹配。单字查询过于宽泛，全文匹配仅对 ≥2 字符的查询开放。
 */
export function matchesBreedQuery(breed: Breed, query: string): boolean {
  const needle = normalizeBreedQuery(query);
  if (!needle) return true;
  if (nameRank(breed, needle)) return true;
  if (needle.length < 2) return false;
  const content = contentIndex.get(breed.id);
  return content ? content.some((value) => value.includes(needle)) : false;
}

/**
 * 完整 ID、精确名称、部分名称、正文依次排列，同一层级保留馆藏顺序。
 */
export function sortBreedsByRelevance(list: Breed[], query: string): Breed[] {
  const needle = normalizeBreedQuery(query);
  if (!needle) return list;
  const tiers: Breed[][] = [[], [], [], []];
  for (const breed of list) tiers[nameRank(breed, needle)].push(breed);
  return tiers.reverse().flat();
}
