import { CELLS, NAMES, SIZE } from '../shared/config';
import type { Kind, Mark } from '../shared/protocol';
import { floor } from './art/floor';
import { ghost, type Look } from './art/ghosts';
import { tag } from './art/hall';

export interface Piece {
  id: number;
  mine: boolean;
  /** 잡혔거나 나갔으면 null */
  cell: number | null;
  kind?: Kind;
  mark?: Mark;
}

export interface Scene {
  pieces: Piece[];
  selected?: number | null;
  /** 갈 수 있는 칸 */
  targets?: number[];
  /** 메모를 붙이려고 고른 상대 유령 */
  noting?: number | null;
  last?: { from: number; to: number | null } | null;
  /** 문으로 나간 유령은 잡힌 유령과 다르게 사라진다 */
  escaped?: number | null;
}

export const lookOf = (p: { mine: boolean; kind?: Kind }): Look => (!p.kind ? 'hidden' : p.mine ? p.kind : `their-${p.kind}`);
const nameOf = (p: Piece) => (p.kind ? NAMES[p.kind] : NAMES.hidden);

/** 판을 한 번만 만들고, 이후에는 유령의 위치와 모습만 바꾼다. 그래야 움직임이 이어진다. */
export class Board {
  private cells: HTMLButtonElement[] = [];
  private layer: HTMLElement;
  private shown = new Map<number, { el: HTMLElement; look: string; mark: string }>();

  constructor(private root: HTMLElement, onTap: (cell: number) => void) {
    root.innerHTML = `${floor()}<div class="grid">${Array.from({ length: CELLS }, (_, i) => `<button type="button" data-cell="${i}"></button>`).join('')}</div><div class="ghosts" aria-hidden="true"></div>`;
    this.cells = [...root.querySelectorAll<HTMLButtonElement>('[data-cell]')];
    this.layer = root.querySelector<HTMLElement>('.ghosts')!;
    root.querySelector('.grid')!.addEventListener('click', (e) => {
      const cell = (e.target as Element).closest<HTMLElement>('[data-cell]')?.dataset.cell;
      if (cell) onTap(Number(cell));
    });
  }

  /** 처음부터 다시 볼 때, 잡힌 유령이 제자리에서 바로 나타나게 한다. */
  clear(): void {
    this.layer.replaceChildren();
    this.shown.clear();
  }

  draw(scene: Scene): void {
    const { pieces, selected, targets = [], noting, last, escaped } = scene;
    for (const p of pieces) {
      let item = this.shown.get(p.id);
      if (p.cell === null) {
        if (item) {
          this.shown.delete(p.id);
          const { el } = item;
          el.classList.add(p.id === escaped ? 'freed' : 'caught');
          setTimeout(() => el.remove(), 900);
        }
        continue;
      }
      if (!item) {
        const el = document.createElement('div');
        el.className = `piece ${p.mine ? 'mine' : 'theirs'}`;
        el.style.setProperty('--delay', `${-((p.id * 7) % 24) / 8}s`);
        this.layer.appendChild(el);
        item = { el, look: '', mark: '' };
        this.shown.set(p.id, item);
      }
      const look = lookOf(p);
      if (item.look !== look || item.mark !== (p.mark ?? '')) {
        const turned = item.look === 'hidden' && look !== 'hidden';
        item.el.innerHTML = `<i></i>${ghost(look)}${p.mark ? tag(p.mark) : ''}`;
        if (turned) item.el.classList.add('turned');
        item.look = look;
        item.mark = p.mark ?? '';
      }
      item.el.style.transform = `translate(${(p.cell % SIZE) * 100}%, ${Math.floor(p.cell / SIZE) * 100}%)`;
      item.el.style.zIndex = String(Math.floor(p.cell / SIZE) + 1);
      item.el.classList.toggle('picked', p.id === selected || p.id === noting);
    }
    const at = new Map(pieces.filter((p) => p.cell !== null).map((p) => [p.cell!, p]));
    this.cells.forEach((button, i) => {
      const p = at.get(i);
      const target = targets.includes(i);
      button.className = [target && (p ? 'target hit' : 'target'), last?.from === i && 'from', last?.to === i && 'to', p && (p.id === selected || p.id === noting) && 'picked'].filter(Boolean).join(' ');
      const place = `${Math.floor(i / SIZE) + 1}줄 ${(i % SIZE) + 1}칸`;
      button.setAttribute('aria-label', `${place}${p ? `, ${p.mine ? '내' : '상대'} ${nameOf(p)}` : ''}${target ? ', 갈 수 있음' : ''}`);
    });
    this.root.classList.toggle('choosing', targets.length > 0);
  }
}
