import { breeds, categories, type Breed, type BreedCategory } from '../src/data/breeds';
import { breedSources } from '../src/data/breedSources';
import { getBreedMetadata } from '../src/data/breedMetadata';
import { COLLECTION_VERSION } from '../src/data/collectionSummary';
import { hasVerifiedCoordinates, UNVERIFIED_PROVINCE } from '../src/data/catalog';
import { hasBreedImage } from '../src/data/breedImage';

// Stable document names for classrooms, crawlers and browsers without JavaScript.
const slugs: Record<BreedCategory, string> = {
  猪: 'pig', 牛: 'cattle', 羊: 'sheep-goat', 鸡: 'chicken', 鸭: 'duck', 鹅: 'goose', 马: 'horse', 驴: 'donkey',
  骆驼: 'camel', 兔: 'rabbit', 鸽: 'pigeon', 鹿: 'deer', 蜂: 'bee', 特种畜禽: 'special', 其他: 'other',
};
const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const site = '中国地方畜禽品种数字博物馆';
const base = 'https://runner-cpu.github.io/BreedMuseum/catalog/';
const sources = `<p>名称依据可查阅<a href="${breedSources['nahs-catalog-2024'].url}">2024 年版名录</a>和<a href="${breedSources['moa-notice-940'].url}">农业农村部第 940 号公告</a>（<a href="${breedSources['moa-notice-940'].pdfUrl}">附件 PDF</a>）。本馆匹配公告中的 271 个畜禽品种和 12 个蜂品种，未收录蚕。未匹配的记录仍需核实保护状态。</p>`;

function documentHtml(file: string, heading: string, summary: string, body: string) {
  return `<!doctype html>
<html lang="zh-CN" id="top"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${heading} · ${site}</title><meta name="description" content="${summary}">
<link rel="canonical" href="${base}${file}"><link rel="stylesheet" href="../catalog.css"><link rel="icon" href="../brand/favicon.svg"></head>
<body><header><a href="../"><img alt="" width="36" height="36" src="../brand/museum-mark.svg">${site}</a></header>
<main>${file ? '<a href="./">← 全部类别</a>' : ''}<h1>${heading}</h1><p>${summary}</p>${body}
<footer>${sources}<p>文字目录可直接查阅、打印或用浏览器查找。点击品种名可打开互动百科，需要启用 JavaScript。</p>
<a href="./">品种目录</a>　<a href="../privacy.html#images">图片来源说明</a>　<a href="#top">返回顶部 ↑</a></footer></main></body></html>`;
}

function row(breed: Breed) {
  const meta = getBreedMetadata(breed);
  const labels = [];
  if (meta.sourceIds.includes('moa-notice-940')) labels.push('940 号公告');
  if (meta.sourceIds.includes('nahs-catalog-2024')) labels.push('2024 名录');
  if (meta.sourceIds.includes('breed-museum-legacy')) labels.push('项目整理');
  if (meta.sourceIds.includes('breed-museum-editorial')) labels.push('编辑补充');
  return `<tr><th scope="row"><a href="../#/encyclopedia?scope=all&amp;breed=${encodeURIComponent(breed.id)}">${escapeHtml(breed.name)}</a><small lang="en">${escapeHtml(breed.englishName)}</small></th><td>${escapeHtml(breed.province)}</td><td>${labels.join('、')}<small>${escapeHtml(meta.verifiedAt)}</small></td></tr>`;
}

