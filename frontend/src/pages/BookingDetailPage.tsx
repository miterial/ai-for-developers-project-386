import {
  Alert,
  Anchor,
  Button,
  Container,
  Loader,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';

import {
  fetchAvailability,
  fetchMeetingType,
  MeetingTypeNotFoundError,
  type Availability,
  type MeetingType,
} from '../api/meetingTypes';
import AvailabilityCalendar from '../components/AvailabilityCalendar';
import { getViewerTimeZone } from '../lib/dateTime';

type DetailState =
  | { status: 'loading' }
  | { status: 'success'; meetingType: MeetingType; availability: Availability }
  | { status: 'not-found' }
  | { status: 'error' };

const NUMERIC_ID = /^\d+$/;

export default function BookingDetailPage() {
  const { meetingTypeId } = useParams<{ meetingTypeId: string }>();
  const id = meetingTypeId ?? '';
  const numericId = NUMERIC_ID.test(id);
  const [state, setState] = useState<DetailState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const viewerTimeZone = getViewerTimeZone();

  useEffect(() => {
    if (!numericId) {
      setState({ status: 'not-found' });
      return undefined;
    }
    let active = true;
    setState({ status: 'loading' });
    Promise.all([fetchMeetingType(id), fetchAvailability(id)])
      .then(([meetingType, availability]) => {
        if (active) {
          setState({ status: 'success', meetingType, availability });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        if (error instanceof MeetingTypeNotFoundError) {
          setState({ status: 'not-found' });
        } else {
          setState({ status: 'error' });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt, id, numericId]);

  return (
    <Container size="md" py="xl">
      {state.status === 'loading' && (
        <Stack align="center" role="status" aria-label="Loading meeting type and availability" gap="sm">
          <Loader />
          <Text c="dimmed">Loading meeting type and availability</Text>
        </Stack>
      )}

      {state.status === 'not-found' && (
        <Stack gap="md" align="flex-start">
          <Title order={1}>Meeting type not found</Title>
          <Anchor component={Link} to="/booking">
            Back to meeting types
          </Anchor>
        </Stack>
      )}

      {state.status === 'error' && (
        <Stack gap="md" align="flex-start">
          <Anchor component={Link} to="/booking">
            Back to meeting types
          </Anchor>
          <Alert color="red" title="Could not load meeting type">
            <Stack gap="sm" align="flex-start">
              <Text>Something went wrong while loading this meeting type.</Text>
              <Button variant="light" color="red" onClick={() => setAttempt((value) => value + 1)}>
                Retry
              </Button>
            </Stack>
          </Alert>
        </Stack>
      )}

      {state.status === 'success' && (
        <Stack gap="lg">
          <Anchor component={Link} to="/booking">
            Back to meeting types
          </Anchor>
          <Stack gap="xs">
            <Title order={1}>{state.meetingType.name}</Title>
            <Text size="sm" fw={600}>
              {state.meetingType.durationMinutes} min
            </Text>
            {state.meetingType.description !== null && (
              <Text c="dimmed">{state.meetingType.description}</Text>
            )}
          </Stack>
          <Text size="sm" c="dimmed">
            Times shown in your time zone: {viewerTimeZone}
          </Text>
          {state.availability.days.some((day) => day.slots.length > 0) ? (
            <AvailabilityCalendar
              days={state.availability.days}
              viewerTimeZone={viewerTimeZone}
            />
          ) : (
            <Text>No free slots in the next 14 days</Text>
          )}
        </Stack>
      )}
    </Container>
  );
}
