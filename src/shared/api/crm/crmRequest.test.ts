import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const { post } = vi.hoisted(() => ({
  post: vi.fn<
    (
      endpoint: string,
      payload: unknown,
      config?: { headers: Record<string, string> },
    ) => Promise<AxiosResponse<unknown>>
  >(),
}));
vi.mock("server-only", () => ({}));
vi.mock("./crmInstance", () => ({ default: { post } }));

let tokenCount = 0;
let calls: string[];
let respond: () => Promise<AxiosResponse<unknown>>;
const response = (data: unknown): AxiosResponse<unknown> => ({
  data,
  status: 200,
  statusText: "OK",
  headers: {},
  config: { headers: new AxiosHeaders() },
});
function failure(status?: number, code = "ERR_NETWORK") {
  return new AxiosError(
    "private-error-message",
    code,
    undefined,
    undefined,
    status === undefined ? undefined : { ...response({ private: "private-response" }), status },
  );
}
beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-04T10:00:00Z"));
  vi.spyOn(console, "error").mockImplementation(() => {});
  tokenCount = 0;
  calls = [];
  respond = () => Promise.resolve(response({ ok: true }));
  post.mockReset().mockImplementation((endpoint: string) => {
    if (endpoint === "token/get/")
      return Promise.resolve(response({ dataArray: { token: `private-token-${++tokenCount}` } }));
    calls.push(endpoint);
    return respond();
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it.each([401, 200])(
  "refreshes a rejected token at HTTP %s and retries a write once",
  async (status) => {
    let count = 0;
    respond = () => {
      if (++count === 1) {
        const rejected = { ...response({ status: 0, errorArray: ["wrong token"] }), status };
        return status === 401
          ? Promise.reject(new AxiosError("rejected", undefined, undefined, undefined, rejected))
          : Promise.resolve(rejected);
      }
      return Promise.resolve(response({ ok: true }));
    };
    const { crmWrite } = await import("./crmRequest");
    expect(await crmWrite("order/set/", { private: "private-request" })).toEqual({ ok: true });
    expect(tokenCount).toBe(2);
    expect(calls).toHaveLength(2);
    expect(
      post.mock.calls
        .filter(([endpoint]) => endpoint === "order/set/")
        .map(([, , config]) => config?.headers.token),
    ).toEqual(["private-token-1", "private-token-2"]);
  },
);
it("refreshes on HTTP 401 even without a token error body", async () => {
  const error = failure(401);
  respond = vi
    .fn()
    .mockRejectedValueOnce(error)
    .mockResolvedValue(response({ ok: true }));
  const { crmRead } = await import("./crmRequest");
  await expect(crmRead("order/get/", {})).resolves.toEqual({ ok: true });
  expect(tokenCount).toBe(2);
});
it("propagates the second token refusal without a third endpoint attempt", async () => {
  const error = failure(401);
  respond = () => Promise.reject(error);
  const { crmWrite } = await import("./crmRequest");
  await expect(crmWrite("order/set/", {})).rejects.toBe(error);
  expect(calls).toHaveLength(2);
  expect(console.error).toHaveBeenCalledWith(
    "CRM request failed",
    expect.objectContaining({ kind: "token", attempt: 1, willRetry: true }),
  );
  expect(post.mock.lastCall?.[2]?.headers).toEqual({
    token: "private-token-2",
    "Content-Type": "application/json",
  });
  expect(tokenCount).toBe(2);
});
it("retains a token obtained while an older request was in flight", async () => {
  const { getCrmToken } = await import("./getCrmToken");
  const { crmRead } = await import("./crmRequest");
  await getCrmToken();
  let rejectOld: (error: unknown) => void = () => {
    throw new Error("request not started");
  };
  respond = () =>
    new Promise((_resolve, reject) => {
      rejectOld = reject;
    });
  const old = crmRead("order/get/", {});
  await vi.advanceTimersByTimeAsync(0);
  expect(calls).toHaveLength(1);
  vi.setSystemTime(Date.now() + 51 * 60_000);
  expect(await getCrmToken()).toBe("private-token-2");
  respond = () => Promise.resolve(response({ ok: true }));
  rejectOld(failure(401));
  await old;
  expect(tokenCount).toBe(2);
  expect(post.mock.lastCall?.[2]?.headers.token).toBe("private-token-2");
});
it("caches for 50 minutes and shares concurrent token acquisition", async () => {
  const { getCrmToken } = await import("./getCrmToken");
  expect(await Promise.all([getCrmToken(), getCrmToken()])).toEqual([
    "private-token-1",
    "private-token-1",
  ]);
  vi.setSystemTime(Date.now() + 49 * 60_000);
  expect(await getCrmToken()).toBe("private-token-1");
  vi.setSystemTime(Date.now() + 2 * 60_000);
  expect(await getCrmToken()).toBe("private-token-2");
  expect(tokenCount).toBe(2);
});
it.each([
  [undefined, "ECONNABORTED"],
  [undefined, "ERR_NETWORK"],
  [503, "ERR_BAD_RESPONSE"],
] as const)("retries a read once after one second for %s / %s", async (status, code) => {
  respond = vi
    .fn()
    .mockRejectedValueOnce(failure(status, code))
    .mockResolvedValue(response({ ok: true }));
  const { crmRead } = await import("./crmRequest");
  const pending = crmRead("order/get/", {});
  // Keep the rejection observed during regression runs against the original non-retrying code.
  void pending.catch(() => {});
  await vi.advanceTimersByTimeAsync(0);
  expect(calls).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(999);
  expect(calls).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(await pending).toEqual({ ok: true });
  expect(calls).toHaveLength(2);
  expect(console.error).toHaveBeenCalledWith(
    "CRM request failed",
    expect.objectContaining({
      kind: code === "ECONNABORTED" ? "timeout" : status === undefined ? "network" : "http",
      status,
      attempt: 1,
      willRetry: true,
    }),
  );
});
it("does not retry HTTP 400", async () => {
  const error = failure(400);
  respond = () => Promise.reject(error);
  const { crmRead } = await import("./crmRequest");
  await expect(crmRead("contact/get/", {})).rejects.toBe(error);
  expect(calls).toHaveLength(1);
});
it("propagates the original last error after two failed reads", async () => {
  const error = failure(503);
  respond = () => Promise.reject(error);
  const { crmRead } = await import("./crmRequest");
  const pending = expect(crmRead("order/get/", {})).rejects.toBe(error);
  await vi.runAllTimersAsync();
  await pending;
  expect(calls).toHaveLength(2);
});
it.each([
  [undefined, "ECONNABORTED"],
  [undefined, "ERR_NETWORK"],
  [503, "ERR_BAD_RESPONSE"],
] as const)(
  "never repeats a write after %s / %s and preserves the Axios error",
  async (status, code) => {
    const error = failure(status, code);
    respond = () => Promise.reject(error);
    const { crmWrite } = await import("./crmRequest");
    await expect(crmWrite("contact/set/", {})).rejects.toBe(error);
    expect(calls).toHaveLength(1);
    expect(console.error).toHaveBeenCalledWith(
      "CRM request failed",
      expect.objectContaining({
        kind: code === "ECONNABORTED" ? "timeout" : status === undefined ? "network" : "http",
        status,
        attempt: 1,
        willRetry: false,
      }),
    );
  },
);
it.each([
  [401, 503],
  [503, 401],
])("combines the two read retry budgets in order %j", async (first, second) => {
  respond = vi
    .fn()
    .mockRejectedValueOnce(failure(first))
    .mockRejectedValueOnce(failure(second))
    .mockResolvedValue(response({ ok: true }));
  const { crmRead } = await import("./crmRequest");
  const pending = crmRead("order/get/", {});
  void pending.catch(() => {});
  await vi.runAllTimersAsync();
  expect(await pending).toEqual({ ok: true });
  expect(calls).toHaveLength(3);
  expect(tokenCount).toBe(2);
});
it("logs only the safe fields, once per failed attempt", async () => {
  const error = failure(503);
  respond = () => Promise.reject(error);
  const { crmRead } = await import("./crmRequest");
  const pending = expect(crmRead("order/get/", { private: "private-request" })).rejects.toBe(error);
  await vi.runAllTimersAsync();
  await pending;
  expect(console.error).toHaveBeenCalledTimes(2);
  expect(vi.mocked(console.error).mock.calls).toEqual(
    [1, 2].map((attempt) => [
      "CRM request failed",
      {
        endpoint: "order/get/",
        status: 503,
        kind: "http",
        durationMs: 0,
        attempt,
        willRetry: attempt === 1,
      },
    ]),
  );
  expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(/private-/);
});
