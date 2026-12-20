export default function DashboardLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="sticky top-0 z-30 h-16 border-b border-border-subtle bg-surface" />
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 py-8 sm:px-6 lg:px-8">
        <section className="flex flex-1 items-center justify-center py-8 sm:py-16">
          <div className="flex w-full max-w-lg flex-col gap-6 rounded-2xl border border-border-subtle bg-surface p-6 shadow-md sm:p-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="h-12 w-12 animate-pulse rounded-xl bg-primary-tint" />
              <div className="h-7 w-48 animate-pulse rounded-md bg-surface-subtle" />
              <div className="h-4 w-64 max-w-full animate-pulse rounded-md bg-surface-subtle" />
            </div>
            <div className="flex flex-col gap-2">
              <div className="h-4 w-36 animate-pulse rounded bg-surface-subtle" />
              <div className="h-11 w-full animate-pulse rounded-lg bg-surface-subtle" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="h-4 w-28 animate-pulse rounded bg-surface-subtle" />
                <div className="h-11 w-full animate-pulse rounded-lg bg-surface-subtle" />
              </div>
              <div className="flex flex-col gap-2">
                <div className="h-4 w-28 animate-pulse rounded bg-surface-subtle" />
                <div className="h-11 w-full animate-pulse rounded-lg bg-surface-subtle" />
              </div>
            </div>
            <div className="h-12 w-full animate-pulse rounded-lg bg-primary-tint" />
            <p className="text-center font-label text-sm font-semibold text-muted">
              Opening attendance dashboard…
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
