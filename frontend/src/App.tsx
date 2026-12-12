import { Button, Container, Stack, Text, Title } from '@mantine/core';

export default function App() {
  return (
    <Container size="sm" py="xl">
      <Stack>
        <Title order={1}>Call booking</Title>
        <Text c="dimmed">Choose a slot and book a call with our team.</Text>
        <Button>Book a call</Button>
      </Stack>
    </Container>
  );
}
