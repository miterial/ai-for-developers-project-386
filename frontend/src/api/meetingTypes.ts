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

export interface MeetingTypeDraft {
  name: string;
  description: string | null;
  durationMinutes: number;
}

interface ProblemDetails {
  code?: string;
  title?: string;
  detail?: string;
  errors?: Record<string, string>;
}

export class MeetingTypeNotFoundError extends Error {
  constructor() {
    super('Meeting type not found');
    this.name = 'MeetingTypeNotFoundError';
  }
}

export class ValidationError extends Error {
  readonly fields: Record<string, string>;

  constructor(fields: Record<string, string>) {
    super('Validation failed');
    this.name = 'ValidationError';
    this.fields = fields;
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

export async function createMeetingType(draft: MeetingTypeDraft): Promise<MeetingType> {
  const response = await fetch('/api/meeting-types', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  });
  if (!response.ok) {
    const problem = await readProblem(response);
    if (
      response.status === 400 &&
      problem?.code === 'validation_failed' &&
      problem.errors !== undefined
    ) {
      throw new ValidationError(problem.errors);
    }
    throw new ApiRequestError(problem?.detail ?? 'Request failed');
  }
  return (await response.json()) as MeetingType;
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
