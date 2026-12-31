import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { CompareResponse, Maze } from '../types/api';

const mockApi = vi.hoisted(() => ({
  generateMaze: vi.fn(),
  comparePerformance: vi.fn(),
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
    comparePerformance: mockApi.comparePerformance,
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

const LIVE_COMPARE_RESPONSE: CompareResponse = {
  runs: 3,
  fastest_algorithm: 'astar',
  results: [
    {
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
      execution_time_ms: 0.08,
    },
    {
      algorithm: 'dfs',
      found: false,
      path: [],
      visited: [
        [0, 0],
        [0, 1],
      ],
      explored_nodes: 2,
      path_length: 0,
      execution_time_ms: 0.06,
    },
    {
      algorithm: 'dijkstra',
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
      execution_time_ms: 0.11,
    },
    {
      algorithm: 'astar',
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
      execution_time_ms: 0.04,
    },
  ],
};

function renderComparisonPage() {
  return render(
    <MemoryRouter initialEntries={['/comparison']}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('ComparisonPage (live mode)', () => {
  beforeEach(() => {
    mockApi.generateMaze.mockReset();
    mockApi.comparePerformance.mockReset();
    mockApi.getHealth.mockReset();
    mockApi.getHealth.mockResolvedValue({
      status: 'ok',
      service: 'Maze Solver API',
      version: '0.1.0',
    });
    mockApi.generateMaze.mockResolvedValue(SAMPLE_MAZE);
    mockApi.comparePerformance.mockResolvedValue(LIVE_COMPARE_RESPONSE);
  });

  it('renders live comparison metrics, fastest badge, and no-path formatting without mock labels', async () => {
    const user = userEvent.setup();
    renderComparisonPage();

    expect(screen.queryByText(/Mock API mode/i)).not.toBeInTheDocument();
    expect(await screen.findByText('API connected')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /run comparison/i }));

    const table = await screen.findByRole('table');
    expect(screen.queryByText(/Mock data · not measured/i)).not.toBeInTheDocument();
    expect(screen.getByText('Mean of 3 timed runs per algorithm.')).toBeInTheDocument();

    const astarRow = within(table).getByRole('row', { name: /^A\*/ });
    expect(within(astarRow).getByText('Fastest')).toBeInTheDocument();

    const dfsRow = within(table).getByRole('row', { name: /^DFS/ });
    expect(within(dfsRow).getByText('No')).toBeInTheDocument();
    expect(within(dfsRow).getByText('—')).toBeInTheDocument();

    expect(
      screen.getByText('Mean wall-clock time over 3 runs, measured on the backend.'),
    ).toBeInTheDocument();
    expect(screen.getByText('No path')).toBeInTheDocument();
  });

  it('shows an alert when comparePerformance fails', async () => {
    const user = userEvent.setup();
    mockApi.comparePerformance.mockRejectedValueOnce(
      new ApiError('Request validation failed.', {
        status: 422,
        code: 'validation_error',
      }),
    );

    renderComparisonPage();
    await user.click(
      await screen.findByRole('button', { name: /run comparison/i }),
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Comparison failed.');
    expect(alert).toHaveTextContent('Request validation failed.');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('shows an alert and skips comparison when maze generation fails', async () => {
    const user = userEvent.setup();
    mockApi.generateMaze.mockRejectedValueOnce(
      new ApiError('Unable to reach the Maze Solver API. Is the backend running?'),
    );

    renderComparisonPage();
    await user.click(
      await screen.findByRole('button', { name: /run comparison/i }),
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Unable to reach the Maze Solver API/i);
    expect(mockApi.comparePerformance).not.toHaveBeenCalled();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
