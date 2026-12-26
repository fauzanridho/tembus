import { BuilderClient } from '@/components/builder/BuilderClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function BuilderPage() {
  const { user, targets, modules, mistakeCount, streak } = await getShellData();

  return (
    <BuilderClient
      user={user}
      initialTargets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
      streak={streak}
    />
  );
}
