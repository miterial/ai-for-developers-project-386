import { MantineProvider } from '@mantine/core';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import App from './App';

function renderAt(path: string) {
  return render(
    <MantineProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </MantineProvider>,
  );
}

describe('App', () => {
  it('describes the service on the landing page', () => {
    renderAt('/');

    expect(screen.getByRole('heading', { name: 'MeetMe' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'How it works' })).toBeInTheDocument();
    expect(screen.getByText('Pick a meeting type')).toBeInTheDocument();
    expect(screen.getByText('Pick a free slot')).toBeInTheDocument();
    expect(screen.getByText('Book the slot')).toBeInTheDocument();
  });

  it('leads from the landing page to the booking page', () => {
    renderAt('/');

    fireEvent.click(screen.getByRole('link', { name: 'Book a meeting' }));

    expect(screen.getByRole('heading', { name: 'Book a meeting' })).toBeInTheDocument();
    expect(
      screen.getByText('The calendar and the slot picker come in the next step.'),
    ).toBeInTheDocument();
  });

  it('redirects unknown paths to the landing page', () => {
    renderAt('/foo');

    expect(screen.getByRole('heading', { name: 'MeetMe' })).toBeInTheDocument();
  });
});
