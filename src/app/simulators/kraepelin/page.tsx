import { KraepelinClient } from '@/components/simulators/KraepelinClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function KraepelinPage() {
  const { targets, mistakeCount } = await getShellData();
  return <KraepelinClient targets={targets} mistakeCount={mistakeCount} />;
}
