import { cookies } from "next/headers";
import { requireActor } from "@/server/context";
import { unreadCounts } from "@/server/services/notifications";
import { Shell } from "@/components/shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const actor = await requireActor();
  const counts = await unreadCounts(actor);
  const collapsed = (await cookies()).get("dlm.sidebar")?.value === "1";
  return (
    <Shell initialCollapsed={collapsed} user={{ name: actor.name, initials: actor.initials, isManagement: actor.isManagement }} inboxAction={counts.action} inboxUnread={counts.unread}>
      {children}
    </Shell>
  );
}
