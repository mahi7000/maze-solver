import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AppRoutes } from './App';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('App routing', () => {
  it('renders the home page with navigation and a start button', async () => {
    renderAt('/');

    expect(
      screen.getByRole('heading', { level: 1, name: /maze solver/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: /primary navigation/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /start solving/i }),
    ).toHaveAttribute('href', '/solver');
    expect(
      screen.getByRole('link', { name: /compare algorithms/i }),
    ).toHaveAttribute('href', '/comparison');

    // The health check runs through the API service (mock in tests).
    expect(await screen.findByText('Mock API')).toBeInTheDocument();
  });

  it('navigates from the home page to the solver page', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('link', { name: /start solving/i }));

    expect(await screen.findByText('Interactive solver')).toBeInTheDocument();
    expect(
      await screen.findByRole('group', { name: /maze grid/i }),
    ).toBeInTheDocument();
  });

  it('navigates between pages through the header links', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.click(screen.getByRole('link', { name: 'Comparison' }));
    expect(
      await screen.findByRole('heading', { name: 'Algorithm comparison' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Solver' }));
    expect(
      await screen.findByRole('heading', { name: 'Maze grid' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(
      await screen.findByRole('link', { name: /start solving/i }),
    ).toBeInTheDocument();
  });

  it('redirects unknown paths to the home page', async () => {
    renderAt('/not-a-real-page');

    expect(
      await screen.findByRole('heading', { level: 1, name: /maze solver/i }),
    ).toBeInTheDocument();
  });
});
