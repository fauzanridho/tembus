import { IeltsStudioClient } from '@/components/simulators/IeltsStudioClient';
import { getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function IeltsPage() {
  const { targets, mistakeCount } = await getShellData();
  return <IeltsStudioClient targets={targets} mistakeCount={mistakeCount} />;
}
