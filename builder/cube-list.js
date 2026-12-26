// Reads the cube sizes from my-stuff/cubes.js. The levels need the 2x2, 3x3 and
// 4x4, so these three always stay.

import { isText, readList } from './checks.js';
import { missingList, readMine } from './my-files.js';

const FILE = 'my-stuff/cubes.js';
const RESERVE = [{ size: 2, name: 'Spark' }, { size: 3, name: 'Explorer' }, { size: 4, name: 'Master' }];
const SIZES = [2, 3, 4, 5]; // The engine can do more, but the buttons and the picture are only tried up to 5.

/** Returns { list, problems }. The list goes from small to big. */
export function readCubes(source) {
  if (!Array.isArray(source)) return { list: RESERVE, problems: [missingList(FILE, 'cubes')] };
  const { list, problems } = readList(source, { file: FILE, what: 'cube', findProblem: findCubeProblem });
  const lost = RESERVE.filter(({ size }) => !list.some((cube) => cube.size === size));
  for (const { size } of lost) problems.push(`${FILE}: the levels need the cube with size ${size}, so I kept it.`);
  return { list: [...list, ...lost].sort((a, b) => a.size - b.size), problems };
}

function findCubeProblem({ size, name }, others) {
  if (!SIZES.includes(size)) return `the size needs to be 2, 3, 4 or 5, and it says ${JSON.stringify(size)}.`;
  if (!isText(name)) return 'the cube needs a name.';
  return others.some((cube) => cube.size === size) ? `there is already a cube with size ${size}.` : null;
}

export const cubeList = readMine('cubes', ({ cubes }) => readCubes(cubes));

/** Every cube size in the game, such as [2, 3, 4]. */
export const SIZES_TO_PLAY = cubeList.list.map(({ size }) => size);
