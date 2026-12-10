import { useEffect, useState } from "react";
import api from "./api";
import { useAuth } from "./auth";
import type { AccessMatrix } from "./types";

export const AREA_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  members: "Members",
  events: "Events & Calendar",
  attendance: "Attendance",
  ministries: "Ministries",
  schedules: "Schedules",
  reports: "Reports",
  church_settings: "Church Settings",
  user_accounts: "User Accounts",
  roles_access: "Roles & Access",
};

const GROUP_LABELS: Record<string, string> = {
  church_admin: "Church Admin",
  system_admin: "System Admin",
  admin: "Admin",
  attendance_checker: "Attendance Checker",
};

export function roleGroup(role: string): string | null {
  if (role === "system_admin" || role === "church_admin") return role;
  if (role === "attendance_checker") return "attendance_checker";
  if (["pastor", "secretary", "ministry_leader"].includes(role)) return "admin";
  return null;
}

export function groupLabel(group: string) {
  return GROUP_LABELS[group] ?? group;
}

let cached: AccessMatrix | null = null;
let inflight: Promise<AccessMatrix> | null = null;

export function fetchAccessMatrix(): Promise<AccessMatrix> {
  if (!inflight) {
    inflight = api
      .get<AccessMatrix>("/access")
      .then((r) => {
        cached = r.data;
        return r.data;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function invalidateAccessCache() {
  cached = null;
}

/** Returns a function area -> boolean for the current user's role group. */
export function usePermissions() {
  const { user } = useAuth();
  const [matrix, setMatrix] = useState<AccessMatrix | null>(cached);

  useEffect(() => {
    if (!user || user.role === "member") return;
    fetchAccessMatrix().then(setMatrix).catch(() => {});
  }, [user]);

  const can = (area: string): boolean => {
    if (!user) return false;
    const group = roleGroup(user.role);
    if (group === "system_admin" || group === "church_admin") return true;
    if (!group || !matrix) return true; // fail-open until matrix loads
    return matrix.matrix[area]?.[group] ?? false;
  };

  return { can, matrix, ready: !!matrix || !user || user.role === "member" };
}
