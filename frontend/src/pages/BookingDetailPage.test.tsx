import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, renderAt, setViewerTimeZone } from '../test/utils';

const meetingType = {
  id: 1,
  name: 'Intro call',
  description: 'A short hello',
  durationMinutes: 30,
};

const slot = (date: string, start: string, end: string) => ({
  startsAt: `${date}T${start}:00Z`,
  endsAt: `${date}T${end}:00Z`,
});

const availability = {
  timeZone: 'Europe/Berlin',
  days: [
    {
      date: '2026-12-21',
      slots: [slot('2026-12-21', '08:00', '08:30'), slot('2026-12-21', '08:30', '09:00')],
    },
    {
      date: '2026-12-22',
      slots: [slot('2026-12-22', '08:00', '08:30')],
    },
    { date: '2026-12-23', slots: [] },
    {
      date: '2026-12-24',
      slots: [slot('2026-12-24', '08:00', '08:30')],
    },
    { date: '2026-12-25', slots: [] },
    { date: '2026-12-26', slots: [] },
    { date: '2026-12-27', slots: [] },
    { date: '2026-12-28', slots: [] },
    { date: '2026-12-29', slots: [] },
    { date: '2026-12-30', slots: [] },
    { date: '2026-12-31', slots: [] },
    { date: '2027-01-01', slots: [] },
    { date: '2027-01-02', slots: [] },
    { date: '2027-01-03', slots: [] },
  ],
};

const emptyAvailability = {
  timeZone: 'Europe/Berlin',
  days: availability.days.map((day) => ({ ...day, slots: [] })),
};

interface DetailFetchOptions {
  meetingTypeResponse?: () => Response;
  availabilityResponse?: () => Response;
}

