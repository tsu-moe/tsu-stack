import { m } from "@tsu-stack/i18n/messages";
import { Link } from "@tsu-stack/i18n/tanstack-start/components/link";
import { Button } from "@tsu-stack/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@tsu-stack/ui/components/card";
import { toast } from "@tsu-stack/ui/components/toast";

export function ErrorTestingCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.playground_page__test_error_handling()}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            throw new Error("Test error from the dashboard button");
          }}
        >
          {m.playground_page__throw_error()}
        </Button>
        <Button variant="secondary" onClick={() => toast.info({ title: m.playground_page__test_toast_message() })}>
          {m.playground_page__test_toast()}
        </Button>
        <Button
          variant="outline"
          nativeLink
          render={<Link to="/dashboard" search={{ testError: "not-found" }} preload={false} />}
        >
          {m.playground_page__visit_not_found_page()}
        </Button>
        <Button
          variant="destructive"
          nativeLink
          render={<Link to="/dashboard" search={{ testError: "slow-error" }} preload={false} />}
        >
          {m.playground_page__visit_error_page()}
        </Button>
      </CardContent>
    </Card>
  );
}
