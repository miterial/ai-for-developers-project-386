import { Anchor, Container, Group, Stack, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export type OwnerSection = 'meeting-types';

interface OwnerPageLayoutProps {
  active: OwnerSection;
  children: ReactNode;
}

export default function OwnerPageLayout({ active, children }: OwnerPageLayoutProps) {
  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        <Stack gap="sm" align="flex-start">
          <Title order={1}>Calendar owner</Title>
          <Group component="nav" aria-label="Owner navigation" gap="md">
            <Anchor
              component={Link}
              to="/admin"
              aria-current={active === 'meeting-types' ? 'page' : undefined}
              fw={active === 'meeting-types' ? 700 : 500}
              c={active === 'meeting-types' ? undefined : 'dimmed'}
              underline="hover"
            >
              Meeting types
            </Anchor>
          </Group>
        </Stack>
        {children}
      </Stack>
    </Container>
  );
}
