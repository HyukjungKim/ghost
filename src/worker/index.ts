import { Room } from './room';

export { Room };

export interface Env {
  ROOMS: DurableObjectNamespace<Room>;
  ASSETS: Fetcher;
}

/** 치우치지 않는 0 이상 n 미만의 정수 */
export function random(n: number): number {
  const limit = Math.floor(2 ** 32 / n) * n;
  for (;;) {
    const value = crypto.getRandomValues(new Uint32Array(1))[0];
    if (value < limit) return value % n;
  }
}

async function createRoom(env: Env, solo: boolean): Promise<Response> {
  for (let i = 0; i < 20; i++) {
    const code = String(100000 + random(900000));
    const token = await env.ROOMS.getByName(code).create(code, solo);
    if (token) return Response.json({ code, token });
  }
  return new Response('no free room', { status: 503 });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/rooms' && request.method === 'POST') return createRoom(env, url.searchParams.has('solo'));
    const socket = url.pathname.match(/^\/api\/rooms\/([1-9]\d{5})\/ws$/);
    if (socket) {
      if (request.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
      return env.ROOMS.getByName(socket[1]).fetch(request);
    }
    if (url.pathname.startsWith('/api/')) return new Response('not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
