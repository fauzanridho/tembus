import { AnalyticsClient } from '@/components/analytics/AnalyticsClient';
import { getAnalyticsSummary, getShellData } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  const [{ targets, mistakeCount, streak }, summary] = await Promise.all([
    getShellData(user),
    getAnalyticsSummary(user?.id ?? null),
  ]);

  return (
    <AnalyticsClient
      user={user}
      targets={targets}
      mistakeCount={mistakeCount}
      streak={streak}
      summary={summary}
    />
  );
}
