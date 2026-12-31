import type { AlgorithmInfo, AlgorithmName, Maze, SolveResponse } from '../types/api';

/**
 * STATIC MOCK FIXTURES — NOT MEASURED PERFORMANCE DATA.
 *
 * These values let the frontend run independently while the backend algorithms
 * are still being implemented. The sample maze is a fixed 11×11 grid with a
 * few loops so BFS/DFS/Dijkstra/A* disagree in interesting ways. The paths and
 * visit orders were precomputed once and are embedded as plain data; no
 * pathfinding algorithm is implemented in TypeScript.
 *
 * The `execution_time_ms` numbers are illustrative placeholders, not timings.
 * Any surface showing them must label them as mock data. Once the backend
 * algorithms exist, real measurements come from ``POST /api/v1/algorithms/solve``
 * and ``POST /api/v1/performance/compare``.
 */

export const MOCK_NOTICE = 'Mock data — static sample values, not measured.';

export const MOCK_MAZE: Maze = {
  grid: [
      [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
      [0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      [0, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      [0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      [0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0],
      [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
      [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
  ],
  start: [0, 0],
  end: [10, 10],
};

/** Same metadata the backend exposes at GET /api/v1/algorithms. */
export const MOCK_ALGORITHM_CATALOG: AlgorithmInfo[] = [
  {
    id: 'bfs',
    name: 'Breadth-First Search',
    description:
      'Explores cells in increasing order of edge distance with a FIFO queue. Complete and optimal on unweighted grids.',
    data_structure: 'Queue (collections.deque)',
    time_complexity: 'O(V + E)',
    space_complexity: 'O(V)',
    guarantees_shortest_path: true,
  },
  {
    id: 'dfs',
    name: 'Depth-First Search',
    description:
      'Explores as far as possible along each branch before backtracking with a LIFO stack. Not guaranteed to find a shortest path.',
    data_structure: 'Stack (list)',
    time_complexity: 'O(V + E)',
    space_complexity: 'O(V)',
    guarantees_shortest_path: false,
  },
  {
    id: 'dijkstra',
    name: "Dijkstra's Algorithm",
    description:
      'Expands the frontier in order of cumulative path cost using a min-priority queue. Optimal for non-negative edge weights.',
    data_structure: 'Min-priority queue (heapq)',
    time_complexity: 'O((V + E) log V)',
    space_complexity: 'O(V)',
    guarantees_shortest_path: true,
  },
  {
    id: 'astar',
    name: 'A* Search',
    description:
      'Best-first search guided by f(n) = g(n) + h(n), where h is the Manhattan distance to the goal. Optimal with an admissible heuristic on this grid.',
    data_structure: 'Min-priority queue (heapq) + Manhattan heuristic',
    time_complexity: 'O(E log V) worst case',
    space_complexity: 'O(V)',
    guarantees_shortest_path: true,
  },
];

/** Static illustrative solve results for MOCK_MAZE (see notice above). */
export const MOCK_SOLVE_RESULTS: Record<AlgorithmName, SolveResponse> = {
  bfs: {
    algorithm: 'bfs',
    found: true,
    path: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8],
      [2, 9], [2, 10], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10]
    ],
    visited: [
      [0, 0], [0, 1], [0, 2], [0, 3], [1, 2], [0, 4], [2, 2], [1, 4], [3, 2], [2, 1], [2, 4],
      [4, 2], [2, 0], [2, 5], [4, 3], [5, 2], [4, 1], [3, 0], [2, 6], [4, 4], [6, 2], [4, 0],
      [2, 7], [3, 6], [4, 5], [5, 4], [6, 3], [7, 2], [5, 0], [2, 8], [4, 6], [6, 4], [8, 2],
      [6, 0], [1, 8], [2, 9], [4, 7], [5, 6], [7, 4], [8, 3], [9, 2], [8, 1], [7, 0], [0, 8],
      [2, 10], [4, 8], [6, 6], [8, 4], [10, 2], [8, 0], [0, 9], [0, 7], [1, 10], [3, 10],
      [4, 9], [5, 8], [6, 7], [8, 5], [9, 4], [10, 3], [10, 1], [9, 0], [0, 10], [0, 6],
      [4, 10], [6, 8], [8, 6], [10, 4], [10, 0], [5, 10], [6, 9], [7, 8], [8, 7], [9, 6],
      [6, 10], [8, 8], [10, 6], [7, 10], [9, 8], [10, 7], [8, 10], [10, 8], [9, 10], [10, 9],
      [10, 10]
    ],
    explored_nodes: 85,
    path_length: 20,
    // Illustrative mock timing only — NOT a measured value.
    execution_time_ms: 0.42,
  },
  dfs: {
    algorithm: 'dfs',
    found: true,
    path: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8],
      [1, 8], [0, 8], [0, 9], [0, 10], [1, 10], [2, 10], [3, 10], [4, 10], [5, 10], [6, 10],
      [7, 10], [8, 10], [9, 10], [10, 10]
    ],
    visited: [
      [0, 0], [0, 1], [0, 2], [1, 2], [0, 3], [0, 4], [1, 4], [2, 4], [2, 5], [2, 6], [3, 6],
      [2, 7], [2, 8], [2, 9], [1, 8], [0, 8], [0, 7], [0, 9], [0, 10], [1, 10], [2, 10],
      [3, 10], [4, 10], [4, 9], [5, 10], [6, 10], [6, 9], [7, 10], [8, 10], [9, 10], [10, 10]
    ],
    explored_nodes: 25,
    path_length: 24,
    // Illustrative mock timing only — NOT a measured value.
    execution_time_ms: 0.35,
  },
  dijkstra: {
    algorithm: 'dijkstra',
    found: true,
    path: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8],
      [2, 9], [2, 10], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10]
    ],
    visited: [
      [0, 0], [0, 1], [0, 2], [0, 3], [1, 2], [0, 4], [2, 2], [1, 4], [3, 2], [2, 1], [2, 4],
      [4, 2], [2, 0], [2, 5], [4, 3], [5, 2], [4, 1], [3, 0], [2, 6], [4, 4], [6, 2], [4, 0],
      [2, 7], [3, 6], [4, 5], [5, 4], [6, 3], [7, 2], [5, 0], [2, 8], [4, 6], [6, 4], [8, 2],
      [6, 0], [1, 8], [2, 9], [4, 7], [5, 6], [7, 4], [8, 3], [9, 2], [8, 1], [7, 0], [0, 8],
      [2, 10], [4, 8], [6, 6], [8, 4], [10, 2], [8, 0], [0, 9], [0, 7], [1, 10], [3, 10],
      [4, 9], [5, 8], [6, 7], [8, 5], [9, 4], [10, 3], [10, 1], [9, 0], [0, 10], [0, 6],
      [4, 10], [6, 8], [8, 6], [10, 4], [10, 0], [5, 10], [6, 9], [7, 8], [8, 7], [9, 6],
      [6, 10], [8, 8], [10, 6], [7, 10], [9, 8], [10, 7], [8, 10], [10, 8], [9, 10], [10, 9],
      [10, 10]
    ],
    explored_nodes: 85,
    path_length: 20,
    // Illustrative mock timing only — NOT a measured value.
    execution_time_ms: 0.78,
  },
  astar: {
    algorithm: 'astar',
    found: true,
    path: [
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [2, 5], [2, 6], [2, 7], [2, 8],
      [2, 9], [2, 10], [3, 10], [4, 10], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 10]
    ],
    visited: [
      [0, 0], [0, 1], [0, 2], [0, 3], [1, 2], [0, 4], [2, 2], [1, 4], [3, 2], [2, 1], [2, 4],
      [4, 2], [2, 5], [4, 3], [5, 2], [4, 1], [2, 6], [4, 4], [6, 2], [2, 7], [3, 6], [4, 5],
      [5, 4], [6, 3], [7, 2], [2, 8], [4, 6], [6, 4], [8, 2], [1, 8], [2, 9], [4, 7], [5, 6],
      [7, 4], [8, 3], [9, 2], [8, 1], [2, 10], [4, 8], [6, 6], [8, 4], [10, 2], [1, 10],
      [3, 10], [4, 9], [5, 8], [6, 7], [8, 5], [9, 4], [10, 3], [10, 1], [4, 10], [6, 8],
      [8, 6], [10, 4], [5, 10], [6, 9], [7, 8], [8, 7], [9, 6], [6, 10], [8, 8], [10, 6],
      [7, 10], [9, 8], [10, 7], [8, 10], [10, 8], [9, 10], [10, 9], [10, 10]
    ],
    explored_nodes: 65,
    path_length: 20,
    // Illustrative mock timing only — NOT a measured value.
    execution_time_ms: 0.57,
  },
};
