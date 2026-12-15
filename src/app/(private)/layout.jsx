"use client";

import { useEffect, useRef, Suspense } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Spinner from "@/components/common/Spinner";

function PrivateGuard({ children }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const wasLoggedIn = useRef(false);

  useEffect(() => {
    if (user) {
      wasLoggedIn.current = true;
    }

    if (!isLoading && !user) {
      // The user just clicked Logout on this page -> go home, not to login
      if (wasLoggedIn.current) {
        router.replace("/");
        return;
      }

      const queryString = searchParams?.toString();
      const fullPath = queryString ? `${pathname}?${queryString}` : pathname;
      router.replace(`/login?redirect=${encodeURIComponent(fullPath)}`);
    }
  }, [isLoading, user, router, pathname, searchParams]);

  if (isLoading || !user) {
    return <Spinner fullPage label="Verifying access..." />;
  }

  return <>{children}</>;
}

export default function PrivateLayout({ children }) {
  return (
    <Suspense fallback={<Spinner fullPage label="Loading..." />}>
      <PrivateGuard>{children}</PrivateGuard>
    </Suspense>
  );
}
