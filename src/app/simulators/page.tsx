import { AppShell } from '@/components/shell/AppShell';
import { SimulatorCard } from '@/components/cards/SimulatorCard';
import { getShellData, getSimulatorOverview } from '@/lib/queries';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function SimulatorsHubPage() {
  const user = await getCurrentUser();
  const [{ targets, mistakeCount, streak }, sims] = await Promise.all([
    getShellData(user),
    getSimulatorOverview(user?.id ?? null),
  ]);

  return (
    <AppShell
      user={user}
      targets={targets}
      mistakeCount={mistakeCount}
      streak={streak}
    >
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-6">
        <header className="pb-5 border-b border-[#EAECF0]">
          <h1 className="text-[20px] font-bold text-[#101828] tracking-tight">
            Simulator Psikotes & Wawancara
          </h1>
          <p className="text-[13px] text-[#667085] mt-0.5">
            Latih kecepatan hitung, daya ingat pola, prioritas kerja, hingga esai dan wawancara berwaktu.
          </p>
        </header>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {sims.map((sim) => (
            <SimulatorCard key={sim.id} sim={sim} />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
