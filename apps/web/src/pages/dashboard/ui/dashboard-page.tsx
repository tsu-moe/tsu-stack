import { DashboardShell } from "./dashboard-shell";
import { ErrorTestingCard } from "./error-testing-card";
import { PrivateDataCard } from "./private-data-card";

export function DashboardPage() {
  return (
    <DashboardShell>
      <PrivateDataCard />
      <ErrorTestingCard />
    </DashboardShell>
  );
}
