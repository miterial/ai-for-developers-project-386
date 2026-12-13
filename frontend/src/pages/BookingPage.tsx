import { Anchor, Container, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router';

export default function BookingPage() {
  return (
    <Container size="sm" py="xl">
      <Stack>
        <Title order={1}>Book a meeting</Title>
        <Text c="dimmed">
          The calendar and the slot picker come in the next step.
        </Text>
        <Anchor component={Link} to="/">
          Back to home
        </Anchor>
      </Stack>
    </Container>
  );
}
