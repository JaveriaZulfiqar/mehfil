import type { CSSProperties, ReactNode } from "react";
import { themeToCssVars, type Theme } from "@/themes";

/** Wraps a subtree so every `bg-primary`, `text-muted`, etc. inside it uses this theme's colours. */
export function ThemedShell({
  theme,
  children,
  className = "",
}: {
  theme: Theme;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      style={themeToCssVars(theme) as CSSProperties}
      className={`backdrop-art min-h-screen text-foreground ${className}`}
      data-theme={theme.key}
    >
      {children}
    </div>
  );
}
