import { expect, test } from '@playwright/test';
import { arrange, begin, leaks, meet, move, newPlayer } from './helpers';

test('창 2개로 배치부터 탈출, 다시 보기, 재대결까지. 중간에 새로고침과 끊김을 겪는다', async ({ browser }, info) => {
  const [host, guest] = [await newPlayer(browser), await newPlayer(browser)];
  await meet(host, guest);
  const [first, second] = await begin(host, guest, 'gggg bbbb');
  const shot = (name: string, p = first) => p.page.screenshot({ path: info.outputPath(`${name}.png`) });

  // 서로 자기 유령이 아래에 보이고, 상대 유령은 모두 같은 모습이다.
  for (const p of [host, guest]) {
    expect(p.game().ghosts.filter((g) => g.mine).every((g) => g.cell! >= 24)).toBe(true);
    await expect(p.page.locator('.piece.theirs use[href="#ghost-hidden"]')).toHaveCount(8);
    await expect(p.page.locator('.piece.mine use[href="#ghost-good"]')).toHaveCount(4);
    await expect(p.page.locator('.piece.mine use[href="#ghost-bad"]')).toHaveCount(4);
  }

  // 의심 메모는 나에게만 보이고, 상대에게는 아무 메시지도 가지 않는다.
  const quietBefore = second.log.filter((t) => t.startsWith('{')).length;
  await first.page.locator('[data-cell="1"]').click();
  await first.page.locator('[data-mark=bad]').click();
  await expect(first.page.locator('.piece .tag')).toHaveCount(1);
  await first.page.waitForTimeout(500);
  expect(second.log.filter((t) => t.startsWith('{')).length).toBe(quietBefore);
  await expect(second.page.locator('.piece .tag')).toHaveCount(0);

  // 정해진 한마디가 두 사람 모두에게 뜬다.
  await first.page.getByRole('button', { name: '상대에게 한마디' }).click();
  await shot('talk');
  await first.page.getByRole('button', { name: '정말 잡을 거야?' }).click();
  await expect(second.page.locator('.strip.them .bubble')).toHaveText('정말 잡을 거야?');
  await expect(first.page.locator('.strip.me .bubble')).toBeVisible();
  await expect(first.page.getByRole('heading', { name: '내 차례' })).toBeVisible();
  await shot('bubble', second);

  await move(first, 25, 24);
  await move(second, 28, 22);

  // 새로고침해도 같은 자리, 같은 판, 메모까지 그대로다.
  await first.page.reload();
  await expect(first.page.locator('.my-turn')).toBeVisible();
  await expect(first.page.locator('.piece .tag')).toHaveCount(1);
  await expect(first.page.locator('.piece')).toHaveCount(16);

  await move(first, 24, 18);

  // 상대 차례에 상대의 통신이 끊긴다. 남은 사람에게 알리고, 돌아오면 이어서 둔다.
  const { page } = second;
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, value: true }));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(first.page.getByText('자리를 비웠어요')).toBeVisible();
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, value: false }));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(first.page.getByText('함께 있어요')).toBeVisible();

  // 잡으면 정체가 두 사람 모두에게 공개된다. second의 22는 first 쪽에서 13이다.
  await move(second, 22, 16);
  await move(first, 26, 20);
  await move(second, 16, 15);
  await expect(first.page.locator('.reveal')).toContainText('내 달빛손님이 잡혔어요');
  await expect(second.page.locator('.reveal')).toContainText('잡은 유령은 달빛손님이었어요');
  await shot('reveal', second);
  await expect(first.page.locator('[data-shelf=them] use[href="#ghost-good"]')).toHaveCount(1);

  await move(first, 18, 12);
  await move(second, 25, 24);
  await move(first, 12, 6);
  await move(second, 24, 25);
  await move(first, 6, 0);
  // 도착한 직후에는 끝나지 않는다.
  await expect(first.page.locator('[data-escape]')).toHaveCount(0);
  await expect(second.page.getByText('상대 유령이 문 앞에 있어요')).toBeVisible();
  expect(first.game().phase).toBe('play');
  await move(second, 25, 24);
  await shot('escape');
  expect([leaks(host), leaks(guest)]).toEqual([[], []]);
  await first.page.getByRole('button', { name: '지금 탈출하기' }).click();

  await expect(first.page.getByText('이겼어요!')).toBeVisible();
  await expect(second.page.getByText('졌어요')).toBeVisible();
  await expect(first.page.getByText('내 추리 1개 중 1개 적중')).toBeVisible();
  await expect(second.page.getByText('내 추리')).toHaveCount(0);
  // 모든 정체 공개
  await expect(second.page.locator('.piece use[href="#ghost-hidden"]')).toHaveCount(0);
  await first.page.waitForTimeout(700);
  await shot('ending');
  await first.page.waitForTimeout(2600);
  await shot('over');
  await expect(first.page.locator('[data-step]')).toHaveText('0', { timeout: 6000 });
  await expect(first.page.locator('.piece')).toHaveCount(16);
  await first.page.waitForTimeout(2600);
  await shot('replay');
  const total = first.game().over!.moves.length;
  await expect(first.page.locator('[data-step]')).toHaveText(String(total), { timeout: 15_000 });
  await first.page.getByRole('button', { name: '다시 보기' }).click();
  await first.page.getByRole('button', { name: '건너뛰기' }).click();
  await expect(first.page.locator('[data-step]')).toHaveText(String(total));

  // 둘 다 눌러야 재대결. 선공이 바뀌고 전적이 남는다.
  await first.page.getByRole('button', { name: '한 판 더 하기' }).click();
  await expect(second.page.getByText('한 판 더 하자고 해요. 이번엔 내가 먼저예요')).toBeVisible();
  await shot('again', second);
  await second.page.getByRole('button', { name: '한 판 더 하기' }).click();
  for (const p of [first, second]) await expect(p.page.locator('.setup')).toBeVisible();
  await begin(host, guest);
  expect(second.game().iAmFirst).toBe(true);
  await expect(first.page.locator('[data-me]')).toHaveText('1승 0패');
  await expect(second.page.locator('[data-me]')).toHaveText('0승 1패');
  await expect(first.page.locator('.piece .tag')).toHaveCount(0);
  await move(second, 25, 19);
  expect([leaks(host), leaks(guest)]).toEqual([[], []]);
});

