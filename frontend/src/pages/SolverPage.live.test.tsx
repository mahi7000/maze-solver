import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { Maze, SolveResponse } from '../types/api';

const mockApi = vi.hoisted(() => ({
  generateMaze: vi.fn(),
  solveMaze: vi.fn(),
  getHealth: vi.fn(),
}));

vi.mock('../services/api', async () => {
  const actual = await vi.importActual<typeof import('../services/api')>(
    '../services/api',
  );
  return {
    ...actual,
    isMockMode: false,
    generateMaze: mockApi.generateMaze,
    solveMaze: mockApi.solveMaze,
    getHealth: mockApi.getHealth,
  };
});

import { AppRoutes } from '../App';
import { ApiError } from '../services/api';

const SAMPLE_MAZE: Maze = {
  grid: [
    [0, 0, 0],
    [1, 1, 0],
    [0, 0, 0],
  ],
  start: [0, 0],
  end: [2, 2],
};

const SAMPLE_SOLVE: SolveResponse = {
  algorithm: 'bfs',
  found: true,
  path: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ],
  visited: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ],
  explored_nodes: 5,
  path_length: 4,
  execution_time_ms: 0.042,
};

function renderSolverPage() {
  return render(
    <MemoryRouter initialEntries={['/solver']}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('SolverPage (live mode)', () => {
  beforeEach(() => {
    mockApi.generateMaze.mockReset();
    mockApi.solveMaze.mockReset();
    mockApi.getHealth.mockReset();
    mockApi.getHealth.mockResolvedValue({
      status: 'ok',
      service: 'Maze Solver API',
      version: '0.1.0',
    });
    mockApi.generateMaze.mockResolvedValue(SAMPLE_MAZE);
    mockApi.solveMaze.mockResolvedValue(SAMPLE_SOLVE);
  });

  it('enables wall editing, protects start/end, clears results, and sends the updated grid', async () => {
    const user = userEvent.setup();
    renderSolverPage();

    expect(screen.queryByText(/Mock API mode/i)).not.toBeInTheDocument();
    expect(
      await screen.findByText(/Click a cell to toggle a wall\./i),
    ).toBeInTheDocument();

    const grid = await screen.findByRole('group', { name: /maze grid/i });
    expect(within(grid).queryAllByRole('button')).toHaveLength(7); // 9 cells - start - end
    expect(
      within(grid).queryAllByRole('button', { name: /^Row 1, column 1:/ }),
    ).toHaveLength(0);
    expect(
      within(grid).queryAllByRole('button', { name: /^Row 3, column 3:/ }),
    ).toHaveLength(0);

    // Solve first so we can verify editing clears the previous overlay and stats.
    await user.click(screen.getByRole('button', { name: /solve maze/i }));
    expect(await screen.findByText('Execution time')).toBeInTheDocument();
    expect(screen.getByText('0.042 ms')).toBeInTheDocument();

    // Toggle row 1, col 2 from walkable to wall.
    const cell = within(grid).getByRole('button', {
      name: /Row 1, column 2: final path/i,
    });
    await user.click(cell);

    expect(
      within(grid).getByRole('button', {
        name: /Row 1, column 2: wall\. Click to toggle\./i,
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Path length')).not.toBeInTheDocument();

    // Solve again and verify the edited grid is sent to the backend.
    await user.click(screen.getByRole('button', { name: /solve maze/i }));
    expect(mockApi.solveMaze).toHaveBeenLastCalledWith({
      algorithm: 'bfs',
      maze: {
        ...SAMPLE_MAZE,
        grid: [
          [0, 1, 0],
          [1, 1, 0],
          [0, 0, 0],
        ],
      },
    });

    // Toggle back to walkable.
    await user.click(
      within(grid).getByRole('button', {
        name: /Row 1, column 2: wall\. Click to toggle\./i,
      }),
    );
    expect(
      within(grid).getByRole('button', {
        name: /Row 1, column 2: walkable\. Click to toggle\./i,
      }),
    ).toBeInTheDocument();
  });

  it('shows a warning when no path is found', async () => {
    const user = userEvent.setup();
    mockApi.solveMaze.mockResolvedValueOnce({
      algorithm: 'bfs',
      found: false,
      path: [],
      visited: [
        [0, 0],
        [0, 1],
      ],
      explored_nodes: 2,
      path_length: 0,
      execution_time_ms: 0.015,
    });

    renderSolverPage();
    await screen.findByText(/Ready\. Choose an algorithm/i);

    await user.click(screen.getByRole('button', { name: /solve maze/i }));
    expect(
      await screen.findByText(/No path found\. BFS explored 2 nodes\./i),
    ).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('displays API errors cleanly and allows reset to clear them', async () => {
    const user = userEvent.setup();
    mockApi.solveMaze.mockRejectedValueOnce(
      new ApiError('Request validation failed.', {
        status: 422,
        code: 'validation_error',
      }),
    );

    renderSolverPage();
    await screen.findByText(/Ready\. Choose an algorithm/i);

    await user.click(screen.getByRole('button', { name: /solve maze/i }));
    expect(
      await screen.findByText('Request validation failed.'),
    ).toBeInTheDocument();
    expect(screen.queryByText('Path length')).not.toBeInTheDocument();

    const resetButton = screen.getByRole('button', { name: /reset/i });
    expect(resetButton).toBeEnabled();
    await user.click(resetButton);
    expect(
      await screen.findByText(/Ready\. Choose an algorithm/i),
    ).toBeInTheDocument();
    expect(resetButton).toBeDisabled();
  });

  it('handles initial maze generation failures without enabling solve', async () => {
    mockApi.generateMaze.mockRejectedValueOnce(
      new ApiError('Unable to reach the Maze Solver API. Is the backend running?'),
    );

    renderSolverPage();
    expect(
      await screen.findByText(/Unable to reach the Maze Solver API/i),
    ).toBeInTheDocument();
    expect(screen.getByText('No maze loaded yet.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /solve maze/i })).toBeDisabled();
  });
});
