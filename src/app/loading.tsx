export default function Loading() {
  return (
    <div className="min-h-screen flex bg-white animate-pulse">
      {/* Icon Rail Skeleton */}
      <aside className="hidden md:flex flex-col items-center w-[56px] shrink-0 border-r border-[#EAECF0] py-3 gap-4">
        <div className="w-9 h-9 rounded-xl bg-[#EFEFF5]" />
        <div className="flex flex-col gap-2 mt-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="w-9 h-9 rounded-xl bg-[#F2F4F7]" />
          ))}
        </div>
      </aside>

      {/* Secondary Sidebar Skeleton */}
      <aside className="hidden lg:flex flex-col w-[236px] shrink-0 bg-[#F9FAFB] border-r border-[#EAECF0] p-4 gap-5">
        <div className="h-5 w-24 rounded-md bg-[#EAECF0]" />
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-7 w-full rounded-lg bg-[#EAECF0]/70" />
          ))}
        </div>
        <div className="space-y-2 pt-2">
          <div className="h-3.5 w-20 rounded bg-[#EAECF0]" />
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-7 w-full rounded-lg bg-[#EAECF0]/60" />
          ))}
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <main className="flex-1 min-w-0 max-w-[1220px] mx-auto px-5 sm:px-8 py-6">
        <div className="flex items-center justify-between gap-4 pb-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EFEFF5]" />
            <div className="space-y-2">
              <div className="h-5 w-48 rounded-md bg-[#EAECF0]" />
              <div className="h-3 w-72 max-w-[60vw] rounded bg-[#F2F4F7]" />
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <div className="h-9 w-28 rounded-lg bg-[#F2F4F7]" />
            <div className="h-9 w-32 rounded-lg bg-[#E0DEFF]" />
          </div>
        </div>

        <div className="border-b border-[#EAECF0] pb-3 flex gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-4 w-16 rounded bg-[#F2F4F7]" />
          ))}
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-[#EAECF0] p-3.5 space-y-3"
            >
              <div className="h-28 rounded-xl bg-[#F2F4F7]" />
              <div className="h-4 w-3/4 rounded bg-[#EAECF0]" />
              <div className="h-10 rounded-lg bg-[#F9FAFB]" />
              <div className="flex justify-between items-center pt-1">
                <div className="h-5 w-20 rounded bg-[#F2F4F7]" />
                <div className="h-7 w-16 rounded-lg bg-[#E0DEFF]" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
