import { ModulesCatalogClient } from '@/components/modules/ModulesCatalogClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function ModulesPage() {
  const { user, targets, modules, mistakeCount, streak } = await getShellData();

  return (
    <ModulesCatalogClient
      user={user}
      targets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
      streak={streak}
    />
  );
}
