import type { ReactNode } from "react";
import { EventNav, type NavKey } from "@/components/event-nav";
import { SectionHeader, TruckBand } from "@/components/truck-art";
import { ThemedShell } from "@/components/themed-shell";
import type { EventPageContext } from "@/server/page-context";

/**
 * The shared frame of every member page: themed shell, bottom tab bar (with the new-messages dot), painted
 * section header and the content column. Pages only supply their title and body.
 */
export function EventFrame({
  ctx,
  active,
  title,
  urdu,
  subtitle,
  children,
}: {
  ctx: EventPageContext;
  active: NavKey;
  title: string;
  urdu?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { event, theme, isHost, unreadChat, viewer } = ctx;
  return (
    <ThemedShell theme={theme}>
      <TruckBand />
      <SectionHeader type={event.type} title={title} urdu={urdu} subtitle={subtitle} />
      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-32 pt-6">{children}</main>
      <EventNav
        slug={event.slug}
        type={event.type}
        host={isHost}
        owner={viewer.role === "owner"}
        eventName={event.name}
        active={active}
        unreadChat={unreadChat}
      />
    </ThemedShell>
  );
}
