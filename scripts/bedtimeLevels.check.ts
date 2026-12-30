/**
 * Solves every Burrow Bedtime level. Run: bun run check:bedtime
 * Fails if a board is malformed, repeated, cannot be finished, or its `best` is not the shortest.
 */
import { BEDTIME_CHAPTERS, BEDTIME_LEVEL_COUNT, BEDTIME_LEVELS } from '../src/game/burrowBedtime/levels';
import { createDefaultBedtimeState, getNextLevel, mergeBedtimeStates, normalizeBedtimeState, scoreResult } from '../src/game/burrowBedtime/progress';
import { applyMove, countMovable, isAsleep, isSolved, parseBoard, POD_SIZE, solve } from '../src/game/burrowBedtime/rules';

let failed = false;
const check = (ok: boolean, text: string) => {
  if (ok) return;
  failed = true;
  console.error('  FAIL ' + text);
};

const boards = new Set<string>();
let slowestHint = 0;
BEDTIME_LEVELS.forEach(({ board, best, emptyPods }, i) => {
  const n = i + 1;
  let pods = parseBoard(board, emptyPods);
  const counts = new Map<string, number>();
  for (const c of board.replace(/ /g, '').toLowerCase()) counts.set(c, (counts.get(c) ?? 0) + 1);
  check([...counts.values()].every((v) => v === POD_SIZE), `level ${n}: every color needs ${POD_SIZE} bunnies`);
  check(!boards.has(board), `level ${n}: same board as another level`);
  boards.add(board);
  check(!pods.some(isAsleep), `level ${n}: starts with a finished pod`);
  check(pods.every((p) => !p || p.slice(-1) === p.slice(-1).toLowerCase()), `level ${n}: a top bunny is hidden`);
  const shortest = solve(pods, 1, 2_000_000);
  check(shortest.moves?.length === best, `level ${n}: best is ${shortest.moves?.length}, not ${best}`);
  // Play the level by following hints, the way a player would
  let moves = 0;
  while (!isSolved(pods) && moves < 100) {
    const t = performance.now();
    const hint = solve(pods).moves?.[0];
    slowestHint = Math.max(slowestHint, performance.now() - t);
    if (!hint || countMovable(pods, hint.from, hint.to) !== hint.count) break;
    pods = applyMove(pods, hint);
    moves++;
  }
  check(isSolved(pods), `level ${n}: hints do not finish it`);
  console.log(`${String(n).padStart(2)}  colors ${counts.size}  hidden ${board.replace(/[^A-Z]/g, '').length}  best ${best}  following hints ${moves}`);
});
check(BEDTIME_CHAPTERS.at(-1)?.to === BEDTIME_LEVEL_COUNT, 'chapters and levels do not match');
check(!solve(['ab', 'ba', 'abab'].map((p) => p.padEnd(4, 'c')), 3).moves, 'a stuck board should have no solution');

// Rewards are paid once
const first = scoreResult(createDefaultBedtimeState(), { level: 20, moves: 999, usedExtraPod: true });
check(first.reward.carrots === 15 && first.reward.golden === 1 && first.reward.furniture, 'first finish reward');
const better = scoreResult(first.state, { level: 20, moves: 1, usedExtraPod: false });
check(better.reward.carrots === 10 && better.reward.golden === 0 && !better.reward.furniture, 'new star reward');
const replay = scoreResult(better.state, { level: 20, moves: 1, usedExtraPod: false });
check(replay.reward.carrots === 3 && replay.reward.golden === 0, 'replay reward');
check(getNextLevel({ stars: '13' }) === 3 && getNextLevel(undefined) === 1, 'next level');
check(mergeBedtimeStates({ stars: '1' }, { stars: '27' }).stars === '37', 'merging two saves');
check(normalizeBedtimeState({ stars: '1x9' }).stars === '100' && normalizeBedtimeState(null).stars === '', 'damaged save');

console.log(`slowest hint ${Math.round(slowestHint)} ms`);
if (failed) process.exit(1);
console.log(`All ${BEDTIME_LEVEL_COUNT} levels can be finished`);
