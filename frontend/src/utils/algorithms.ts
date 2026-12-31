import type { AlgorithmName } from '../types/api';

export interface AlgorithmOption {
  id: AlgorithmName;
  /** Short label used in buttons, tables and charts. */
  label: string;
  name: string;
  /** Very short description for the selector. */
  tagline: string;
  description: string;
  timeComplexity: string;
  spaceComplexity: string;
  /** Static Tailwind background class used for chart bars and dots. */
  barClass: string;
}

export const ALGORITHM_OPTIONS: AlgorithmOption[] = [
  {
    id: 'bfs',
    label: 'BFS',
    name: 'Breadth-First Search',
    tagline: 'Shortest path · Queue',
    description:
      'Explores cells in increasing order of distance with a FIFO queue. Optimal on unweighted grids.',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    barClass: 'bg-blue-600',
  },
  {
    id: 'dfs',
    label: 'DFS',
    name: 'Depth-First Search',
    tagline: 'Explores deep · Stack',
    description:
      'Follows one branch as far as possible before backtracking with a LIFO stack. Can find longer paths.',
    timeComplexity: 'O(V + E)',
    spaceComplexity: 'O(V)',
    barClass: 'bg-violet-500',
  },
  {
    id: 'dijkstra',
    label: 'Dijkstra',
    name: "Dijkstra's Algorithm",
    tagline: 'Shortest path · Priority queue',
    description:
      'Expands the lowest-cost frontier first using a min-priority queue. Optimal for non-negative weights.',
    timeComplexity: 'O((V + E) log V)',
    spaceComplexity: 'O(V)',
    barClass: 'bg-amber-500',
  },
  {
    id: 'astar',
    label: 'A*',
    name: 'A* Search',
    tagline: 'Heuristic · Priority queue',
    description:
      'Guides the search toward the goal with f(n) = g(n) + h(n), using Manhattan distance as the heuristic.',
    timeComplexity: 'O(E log V) worst case',
    spaceComplexity: 'O(V)',
    barClass: 'bg-emerald-500',
  },
];

export const ALGORITHM_IDS: AlgorithmName[] = ALGORITHM_OPTIONS.map(
  (option) => option.id,
);

export function getAlgorithmOption(id: AlgorithmName): AlgorithmOption {
  const option = ALGORITHM_OPTIONS.find((candidate) => candidate.id === id);
  if (!option) {
    throw new Error(`Unknown algorithm: ${id}`);
  }
  return option;
}
