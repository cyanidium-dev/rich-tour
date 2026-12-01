// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import axios from "axios";
import React from "react";
import { afterEach, expect, it, vi } from "vitest";

import AgencyInfoForm from "./AgencyInfoForm";
import AgentInfoForm from "./AgentInfoForm";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("axios", () => ({ default: { post: vi.fn(), patch: vi.fn(), isAxiosError: () => false } }));
const callbacks = () => ({ setIsError: vi.fn(), setIsNotificationShown: vi.fn() });
const agentValues = {
  email: "agent@example.com",
  companyName: "Company",
  legalCompanyName: "Legal",
  phone: "+38 (067) 123-45-67",
  edrpou: "12345678",
  city: "Kyiv",
  taxForm: "fop",
  site: "",
};
const agencyValues = {
  legalAgencyName: "Agency",
  login: "agency",
  agencyEmail: "agency@example.com",
  agencyPhone: agentValues.phone,
  mainOfficeEmail: "office@example.com",
};
afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});
function fill(container: HTMLElement, name: string, value: string) {
  fireEvent.change(container.querySelector(`[name="${name}"]`)!, { target: { value } });
}
function submit(container: HTMLElement) {
  fireEvent.submit(container.querySelector("form")!);
}

it("reinitializes an agent profile when server props change", async () => {
  const props = callbacks();
  const { container, rerender } = render(<AgentInfoForm initialValues={agentValues} {...props} />);
  fill(container, "companyName", "Unsaved change");
  rerender(
    <AgentInfoForm initialValues={{ ...agentValues, companyName: "Server change" }} {...props} />,
  );
  await waitFor(() =>
    expect((container.querySelector('[name="companyName"]') as HTMLInputElement).value).toBe(
      "Server change",
    ),
  );
});

it("smoke: all seven forms reject empty submissions without API calls — profile", async () => {
  for (const element of [
    <AgentInfoForm key="agent" initialValues={{ ...agentValues, email: "" }} {...callbacks()} />,
    <AgencyInfoForm key="agency" initialValues={{ ...agencyValues, login: "" }} {...callbacks()} />,
  ]) {
    const { container } = render(element);
    submit(container);
    await waitFor(() => expect(container.querySelectorAll("p.text-red").length).toBeGreaterThan(0));
    cleanup();
  }
  expect(axios.post).not.toHaveBeenCalled();
  expect(axios.patch).not.toHaveBeenCalled();
});

it("smoke: both profiles submit existing payloads", async () => {
  vi.mocked(axios.patch).mockResolvedValue({ data: { success: true } });
  for (const [element, url] of [
    [
      <AgentInfoForm key="agent" initialValues={agentValues} {...callbacks()} />,
      "/api/agent/profile",
    ],
    [
      <AgencyInfoForm key="agency" initialValues={agencyValues} {...callbacks()} />,
      "/api/agency/profile",
    ],
  ] as const) {
    const { container } = render(element);
    submit(container);
    await waitFor(() =>
      expect(axios.patch).toHaveBeenCalledWith(
        url,
        expect.objectContaining(
          url.includes("/agent/") ? { email: agentValues.email } : { login: agencyValues.login },
        ),
        expect.objectContaining({ withCredentials: true }),
      ),
    );
    cleanup();
  }
});

it("retains profile edits on failure, releases loading and allows a retry", async () => {
  for (const kind of ["agent", "agency"] as const) {
    const props = callbacks();
    const field = kind === "agent" ? "companyName" : "legalAgencyName";
    let rejectRequest!: (error: Error) => void;
    vi.mocked(axios.patch).mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectRequest = reject;
        }),
    );
    const { container, rerender } = render(
      kind === "agent" ? (
        <AgentInfoForm initialValues={agentValues} {...props} />
      ) : (
        <AgencyInfoForm initialValues={agencyValues} {...props} />
      ),
    );
    fill(container, field, "Edited name");
    submit(container);
    const button = container.querySelector(
      'form > div button:not([type="button"])',
    ) as HTMLButtonElement;
    await waitFor(() => expect(button.disabled).toBe(true));
    await act(async () => {
      rejectRequest(new Error("fixture failure"));
    });
    expect(props.setIsError).toHaveBeenLastCalledWith(true);
    expect(props.setIsNotificationShown).toHaveBeenLastCalledWith(true);
    expect((container.querySelector(`[name="${field}"]`) as HTMLInputElement).value).toBe(
      "Edited name",
    );
    expect(button.disabled).toBe(false);
    vi.mocked(axios.patch).mockResolvedValueOnce({ data: { success: true } });
    submit(container);
    await waitFor(() => expect(button.disabled).toBe(false));
    await waitFor(() => expect(props.setIsError).toHaveBeenLastCalledWith(false));
    // A parent rerender with unchanged server data must not undo the saved edits.
    rerender(
      kind === "agent" ? (
        <AgentInfoForm initialValues={{ ...agentValues }} {...props} />
      ) : (
        <AgencyInfoForm initialValues={{ ...agencyValues }} {...props} />
      ),
    );
    expect((container.querySelector(`[name="${field}"]`) as HTMLInputElement).value).toBe(
      "Edited name",
    );
    cleanup();
  }
});
