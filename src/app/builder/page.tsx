import { BuilderClient } from '@/components/builder/BuilderClient';
import { getEnrichedTargets, getMistakeCount } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function BuilderPage() {
  const [{ targets, modules }, mistakeCount] = await Promise.all([
    getEnrichedTargets(),
    getMistakeCount(),
  ]);

  return (
    <BuilderClient
      initialTargets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
    />
  );
}
