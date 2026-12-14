import { expect, test, type Page } from 'playwright/test';
import { readFileSync } from 'node:fs';
const placeholder = readFileSync('public/brand/breed-placeholder.svg');
const errors = new WeakMap<Page, string[]>();

test.beforeEach(async ({ page, baseURL }) => {
  const seen: string[] = []; errors.set(page, seen);
  const localOrigin = baseURL ? new URL(baseURL).origin : '';
  page.on('pageerror', error => seen.push(error.message));
  page.on('console', message => { if (message.type() === 'error') seen.push(message.text()); });
  // Breed photo providers are not part of deterministic UI acceptance.
  await page.route('**/*', route => {
    const request = route.request();
    if (new URL(request.url()).origin !== localOrigin && request.resourceType() === 'image') return route.fulfill({ contentType: 'image/svg+xml', body: placeholder });
    return route.continue();
  });
});
test.afterEach(async ({ page }) => { expect(errors.get(page)).toEqual([]); });

/**
 * 页面清单（本轮重设计后的全部页面）：
 * `/`（序厅首页）、`/explore`（地图探索）、`/arcade`（总览）、`/arcade/:game`（三台装置各自成页）、
 * `/compare`、已移除的 `/breed/:id` 与 `/about`、以及其他未知路径的 404。
 * 用例在 `reducedMotion: 'reduce'` 下运行：地图与互动装置走静态可验证分支，
 * 断言基于 DOM（计数、表格、按钮），不依赖帧动画。
 */
for (const path of [
  '/',
  '/explore',
  '/map',
  '/arcade',
  '/arcade/find-home',
  '/arcade/identify',
  '/arcade/quiz',
  '/dashboard',
  '/compare',
  '/about',
  '/breed/hetian-chicken',
  '/breed/not-a-real-breed',
  '/not-a-route',
]) {
  test('public route ' + path + ' loads without backend', async ({ page, baseURL }) => {
    await page.goto('/#' + path);
    await expect(page.locator('main h1')).toHaveCount(1);
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page).not.toHaveTitle(/React|Vite/);
    const description = page.locator('meta[name="description"]').last();
    await expect(description).toHaveAttribute('content', /.+/);
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    // 舞台配色必须跟主题走：浅色模式下内容区不能还是黑的
    const tone = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--stage').trim());
    expect(tone).toMatch(/^#[0-9a-f]{6}$/i);
    if (path === '/not-a-route') {
      await expect(page.getByRole('heading', { name: '页面未找到' })).toBeVisible();
      expect(page.url()).toContain('/not-a-route');
    }
    if (path === '/about' || path.startsWith('/breed/')) {
      await expect(page.getByRole('heading', { name: '页面未找到' })).toBeVisible();
    }
  });
}

/** 旧路由必须重定向到首页序厅，不能 404（已发布外链兼容）。地图旧入口保留为探索页别名。 */
for (const legacy of ['/pasture', '/recommend', '/ai', '/home']) {
  test('legacy route ' + legacy + ' redirects to the museum foyer', async ({ page }) => {
    await page.goto('/#' + legacy);
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.locator('main h1')).toBeVisible();
  });
}

test('dashboard route exposes interactive collection charts', async ({ page }) => {
  await page.goto('/#/dashboard');
  await expect(page.getByRole('heading', { name: '看见地方品种的分布与缺口' })).toBeVisible();
  await expect(page.getByRole('region', { name: '馆藏品种区域分布图' }).getByRole('button').first()).toBeVisible();
  const categoryChart = page.getByRole('img', { name: '馆藏类别构成环形图' });
  await expect(categoryChart.locator('.recharts-pie-sector path')).toHaveCount(14);
  const heading = await page.locator('main h1').evaluate(node => {
    const style = getComputedStyle(node);
    return { color: style.color, fontSize: parseFloat(style.fontSize) };
  });
  expect(heading.color).toBe('rgb(247, 242, 230)');
  expect(heading.fontSize).toBeGreaterThanOrEqual(28);
  await expect(page.getByRole('img', { name: '保护名录匹配横向条形图' })).toBeVisible();
  await expect(page.getByRole('img', { name: '省份馆藏数量排名图' })).toBeVisible();
  await expect(page.getByRole('region', { name: '馆藏核心指标' }).getByText('国家级保护匹配')).toBeVisible();
});

