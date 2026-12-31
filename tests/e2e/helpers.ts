import { expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import type { GameView, RoomView, ServerMessage } from '../../src/shared/protocol';

export interface Player {
  page: Page;
  /** 서버가 이 창에 보낸 모든 메시지. HTTP 응답도 함께 적는다. */
  log: string[];
  room: () => RoomView;
  game: () => GameView;
}

export async function newPlayer(browser: Browser, context?: BrowserContext): Promise<Player> {
  const page = await (context ?? (await browser.newContext())).newPage();
  const log: string[] = [];
  let last: RoomView | null = null;
  page.on('websocket', (ws) =>
    ws.on('framereceived', ({ payload }) => {
      const text = String(payload);
      log.push(text);
      if (!text.startsWith('{')) return;
      const message = JSON.parse(text) as ServerMessage;
      if (message.t === 'view') last = message.view;
    }),
  );
  page.on('response', async (r) => {
    if (r.url().includes('/api/') && r.request().method() === 'POST') log.push(await r.text().catch(() => ''));
  });
  return { page, log, room: () => last!, game: () => last!.game! };
}

/** 방을 만들고 번호로 들어와 비밀 배치 화면까지 간다. */
export async function meet(host: Player, guest: Player): Promise<string> {
  await host.page.goto('/');
  await host.page.getByRole('button', { name: '방 만들기' }).click();
  const code = (await host.page.locator('[data-code]').textContent())!;
  await guest.page.goto('/');
  await guest.page.locator('#code').fill(code);
  await guest.page.getByRole('button', { name: '들어가기' }).click();
  for (const p of [host, guest]) await expect(p.page.locator('.setup')).toBeVisible();
  return code;
}

/** 원하는 배치가 될 때까지 두 유령씩 자리를 바꾼다. 예: 'gggg bbbb' */
export async function arrange({ page }: Player, layout: string): Promise<void> {
  const want = [...layout.replace(/\s/g, '')].map((c) => (c === 'g' ? 'good' : 'bad'));
  const now = () => page.locator('[data-spot]').evaluateAll((all) => all.map((el) => (el as HTMLElement).dataset.kind));
  for (;;) {
    const kinds = await now();
    const a = kinds.findIndex((k, i) => k !== want[i]);
    if (a < 0) break;
    const b = kinds.findIndex((k, i) => k !== want[i] && k !== kinds[a]);
    await page.locator(`[data-spot="${a}"]`).click();
    await page.locator(`[data-spot="${b}"]`).click();
  }
  await page.getByRole('button', { name: '이대로 숨기기' }).click();
}

export async function begin(host: Player, guest: Player, layout = 'gggg bbbb', other = layout): Promise<[Player, Player]> {
  await arrange(host, layout);
  await arrange(guest, other);
  for (const p of [host, guest]) await expect(p.page.locator('.table')).toBeVisible();
  return host.game().iAmFirst ? [host, guest] : [guest, host];
}

/** 화면을 눌러 옮긴다. 칸 번호는 그 사람 쪽에서 본 번호다. */
export async function move(p: Player, from: number, to: number): Promise<void> {
  await expect(p.page.locator('.my-turn')).toBeVisible();
  const { turn } = p.game();
  await p.page.locator(`[data-cell="${from}"]`).click();
  await p.page.locator(`[data-cell="${to}"].target`).click();
  await expect.poll(() => p.game().turn).toBe(turn + 1);
}

/** 이 창이 받은 메시지 가운데, 아직 몰라야 할 상대의 정체가 들어 있는 것을 찾는다. */
export function leaks(p: Player): string[] {
  return p.log.filter((text) => {
    if (!text.startsWith('{')) return false;
    const message = JSON.parse(text) as ServerMessage;
    if (message.t !== 'view' || !message.view.game || message.view.game.phase === 'over') return false;
    return message.view.game.ghosts.some((g) => !g.mine && g.cell !== null && Object.keys(g).sort().join() !== 'cell,id,mine');
  });
}
