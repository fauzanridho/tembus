import { GbaClient } from '@/components/simulators/GbaClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function GbaPage() {
  const { targets, mistakeCount } = await getShellData();
  return <GbaClient targets={targets} mistakeCount={mistakeCount} />;
}
