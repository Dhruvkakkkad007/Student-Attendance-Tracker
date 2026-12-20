import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div
        data-aos="zoom-in-up"
        className="rounded-2xl border border-border-subtle bg-surface p-8 shadow-sm"
      >
        <p className="font-label text-xs font-bold uppercase tracking-wider text-muted">
          404 — Page Not Found
        </p>
        <h1 className="mt-2 font-headline text-xl font-bold text-on-surface">
          Student Attendance Tracker
        </h1>
        <p className="mt-1 font-body text-sm text-on-surface-subtle">
          The page you are looking for does not exist.
        </p>
        <Link
          href="/dashboard"
          className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary-blue px-4 font-label text-sm font-semibold text-on-primary-blue transition-colors duration-state-change hover:bg-secondary-blue"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
