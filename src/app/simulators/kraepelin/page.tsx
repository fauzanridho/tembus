import { KraepelinClient } from '@/components/simulators/KraepelinClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function KraepelinPage() {
  const { user, targets, mistakeCount } = await getShellData();
  return <KraepelinClient user={user} targets={targets} mistakeCount={mistakeCount} />;
}
