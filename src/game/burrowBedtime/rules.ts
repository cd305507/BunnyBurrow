/** Burrow Bedtime rules and solver. No drawing here, so the level check can run it too. */

export const POD_SIZE = 4;

/** Pods as text, bottom bunny first. Lowercase = color showing, CAPITAL = hidden sleepyhead. */
export type Pods = string[];

export interface BedtimeMove {
  from: number;
  to: number;
  count: number;
}

export const parseBoard = (board: string, emptyPods: number): Pods => [
  ...board.split(' '),
  ...Array.from({ length: emptyPods }, () => ''),
];

/** A full pod of one color is asleep, and stays that way. */
export const isAsleep = (pod: string) =>
  pod.length === POD_SIZE && pod.toLowerCase() === pod[0].toLowerCase().repeat(POD_SIZE);

export const isSolved = (pods: Pods) => pods.every((p) => !p || isAsleep(p));

/** How many matching bunnies on top move together. A hidden bunny ends the group. */
export const topGroup = (pod: string) => {
  let n = 1;
  while (n < pod.length && pod[pod.length - 1 - n] === pod[pod.length - 1]) n++;
  return n;
};

/** How many bunnies would move, or 0 if the move is not allowed. */
export function countMovable(pods: Pods, from: number, to: number): number {
  const a = pods[from];
  const b = pods[to];
  if (from === to || !a || isAsleep(a) || b.length >= POD_SIZE) return 0;
  if (b && b[b.length - 1].toLowerCase() !== a[a.length - 1]) return 0;
  return Math.min(topGroup(a), POD_SIZE - b.length);
}

const wakeTop = (pod: string) => pod.slice(0, -1) + pod.slice(-1).toLowerCase();

export function applyMove(pods: Pods, move: BedtimeMove): Pods {
  const next = pods.slice();
  const cut = next[move.from].length - move.count;
  next[move.to] += next[move.from].slice(cut);
  next[move.from] = wakeTop(next[move.from].slice(0, cut));
  return next;
}

/** Moves worth trying: skips shifting a whole one-color pod into an empty one. */
function usefulMoves(pods: Pods): BedtimeMove[] {
  const moves: BedtimeMove[] = [];
  for (let from = 0; from < pods.length; from++) {
    let triedEmpty = false;
    for (let to = 0; to < pods.length; to++) {
      const count = countMovable(pods, from, to);
      if (!count) continue;
      if (!pods[to]) {
        if (triedEmpty || count === pods[from].length) continue;
        triedEmpty = true;
      }
      moves.push({ from, to, count });
    }
  }
  return moves;
}

/** Color changes still to be removed: never more than the moves left. */
function movesLeftAtLeast(pods: Pods): number {
  let groups = 0;
  const colors = new Set<string>();
  for (const pod of pods) {
    const p = pod.toLowerCase();
    for (let i = 0; i < p.length; i++) {
      colors.add(p[i]);
      if (i === 0 || p[i] !== p[i - 1]) groups++;
    }
  }
  return groups - colors.size;
}

export interface SolveResult {
  /** The moves that finish the board, or null if none were found */
  moves: BedtimeMove[] | null;
  /** False when the search gave up early, so "null" does not prove the board is stuck */
  complete: boolean;
}

/**
 * Finds a way to finish the board. weight 1 finds a shortest solution; a higher weight is much
 * faster and is what hints use.
 */
export function solve(start: Pods, weight = 3, maxBoards = 30000): SolveResult {
  interface Node {
    pods: Pods;
    cost: number;
    parent: number;
    move: BedtimeMove | null;
  }
  const nodes: Node[] = [{ pods: start, cost: 0, parent: -1, move: null }];
  const key = (pods: Pods) => pods.slice().sort().join('/');
  const seen = new Map([[key(start), 0]]);
  // Boards to try next, grouped by estimated total moves
  const queue: number[][] = [];
  const push = (id: number) => {
    const rank = nodes[id].cost + weight * movesLeftAtLeast(nodes[id].pods);
    (queue[rank] ??= []).push(id);
  };
  push(0);
  for (let rank = 0; rank < queue.length; rank++) {
    while (queue[rank]?.length) {
      const id = queue[rank].pop()!;
      const node = nodes[id];
      if (isSolved(node.pods)) {
        const moves: BedtimeMove[] = [];
        for (let n = node; n.move; n = nodes[n.parent]) moves.unshift(n.move);
        return { moves, complete: true };
      }
      if ((seen.get(key(node.pods)) ?? 0) < node.cost) continue;
      if (nodes.length > maxBoards) return { moves: null, complete: false };
      let lowest = rank;
      for (const move of usefulMoves(node.pods)) {
        const pods = applyMove(node.pods, move);
        const k = key(pods);
        const cost = node.cost + 1;
        const known = seen.get(k);
        if (known !== undefined && known <= cost) continue;
        seen.set(k, cost);
        nodes.push({ pods, cost, parent: id, move });
        push(nodes.length - 1);
        lowest = Math.min(lowest, cost + weight * movesLeftAtLeast(pods));
      }
      // With a high weight a good move can rank lower than the board it came from
      if (lowest < rank) rank = lowest;
    }
  }
  return { moves: null, complete: true };
}
