import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  AUDIT_INDEX_HTML,
  CURRENT_AUDIT_MARKDOWN,
  CURRENT_AUDIT_PDF,
  AUDIT_REPORT_HTML,
  AUDIT_REPORT_MARKDOWN,
  BREED_IMAGE_INDEX_CSV,
  BREED_IMAGE_INDEX_PUBLISHED_NAME,
  REQUIRED_BRAND_ASSETS,
} from '../prepare-pages.mjs';

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const scriptPath = path.join(repositoryRoot, 'tasks', 'prepare-pages.mjs');

async function createBrandFixture(root, includeBuildBrand = false) {
  for (const asset of REQUIRED_BRAND_ASSETS) {
    await writeFile(path.join(root, 'public', 'brand', asset), '<svg>' + asset + '</svg>', 'utf8');
    if (includeBuildBrand) {
      await writeFile(path.join(root, 'dist', 'brand', asset), '<svg>' + asset + '</svg>', 'utf8');
    }
  }
}

test('prepares the public audit report and GitHub Pages metadata', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'breed-museum-pages-'));
  await mkdir(path.join(root, 'dist', 'assets'), { recursive: true });
  await mkdir(path.join(root, 'dist', 'brand'), { recursive: true });
  await mkdir(path.join(root, 'docs'), { recursive: true });
  await mkdir(path.join(root, 'public', 'brand'), { recursive: true });

  await writeFile(
    path.join(root, 'dist', 'index.html'),
    '<link rel="icon" href="./brand/favicon.svg"><script src="./assets/index.js"></script><link rel="stylesheet" href="./assets/index.css">',
    'utf8',
  );
  await writeFile(path.join(root, 'dist', 'assets', 'index.js'), 'console.log("site")', 'utf8');
  await writeFile(path.join(root, 'dist', 'assets', 'index.css'), 'body{}', 'utf8');
  await writeFile(
    path.join(root, 'docs', AUDIT_REPORT_HTML),
    '<main>audit<img src="../public/brand/museum-mark.svg"></main>',
    'utf8',
  );
  await writeFile(path.join(root, 'docs', AUDIT_REPORT_MARKDOWN), '# audit', 'utf8');
  const auditIndex = '<a href="2026-10.html">archive</a><a href="2026-12.md">current</a><a href="2026-12.pdf">pdf</a>';
  const pdf = Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n%%EOF', 'latin1');
  await writeFile(path.join(root, 'docs', AUDIT_INDEX_HTML), auditIndex);
  await writeFile(path.join(root, 'docs', CURRENT_AUDIT_PDF), pdf);
  await writeFile(path.join(root, 'docs', CURRENT_AUDIT_MARKDOWN), '# December');
  await writeFile(path.join(root, 'docs', BREED_IMAGE_INDEX_CSV), '品种ID,名称\n fixture-breed,夹具品种', 'utf8');
  const catalog = path.join(root, 'dist', 'catalog');
  await mkdir(catalog);
  await writeFile(path.join(catalog, 'index.html'), '<a href="classroom.html">lesson</a><a href="records.json">index</a>');
  await writeFile(path.join(catalog, 'classroom.html'), '<a href="../#/compare">compare</a>');
  await writeFile(path.join(catalog, 'records.json'), '{"records":[]}');
  await createBrandFixture(root, true);

  const result = spawnSync(process.execPath, [scriptPath, '--root', root], {
    encoding: 'utf8',
  });

  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.equal(
    await readFile(path.join(root, 'dist', 'audit', 'index.html'), 'utf8'),
    auditIndex,
  );
  assert.deepEqual(await readFile(path.join(root, 'dist', 'audit', '2026-12.pdf')), pdf);
  assert.equal(await readFile(path.join(root, 'dist', 'audit', '2026-12.md'), 'utf8'), '# December');
  assert.equal(
    await readFile(path.join(root, 'dist', 'audit', '2026-10.html'), 'utf8'),
    '<main>audit<img src="../public/brand/museum-mark.svg"></main>',
  );
  assert.equal(
    await readFile(path.join(root, 'dist', 'audit', AUDIT_REPORT_MARKDOWN), 'utf8'),
    '# audit',
  );
  assert.equal(
    await readFile(path.join(root, 'dist', 'audit', BREED_IMAGE_INDEX_PUBLISHED_NAME), 'utf8'),
    '品种ID,名称\n fixture-breed,夹具品种',
  );
  for (const asset of REQUIRED_BRAND_ASSETS) {
    assert.equal(
      await readFile(path.join(root, 'dist', 'public', 'brand', asset), 'utf8'),
      '<svg>' + asset + '</svg>',
    );
  }
  assert.equal(await readFile(path.join(root, 'dist', '.nojekyll'), 'utf8'), '');

  await writeFile(path.join(catalog, 'index.html'), '<a href="missing-category.html">broken link</a>');
  const broken = spawnSync(process.execPath, [scriptPath, '--root', root], { encoding: 'utf8' });
  assert.notEqual(broken.status, 0);
  assert.match(broken.stderr, /missing-category\.html/);

  // A previous successful build must not mask a missing or empty source PDF.
  await writeFile(path.join(catalog, 'index.html'), '<a href="records.json">index</a>');
  await writeFile(path.join(root, 'docs', CURRENT_AUDIT_PDF), '');
  const missingPdf = spawnSync(process.execPath, [scriptPath, '--root', root], { encoding: 'utf8' });
  assert.notEqual(missingPdf.status, 0);
  assert.ok(missingPdf.stderr.includes(CURRENT_AUDIT_PDF));
});

test('fails when the production build is incomplete instead of publishing partial Pages output', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'breed-museum-pages-incomplete-'));
  await mkdir(path.join(root, 'dist'), { recursive: true });
  await mkdir(path.join(root, 'docs'), { recursive: true });
  await mkdir(path.join(root, 'public', 'brand'), { recursive: true });
  await writeFile(path.join(root, 'dist', 'index.html'), '<main>site</main>', 'utf8');
  await writeFile(path.join(root, 'docs', AUDIT_REPORT_HTML), '<main>audit</main>', 'utf8');
  await writeFile(path.join(root, 'docs', AUDIT_REPORT_MARKDOWN), '# audit', 'utf8');
  await writeFile(path.join(root, 'docs', BREED_IMAGE_INDEX_CSV), '品种ID,名称', 'utf8');
  await createBrandFixture(root);

  const result = spawnSync(process.execPath, [scriptPath, '--root', root], {
    encoding: 'utf8',
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr + result.stdout, /required build artifact|production build/i);
});
