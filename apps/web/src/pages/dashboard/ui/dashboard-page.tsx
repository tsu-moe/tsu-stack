import { DashboardShell } from "./dashboard-shell";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { PrivateDataCard } from "./private-data-card";

export function DashboardPage() {
  return (
    <DashboardShell>
      <PrivateDataCard />
      <DashboardSkeleton />
    </DashboardShell>
  );
}
