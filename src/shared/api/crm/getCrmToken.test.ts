import { beforeEach, expect, it, vi } from "vitest";

const { post } = vi.hoisted(() => ({ post: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("./crmInstance", () => ({ default: { post } }));

beforeEach(() => {
  vi.resetModules();
  post.mockReset();
});

async function getCrmToken() {
  return (await import("./getCrmToken")).getCrmToken();
}

it("reads the token from a valid CRM response and caches it", async () => {
  post.mockResolvedValue({ data: { dataArray: { token: "fixture-token", extra: 1 } } });
  const { getCrmToken: read } = await import("./getCrmToken");
  expect(await read()).toBe("fixture-token");
  expect(await read()).toBe("fixture-token");
  expect(post).toHaveBeenCalledTimes(1);
});

it.each([
  null,
  {},
  { dataArray: null },
  { dataArray: {} },
  { dataArray: { token: "" } },
  { dataArray: { token: 123 } },
])("rejects a response without a token (%j) on the existing error path", async (response) => {
  post.mockResolvedValue({ data: response });
  const error: unknown = await getCrmToken().catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(Error);
  expect(error).toMatchObject({
    message: "CRM token not received",
    cause: { endpoint: "token/get/", response },
  });
});
