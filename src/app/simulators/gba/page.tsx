import { GbaClient } from '@/components/simulators/GbaClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function GbaPage() {
  const { user, targets, mistakeCount } = await getShellData();
  return <GbaClient user={user} targets={targets} mistakeCount={mistakeCount} />;
}
