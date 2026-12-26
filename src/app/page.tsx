import { TargetHubClient } from '@/components/hub/TargetHubClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ target?: string }>;
}) {
  const [{ target }, { user, targets, modules, mistakeCount, streak }] =
    await Promise.all([searchParams, getShellData()]);

  return (
    <TargetHubClient
      user={user}
      targets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
      streak={streak}
      initialTargetId={target}
    />
  );
}
