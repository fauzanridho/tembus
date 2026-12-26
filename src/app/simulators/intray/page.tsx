import { IntrayClient } from '@/components/simulators/IntrayClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function IntrayPage() {
  const { targets, mistakeCount } = await getShellData();
  return <IntrayClient targets={targets} mistakeCount={mistakeCount} />;
}
