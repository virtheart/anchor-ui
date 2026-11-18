"use client";

import { createContext, useContext } from "react";

import type { Admin } from "../lib/api";

type AdminContextValue = {
  admin: Admin;
  sessionExpiresAt: string;
};

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({
  value,
  children,
}: {
  value: AdminContextValue;
  children: React.ReactNode;
}) {
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin(): AdminContextValue {
  const value = useContext(AdminContext);
  if (!value) {
    throw new Error("useAdmin must be used inside AdminProvider");
  }
  return value;
}
