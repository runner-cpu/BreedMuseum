import { describe, expect, it } from 'vitest';
import { breeds } from '@/data/breeds';
import { getBreedMetadata, getBreedSource } from '@/data/breedMetadata';
import { NATIONAL_PROTECTED_BEE_NAMES, NATIONAL_PROTECTED_BREED_NAMES } from '@/data/nationalProtectionList';

describe('official protection metadata', () => {
  it('contains exactly the 271 livestock and poultry names from Announcement 940', () => {
    expect(new Set(NATIONAL_PROTECTED_BREED_NAMES).size).toBe(271);
    expect(NATIONAL_PROTECTED_BREED_NAMES).toEqual(
      expect.arrayContaining([
        '独龙牛',
        '青海毛驴',
        '新疆准噶尔双峰驼',
        '敖鲁古雅驯鹿',
        '吉林梅花鹿',
        '河田鸡',
        '麻旺鸭',
        '向海飞鹅',
      ]),
    );
  });

  it('matches only the twelve bee names in section 18 of the official PDF, retaining both sources', () => {
    const names = [
      '北方中蜂', '华南中蜂', '华中中蜂', '云贵高原中蜂', '长白山中蜂', '海南中蜂',
      '滇南中蜂', '阿坝中蜂', '西藏中蜂', '巴塘中蜂', '东北黑蜂', '新疆黑蜂',
    ];
    expect(NATIONAL_PROTECTED_BEE_NAMES).toEqual(names);
    const bees = breeds.filter(b => b.category === '蜂');
    expect(bees.filter(b => getBreedMetadata(b).protectionStatus === 'national-list').map(b => b.name).sort()).toEqual(names.sort());
    for (const bee of bees.filter(b => names.includes(b.name))) {
      expect(getBreedMetadata(bee)).toMatchObject({
        sourceIds: ['moa-notice-940', 'nahs-catalog-2024'], verifiedAt: '2026-12-13',
      });
      expect(getBreedMetadata({ ...bee, category: '其他' }).protectionStatus).toBe('unverified');
    }
    expect(getBreedSource('moa-notice-940')?.pdfUrl).toContain('P020251029501084845543.pdf');
  });

  it('resolves at least one source for every runtime record', () => {
    for (const breed of breeds) {
      const metadata = getBreedMetadata(breed);
      expect(metadata.sourceIds.length, breed.name).toBeGreaterThan(0);
      expect(metadata.sourceIds.every((id) => getBreedSource(id)), breed.name).toBe(true);
    }
  });

  it('does not claim unmatched legacy records are nationally protected', () => {
    const breed = breeds.find((item) => item.name === '东北民猪');
    expect(breed).toBeDefined();
    expect(getBreedMetadata(breed!).protectionStatus).toBe('unverified');
  });
});
