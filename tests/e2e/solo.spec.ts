import { expect, test } from '@playwright/test';
import { think } from '../../src/game/bot';
import { arrange, leaks, newPlayer } from './helpers';

test('혼자서 배치부터 결말, 새 판까지 하고, 새로고침해도 이어진다. 컴퓨터의 정체도 끝까지 오지 않는다', async ({ browser }, info) => {
  test.setTimeout(150_000);
  const me = await newPlayer(browser);
  const { page } = me;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const shot = (name: string) => page.screenshot({ path: info.outputPath(`${name}.png`) });
  await page.goto('/');
  await shot('home');
  await page.getByRole('button', { name: '혼자 하기' }).click();
  await expect(page.getByText('준비를 마쳤어요')).toBeVisible();
  await arrange(me, 'gbgb bgbg');
  await expect(page.locator('.table')).toBeVisible();
  await expect(page.getByText('컴퓨터 상대')).toBeVisible();

  let reloaded = false;
  while (me.game().phase === 'play') {
    await expect.poll(() => me.game().myTurn || me.game().phase === 'over', { timeout: 15_000 }).toBe(true);
    const game = me.game();
    if (game.phase === 'over') break;
    if (game.turn >= 6 && !reloaded) {
      // 컴퓨터가 생각하는 사이에 새로고침해도 이어진다.
      reloaded = true;
      await page.reload();
      await expect(page.locator('.table')).toBeVisible();
      await shot('table');
    }
    const action = think(game, [], (n) => Math.floor(Math.random() * n));
    if (action.t === 'escape') await page.getByRole('button', { name: '지금 탈출하기' }).click();
    else if (action.t === 'move') {
      const from = game.ghosts.find((g) => g.id === action.id)!.cell;
      await page.locator(`[data-cell="${from}"]`).click();
      await page.locator(`[data-cell="${action.to}"].target`).click();
    }
    await expect.poll(() => me.game().turn).toBeGreaterThan(game.turn);
  }
  expect(leaks(me)).toEqual([]);
  await shot('over');

  await page.getByRole('button', { name: '한 판 더 하기' }).click();
  await expect(page.locator('.setup')).toBeVisible();
  expect(me.game().round).toBe(2);

  // 나갔다가 이어 하고, 처음부터 새로 할 수도 있다.
  const { code } = me.room();
  await page.getByRole('button', { name: '나가기' }).click();
  await shot('leave');
  await page.getByRole('button', { name: '나가기' }).last().click();
  await page.getByRole('button', { name: '혼자 하던 판 이어 하기' }).click();
  await expect(page.locator('.setup')).toBeVisible();
  expect(me.room().code).toBe(code);
  await page.getByRole('button', { name: '나가기' }).click();
  await page.getByRole('button', { name: '처음부터 새로 하기' }).click();
  await expect(page.locator('.setup')).toBeVisible();
  await expect.poll(() => me.room().code).not.toBe(code);

  // 다른 사람은 컴퓨터의 자리에 앉을 수 없다.
  const guest = await newPlayer(browser);
  await guest.page.goto(`/?room=${me.room().code}`);
  await guest.page.getByRole('button', { name: '들어가기' }).click();
  await expect(guest.page.getByText('두 자리가 모두 찼어요')).toBeVisible();
  expect(errors).toEqual([]);
});

test('혼자 하기를 시작해도 친구와 하던 방은 첫 화면에 그대로 남는다', async ({ browser }, info) => {
  const { page } = await newPlayer(browser);
  await page.goto('/');
  await page.getByRole('button', { name: '방 만들기' }).click();
  const code = (await page.locator('[data-code]').textContent())!;
  const guest = await newPlayer(browser);
  await guest.page.goto(`/?room=${code}`);
  await guest.page.getByRole('button', { name: '들어가기' }).click();
  await expect(page.locator('.setup')).toBeVisible();
  const exit = async () => {
    await page.getByRole('button', { name: '나가기' }).click();
    await page.getByRole('button', { name: '나가기' }).last().click();
  };
  await exit();
  await page.getByRole('button', { name: '혼자 하기' }).click();
  await expect(page.locator('.setup')).toBeVisible();
  await exit();
  await expect(page.getByRole('button', { name: '혼자 하던 판 이어 하기' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('both.png') });
  await page.getByRole('button', { name: `${code} 방으로 돌아가기` }).click();
  await expect(page.locator('.setup')).toBeVisible();
});
