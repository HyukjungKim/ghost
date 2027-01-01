import { expect, test } from '@playwright/test';
import { begin, meet, move, newPlayer, type Player } from './helpers';

/** 화면이 내려고 한 소리를 차례로 적는다. */
async function listen(p: Player): Promise<string[]> {
  const heard: string[] = [];
  await p.page.exposeFunction('heard', (name: string) => heard.push(name));
  await p.page.addInitScript(() => document.addEventListener('sound', (e) => (window as unknown as { heard: (n: string) => void }).heard((e as CustomEvent<string>).detail)));
  return heard;
}

test('어떤 유령을 옮기든, 쪽지를 붙이든, 탈출할 수 있게 되든 소리로는 알 수 없다', async ({ browser }) => {
  // 같은 길을 한 번은 착한 유령이, 한 번은 나쁜 유령이 간다.
  const play = async (layout: string) => {
    const [host, guest] = [await newPlayer(browser), await newPlayer(browser)];
    const heard = new Map([[host, await listen(host)], [guest, await listen(guest)]]);
    await meet(host, guest);
    const [first, second] = await begin(host, guest, layout);
    for (const list of heard.values()) list.length = 0;
    const path = [25, 24, 18, 12, 6, 0];
    for (let i = 1; i < path.length; i++) {
      await move(first, path[i - 1], path[i]);
      await move(second, i % 2 ? 31 : 30, i % 2 ? 30 : 31);
    }
    await expect(first.page.locator('[data-escape]')).toHaveCount(layout[0] === 'g' ? 1 : 0);
    const before = heard.get(first)!.length;
    await first.page.locator('[data-cell="2"]').click();
    await first.page.locator('[data-mark=bad]').click();
    await expect(first.page.locator('.piece .tag')).toHaveCount(1);
    expect(heard.get(first)!.length).toBe(before);
    return [heard.get(first), heard.get(second)];
  };
  const [good, bad] = await Promise.all([play('gggg bbbb'), play('bbbb gggg')]);
  expect(good).toEqual(bad);
  expect(good[0]).toContain('step');
});

test('소리 설정은 새로고침해도 남고, 실제로 모든 소리 파일을 받아 풀 수 있다', async ({ browser }) => {
  const p = await newPlayer(browser);
  const files = new Set<string>();
  p.page.on('request', (r) => r.url().includes('.mp3') && files.add(r.url()));
  await p.page.goto('/');
  await p.page.getByRole('button', { name: '소리 설정' }).click();
  await p.page.getByRole('switch', { name: '배경 음악' }).click();
  await p.page.reload();
  await p.page.getByRole('button', { name: '소리 설정' }).click();
  await expect(p.page.getByRole('switch', { name: '배경 음악' })).toHaveAttribute('aria-checked', 'false');
  await expect(p.page.getByRole('switch', { name: '효과음' })).toHaveAttribute('aria-checked', 'true');
  await p.page.getByRole('switch', { name: '배경 음악' }).click();
  // 효과음 16개, 밤·벽난로·초침, 첫 곡
  await expect.poll(() => files.size).toBe(20);
  const lengths = await p.page.evaluate(async (urls) => {
    const context = new AudioContext();
    return Promise.all(urls.map(async (url) => (await context.decodeAudioData(await (await fetch(url)).arrayBuffer())).duration));
  }, [...files]);
  expect(Math.min(...lengths)).toBeGreaterThan(0.1);
});