test('home introduces the museum and guides visitors into exploration', async ({ page }) => {
  await page.goto('/#/');
  await expect(page.getByRole('heading', { name: /中国地方畜禽.*品种数字博物馆/ })).toBeVisible();
  // 首页恢复为完整叙事：数据看板、类别速览、五种入口、精选品种与关于都在。
  await expect(page.getByRole('heading', { name: '核心数据看板' })).toBeVisible();
  if ((page.viewportSize()?.width ?? 0) >= 1366) {
    await expect(page.locator('.foyer-numbers')).toBeInViewport({ ratio: 1 });
  }
  await expect(page.getByRole('heading', { name: '品种类别速览' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '五种进入方式' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '精选品种' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '关于本项目' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: '搜索馆藏品种' })).toBeVisible();
  await expect(page.getByRole('button', { name: '搜索', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '开始探索' }).click();
  await expect(page).toHaveURL(/#\/explore$/);
  await expect(page.getByRole('heading', { name: '地图探索' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByText(/已收录\s*1,?186\s*条地方畜禽品种记录/)).toBeVisible();
});

test('explore route exposes category filters and a focused map', async ({ page }) => {
  await page.goto('/#/explore');
  await expect(page.getByRole('heading', { name: '地图探索' })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: '品种分布地图' })).toHaveCount(1);
  const filters = page.getByRole('group', { name: '按畜种筛选' });
  await expect(filters).toBeVisible();
  // 14 个有带图记录的类别 + “全部”；“蜂”目前没有可浏览记录，不再作为空入口出现。
  await expect(filters.getByRole('button')).toHaveCount(15);
  await expect(filters.getByRole('button', { name: '蜂' })).toHaveCount(0);
  await filters.getByRole('button', { name: '鸡' }).click();
  await expect(filters.getByRole('button', { name: '鸡' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/条落点/)).toBeVisible();
  // 筛选写回地址栏：刷新/分享仍能回到同一视图
  await expect(page).toHaveURL(/category=/);
});

test('map headings and legends leave room for geography on small screens', async ({ page, isMobile }) => {
  await page.setViewportSize(isMobile ? { width: 320, height: 640 } : { width: 820, height: 760 });
  if (!isMobile) await page.addInitScript(() => localStorage.setItem('museum_lang', 'en'));
  await page.goto('/#/explore');
  await expect(page.locator('#explore-map-title')).toBeVisible();
  const heading = await page.locator('.museum-map-heading').boundingBox();
  const map = await page.locator('.museum-map-canvas svg[data-lens]').boundingBox();
  const legend = await page.locator('.museum-map-canvas div[role="group"]').first().boundingBox();
  expect(heading!.height).toBeLessThan(116);
  expect(map!.height).toBeGreaterThan(190);
  expect(legend!.y).toBeGreaterThanOrEqual(map!.y + map!.height - 1);
  expect(await page.locator('main').evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
});

test('explore lenses stack with the category filter instead of replacing it', async ({ page }) => {
  await page.goto('/#/explore');
  const filters = page.getByRole('group', { name: '按畜种筛选' });
  const lenses = page.getByRole('group', { name: '地图镜头' });
  await expect(lenses.getByRole('button')).toHaveCount(3);
  await filters.getByRole('button', { name: '牛' }).click();
  await lenses.getByRole('button', { name: '国家级保护' }).click();
  // 两条筛选轴都要保留：类别按钮仍按下，镜头按钮也按下，地址栏同时带参数。
  await expect(filters.getByRole('button', { name: '牛' })).toHaveAttribute('aria-pressed', 'true');
  await expect(lenses.getByRole('button', { name: '国家级保护' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/category=/);
  await expect(page).toHaveURL(/lens=protect/);
  await expect(page.getByText(/已叠加「牛」类别筛选/)).toBeVisible();
  // 地图画布必须真的只保留「牛 + 保护」的点位，而不是所有保护点位。
  const markers = await page.locator('.museum-map-canvas g[role="button"]').count();
  const headline = await page.locator('.museum-map-total').innerText();
  expect(headline).toMatch(/条落点/);
  expect(markers).toBeGreaterThan(0);
  expect(markers).toBeLessThan(108);
});

test('explore explains an empty lens and category combination', async ({ page }) => {
  await page.goto('/#/explore');
  const filters = page.getByRole('group', { name: '按畜种筛选' });
  const lenses = page.getByRole('group', { name: '地图镜头' });
  // 鸭 + 濒危之窗：馆藏里没有同时满足两条的记录。
  await filters.getByRole('button', { name: '鸭' }).click();
  await lenses.getByRole('button', { name: '濒危之窗' }).click();
  await expect(page.getByRole('status').filter({ hasText: '没有可落点记录' })).toBeVisible();
  // 详情卡不能同时展示一条与筛选无关的品种
  await expect(page.locator('.museum-detail h2')).toHaveCount(0);
  // 提供退出空态的两个方向
  await page.getByRole('button', { name: '清除类别筛选' }).click();
  await expect(page.locator('.museum-map-empty')).toHaveCount(0);
});

test('explore keeps an empty province in focus until explicitly cleared', async ({ page }) => {
  const params = new URLSearchParams({ category: '牛', lens: 'protect', province: '海南', breed_id: 'nanyang-cattle' });
  await page.goto(`/#/explore?${params}`);
  await expect(page.getByRole('status').filter({ hasText: '海南' })).toContainText('暂无符合当前条件的落点');
  await expect(page.locator('.museum-detail h2')).toHaveCount(0);
  await page.getByRole('button', { name: '清除省份选择' }).click();
  await expect(page).toHaveURL(/category=.*lens=protect$/);
  await expect(page.locator('.museum-detail h2')).toHaveCount(1);
  await expect(page.locator('.museum-map-empty')).toHaveCount(0);
  await expect(page.getByText(/地图仅展示有图记录/)).toBeVisible();
});

test('explore limits the brief and a conflicting breed link to the selected province and lens', async ({ page }) => {
  const params = new URLSearchParams({ category: '牛', lens: 'protect', province: '河南', breed_id: 'ebian-cattle' });
  await page.goto(`/#/explore?${params}`);
  const brief = page.getByRole('region', { name: '河南 省份速览' });
  await expect(brief).toContainText('落点 2 · 保护 2');
  await expect(page.locator('.museum-detail-meta dd').first()).toHaveText('河南');
  await expect(page.locator('.museum-detail h2')).toHaveText(/南阳牛|郏县红牛/);
});

test('a multi-breed dashboard point preserves the exact map selection', async ({ page }) => {
  await page.goto('/#/dashboard');
  const point = page.getByRole('region', { name: '馆藏品种区域分布图' })
    .getByRole('button', { name: /产区，[2-9]\d* 个品种/ }).first();
  await point.press('Enter');
  await expect(page).toHaveURL(/#\/explore\?province=.+&breed_id=.+/);
  const id = new URLSearchParams(new URL(page.url()).hash.split('?')[1]).get('breed_id');
  await expect(page.locator('.museum-map-canvas g[role="button"][aria-pressed="true"]')).toHaveCount(1);
  const choices = page.getByRole('combobox', { name: /同一产区的品种/ });
  await expect(choices).toHaveValue(id!);
  const [other] = await choices.selectOption({ index: 1 });
  expect(other).not.toBe(id);
  await expect(page).toHaveURL(new RegExp(`breed_id=${other}$`));
  await page.reload();
  await expect(choices).toHaveValue(other);
  await page.getByRole('button', { name: '在百科查看' }).click();
  await expect(page).toHaveURL(new RegExp(`breed=${other}$`));
});

test('explore drops province params that contain no browsable records', async ({ page }) => {
  await page.goto('/#/explore?province=' + encodeURIComponent('待核验'));
  // 无效省份不能把页面留在“已选省份但没有任何落点”的状态
  await expect(page.locator('[aria-label*="省份速览"]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '品种分布地图' })).toBeVisible();
});

test('explore category filters keep the map focused', async ({ page }) => {
  await page.goto('/#/explore');
  const filters = page.getByRole('group', { name: '按畜种筛选' });
  await filters.getByRole('button', { name: '全部' }).click();
  await expect(filters.getByRole('button', { name: '全部' })).toHaveAttribute('aria-pressed', 'true');
  await filters.getByRole('button', { name: '牛' }).click();
  await expect(filters.getByRole('button', { name: '牛' })).toHaveAttribute('aria-pressed', 'true');
});

test('encyclopedia illustrated view omits records without images', async ({ page }) => {
  await page.goto('/#/encyclopedia');
  const search = page.getByRole('searchbox', { name: /搜索百科品种/ });
  await search.fill('河田鸡');
  await expect(page.getByRole('button', { name: /河田鸡/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: '没有匹配的品种' })).toBeVisible();
});

test('encyclopedia search opens a breed detail panel', async ({ page }) => {
  await page.goto('/#/encyclopedia');
  const search = page.getByRole('searchbox', { name: /搜索百科品种/ });
  await search.fill('东北民猪');
  await page.getByRole('button', { name: /东北民猪/ }).first().click();
  await expect(page).toHaveURL(/#\/encyclopedia\?.*breed=dongbei-min-pig/);
  await expect(page.getByRole('dialog', { name: '东北民猪详情' })).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('heading', { name: '东北民猪', level: 2 })).toBeVisible();
});

test('assistant button supports free two-dimensional movement without opening', async ({ page }) => {
  await page.goto('/#/');
  const button = page.getByRole('button', { name: '打开馆藏助手' });
  const before = await button.boundingBox();
  expect(before).not.toBeNull();
  await page.mouse.move(before!.x + before!.width / 2, before!.y + before!.height / 2);
  await page.mouse.down();
  await page.mouse.move(before!.x + before!.width / 2 - 100, before!.y + before!.height / 2 + 50);
  await page.mouse.up();
  const after = await button.boundingBox();
  expect(after).not.toBeNull();
  expect(after!.x).toBeLessThan(before!.x - 50);
  expect(after!.y).toBeGreaterThan(before!.y + 30);
  await expect(page.getByRole('button', { name: '打开馆藏助手' })).toBeVisible();
});

test('removed breed archive route remains a true 404', async ({ page }) => {
  await page.goto('/#/breed/hetian-chicken');
  await expect(page.getByRole('heading', { name: '页面未找到' })).toBeVisible();
  await expect(page.getByText('/breed/hetian-chicken', { exact: true })).toBeVisible();
});

test('arcade overview hands out one entrance per exhibit', async ({ page }) => {
  await page.goto('/#/arcade');
  await expect(page.getByRole('heading', { name: '互动厅 · 三台展教装置' })).toBeVisible();
  const entrances = page.getByRole('link', { name: /进场/ });
  await expect(entrances).toHaveCount(3);
  // 总览页不渲染任何装置本体：一台都不许挤在这里
  await expect(page.getByRole('group', { name: '在地图上选择省份作答' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: '选择答案' })).toHaveCount(0);
});

test('each arcade exhibit is its own page and switches without going back', async ({ page }) => {
  await page.goto('/#/arcade/find-home');
  await expect(page.getByRole('heading', { name: '找家挑战' })).toBeVisible();
  // 作答方式已改为在真实地图上点省份，而不是一排固定按钮。
  await page.getByRole('group', { name: '在地图上选择省份作答' }).getByRole('button').first().click();
  await expect(page.getByText(/答对了|方向不对/)).toBeVisible();
  // 从找家直接换到问答，不必回总览
  await page.getByRole('navigation', { name: '切换展教装置' }).getByRole('link', { name: '知识问答' }).click();
  await expect(page).toHaveURL(/#\/arcade\/quiz$/);
  await expect(page.getByRole('heading', { name: '知识问答' })).toBeVisible();
  await page.getByRole('group', { name: '选择答案' }).getByRole('button').first().click();
  await expect(page.getByRole('link', { name: /查看「.+」详情/ })).toBeVisible();
  // 第三台：识图改用馆藏图片出题，答后标明图片核验边界
  await page.getByRole('navigation', { name: '切换展教装置' }).getByRole('link', { name: '识图挑战' }).click();
  await expect(page.getByRole('img', { name: '待猜类别的馆藏配图' })).toBeVisible();
  await page.getByRole('group', { name: '选择类别' }).getByRole('button').first().click();
  await expect(page.getByText(/这张配图关联的档案是.*图片中的品种身份待核验/)).toBeVisible();
});

test('an unknown exhibit falls back to the arcade overview', async ({ page }) => {
  await page.goto('/#/arcade/not-a-game');
  await expect(page).toHaveURL(/#\/arcade$/);
  await expect(page.getByRole('heading', { name: '互动厅 · 三台展教装置' })).toBeVisible();
});

/** 主题开关在桌面顶栏、移动端在抽屉里；两种视口都能拿到同一个菜单。 */
async function chooseTheme(page: Page, label: RegExp) {
  const trigger = page.getByRole('button', { name: '切换主题', exact: true });
  const openMenu = page.getByRole('button', { name: '打开导航菜单', exact: true });
  // Wait for the header to mount before deciding whether the mobile sheet is needed.
  await expect(trigger.or(openMenu).first()).toBeVisible();
  if (!await trigger.isVisible()) await openMenu.click();
  await trigger.click();
  await page.getByRole('menuitem', { name: label }).click();
  await expect(page.getByRole('menu')).not.toBeVisible();
}

/** 用一个十六进制底色算相对亮度，判断「浅底 / 深底」。 */
async function stageLuminance(page: Page): Promise<number> {
  return page.evaluate(() => {
    const hex = getComputedStyle(document.documentElement).getPropertyValue('--stage').trim();
    const value = hex.replace('#', '');
    const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
    const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  });
}

test('settings and navigation work when the browser denies all local storage access', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage disabled', 'SecurityError'); },
    });
  });
  await page.goto('/#/');
  await expect(page.locator('main h1')).toBeVisible();
  await chooseTheme(page, /深色模式/);
  await expect(page.locator('html')).toHaveClass(/dark/);
  // On phones the navigation sheet stays open after selecting the theme.
  await page.getByRole('navigation').getByRole('link', { name: '地图探索', exact: true }).click();
  await expect(page.getByRole('heading', { name: '品种分布地图' })).toBeVisible();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('theme switch repaints the stage instead of leaving it black', async ({ page }) => {
  await page.goto('/#/');

  await chooseTheme(page, /浅色模式/);
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  const lightStage = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--stage').trim(),
  );
  const lightLuminance = await stageLuminance(page);
  // 浅色舞台必须是亮底：不能出现「切了浅色还是黑的」
  expect(lightLuminance).toBeGreaterThan(0.6);
  // 页面正文颜色也必须跟着换（否则就是「黑底黑字」）
  const bodyColor = await page.evaluate(() => getComputedStyle(document.body).color);
  expect(bodyColor).not.toMatch(/rgba?\(255,\s*255,\s*255/);

  await chooseTheme(page, /深色模式/);
  await expect(page.locator('html')).toHaveClass(/dark/);
  const darkStage = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--stage').trim(),
  );
  const darkLuminance = await stageLuminance(page);
  expect(darkLuminance).toBeLessThan(0.1);
  expect(lightStage).not.toBe(darkStage);
});

test('dashboard page exposes collection coverage and quality summaries', async ({ page }) => {
  await page.goto('/#/dashboard');
  await expect(page.getByRole('heading', { name: '看见地方品种的分布与缺口' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '数据覆盖度' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '保护与风险' })).toBeVisible();
  await expect(page.getByRole('region', { name: '馆藏核心指标' }).getByText('有图记录', { exact: true })).toBeVisible();
});

test('mobile navigation and search focus their own controls and restore focus on Escape', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto('/#/');
  const navButton = page.getByRole('button', { name: '打开导航菜单' });
  const searchButton = page.getByRole('button', { name: '打开品种搜索' });
  await navButton.click();
  const menu = page.getByRole('dialog');
  // 导航为 6 项：首页 / 地图探索 / 品种百科 / 数据看板 / 互动厅 / 品种对比
  await expect(menu.getByRole('navigation').getByRole('link')).toHaveCount(6);
  await expect(menu.getByRole('navigation').getByRole('link').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).not.toBeVisible();
  await expect(navButton).toBeFocused();
  await searchButton.click();
  await expect(menu.getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(searchButton).toBeFocused();
});

test('offline notice preserves the current page', async ({ page }) => {
  await page.goto('/#/arcade');
  await expect(page.locator('main h1')).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByRole('status', { name: '当前处于离线状态' })).toBeVisible();
  await expect(page.locator('main h1')).toBeVisible();
  await page.context().setOffline(false);
});

test('home search opens text records and gives visitors primary sources and a correction link', async ({ page }) => {
  await page.goto('/#/');
  const search = page.getByRole('searchbox', { name: '搜索馆藏品种' });
  await search.fill('河田鸡');
  await search.press('Enter');
  await expect(page).toHaveURL(/encyclopedia\?scope=all&search=/);
  await page.getByRole('button', { name: '查看河田鸡' }).click();
  const detail = page.getByRole('dialog', { name: '河田鸡详情' });
  await expect(detail.getByText('文字档案 · 暂无照片')).toBeVisible();
  await expect(detail.getByRole('link', { name: /^中华人民共和国农业农村部公告第940号/ })).toHaveAttribute('href', /moa\.gov\.cn\/.*6478525\.htm$/);
  await expect(detail.getByRole('link', { name: /^PDF .*第940号/ })).toHaveAttribute('href', /moa\.gov\.cn\/.*845543\.pdf$/);
  await expect(detail.getByRole('link', { name: /提交资料纠错/ })).toHaveAttribute('href', /issues\/new\?.*hetian-chicken/);
  await expect(detail.getByRole('link', { name: '在地图中查看' })).toHaveCount(0);
});

test('a missing image can be recovered by expanding scope without losing filters', async ({ page }) => {
  await page.goto('/#/encyclopedia?protected=1&search=河田鸡');
  await page.getByRole('button', { name: /查看全部馆藏中的 1 条匹配/ }).click();
  await expect(page.getByRole('checkbox', { name: '国家级保护名录' })).toBeChecked();
  await expect(page.getByRole('searchbox', { name: '搜索百科品种' })).toHaveValue('河田鸡');
  await expect(page.getByRole('button', { name: '查看河田鸡' })).toBeVisible();
});

test('bee records disclose the limits of the protection index and missing profile', async ({ page }) => {
  await page.goto('/#/encyclopedia?scope=all');
  await page.getByRole('button', { name: '蜂', exact: true }).click();
  await expect(page.getByText('匹配 30 条', { exact: true })).toBeVisible();
  const protection = page.getByRole('checkbox', { name: '国家级保护名录' });
  await protection.click();
  await expect(protection).toBeChecked();
  await expect(page).toHaveURL(/protected=1/);
  await expect(page.getByText('匹配 12 条', { exact: true })).toBeVisible();
  await page.getByRole('searchbox', { name: '搜索百科品种' }).fill('beifang-honey-bee');
  await expect(page.getByText('匹配 1 条', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: '查看北方中蜂' }).click();
  const detail = page.getByRole('dialog');
  await expect(detail.getByText('beifang-honey-bee', { exact: true })).toBeVisible();
  await expect(detail.getByText(/12 个蜂品种/)).toBeVisible();
  await expect(detail.getByText('国家级保护名录', { exact: true })).toBeVisible();
  await expect(detail.getByRole('link', { name: /^中华人民共和国农业农村部公告第940号/ })).toBeVisible();
  await expect(detail.getByRole('link', { name: /PDF 第 6 页/ })).toHaveAttribute('href', /P020251029501084845543\.pdf#page=6$/);
  await expect(detail.getByText(/体貌、性能与故事资料待补充/)).toBeVisible();
  await expect(detail.getByRole('link', { name: '在地图中查看' })).toHaveCount(0);
});

test('editorial records do not receive national listing badges by default', async ({ page }) => {
  await page.goto('/#/encyclopedia?search=东北民猪');
  const card = page.getByRole('article').filter({ hasText: '东北民猪' }).first();
  await expect(card.getByText('编辑整理')).toBeVisible();
  await card.getByRole('button', { name: '查看东北民猪' }).click();
  await expect(page.getByRole('dialog').getByText('保护状态待核验')).toBeVisible();
});

test('Escape restores the list position, page size and triggering card', async ({ page }) => {
  await page.goto('/#/encyclopedia');
  const cards = page.getByRole('article');
  await expect(cards).toHaveCount(24);
  await page.getByRole('button', { name: /加载更多/ }).click();
  await expect(cards).toHaveCount(48);
  const trigger = cards.nth(27).getByRole('button').first();
  await trigger.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(cards).toHaveCount(48);
  await expect(trigger).toBeFocused();
  await expect(trigger).toBeInViewport();
});

test('comparison discloses its four breed limit and supports removing a selection', async ({ page }) => {
  await page.goto('/#/encyclopedia');
  const cards = page.getByRole('article');
  for (let i = 0; i < 4; i++) await cards.nth(i).getByRole('button', { name: '加入对比' }).click();
  const fifth = cards.nth(4).getByRole('button', { name: '对比已满' });
  await expect(fifth).toBeDisabled();
  await cards.nth(0).getByRole('button', { name: '已加入' }).click();
  await expect(cards.nth(4).getByRole('button', { name: '加入对比' })).toBeEnabled();
  await page.getByRole('link', { name: /已选对比 3/ }).first().click();
  await expect(page).toHaveURL(/compare\?ids=/);
  await expect(page.getByRole('table').getByRole('columnheader')).toHaveCount(4);
});

test('shared comparison keeps order on reload and normalizes unknown and duplicate IDs', async ({ page }) => {
  await page.goto('/#/compare?ids=dongbei-min-pig,missing,dongbei-min-pig,hetian-chicken');
  await expect(page).toHaveURL(/ids=dongbei-min-pig(?:,|%2C)hetian-chicken$/);
  await page.reload();
  await expect(page.getByRole('table').getByRole('link')).toHaveText(['东北民猪', '河田鸡']);
  await page.getByRole('button', { name: '移除东北民猪' }).click();
  await expect(page).toHaveURL(/ids=hetian-chicken$/);
  await page.getByRole('button', { name: '清空对比' }).click();
  await expect(page).toHaveURL(/#\/compare$/);
  await expect(page.getByText('还没有选择品种')).toBeVisible();
});

test('CSV contains all matches, including later pages and their provenance', async ({ page }) => {
  await page.goto('/#/encyclopedia?scope=all&protected=1');
  await expect(page.getByRole('article')).toHaveCount(24);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出 CSV' }).click();
  const file = await download;
  const csv = readFileSync(await file.path(), 'utf8');
  expect(csv).toMatch(/^\uFEFF记录ID,品种名称,.*核对日期,来源ID/);
  expect(csv.match(/moa-notice-940/g)).toHaveLength(283);
  expect(csv).toContain('beifang-honey-bee,北方中蜂');
  expect(csv).toContain('hetian-chicken,河田鸡');
});

test('clipboard fallback contains the complete detail URL and fits narrow screens', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/encyclopedia?scope=all&protected=1&breed=hetian-chicken');
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '复制链接' }).click();
  await expect(dialog.getByRole('textbox', { name: /请手动复制链接/ })).toHaveValue(page.url());
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  const close = dialog.getByRole('button', { name: '关闭详情' });
  const copy = dialog.getByRole('button', { name: '复制链接' });
  const [a, b] = await Promise.all([close.boundingBox(), copy.boundingBox()]);
  expect(Math.abs(a!.y - b!.y)).toBeLessThan(5);
  await close.click();
  await expect(page).toHaveURL(/scope=all&protected=1$/);
});

test('province selection and dashboard metrics lead to the indicated results', async ({ page, isMobile }) => {
  await page.goto('/#/');
  const picker = page.getByRole('combobox', { name: '按省份浏览展品' });
  await picker.selectOption('四川');
  const atlas = page.locator('.foyer-atlas');
  const colors = await atlas.locator('path[role=link]').evaluateAll(paths => paths.map(path => getComputedStyle(path).fill));
  expect(new Set(colors).size).toBe(10);
  if (!isMobile) {
    await atlas.locator('path[aria-label^="新疆"]').hover();
    await expect(atlas.locator('.foyer-region-count')).toHaveText('新疆 · 32 条');
    await expect(picker).toHaveValue('新疆');
    await page.mouse.move(0, 0);
    await expect(picker).toHaveValue('四川');
  }
  await page.getByRole('link', { name: '查看展品', exact: true }).click();
  await expect(page.locator('main select').first()).toHaveValue('四川');
  await expect(page.getByRole('article').first()).toContainText('四川');
  await page.goto('/#/dashboard');
  await page.locator('summary').filter({ hasText: '保护名录匹配横向条形图' }).click();
  await expect(page.getByRole('table', { name: /保护名录匹配横向条形图/ })).toContainText('252');
  await page.getByRole('region', { name: '馆藏核心指标' }).getByText('国家级保护匹配').click();
  await expect(page).toHaveURL(/encyclopedia\?protected=1/);
  await expect(page.getByText('匹配 252 条', { exact: true })).toBeVisible();
});

test('local assistant ignores composing Enter and restores keyboard focus', async ({ page }) => {
  await page.goto('/#/');
  const launcher = page.getByRole('button', { name: '打开馆藏助手' });
  await launcher.click();
  const question = page.getByRole('textbox', { name: '向馆藏助手提问' });
  await expect(question).toBeFocused();
  await question.fill('河田鸡');
  await question.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await expect(question).toHaveValue('河田鸡');
  await question.press('Enter');
  await expect(page.getByText(/河田鸡属于鸡/)).toBeVisible();
  await question.press('Escape');
  await expect(launcher).toBeFocused();
});

test('320px English navigation, home title and catalog fit the viewport', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('museum_lang', 'en'));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/');
  await expect(page.getByRole('searchbox', { name: 'Search the collection' })).toBeVisible();
  const fits = (node: Element) => node.scrollWidth <= node.clientWidth + 1;
  expect(await page.locator('header').first().evaluate(fits)).toBe(true);
  expect(await page.locator('main h1').evaluate(fits)).toBe(true);
  await page.goto('/#/encyclopedia?scope=all');
  await expect(page.getByRole('article').first()).toBeVisible();
  expect(await page.locator('main').evaluate(fits)).toBe(true);
});

test('the static catalog is readable with scripts disabled, including all text-only bee entries', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL, viewport: { width: 320, height: 640 } });
  try {
    await page.goto('/');
    await page.getByRole('link', { name: '查阅品种文字目录' }).click();
    await expect(page.locator('main li')).toHaveCount(15);
    await page.getByRole('link', { name: /蜂\s*30 条/ }).click();
    await expect(page).toHaveURL(/catalog\/bee.html$/);
    await expect(page.locator('tbody tr')).toHaveCount(30);
    const record = page.getByRole('row').filter({ hasText: '北方中蜂' });
    await expect(record).toContainText('2024 名录');
    await expect(record.getByRole('link')).toHaveAttribute('href', /scope=all&breed=beifang-honey-bee/);
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /BreedMuseum\/catalog\/bee.html$/);
  } finally { await page.close(); }
});


test('the classroom worksheet and its references work without JavaScript', async ({ browser, baseURL, viewport }) => {
  const page = await browser.newPage({ baseURL, viewport, javaScriptEnabled: false });
  try {
    await page.goto('/catalog/');
    await page.getByRole('link', { name: /课堂任务单/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('一条记录能告诉我们什么？');
    await expect(page.getByText(/河南 2 条，海南 0 条/)).not.toBeVisible();
    await page.getByText('查看参考答案').click();
    await expect(page.getByText(/河南 2 条，海南 0 条/)).toBeVisible();
    await expect(page.getByRole('link', { name: '蜂类文字目录' })).toHaveAttribute('href', 'bee.html');
    await page.emulateMedia({ media: 'print' });
    await expect(page.getByText(/河南 2 条，海南 0 条/)).not.toBeVisible();
  } finally {
    await page.close();
  }
});
