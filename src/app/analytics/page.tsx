import { AnalyticsClient } from '@/components/analytics/AnalyticsClient';
import { getAnalyticsSummary, getShellData } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function AnalyticsPage() {
  const [{ targets, mistakeCount }, summary] = await Promise.all([
    getShellData(),
    getAnalyticsSummary(),
  ]);

  return (
    <AnalyticsClient
      targets={targets}
      mistakeCount={mistakeCount}
      summary={summary}
    />
  );
}
