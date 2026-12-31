import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AppRoutes } from '../App';

function renderComparisonPage() {
  return render(
    <MemoryRouter initialEntries={['/comparison']}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('ComparisonPage', () => {
  it('shows an empty state before a comparison is run', async () => {
    renderComparisonPage();

    expect(
      await screen.findByRole('heading', { name: 'Algorithm comparison' }),
    ).toBeInTheDocument();
    expect(screen.getByText('No comparison yet')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText(/Mock API mode/i)).toBeInTheDocument();
  });

  it('runs a mock comparison and shows the table, charts and mock disclosure', async () => {
    const user = userEvent.setup();
    renderComparisonPage();

    await user.click(
      await screen.findByRole('button', { name: /run comparison/i }),
    );

    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(5); // header + 4 algorithms

    const headers = within(table)
      .getAllByRole('columnheader')
      .map((header) => header.textContent);
    expect(headers).toEqual([
      'Algorithm',
      'Path found',
      'Path length',
      'Explored nodes',
      'Visited nodes',
      'Time (mock)',
    ]);

    // Mock DFS path is longer than the shortest path; A* explores fewer nodes.
    const dfsRow = within(table).getByRole('row', { name: /^DFS/ });
    expect(within(dfsRow).getByText('24')).toBeInTheDocument();
    expect(within(dfsRow).getByText('25')).toBeInTheDocument();

    const astarRow = within(table).getByRole('row', { name: /^A\*/ });
    expect(within(astarRow).getByText('20')).toBeInTheDocument();
    expect(within(astarRow).getByText('65')).toBeInTheDocument();

    expect(
      screen.getByText(/Mock data · not measured/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Execution time' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Visited nodes' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Path length' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Mock fixture values — not measured.')).toHaveLength(3);
  });
});
