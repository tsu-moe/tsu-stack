import { ClientOnly } from "@tanstack/react-router";

import { useAuth } from "@tsu-stack/auth/tanstack-start";
import { m } from "@tsu-stack/i18n/messages";
import { Card, CardContent, CardHeader, CardTitle } from "@tsu-stack/ui/components/card";
import { Skeleton } from "@tsu-stack/ui/components/skeleton";

import { useGetPrivateDataQuery } from "@/pages/dashboard/api/get-private-data.query";

export function PrivateDataCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.dashboard_page__protected_rpc_route()}</CardTitle>
      </CardHeader>
      <CardContent>
        <ClientOnly fallback={<PrivateDataLoading />}>
          <PrivateDataResult />
        </ClientOnly>
      </CardContent>
    </Card>
  );
}

function PrivateDataLoading() {
  return <Skeleton aria-label={m.ui__loading()} className="block h-[140px] w-full" rounded="md" />;
}

function PrivateDataResult() {
  const { user } = useAuth();
  const { data, isError } = useGetPrivateDataQuery(user?.id);

  if (isError) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {m.dashboard_page__failed_to_fetch()}
      </p>
    );
  }

  if (!data) return <PrivateDataLoading />;

  return (
    <pre className="h-[140px] overflow-auto rounded-md bg-muted p-3 text-sm/4">
      <code>{JSON.stringify(data, null, 2)}</code>
    </pre>
  );
}
