import {
  create as createBookingOperation,
  list as listBookingsOperation,
} from './generated/src/api/bookingsClient/bookingsClientOperations.js';
import {
  availability as getAvailabilityOperation,
  create as createMeetingTypeOperation,
  get as getMeetingTypeOperation,
  list as listMeetingTypesOperation,
} from './generated/src/api/meetingTypesClient/meetingTypesClientOperations.js';
import type {
  Availability,
  Booking,
  BookingDraft,
  MeetingType,
  MeetingTypeDraft,
} from './generated/src/index.js';
import { apiClientContext } from './httpTransport';

export type {
  Availability,
  AvailabilityDay,
  Booking,
  BookingDraft,
  MeetingType,
  MeetingTypeDraft,
  Slot,
} from './generated/src/index.js';

interface ProblemDetails {
  code?: string;
  detail?: string;
  errors?: Record<string, string>;
}

interface GeneratedRestError extends Error {
  status?: unknown;
  body?: unknown;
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
  readonly status: number | undefined;
  readonly detail: string | undefined;

  constructor(message = 'Request failed', status?: number, detail?: string) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.detail = detail;
  }
}

export class BookingValidationError extends Error {
  readonly fields: Record<string, string>;
  readonly detail: string;

  constructor(fields: Record<string, string>, detail = 'Request validation failed') {
    super(detail);
    this.name = 'BookingValidationError';
    this.fields = fields;
    this.detail = detail;
  }
}

export class SlotUnavailableError extends Error {
  readonly detail: string;

  constructor(detail = 'This slot has just been booked. Please choose another free slot.') {
    super(detail);
    this.name = 'SlotUnavailableError';
    this.detail = detail;
  }
}

function readProblemBody(error: GeneratedRestError): ProblemDetails | null {
  if (typeof error.body !== 'object' || error.body === null) {
    return null;
  }
  return error.body as ProblemDetails;
}

function readGeneratedRestError(
  error: unknown,
): { status: number; problem: ProblemDetails | null } | null {
  if (!(error instanceof Error) || error.name !== 'RestError') {
    return null;
  }
  const restError = error as GeneratedRestError;
  const rawStatus =
    typeof restError.status === 'string' || typeof restError.status === 'number'
      ? Number(restError.status)
      : Number.NaN;
  if (Number.isNaN(rawStatus)) {
    return null;
  }
  return { status: rawStatus, problem: readProblemBody(restError) };
}

export async function fetchMeetingTypes(): Promise<MeetingType[]> {
  try {
    return await listMeetingTypesOperation(apiClientContext);
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError !== null) {
      throw new ApiRequestError();
    }
    throw error;
  }
}

export async function createMeetingType(draft: MeetingTypeDraft): Promise<MeetingType> {
  try {
    return await createMeetingTypeOperation(apiClientContext, draft);
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError === null) {
      throw error;
    }
    const problem = restError.problem;
    if (
      restError.status === 400 &&
      problem?.code === 'validation_failed' &&
      problem.errors !== undefined
    ) {
      throw new ValidationError(problem.errors);
    }
    throw new ApiRequestError(problem?.detail ?? 'Request failed');
  }
}

export async function fetchMeetingType(id: string): Promise<MeetingType> {
  try {
    return await getMeetingTypeOperation(apiClientContext, Number(id));
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError === null) {
      throw error;
    }
    if (restError.status === 404 && restError.problem?.code === 'meeting_type_not_found') {
      throw new MeetingTypeNotFoundError();
    }
    throw new ApiRequestError();
  }
}

export async function fetchAvailability(id: string): Promise<Availability> {
  try {
    return await getAvailabilityOperation(apiClientContext, Number(id));
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError === null) {
      throw error;
    }
    if (restError.status === 404 && restError.problem?.code === 'meeting_type_not_found') {
      throw new MeetingTypeNotFoundError();
    }
    throw new ApiRequestError();
  }
}

export async function createBooking(input: BookingDraft): Promise<Booking> {
  try {
    return await createBookingOperation(apiClientContext, input);
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError === null) {
      throw error;
    }
    const problem = restError.problem;
    if (restError.status === 400 && problem?.code === 'validation_failed') {
      throw new BookingValidationError(
        problem.errors ?? {},
        problem.detail ?? 'Request validation failed',
      );
    }
    if (restError.status === 409 && problem?.code === 'slot_unavailable') {
      throw new SlotUnavailableError(problem.detail);
    }
    throw new ApiRequestError(
      problem?.detail ?? 'Request failed',
      restError.status,
      problem?.detail,
    );
  }
}

export async function fetchBookings(): Promise<Booking[]> {
  try {
    return await listBookingsOperation(apiClientContext);
  } catch (error) {
    const restError = readGeneratedRestError(error);
    if (restError === null) {
      throw error;
    }
    const detail = restError.problem?.detail;
    throw new ApiRequestError(detail ?? 'Request failed', restError.status, detail);
  }
}
