import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AppRoutes } from '../App';

function renderSolverPage() {
  return render(
    <MemoryRouter initialEntries={['/solver']}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('SolverPage', () => {
  it('loads the sample maze and shows the mock notice', async () => {
    renderSolverPage();

    expect(screen.getByText(/Mock API mode/i)).toBeInTheDocument();
    expect(await screen.findByText('11 × 11')).toBeInTheDocument();

    const grid = await screen.findByRole('group', { name: /maze grid/i });
    expect(within(grid).getAllByRole('img')).toHaveLength(121);
    expect(await screen.findByText(/Ready\. Choose an algorithm/i)).toBeInTheDocument();
  });

  it('lets the user select an algorithm, solve, view stats, and reset', async () => {
    const user = userEvent.setup();
    renderSolverPage();

    const grid = await screen.findByRole('group', { name: /maze grid/i });
    await screen.findByText(/Ready\. Choose an algorithm/i);

    // Select Dijkstra in the radio group.
    const dijkstra = screen.getByRole('radio', { name: /dijkstra/i });
    const bfs = screen.getByRole('radio', { name: /BFS/i });
    expect(bfs).toHaveAttribute('aria-checked', 'true');
    await user.click(dijkstra);
    expect(dijkstra).toHaveAttribute('aria-checked', 'true');
    expect(bfs).toHaveAttribute('aria-checked', 'false');

    // Solve and verify the mock result is rendered.
    await user.click(screen.getByRole('button', { name: /solve maze/i }));
    expect(
      await screen.findByText(/Path found with Dijkstra — 20 steps and 85 nodes explored\./i),
    ).toBeInTheDocument();

    expect(screen.getByText('Path length')).toBeInTheDocument();
    expect(screen.getByText('20 steps')).toBeInTheDocument();
    expect(screen.getAllByText('85')).toHaveLength(2); // explored + visited cells
    expect(screen.getByText('Time (mock)')).toBeInTheDocument();
    expect(screen.getByText('0.780 ms')).toBeInTheDocument();

    // The grid now visualises the final path and visited cells.
    expect(
      within(grid).getAllByRole('img', { name: /final path/i }).length,
    ).toBeGreaterThan(0);
    expect(
      within(grid).getAllByRole('img', { name: /visited/i }).length,
    ).toBeGreaterThan(0);

    // Reset clears the overlay and stats.
    await user.click(screen.getByRole('button', { name: /reset/i }));
    expect(await screen.findByText(/Ready\. Choose an algorithm/i)).toBeInTheDocument();
    expect(
      within(grid).queryAllByRole('img', { name: /final path/i }),
    ).toHaveLength(0);
    expect(screen.queryByText('Path length')).not.toBeInTheDocument();
  });

  it('generates a fresh maze and clears the previous result', async () => {
    const user = userEvent.setup();
    renderSolverPage();

    await screen.findByText(/Ready\. Choose an algorithm/i);
    await user.click(screen.getByRole('button', { name: /solve maze/i }));
    await screen.findByText(/Path found/i);

    await user.click(screen.getByRole('button', { name: /generate maze/i }));
    expect(await screen.findByText(/Ready\. Choose an algorithm/i)).toBeInTheDocument();
    expect(screen.queryByText('20 steps')).not.toBeInTheDocument();
    expect(await screen.findByText('11 × 11')).toBeInTheDocument();
  });
});
