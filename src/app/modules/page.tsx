import { ModulesCatalogClient } from '@/components/modules/ModulesCatalogClient';
import { getEnrichedTargets, getMistakeCount } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function ModulesPage() {
  const [{ targets, modules }, mistakeCount] = await Promise.all([
    getEnrichedTargets(),
    getMistakeCount(),
  ]);

  return (
    <ModulesCatalogClient
      targets={targets}
      modules={modules}
      mistakeCount={mistakeCount}
    />
  );
}
