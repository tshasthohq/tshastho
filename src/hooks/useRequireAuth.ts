"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./useAuth";

export function useRequireAuth(allowedRoles?: string[], opts?: { skip?: boolean }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading || opts?.skip) return;

    if (!user) {
      router.push("/login");
      return;
    }

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      // Role not allowed — redirect to their own dashboard
      const routes: Record<string, string> = {
        SUPER_ADMIN: "/admin",
        DOCTOR: "/doctor",
        PHARMACY_OWNER: "/pharmacy",
        PHARMACY_STAFF: "/pharmacy/staff",
        DIAGNOSTIC_OWNER: "/diagnostic", DIAGNOSTIC_STAFF: "/diagnostic", BLOOD_BANK_OWNER: "/blood-bank/dashboard",
        HOSPITAL_ADMIN: "/hospital",
        CUSTOMER: "/dashboard",
      };
      router.push(routes[user.role] || "/dashboard");
    }
  }, [user, loading, allowedRoles, router, opts?.skip]);

  return { user, loading };
}
