import { expect, it, vi } from "vite-plus/test";

const cancelled = Symbol("cancelled");

vi.mock("@clack/prompts", () => {
  return {
    cancel() {},
    intro: vi.fn(),
    isCancel: (value: unknown) => value === cancelled,
    text: vi.fn(async () => cancelled)
  };
});

const { collectProjectInput } = await import("#@/prompts");

it("rejects project input when the user cancels the interactive prompt", async () => {
  await expect(collectProjectInput({})).rejects.toThrow("CANCELLED");
});
