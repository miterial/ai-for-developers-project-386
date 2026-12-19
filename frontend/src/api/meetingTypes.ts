export interface MeetingType {
  id: number;
  name: string;
  description: string | null;
  durationMinutes: number;
}

export interface Slot {
  startsAt: string;
  endsAt: string;
}

export interface AvailabilityDay {
  date: string;
  slots: Slot[];
}

export interface Availability {
  timeZone: string;
  days: AvailabilityDay[];
}

interface ProblemDetails {
  code?: string;
  title?: string;
  detail?: string;
}

export class MeetingTypeNotFoundError extends Error {
  constructor() {
    super('Meeting type not found');
    this.name = 'MeetingTypeNotFoundError';
  }
}

export class ApiRequestError extends Error {
  constructor(message = 'Request failed') {
    super(message);
    this.name = 'ApiRequestError';
  }
}

async function readProblem(response: Response): Promise<ProblemDetails | null> {
  try {
    const body = (await response.json()) as ProblemDetails;
    return body ?? null;
  } catch {
    return null;
  }
}

export async function fetchMeetingTypes(): Promise<MeetingType[]> {
  const response = await fetch('/api/meeting-types');
  if (!response.ok) {
    throw new ApiRequestError();
  }
  return (await response.json()) as MeetingType[];
}

export async function fetchMeetingType(id: string): Promise<MeetingType> {
  const response = await fetch(`/api/meeting-types/${id}`);
  if (response.status === 404) {
    const problem = await readProblem(response);
    if (problem?.code === 'meeting_type_not_found') {
      throw new MeetingTypeNotFoundError();
    }
  }
  if (!response.ok) {
    throw new ApiRequestError();
  }
  return (await response.json()) as MeetingType;
}

export async function fetchAvailability(id: string): Promise<Availability> {
  const response = await fetch(`/api/meeting-types/${id}/slots`);
  if (response.status === 404) {
    const problem = await readProblem(response);
    if (problem?.code === 'meeting_type_not_found') {
      throw new MeetingTypeNotFoundError();
    }
  }
  if (!response.ok) {
    throw new ApiRequestError();
  }
  return (await response.json()) as Availability;
}
