import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MOCK_MAZE, MOCK_SOLVE_RESULTS } from '../../services/mockData';
import { MazeGrid } from './MazeGrid';

describe('MazeGrid', () => {
  it('renders every cell with a descriptive label', () => {
    render(<MazeGrid maze={MOCK_MAZE} />);

    const grid = screen.getByRole('group', { name: /maze grid/i });
    const cells = within(grid).getAllByRole('img');
    expect(cells).toHaveLength(121);
    expect(
      within(grid).getByRole('img', { name: 'Row 1, column 1: start' }),
    ).toBeInTheDocument();
    expect(
      within(grid).getByRole('img', { name: 'Row 11, column 11: destination' }),
    ).toBeInTheDocument();
    expect(
      within(grid).getByRole('img', { name: 'Row 1, column 6: wall' }),
    ).toBeInTheDocument();
  });

  it('overlays visited cells and the final path from a solve response', () => {
    render(
      <MazeGrid maze={MOCK_MAZE} result={MOCK_SOLVE_RESULTS.dfs} />,
    );

    const grid = screen.getByRole('group', { name: /maze grid/i });
    expect(
      within(grid).getByRole('img', { name: 'Row 1, column 3: final path' }),
    ).toBeInTheDocument();
    expect(
      within(grid).getByRole('img', { name: 'Row 2, column 3: visited' }),
    ).toBeInTheDocument();
    // Start and destination keep their own indicators even when they are on the path.
    expect(
      within(grid).getByRole('img', { name: 'Row 1, column 1: start' }),
    ).toBeInTheDocument();
    expect(
      within(grid).getByRole('img', { name: 'Row 11, column 11: destination' }),
    ).toBeInTheDocument();
  });

  it('calls onCellClick for editable cells but not for start or destination', async () => {
    const user = userEvent.setup();
    const onCellClick = vi.fn();
    render(<MazeGrid maze={MOCK_MAZE} onCellClick={onCellClick} />);

    const editableCell = screen.getByRole('button', {
      name: /Row 1, column 2: walkable/i,
    });
    await user.click(editableCell);
    expect(onCellClick).toHaveBeenCalledWith(0, 1);

    expect(
      screen.queryAllByRole('button', { name: /^Row 1, column 1:/ }),
    ).toHaveLength(0);
    expect(
      screen.queryAllByRole('button', { name: /^Row 11, column 11:/ }),
    ).toHaveLength(0);
  });

  it('disables cell editing while a request is in progress', () => {
    render(<MazeGrid maze={MOCK_MAZE} onCellClick={vi.fn()} disabled />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});