// 参考答案取自同一批馆藏，实际地图口径另由浏览器测试覆盖。
function classroomSheet() {
  const listed = (row: Breed) => getBreedMetadata(row).protectionStatus === 'national-list';
  const bees = breeds.filter(row => row.category === '蜂');
  const countCattle = (province: string) => breeds.filter(row =>
    row.category === '牛' && row.province === province && hasBreedImage(row.image) && hasVerifiedCoordinates(row) && listed(row),
  ).length;
  const map = (province: string) => `../#/explore?category=牛&amp;lens=protect&amp;province=${province}`;
  return documentHtml('classroom.html', '一条记录能告诉我们什么？',
    '课堂任务单 · 约 10 分钟。两人一组，一人查阅，一人记录。完成三个任务，写下你的结论和证据。', `
    <div class="lesson">
      <p class="lesson-print">小组 ________________________　 日期 ________________________</p>
      <section><h2>01　同样的筛选，换个省份</h2>
        <p>在地图上选择“牛”和“国家级保护”，分别打开<a href="${map('河南')}">河南</a>和<a href="${map('海南')}">海南</a>。记下两地符合条件的记录数。能从这个结果判断当地有多少头牛吗？</p>
        <div class="answer-lines" aria-hidden="true"></div>
      </section>
      <section><h2>02　地图上看不到的蜂</h2>
        <p>翻阅<a href="bee.html">蜂类文字目录</a>，再打开<a href="../#/encyclopedia?scope=all&amp;category=蜂&amp;protected=1">保护名录筛选结果</a>。把两次的条数写下来。对照<a href="${breedSources['moa-notice-940'].pdfUrl}#page=6">公告附件第 6 页</a>，找出一个有名录依据却没有照片的品种。</p>
        <div class="answer-lines" aria-hidden="true"></div>
      </section>
      <section><h2>03　给展签选一句话</h2>
        <p>打开<a href="../#/compare?ids=dongbei-min-pig,hetian-chicken">东北民猪与河田鸡的对比表</a>。哪条记录的名称能在第 940 号公告里查到？写一句有依据的介绍，再写一个仍需核实的问题。</p>
        <div class="answer-lines" aria-hidden="true"></div>
      </section>
      <details><summary>查看参考答案</summary>
        <p>河南 ${countCattle('河南')} 条，海南 ${countCattle('海南')} 条。数值只统计本站在当前筛选下有图片链接的品种记录。要了解存栏量，还需要当地的调查数据。</p>
        <p>蜂类 ${bees.length} 条，其中 ${bees.filter(listed).length} 条匹配公告。北方中蜂就是一个例子。地图只展示有图片链接且可落点的记录。</p>
        <p>河田鸡可在公告附件第 5 页第十二项查到。东北民猪的保护状态还需核验。两者的生产性能都需要单独的资料支持。</p>
      </details>
      <p class="lesson-hint">可使用浏览器打印或保存为 PDF。打印版保留答题区并隐藏参考答案。互动地图和对比表需要启用 JavaScript。</p>
      <p class="lesson-print">在线查阅　${base}classroom.html</p>
    </div>`);
}

/** A standalone name index for reuse. No image URLs, points or narrative fields. */
export function catalogNameIndex() {
  return {
    schemaVersion: 1,
    collectionVersion: COLLECTION_VERSION,
    sources: breedSources,
    records: breeds.map(breed => {
      const { officialName, aliases, sourceIds, protectionStatus, verifiedAt } = getBreedMetadata(breed);
      return {
        id: breed.id,
        name: breed.name,
        englishName: breed.englishName,
        lookupName: officialName,
        aliases,
        category: breed.category,
        province: breed.province === UNVERIFIED_PROVINCE ? null : breed.province,
        protectionStatus,
        sourceIds,
        verifiedAt,
      };
    }),
  };
}

export function catalogDocuments() {
  const files = new Map<string, string>();
  const groups = categories.map(category => ({ category, records: breeds.filter(b => b.category === category) }))
    .sort((a, b) => b.records.length - a.records.length);
  const links = groups.map(({ category, records }) => {
    const file = `${slugs[category]}.html`;
    const images = records.filter(record => hasBreedImage(record.image)).length;
    const summary = `馆藏中归入“${category}”的记录共 ${records.length} 条，其中 ${images} 条有图片链接。表中列出记录名称、所属省份、名称来源和核对日期。`;
    const table = `<p><a href="../#/encyclopedia?scope=all&amp;category=${encodeURIComponent(category)}">在百科中筛选、对比与导出 ↗</a></p>
<table><thead><tr><th scope="col">品种名称</th><th scope="col">省份</th><th scope="col">资料依据</th></tr></thead><tbody>${records.map(row).join('\n')}</tbody></table>`;
    files.set(`catalog/${file}`, documentHtml(file, `${category} · 品种目录`, summary, table));
    return `<li><a href="${file}">${category}<span>${records.length} 条</span></a></li>`;
  });
  files.set('catalog/index.html', documentHtml('', '品种目录', `本馆收录 ${breeds.length.toLocaleString('zh-CN')} 条记录。选择以下 ${groups.length} 个类别中的一项，查看该类的全部名称和资料依据。`, `<p><a href="classroom.html">课堂任务单 · 查地图、比品种、核对公告</a></p><ul>${links.join('')}</ul><p><a href="records.json" download>下载名称索引（JSON）</a>，含记录 ID、别名、所属省份、名录匹配与来源。省份未知时为 null。索引不含图片和精确坐标。</p>`));
  files.set('catalog/classroom.html', classroomSheet());
  return files;
}