test('같은 브라우저의 창 2개로도 서로 다른 자리에 앉고, 새로고침하면 각자 제자리로 돌아온다', async ({ browser }) => {
  const context = await browser.newContext();
  const [host, guest] = [await newPlayer(browser, context), await newPlayer(browser, context)];
  await meet(host, guest);
  expect([host.room().seat, guest.room().seat]).toEqual([0, 1]);
  await begin(host, guest, 'gbgb gbgb', 'bbbb gggg');
  await guest.page.reload();
  await host.page.reload();
  await expect(host.page.locator('.piece')).toHaveCount(16);
  await expect(guest.page.locator('.piece')).toHaveCount(16);
  expect([host.room().seat, guest.room().seat]).toEqual([0, 1]);
});

test('방 번호만 아는 다른 기기는 끊긴 자리에 앉을 수 없고, 원래 창을 닫았던 사람은 돌아온다', async ({ browser }) => {
  const [host, guest] = [await newPlayer(browser), await newPlayer(browser)];
  const code = await meet(host, guest);
  await begin(host, guest);
  await guest.page.close();
  await expect(host.page.getByText('자리를 비웠어요')).toBeVisible();

  const stranger = await newPlayer(browser);
  await stranger.page.goto(`/?room=${code}`);
  await stranger.page.getByRole('button', { name: '들어가기' }).click();
  await expect(stranger.page.getByText('두 자리가 모두 찼어요')).toBeVisible();
  expect(stranger.log.join('')).not.toContain('ghosts');

  // 창을 닫았다가 같은 브라우저로 다시 연다.
  const back = await newPlayer(browser, guest.page.context());
  await back.page.goto('/');
  await back.page.getByRole('button', { name: `${code} 방으로 돌아가기` }).click();
  await expect(back.page.locator('.piece')).toHaveCount(16);
  expect(back.room().seat).toBe(1);
});

test('배치는 상대가 끝내기 전까지 고칠 수 있고, 무작위 배치는 늘 네 개씩이다', async ({ browser }) => {
  const [host, guest] = [await newPlayer(browser), await newPlayer(browser)];
  await meet(host, guest);
  const seen = new Set<string>();
  for (let i = 0; i < 8; i++) {
    await host.page.getByRole('button', { name: '무작위 배치' }).click();
    const kinds = await host.page.locator('[data-spot]').evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.kind));
    expect(kinds.filter((k) => k === 'good')).toHaveLength(4);
    seen.add(kinds.join());
  }
  expect(seen.size).toBeGreaterThan(2);
  await arrange(host, 'gggg bbbb');
  await expect(guest.page.getByText('준비를 마쳤어요')).toBeVisible();
  // 상대는 다 했다는 것만 안다.
  expect(guest.game()).toMatchObject({ theyPlaced: true, placed: null, ghosts: [] });
  await host.page.getByRole('button', { name: '배치 다시 고치기' }).click();
  await begin(host, guest, 'bbbb gggg', 'gbbg gbbg');
  expect(host.game().ghosts.filter((g) => g.mine && g.cell! < 30).every((g) => g.kind === 'bad')).toBe(true);
});

test('없는 방 번호는 알려 준다', async ({ browser }) => {
  const p = await newPlayer(browser);
  await p.page.goto('/');
  await p.page.locator('#code').fill('100001');
  await p.page.getByRole('button', { name: '들어가기' }).click();
  await expect(p.page.getByText('없는 방이에요')).toBeVisible();
});
