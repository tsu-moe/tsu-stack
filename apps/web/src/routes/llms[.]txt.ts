import { createFileRoute } from "@tanstack/react-router";

import { agentIndexContent } from "@/config/agent-index.config";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { createLlmsTextResponse } = await import("@tsu-stack/seo/discovery/markdown");
        return createLlmsTextResponse(agentIndexContent);
      }
    }
  }
});
