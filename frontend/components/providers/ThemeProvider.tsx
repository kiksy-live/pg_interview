"use client";

import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeProviderProps } from "next-themes";
import { useAppStore } from "@/lib/store";

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  useEffect(() => {
    void useAppStore.persist.rehydrate();
  }, []);

  return <NextThemesProvider {...props}>{children}</NextThemesProvider>;
}
