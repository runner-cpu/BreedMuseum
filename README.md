# 中国地方畜禽品种数字博物馆 · BreedMuseum

[![Quality gate](https://github.com/runner-cpu/BreedMuseum/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/runner-cpu/BreedMuseum/actions/workflows/quality.yml)
[![Deploy Pages](https://github.com/runner-cpu/BreedMuseum/actions/workflows/deploy-pages.yml/badge.svg?branch=main)](https://github.com/runner-cpu/BreedMuseum/actions/workflows/deploy-pages.yml)

从家乡的品种出发，查一份名录，给展签写一句有依据的介绍。本馆收录 **1,186 条记录，覆盖 15 个类别**。网页可直接浏览，无须账号或后端配置。

[公开站点](https://runner-cpu.github.io/BreedMuseum/) · [网站说明书](docs/网站说明书.md) · [数据手册](docs/品种数据手册.md) · [本轮审计与对标报告](docs/项目多维审计与优化报告-2026-12-13.md) · [提交纠错](CONTRIBUTING.md)

## 从哪里开始

以下是本版相对站点根目录的路径。公开站点以 GitHub Pages 最近一次部署为准。

| 想做的事 | 打开路径 | 可以验证什么 |
| --- | --- | --- |
| 查一个品种 | `#/encyclopedia?scope=all&search=河田鸡` | 文字档案也能找到，详情可以打开公告原文和 PDF |
| 看家乡的牛 | `#/explore?category=牛&lens=protect&province=河南` | 省份速览只统计当前类别和镜头的交集。含多个品种的点可逐条切换 |
| 浏览有图展品 | `#/encyclopedia` | 默认 667 条有图片链接的记录，结果为空时可扩大到全部馆藏 |
| 复核蜂品种 | `#/encyclopedia?scope=all&category=蜂&protected=1` | 30 条蜂类记录中有 12 条与第 940 号公告匹配，可导出完整筛选结果 |
| 比较两条资料 | `#/compare?ids=dongbei-min-pig,hetian-chicken` | 可按原顺序分享、重载和导出，最多 4 条 |
| 在课堂使用 | `catalog/` 和 `catalog/classroom.html` | 15 类可打印文字目录，一张约 10 分钟的任务单，打印时隐藏参考答案 |
| 看统计或答题 | `#/dashboard` 和 `#/arcade` | 展开图表数据表，或参加找家、识图、知识问答 |

## 如何理解这些数字

- 全馆包含 687 条归一化历史记录和 499 条名录增量。增量条目缺少可靠描述时只展示已有信息。支持按中文名、英文名、别名、完整记录 ID 和已有正文搜索。
- 地图只展示有图且可落点的 667 条记录，聚为 202 个近似产区，覆盖 30 个省级行政区。全馆有 1,062 条省份已知，其中 375 条名录增量采用省会参考坐标。另有 124 条产区待核验。
- [农业农村部第 940 号公告](https://www.moa.gov.cn/govpublic/nybzzj1/202510/t20251029_6478525.htm)的匹配数按畜禽和蜂分别统计。全馆匹配 283 条，有图地图中 252 条。蚕尚未收录。编辑濒危标签、官方名录身份和图片授权分别核对。
- 667 条历史图片外链的可用性、品种身份和许可仍需逐张确认。本地已核验授权照片为 0 张。外链失效时显示类别示意图或资料待补提示。详见[图片索引](docs/品种图片索引.csv)和[隐私说明](public/privacy.html)。
- 在详情中可复制链接、查来源或前往 GitHub 提交带记录 ID 的纠错。CSV 在浏览器生成。馆藏助手在首次提问时才加载数据，使用本地规则作答。

## 使用名称索引

构建时会生成 `dist/catalog/records.json`，文字目录底部也能下载。文件包含 `schemaVersion`、基础版本 `collectionVersion`、来源字典 `sources` 和按馆藏顺序排列的 `records`。`lookupName` 是用于核对名录的名称，`protectionStatus` 是匹配结果。`unverified` 表示仍需核对，未知省份以 `null` 表示。每条记录的 `sourceIds` 可回查来源字典。索引不含图片、坐标和描述性正文。

构建后可在项目根目录列出匹配保护名录的蜂品种。

```js
const { records } = require('./dist/catalog/records.json');
const bees = records.filter(row => row.category === '蜂' && row.protectionStatus === 'national-list');
console.table(bees.map(({ id, name }) => ({ id, name })));
```

使用 `#/encyclopedia?scope=all&breed=beifang-honey-bee` 打开具体记录。把最后的 ID 换成任意索引条目的 `id` 即可。

## 本地开发

项目采用 React、TypeScript、Vite、HashRouter、Tailwind CSS、SVG 和 Recharts。CI 使用 Node.js 22 和 pnpm 11，本次本地复核使用 Node.js 24 与 pnpm 11。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

浏览器用例首次运行前执行 `pnpm exec playwright install chromium`。Windows、macOS 和 Linux 均可在项目根目录使用以下命令。

| 命令 | 用途 |
| --- | --- |
| `pnpm data:audit` | 运行数据契约与统计检查 |
| `pnpm docs:sync`、`pnpm docs:check` | 同步或只读核对三份文档中的统计段落及图片索引 |
| `pnpm run check` | 类型、Biome、Vitest、Pages 测试、文档、生产构建、包体预算及 Pages 包装 |
| `pnpm run check:all` | 在上一行基础上构建无后端测试站点，并运行桌面与移动端 Playwright |
| `pnpm build:pages`、`pnpm preview` | 构建完整静态发布目录 `dist/` 并本地预览，含审计索引、PDF 和 Markdown 报告及图片台账 |

本轮通过 38 个文件中的 184 项 Vitest 用例和 3 项 Node 测试。Playwright 共 54 个场景。默认的 Chromium 桌面与移动端通过 107 项，按设备条件跳过 1 项。详细结果和限制见[审计报告](docs/项目多维审计与优化报告-2026-12-13.md)。

如需复测 Firefox 桌面、WebKit 桌面和 WebKit 手机视口，可在项目根目录单独运行以下命令。刚运行完 `check:all` 时可复用 `dist-e2e/`，省略第二步。

```sh
pnpm exec playwright install firefox webkit
pnpm build:e2e
pnpm run e2e:cross
```

## 可打印资料

[网站说明书 PDF](docs/网站说明书.pdf) · [品种数据手册 PDF](docs/品种数据手册.pdf) · [审计与对标报告 PDF](docs/项目多维审计与优化报告-2026-12-13.pdf) · [一页课堂任务单](output/pdf/课堂任务单.pdf)

前 3 份文档由对应的 Markdown 生成。在已安装 `requirements-docs.txt` 依赖的环境中执行 `python tasks/md_to_pdf.py 网站说明书 品种数据手册 项目多维审计与优化报告-2026-12-13`。课堂任务单可单独打开 `catalog/classroom.html`，选择 A4 纸张并关闭浏览器页眉页脚后打印。

## 维护与发布

- 数据、名称归一化、保护映射和检索在 `src/data/`。图鉴与全馆查询由 `catalogSearch.ts` 管理。省域聚合在 `src/lib/geo/`。
- 交互页面在 `src/pages/`，路由在 `src/routes.tsx`，中英文界面在 `src/contexts/AppSettings.tsx`。静态目录和任务单由 `tasks/catalog-pages.ts` 根据同一批数据生成。
- 提交前阅读[贡献指南](CONTRIBUTING.md)。不要将历史外链视作可再分发资产。项目代码、馆藏文字、官方资料和照片的权利需分别确认。
- `main` 的部署流程先运行 [Quality gate](.github/workflows/quality.yml)，再运行 [Deploy Pages](.github/workflows/deploy-pages.yml)。发布目标为 GitHub Pages，仓库中需选择 GitHub Actions 作为 Pages 来源。

## 馆藏统计

<!-- data-summary:start -->
基础数据版本 2026-09-27。2026-12-13 按运行时归一化记录统计，含蜂类保护名录补核。

| 指标 | 实测值 |
| --- | --- |
| 馆藏条目 | 1186 |
| 唯一 ID / 名称 | 1186 / 1186 |
| 覆盖省份 | 31 |
| 分类 | 15 |
| 第 940 号公告畜禽名称匹配 | 271 / 271 |
| 第 940 号公告蜂品种名称匹配 | 12 / 12 |
| 全馆保护名录匹配合计 | 283 |
| 项目 SVG 占位图 | 519 |

| 类别 | 条目数 |
| --- | --- |
| 鸡 | 265 |
| 羊 | 206 |
| 牛 | 201 |
| 猪 | 176 |
| 鸭 | 70 |
| 马 | 53 |
| 兔 | 40 |
| 鹅 | 40 |
| 蜂 | 30 |
| 驴 | 24 |
| 鸽 | 21 |
| 特种畜禽 | 19 |
| 鹿 | 17 |
| 骆驼 | 13 |
| 其他 | 11 |

编辑濒危标签统计（非权威保护结论）：普通 421；易危 165；濒危 82；待核验 518。
<!-- data-summary:end -->
