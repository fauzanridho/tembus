import { AppShell } from '@/components/shell/AppShell';
import { SimulatorCard } from '@/components/cards/SimulatorCard';
import { getShellData, getSimulatorOverview } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export default async function SimulatorsHubPage() {
  const [{ targets, mistakeCount }, sims] = await Promise.all([
    getShellData(),
    getSimulatorOverview(),
  ]);

  return (
    <AppShell targets={targets} mistakeCount={mistakeCount}>
      <div className="max-w-[1220px] mx-auto px-5 sm:px-8 py-6">
        <header className="pb-5 border-b border-[#EAECF0]">
          <h1 className="text-[20px] font-bold text-[#101828] tracking-tight">
            Arena Simulator Interaktif
          </h1>
          <p className="text-[13px] text-[#667085] mt-0.5">
            Latihan psikotes dan asesmen khusus yang tidak berbentuk pilihan ganda — skor otomatis tersimpan ke riwayat.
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
