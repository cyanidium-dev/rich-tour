// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import CallBack from "./CallBack";

vi.mock("../../../shared/ui/notification-popup/NotificationPopUp", () => ({
  default: ({
    isPopUpShown,
    setIsPopUpShown,
    title,
    description,
  }: {
    isPopUpShown: boolean;
    setIsPopUpShown: (isShown: boolean) => void;
    title: string;
    description: string;
  }) =>
    isPopUpShown ? (
      <div role="alert">
        <p>{title}</p>
        <p>{description}</p>
        <button type="button" onClick={() => setIsPopUpShown(false)}>
          Закрити
        </button>
      </div>
    ) : null,
}));
vi.mock("../../../shared/ui/backdrop/Backdrop", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function field(container: HTMLElement, name: string) {
  const element = container.querySelector(`[name="${name}"]`);
  if (!(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement))
    throw new Error(`Missing field ${name}`);
  return element;
}

function fillAndSubmit(container: HTMLElement) {
  fireEvent.change(field(container, "name"), { target: { value: "Тест" } });
  fireEvent.input(field(container, "phone"), { target: { value: "+38 (067) 123-45-67" } });
  fireEvent.change(field(container, "message"), { target: { value: "Вигадане питання" } });
  const form = container.querySelector("form");
  if (!form) throw new Error("Missing form");
  fireEvent.submit(form);
}

function stubFetch(response: Response) {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

it("hides the footer honeypot from people and the Tab order", () => {
  const { container } = render(<CallBack />);
  const trap = field(container, "website");
  expect(trap.tabIndex).toBe(-1);
  expect(trap.getAttribute("aria-hidden")).toBe("true");
  expect(trap.getAttribute("autocomplete")).toBe("off");
  expect(trap.className).toContain("-left-");
});

it("sends one callback request with the form fields and the honeypot, then thanks and clears", async () => {
  const fetch = stubFetch(new Response('{"ok":true}', { status: 201 }));
  const { container, getByRole } = render(<CallBack />);
  fillAndSubmit(container);
  await waitFor(() => expect(getByRole("alert").textContent).toContain("Дякуємо за повідомлення!"));
  expect(getByRole("alert").textContent).toContain("Наш менеджер скоро зв'яжеться з вами.");
  expect(fetch).toHaveBeenCalledOnce();
  const [url, init] = fetch.mock.calls[0] ?? [];
  expect(url).toBe("/api/callback");
  expect(init?.method).toBe("POST");
  expect(JSON.parse(String(init?.body))).toEqual({
    name: "Тест",
    phone: "+38 (067) 123-45-67",
    message: "Вигадане питання",
    website: "",
  });
  expect(field(container, "name").value).toBe("");
  expect(field(container, "message").value).toBe("");
});

it("shows the error popup when the email could not be sent", async () => {
  stubFetch(new Response('{"error":"CALLBACK_SEND_FAILED"}', { status: 503 }));
  const { container, getByRole } = render(<CallBack />);
  fillAndSubmit(container);
  await waitFor(() =>
    expect(getByRole("alert").textContent).toContain("На жаль, щось пішло не так"),
  );
  expect(getByRole("alert").textContent).toContain(
    "Спробуйте відправити форму ще раз або зателефонуйте нам.",
  );
  expect(field(container, "name").value).toBe("Тест");
});

it("shows the rate-limit message for a 429 response without JSON", async () => {
  stubFetch(new Response("", { status: 429 }));
  const { container, getByRole } = render(<CallBack />);
  fillAndSubmit(container);
  await waitFor(() =>
    expect(getByRole("alert").textContent).toContain(
      "Забагато заявок. Спробуйте ще раз через 10 хвилин.",
    ),
  );
  expect(getByRole("alert").textContent).toContain("На жаль, щось пішло не так");
});

it("resets the message on each attempt: 429, then 503, then success", async () => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit): Promise<Response> => {
    throw new Error("Unexpected extra request");
  });
  fetch
    .mockResolvedValueOnce(new Response("", { status: 429 }))
    .mockResolvedValueOnce(new Response('{"error":"CALLBACK_SEND_FAILED"}', { status: 503 }))
    .mockResolvedValueOnce(new Response('{"ok":true}', { status: 201 }));
  vi.stubGlobal("fetch", fetch);
  const { container, getByRole, queryByRole } = render(<CallBack />);
  const closePopup = () => {
    fireEvent.click(getByRole("button", { name: "Закрити" }));
    expect(queryByRole("alert")).toBeNull();
  };

  fillAndSubmit(container);
  await waitFor(() =>
    expect(getByRole("alert").textContent).toContain(
      "Забагато заявок. Спробуйте ще раз через 10 хвилин.",
    ),
  );
  closePopup();

  fillAndSubmit(container);
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  await waitFor(() =>
    expect(getByRole("alert").textContent).toContain(
      "Спробуйте відправити форму ще раз або зателефонуйте нам.",
    ),
  );
  expect(getByRole("alert").textContent).toContain("На жаль, щось пішло не так");
  expect(getByRole("alert").textContent).not.toContain("Забагато заявок");
  expect(field(container, "name").value).toBe("Тест");
  closePopup();

  fillAndSubmit(container);
  await waitFor(() => expect(getByRole("alert").textContent).toContain("Дякуємо за повідомлення!"));
  expect(getByRole("alert").textContent).toContain("Наш менеджер скоро зв'яжеться з вами.");
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(field(container, "name").value).toBe("");
  expect(field(container, "message").value).toBe("");
});
