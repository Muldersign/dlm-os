"use client";

import { useTransition } from "react";
import { Archive, Check } from "lucide-react";
import { Button } from "@/components/ui";
import { archiveNotificationAction, markReadAction } from "../actions";

export function InboxRowActions({ id, read }: { id: string; read: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex shrink-0 gap-1">
      {!read && (
        <button className="rounded-sm p-1.5 text-muted hover:bg-surface-muted hover:text-ink" disabled={pending} aria-label="Markeer als gelezen" title="Gelezen" onClick={() => start(() => markReadAction(id))}>
          <Check size={16} />
        </button>
      )}
      <button className="rounded-sm p-1.5 text-muted hover:bg-surface-muted hover:text-ink" disabled={pending} aria-label="Archiveren" title="Archiveren" onClick={() => start(() => archiveNotificationAction(id))}>
        <Archive size={16} />
      </button>
    </div>
  );
}

export function MarkAllRead() {
  const [pending, start] = useTransition();
  return (
    <Button disabled={pending} onClick={() => start(() => markReadAction("alle"))}>
      Alles gelezen
    </Button>
  );
}
