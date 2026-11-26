"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ListItem } from "@/components/work-item-bits";
import { Due, KIND, StatusBadge } from "@/components/work-item-bits";
import { Avatar, Button } from "@/components/ui";
import { actOnWorkItemAction } from "../actions";

/**
 * Rij in "Wacht op mij" met directe actie. Alleen de snelste, ondubbelzinnige
 * actie (accepteren) staat hier; voor de rest open je het werkitem.
 */
export function RespondInline({ item }: { item: ListItem }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const canAccept = item.responseStatus === "nieuw";

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2 last:border-b-0">
      <Avatar initials={item.requesterInitials} title={item.requesterName} />
      <div className="min-w-0 flex-1 basis-[calc(100%-40px)] sm:basis-0">
        <Link href={`/werk/${item.number}`} className="text-sm font-medium hover:underline">
          {item.title}
        </Link>
        <div className="text-xs text-muted">
          {KIND[item.kind]} van {item.requesterName.split(" ")[0]}
          {item.clientName ? ` · ${item.clientName}` : " · Intern"}
          {error && <span className="ml-2 text-danger">{error}</span>}
        </div>
      </div>
      <StatusBadge status={item.status} responseStatus={item.responseStatus} />
      <Due date={item.dueDate} />
      <div className="flex gap-1">
        {canAccept && (
          <form
            action={() =>
              start(async () => {
                const res = await actOnWorkItemAction({ number: item.number, action: "accepteren", expectedVersion: item.version });
                if (!res.ok) setError(res.error);
                router.refresh();
              })
            }
          >
            <Button size="sm" variant="primary" disabled={pending}>
              Accepteren
            </Button>
          </form>
        )}
        <Link href={`/werk/${item.number}`} className="inline-flex h-7 items-center rounded-md border border-line-strong px-2 text-xs hover:bg-surface-muted">
          Openen
        </Link>
      </div>
    </div>
  );
}
