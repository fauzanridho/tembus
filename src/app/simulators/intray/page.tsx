import { IntrayClient } from '@/components/simulators/IntrayClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function IntrayPage() {
  const { user, targets, mistakeCount } = await getShellData();
  return <IntrayClient user={user} targets={targets} mistakeCount={mistakeCount} />;
}
