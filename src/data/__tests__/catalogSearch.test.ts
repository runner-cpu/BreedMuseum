import { describe, expect, it } from 'vitest';
import { breeds } from '@/data/breeds';
import { findBreedById, matchesBreedQuery } from '@/data/breedSearch';
import { getVerificationLevel } from '@/data/verification';
import { catalogOptions, filterCatalog, parseComparison } from '@/data/catalogSearch';
import { breedCsvRows } from '@/lib/export';
import { answerQuestion } from '@/lib/assistantAnswer';

const hetian = findBreedById('hetian-chicken')!;
const bee = breeds.find(b => b.name === '北方中蜂')!;
const filter = (query = '') => filterCatalog(new URLSearchParams(query));

describe('完整馆藏与图鉴口径', () => {
  it('preserves the visual default and exposes text records separately', () => {
    expect(filter()).toHaveLength(667);
    expect(filter('search=河田鸡')).toHaveLength(0);
    expect(filter('scope=all')).toHaveLength(1186);
    expect(filter('scope=all&search=河田鸡&category=鸡&protected=1')).toContain(hetian);
    expect(filter('scope=all&category=蜂')).toContain(bee);
    expect(filter('scope=all&search=beifang-honey-bee')).toEqual([bee]);
    expect(catalogOptions(true).provinces).not.toContain('待核验');
    expect(filter('category=蜂&province=待核验&level=极危')).toHaveLength(667);
  });
  it('keeps national listing separate from editorial risk and aliases', () => {
    expect(filter('protected=1')).toHaveLength(252);
    expect(filter('scope=all&protected=1')).toHaveLength(283);
    expect(filter('scope=all&category=蜂&protected=1')).toHaveLength(12);
    expect(getVerificationLevel(findBreedById('dongbei-min-pig')!)).toBe('editorial');
    expect(getVerificationLevel(hetian)).toBe('official');
  });
  it('ignores boilerplate in search and does not export it as evidence', () => {
    expect(matchesBreedQuery(bee, bee.appearance)).toBe(false);
    const [head, record, chicken] = breedCsvRows([bee, hetian]);
    expect(record[head.indexOf('体貌特征')]).toBe('');
    expect(record[head.indexOf('指标口径')]).toBe('暂无指标');
    expect(record[head.indexOf('来源ID')]).toContain('nahs-catalog-2024');
    expect(chicken[head.indexOf('来源ID')]).toContain('moa-notice-940');
    expect(chicken[head.indexOf('记录ID')]).toBe(hetian.id);
  });
  it('retains up to four known unique IDs in requested order', () => {
    const ids = [hetian.id, bee.id, 'nanyang-cattle', 'dongbei-min-pig'];
    expect(parseComparison(`unknown, ${ids[0]},${ids},${breeds[8].id}`)).toEqual(ids);
    expect(parseComparison(',,')).toEqual([]);
  });
  it('distinguishes protected bees, unverified bees and excluded silkworms', async () => {
    expect(await answerQuestion('蜂有多少条国家级保护名录记录')).toContain(' 12 条');
    expect(await answerQuestion('北方中蜂')).toContain('匹配国家级保护名录');
    expect(await answerQuestion('珲春黑蜂')).toContain('保护状态待核验');
    expect(await answerQuestion('蚕有多少条国家级保护名录记录')).toContain('未收录蚕');
  });
  it('resolves combined and protection counts before fuzzy name matches', async () => {
    const rows = breeds.filter(b => b.province === '云南' && b.category === '鸡');
    expect(await answerQuestion('云南有多少种鸡')).toContain(` ${rows.length} 条`);
    expect(await answerQuestion('国家级保护名录有多少条')).toContain(' 283 条');
    expect(await answerQuestion('总共多少条记录')).toMatch(/1,?186.*667/);
    expect(await answerQuestion('蜂')).toContain(` ${breeds.filter(b => b.category === '蜂').length} 条`);
    expect(await answerQuestion('北方中蜂')).not.toContain(bee.appearance);
    expect(await answerQuestion('东北民猪有什么特点？')).toContain('东北民猪属于猪');
    expect(await answerQuestion('河田鸡')).toContain('国家级保护名录');
  });
});
