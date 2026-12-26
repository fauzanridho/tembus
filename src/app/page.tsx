import { TargetHubClient } from '@/components/hub/TargetHubClient';
import { getEnrichedTargets, getMistakeCount } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ target?: string }>;
}) {
  const [{ target }, { targets, modules }, mistakeCount] = await Promise.all([
    searchParams,
    getEnrichedTargets(),
    getMistakeCount(),
  ]);

  return (
    <TargetHubClient
      targets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
      initialTargetId={target}
    />
  );
}