function stubDetailFetch(options: DetailFetchOptions = {}) {
  const meetingTypeFactory = options.meetingTypeResponse ?? (() => jsonResponse(meetingType));
  const availabilityFactory =
    options.availabilityResponse ?? (() => jsonResponse(availability));
  const fetchMock = vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url === '/api/meeting-types/1') {
      return Promise.resolve(meetingTypeFactory());
    }
    if (url === '/api/meeting-types/1/slots') {
      return Promise.resolve(availabilityFactory());
    }
    return Promise.reject(new Error(`Unexpected fetch: ${url}`));
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('/booking/:meetingTypeId', () => {
  it('shows the meeting type header, time zone caption and month sections', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');

    expect(
      await screen.findByRole('heading', { name: 'Intro call' }),
    ).toBeInTheDocument();
    expect(screen.getByText('30 min')).toBeInTheDocument();
    expect(screen.getByText('A short hello')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to meeting types' })).toHaveAttribute(
      'href',
      '/booking',
    );
    expect(screen.getByText('Times shown in your time zone: UTC')).toBeInTheDocument();

    const monthHeadings = screen
      .getAllByRole('heading', { level: 2 })
      .map((heading) => heading.textContent);
    expect(monthHeadings).toEqual(['December 2026', 'January 2027']);
    expect(screen.getAllByText('Mon')).toHaveLength(2);
    expect(screen.getAllByText('Sun')).toHaveLength(2);

    expect(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    ).toBeInTheDocument();

    const noSlots = screen.getByRole('button', {
      name: 'Saturday, 26 December 2026 — no free slots',
    });
    expect(noSlots).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: /Sunday, 20 December 2026/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByRole('button').filter((button) => button.getAttribute('aria-pressed') === 'true'),
    ).toHaveLength(0);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('loads the meeting type and availability in parallel behind a loading state', async () => {
    setViewerTimeZone('UTC');
    const pending: Array<{ url: string; resolve: (response: Response) => void }> = [];
    const fetchMock = vi.fn(
      (input: RequestInfo | URL) =>
        new Promise<Response>((resolve) => {
          pending.push({ url: String(input), resolve });
        }),
    );
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');

    expect(
      screen.getByRole('status', { name: 'Loading meeting type and availability' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Intro call' })).not.toBeInTheDocument();
    expect(pending.map((request) => request.url).sort()).toEqual([
      '/api/meeting-types/1',
      '/api/meeting-types/1/slots',
    ]);

    await act(async () => {
      for (const request of pending) {
        request.resolve(
          request.url.endsWith('/slots')
            ? jsonResponse(availability)
            : jsonResponse(meetingType),
        );
      }
    });

    expect(
      await screen.findByRole('heading', { name: 'Intro call' }),
    ).toBeInTheDocument();
  });

  it('shows not found without fetching for a non-numeric id', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/not-a-number');

    expect(
      await screen.findByRole('heading', { name: 'Meeting type not found' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to meeting types' })).toHaveAttribute(
      'href',
      '/booking',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows not found when the meeting type request returns 404', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch({
      meetingTypeResponse: () =>
        jsonResponse(
          {
            code: 'meeting_type_not_found',
            title: 'Meeting type not found',
            detail: 'Meeting type not found',
          },
          404,
        ),
    });

    renderAt('/booking/1');

    expect(
      await screen.findByRole('heading', { name: 'Meeting type not found' }),
    ).toBeInTheDocument();
  });

  it('shows not found when the availability request returns 404', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch({
      availabilityResponse: () =>
        jsonResponse(
          {
            code: 'meeting_type_not_found',
            title: 'Meeting type not found',
            detail: 'Meeting type not found',
          },
          404,
        ),
    });

    renderAt('/booking/1');

    expect(
      await screen.findByRole('heading', { name: 'Meeting type not found' }),
    ).toBeInTheDocument();
  });

  it('shows an error alert and retries both requests', async () => {
    setViewerTimeZone('UTC');
    let failing = true;
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (failing && url === '/api/meeting-types/1/slots') {
        return Promise.resolve(jsonResponse({ code: 'internal_error' }, 500));
      }
      if (url === '/api/meeting-types/1') {
        return Promise.resolve(jsonResponse(meetingType));
      }
      if (url === '/api/meeting-types/1/slots') {
        return Promise.resolve(jsonResponse(availability));
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
    vi.stubGlobal('fetch', fetchMock);

    renderAt('/booking/1');

    expect(await screen.findByText('Could not load meeting type')).toBeInTheDocument();
    failing = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(
      await screen.findByRole('heading', { name: 'Intro call' }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it('shows the global empty state when no day has free slots', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch({
      availabilityResponse: () => jsonResponse(emptyAvailability),
    });

    renderAt('/booking/1');

    expect(
      await screen.findByText('No free slots in the next 14 days'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'December 2026' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to meeting types' })).toHaveAttribute(
      'href',
      '/booking',
    );
  });

  it('opens a day popover with viewer-local slot labels', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });

    const dayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });
    fireEvent.click(dayButton);

    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Monday, 21 December 2026' }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText('Times shown in your time zone: UTC'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('08:00–08:30')).toBeInTheDocument();
    expect(within(dialog).getByText('08:30–09:00')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('listitem', {
        name: 'Monday, 21 December 2026, 08:00–08:30, UTC',
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('listitem', {
        name: 'Monday, 21 December 2026, 08:30–09:00, UTC',
      }),
    ).toBeInTheDocument();
  });

  it('prefixes slots with the viewer-local date when it differs from the Berlin date', async () => {
    setViewerTimeZone('Pacific/Honolulu');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    expect(
      screen.getByText('Times shown in your time zone: Pacific/Honolulu'),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    let dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Sunday, 20 December 2026' }),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Sun 20 Dec, 22:00–22:30')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('listitem', {
        name: 'Sunday, 20 December 2026, 22:00–22:30, Pacific/Honolulu',
      }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    );
    dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(
        within(dialog).getByRole('heading', { name: 'Monday, 21 December 2026' }),
      ).toBeInTheDocument();
    });
    expect(within(dialog).getByText('Mon 21 Dec, 22:00–22:30')).toBeInTheDocument();
  });

  it('closes the popover on Escape and returns focus to the day button', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    const dayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });

    fireEvent.click(dayButton);
    const dialog = await screen.findByRole('dialog');
    fireEvent.keyDown(dialog, { key: 'Escape', code: 'Escape' });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(dayButton).toHaveFocus();
  });

  it('closes the popover on outside click and returns focus to the day button', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });
    const dayButton = screen.getByRole('button', {
      name: 'Monday, 21 December 2026, 2 slots',
    });

    fireEvent.click(dayButton);
    await screen.findByRole('dialog');
    fireEvent.mouseDown(document.body);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(dayButton).toHaveFocus();
  });

  it('replaces the open popover when another day is activated', async () => {
    setViewerTimeZone('UTC');
    stubDetailFetch();

    renderAt('/booking/1');
    await screen.findByRole('heading', { name: 'Intro call' });

    fireEvent.click(
      screen.getByRole('button', { name: 'Monday, 21 December 2026, 2 slots' }),
    );
    let dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Monday, 21 December 2026' }),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Tuesday, 22 December 2026, 1 slot' }),
    );

    await waitFor(() => {
      expect(screen.getAllByRole('dialog')).toHaveLength(1);
    });
    dialog = screen.getByRole('dialog');
    expect(
      within(dialog).getByRole('heading', { name: 'Tuesday, 22 December 2026' }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole('heading', { name: 'Monday, 21 December 2026' }),
    ).not.toBeInTheDocument();
  });
});
