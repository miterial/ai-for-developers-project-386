import { Anchor, Container, Group, Stack, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export type OwnerSection = 'meeting-types' | 'upcoming-bookings';

interface OwnerPageLayoutProps {
  active: OwnerSection;
  children: ReactNode;
}

const OWNER_LINKS: ReadonlyArray<{ section: OwnerSection; to: string; label: string }> = [
  { section: 'meeting-types', to: '/admin', label: 'Meeting types' },
  { section: 'upcoming-bookings', to: '/admin/meetings', label: 'Upcoming bookings' },
];

export default function OwnerPageLayout({ active, children }: OwnerPageLayoutProps) {
  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        <Stack gap="sm" align="flex-start">
          <Title order={1}>Calendar owner</Title>
          <Group component="nav" aria-label="Owner navigation" gap="md">
            {OWNER_LINKS.map((link) => {
              const isActive = active === link.section;
              return (
                <Anchor
                  key={link.section}
                  component={Link}
                  to={link.to}
                  aria-current={isActive ? 'page' : undefined}
                  fw={isActive ? 700 : 500}
                  c={isActive ? undefined : 'dimmed'}
                  underline="hover"
                >
                  {link.label}
                </Anchor>
              );
            })}
          </Group>
        </Stack>
        {children}
      </Stack>
    </Container>
  );
}
