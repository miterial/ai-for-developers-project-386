import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  NumberInput,
  Skeleton,
  Stack,
  Text,
  Textarea,
  TextInput,
  Title,
} from '@mantine/core';
import { useEffect, useState } from 'react';

import {
  createMeetingType,
  fetchMeetingTypes,
  ValidationError,
  type MeetingType,
} from '../api/meetingTypes';
import OwnerPageLayout from '../components/OwnerPageLayout';

type ListState =
  | { status: 'loading' }
  | { status: 'success'; meetingTypes: MeetingType[] }
  | { status: 'error' };

type FieldName = 'name' | 'description' | 'durationMinutes';
type FieldErrors = Partial<Record<FieldName, string>>;

const INTEGER_PATTERN = /^-?\d+$/;

function validateForm(name: string, description: string, duration: string): FieldErrors {
  const errors: FieldErrors = {};
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    errors.name = 'Name is required';
  } else if (trimmedName.length > 200) {
    errors.name = 'Name must be at most 200 characters';
  }

  const trimmedDescription = description.trim();
  if (trimmedDescription.length > 2000) {
    errors.description = 'Description must be at most 2000 characters';
  }

  const trimmedDuration = duration.trim();
  if (trimmedDuration.length === 0) {
    errors.durationMinutes = 'Duration is required';
  } else if (!INTEGER_PATTERN.test(trimmedDuration)) {
    errors.durationMinutes = 'Duration must be a whole number';
  } else {
    const durationMinutes = Number(trimmedDuration);
    if (durationMinutes < 1 || durationMinutes > 540) {
      errors.durationMinutes = 'Duration must be between 1 and 540 minutes';
    }
  }

  return errors;
}

export default function AdminMeetingTypesPage() {
  const [listState, setListState] = useState<ListState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState<string>('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    const nextErrors = validateForm(name, description, duration);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    setSubmitError(false);
    setSuccessMessage(null);
    try {
      await createMeetingType({
        name: name.trim(),
        description: description.trim().length > 0 ? description.trim() : null,
        durationMinutes: Number(duration.trim()),
      });
      setName('');
      setDescription('');
      setDuration('');
      setSuccessMessage('Meeting type created');
      setAttempt((value) => value + 1);
    } catch (error) {
      if (error instanceof ValidationError) {
        const serverErrors: FieldErrors = {};
        if (error.fields.name !== undefined) {
          serverErrors.name = error.fields.name;
        }
        if (error.fields.description !== undefined) {
          serverErrors.description = error.fields.description;
        }
        if (error.fields.durationMinutes !== undefined) {
          serverErrors.durationMinutes = error.fields.durationMinutes;
        }
        if (Object.keys(serverErrors).length > 0) {
          setErrors(serverErrors);
        } else {
          setSubmitError(true);
        }
      } else {
        setSubmitError(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    let active = true;
    setListState({ status: 'loading' });
    fetchMeetingTypes()
      .then((meetingTypes) => {
        if (active) {
          setListState({ status: 'success', meetingTypes });
        }
      })
      .catch(() => {
        if (active) {
          setListState({ status: 'error' });
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  return (
    <OwnerPageLayout active="meeting-types">
      <Card
        withBorder
        padding="lg"
        radius="md"
        component="form"
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <Stack gap="md">
          <Title order={2} size="h3">
            Create meeting type
          </Title>
          <TextInput
            label="Name"
            value={name}
            error={errors.name}
            onChange={(event) => {
              setName(event.currentTarget.value);
              setErrors((current) => ({ ...current, name: undefined }));
            }}
          />
          <Textarea
            label="Description"
            description="Optional"
            value={description}
            error={errors.description}
            onChange={(event) => {
              setDescription(event.currentTarget.value);
              setErrors((current) => ({ ...current, description: undefined }));
            }}
          />
          <NumberInput
            label="Duration"
            description="Must fit the 09:00–18:00 working day"
            value={duration}
            error={errors.durationMinutes}
            onChange={(value) => {
              setDuration(String(value));
              setErrors((current) => ({ ...current, durationMinutes: undefined }));
            }}
          />
          <Button
            type="button"
            loading={submitting}
            disabled={submitting}
            onClick={() => void handleSubmit()}
          >
            Create meeting type
          </Button>
        </Stack>
      </Card>

      {successMessage !== null && (
        <Alert color="green" role="status">
          <Text>{successMessage}</Text>
        </Alert>
      )}

      {submitError && (
        <Alert color="red" title="Could not create meeting type">
          <Stack gap="sm" align="flex-start">
            <Text>Something went wrong while creating the meeting type.</Text>
            <Button
              variant="light"
              color="red"
              loading={submitting}
              disabled={submitting}
              onClick={() => void handleSubmit()}
            >
              Retry
            </Button>
          </Stack>
        </Alert>
      )}

      {listState.status === 'loading' && (
        <Stack role="status" aria-label="Loading meeting types" gap="md">
          <Skeleton height={96} radius="md" />
          <Skeleton height={96} radius="md" />
        </Stack>
      )}

      {listState.status === 'error' && (
        <Alert color="red" title="Could not load meeting types">
          <Stack gap="sm" align="flex-start">
            <Text>Something went wrong while loading meeting types.</Text>
            <Button variant="light" color="red" onClick={() => setAttempt((value) => value + 1)}>
              Retry
            </Button>
          </Stack>
        </Alert>
      )}

      {listState.status === 'success' && listState.meetingTypes.length === 0 && (
        <Text>No meeting types yet</Text>
      )}

      {listState.status === 'success' && listState.meetingTypes.length > 0 && (
        <Stack gap="md">
          {listState.meetingTypes.map((meetingType) => (
            <Card key={meetingType.id} withBorder padding="lg" radius="md">
              <Stack gap="xs">
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                  <Text fw={600} size="lg">
                    {meetingType.name}
                  </Text>
                  <Badge variant="light">{meetingType.durationMinutes} min</Badge>
                </Group>
                {meetingType.description !== null && (
                  <Text size="sm" c="dimmed">
                    {meetingType.description}
                  </Text>
                )}
              </Stack>
            </Card>
          ))}
        </Stack>
      )}
    </OwnerPageLayout>
  );
}
