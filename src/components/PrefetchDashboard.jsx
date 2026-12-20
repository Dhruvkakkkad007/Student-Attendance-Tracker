"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Warm the dashboard route as soon as the landing page mounts. */
export default function PrefetchDashboard() {
  const router = useRouter();

  useEffect(() => {
    router.prefetch("/dashboard");
  }, [router]);

  return null;
}
