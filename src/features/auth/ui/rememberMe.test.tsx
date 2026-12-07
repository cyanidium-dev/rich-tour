// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import axios from "axios";
import React from "react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";

import {
  getRememberedCredentials,
  REMEMBERED_CREDENTIALS_KEY,
  saveRememberedCredentials,
} from "../model/rememberedCredentials";
import ChangePassword from "./ChangePassword";
import LoginForm from "./LoginForm";

vi.mock("axios", () => ({ default: { post: vi.fn(), isAxiosError: () => false } }));

const callbacks = () => ({ setIsError: vi.fn(), setIsNotificationShown: vi.fn() });
const fields = (container: HTMLElement) => ({
  email: container.querySelector('[name="email"]') as HTMLInputElement,
  password: container.querySelector('[name="password"]') as HTMLInputElement,
  remember: container.querySelector('input[type="checkbox"]') as HTMLInputElement,
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

it("uses the correct credential field types and toggles password visibility without submitting", () => {
  const { container, getByRole, rerender } = render(<LoginForm {...callbacks()} />);
  const { email, password } = fields(container);
  expect(email.type).toBe("text");
  expect(email.autocomplete).toBe("username");
  expect(password.type).toBe("password");
  expect(password.autocomplete).toBe("current-password");
  fireEvent.change(email, { target: { value: "agency" } });
  fireEvent.change(password, { target: { value: "secret" } });
  const show = getByRole("button", { name: "Показати пароль" });
  expect(show.getAttribute("type")).toBe("button");
  expect(show.tabIndex).toBe(0);
  show.focus();
  expect(document.activeElement).toBe(show);
  fireEvent.click(show);
  expect(password.type).toBe("text");
  expect(getByRole("button", { name: "Приховати пароль" }).getAttribute("aria-pressed")).toBe(
    "true",
  );
  fireEvent.click(getByRole("button", { name: "Приховати пароль" }));
  expect(password.type).toBe("password");
  rerender(<LoginForm {...callbacks()} />);
  expect(email.value).toBe("agency");
  expect(password.value).toBe("secret");
  expect(axios.post).not.toHaveBeenCalled();
});

it("restores only the remembered email and removes it when unchecked", async () => {
  saveRememberedCredentials({ email: "agent@example.com" });
  const { container } = render(<LoginForm {...callbacks()} />);
  await waitFor(() => expect(fields(container).email.value).toBe("agent@example.com"));
  expect(fields(container).password.value).toBe("");
  expect(fields(container).remember.checked).toBe(true);
  fireEvent.click(fields(container).remember);
  expect(getRememberedCredentials()).toBeNull();
  expect(fields(container).remember.checked).toBe(false);
});

it("renders an empty email and an unchecked box on the server when an email is stored", () => {
  saveRememberedCredentials({ email: "fixture@example.invalid" });
  const container = document.createElement("div");
  container.innerHTML = renderToString(<LoginForm {...callbacks()} />);
  expect(fields(container).email.value).toBe("");
  expect(fields(container).remember.checked).toBe(false);
});

it("does not save credentials after a failed login", async () => {
  vi.mocked(axios.post).mockRejectedValue(new Error("LOGIN_FAILED"));
  const { container } = render(<LoginForm {...callbacks()} />);
  fireEvent.change(fields(container).email, { target: { value: "agency" } });
  fireEvent.change(fields(container).password, { target: { value: "secret" } });
  fireEvent.click(fields(container).remember);
  fireEvent.submit(container.querySelector("form")!);
  await waitFor(() =>
    expect(axios.post).toHaveBeenCalledWith("/api/auth/login", {
      email: "agency",
      password: "secret",
      rememberMe: true,
    }),
  );
  expect(window.localStorage.getItem(REMEMBERED_CREDENTIALS_KEY)).toBeNull();
});

it("saves only email after a successful remembered login and restores it on reopening", async () => {
  vi.mocked(axios.post).mockResolvedValue({ data: { role: "agent" } });
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { container, unmount } = render(<LoginForm {...callbacks()} />);
  fireEvent.change(fields(container).email, { target: { value: "agent@example.com" } });
  fireEvent.change(fields(container).password, { target: { value: "secret" } });
  fireEvent.click(fields(container).remember);
  fireEvent.submit(container.querySelector("form")!);
  await waitFor(() =>
    expect(getRememberedCredentials()).toEqual({
      email: "agent@example.com",
    }),
  );
  expect(REMEMBERED_CREDENTIALS_KEY).toBe("rich-tour.remembered-email.v1");
  expect(
    Object.fromEntries(
      Object.keys(window.localStorage).map((key) => [key, window.localStorage.getItem(key)]),
    ),
  ).toEqual({
    [REMEMBERED_CREDENTIALS_KEY]: JSON.stringify({ email: "agent@example.com" }),
  });
  unmount();
  const reopened = render(<LoginForm {...callbacks()} />);
  await waitFor(() => expect(fields(reopened.container).email.value).toBe("agent@example.com"));
  expect(fields(reopened.container).password.value).toBe("");
});

it("does not read or write browser storage when changing passwords", async () => {
  saveRememberedCredentials({ email: "agent@example.com" });
  const read = vi.spyOn(Storage.prototype, "getItem");
  const write = vi.spyOn(Storage.prototype, "setItem");
  vi.mocked(axios.post).mockResolvedValue({ data: { success: true } });
  const props = callbacks();
  const { container } = render(<ChangePassword {...props} />);
  for (const [name, value] of Object.entries({
    currentPassword: "fixture-current",
    password: "fixture-next",
    repeatPassword: "fixture-next",
  })) {
    fireEvent.change(container.querySelector(`[name="${name}"]`)!, { target: { value } });
  }
  fireEvent.submit(container.querySelector("form")!);
  await waitFor(() => expect(props.setIsNotificationShown).toHaveBeenCalledWith(true));
  expect(read).not.toHaveBeenCalled();
  expect(write).not.toHaveBeenCalled();
});

it("still accepts input when browser storage is blocked", async () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  vi.mocked(axios.post).mockRejectedValue(new Error("LOGIN_FAILED"));
  const { container } = render(<LoginForm {...callbacks()} />);
  fireEvent.change(fields(container).email, { target: { value: "agency" } });
  fireEvent.change(fields(container).password, { target: { value: "secret" } });
  fireEvent.click(fields(container).remember);
  fireEvent.submit(container.querySelector("form")!);
  await waitFor(() => expect(axios.post).toHaveBeenCalled());
  expect(fields(container).email.value).toBe("agency");
});

it.each([{ role: "admin" }, {}, null])(
  "shows UNKNOWN_ROLE for an unexpected login response %j and saves nothing",
  async (data) => {
    vi.mocked(axios.post).mockResolvedValue({ data });
    const setErrorMessage = vi.fn();
    const { container } = render(<LoginForm {...callbacks()} setErrorMessage={setErrorMessage} />);
    fireEvent.change(fields(container).email, { target: { value: "agent@example.com" } });
    fireEvent.change(fields(container).password, { target: { value: "secret" } });
    fireEvent.click(fields(container).remember);
    fireEvent.submit(container.querySelector("form")!);
    await waitFor(() => expect(setErrorMessage).toHaveBeenCalledWith("UNKNOWN_ROLE"));
    expect(getRememberedCredentials()).toBeNull();
  },
);
