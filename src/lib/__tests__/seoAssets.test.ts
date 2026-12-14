import { readFileSync } from 'node:fs';
import { catalogDocuments, catalogNameIndex } from '../../../tasks/catalog-pages';
import { breeds } from '@/data/breeds';
import { COLLECTION_SUMMARY } from '@/data/collectionSummary';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const publicPath = (name: string) => resolve(process.cwd(), 'public', name);

describe('static discovery assets', () => {
  it.each(['robots.txt', 'sitemap.xml', 'site.webmanifest', 'privacy.html'])('%s exists and is non-empty', (name) => {
    const content = readFileSync(publicPath(name), 'utf8');
    expect(content.trim().length).toBeGreaterThan(20);
  });

  it('describes the public assistant and current image inventory', () => {
    const html = readFileSync(publicPath('privacy.html'), 'utf8');
    const { visibleTotal, total } = COLLECTION_SUMMARY;
    expect(html).toContain(`历史外链（${visibleTotal} 条）`);
    expect(html).toContain(`无图档案（${total - visibleTotal} 条）`);
    expect(html).toContain('浏览器本地检索');
    expect(html).toContain('./audit/breed-images.csv');
  });

  it('sitemap points at the public Pages origin and independently requestable documents', () => {
    const sitemap = readFileSync(publicPath('sitemap.xml'), 'utf8');
    expect(sitemap).toContain('runner-cpu.github.io/BreedMuseum');
    expect(sitemap).toContain('https://runner-cpu.github.io/BreedMuseum/audit/');
    expect(sitemap).toContain('https://runner-cpu.github.io/BreedMuseum/privacy.html');
    expect(sitemap).not.toContain('#');
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
    const catalog = [...catalogDocuments().keys()].map(path => `/BreedMuseum/${path.replace(/index\.html$/, '')}`);
    expect(urls.sort()).toEqual(['/BreedMuseum/', '/BreedMuseum/audit/', '/BreedMuseum/privacy.html', ...catalog].sort());
  });

  it('links a reusable name index with record provenance and no photos or imprecise coordinates', () => {
    const index = catalogNameIndex();
    expect(catalogDocuments().get('catalog/index.html')).toContain('href="records.json"');
    expect(index.records.map(row => row.id)).toEqual(breeds.map(b => b.id));
    expect(index.records.filter(row => row.province === null)).toHaveLength(COLLECTION_SUMMARY.unverifiedProvince);
    expect(index.records.filter(row => row.protectionStatus === 'national-list')).toHaveLength(COLLECTION_SUMMARY.nationalProtectedMatches);
    expect(index.records.find(row => row.name === '北方中蜂')).toMatchObject({
      id: 'beifang-honey-bee', sourceIds: ['moa-notice-940', 'nahs-catalog-2024'], verifiedAt: '2026-12-13',
    });
    expect(index.records.every(row => row.sourceIds.every(id => Object.hasOwn(index.sources, id)))).toBe(true);
    expect(JSON.stringify(index.records)).not.toMatch(/"(image|story|latitude|longitude|performance|appearance)":/);
  });

  it('provides a printable lesson with sources, reproducible filters and a separate answer key', () => {
    const pages = catalogDocuments();
    expect(pages.get('catalog/index.html')).toContain('href="classroom.html"');
    const lesson = pages.get('catalog/classroom.html');
    expect(lesson).toContain('河南 2 条，海南 0 条');
    expect(lesson).toContain('蜂类 30 条，其中 12 条');
    expect(lesson).toContain('pdf#page=6');
    expect(lesson).toContain('compare?ids=dongbei-min-pig,hetian-chicken');
    expect(lesson).toContain('<details>');
  });

  it('publishes a script-free category directory with exactly one link for every record', () => {
    const pages = catalogDocuments();
    expect(pages.size).toBe(COLLECTION_SUMMARY.categories + 2);
    const documents = [...pages.values()].join('');
    const ids = [...documents.matchAll(/&amp;breed=([^"]+)/g)].map(match => decodeURIComponent(match[1]));
    expect(ids.sort()).toEqual(breeds.map(row => row.id).sort());
    expect(documents).not.toContain('<script');
    expect(pages.get('catalog/bee.html')).toContain('北方中蜂');
  });
});
