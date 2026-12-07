// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, expect, it, vi } from "vitest";

import OrdersFilters from "./OrdersFilters";
import type { OrdersFiltersState } from "./OrdersFilters";

afterEach(cleanup);

it("applies search text immediately, including empty and one-character values", () => {
  const onChange = vi.fn();
  const filters: OrdersFiltersState = {
    search: "",
    agentId: null,
    status: null,
    hasDebt: null,
    period: { from: null, to: null },
  };
  render(<OrdersFilters filters={filters} onChange={onChange} />);
  const search = screen.getByPlaceholderText("Пошук");
  fireEvent.change(search, { target: { value: "a" } });
  expect(onChange).toHaveBeenLastCalledWith({ ...filters, search: "a" });
  fireEvent.change(search, { target: { value: "" } });
  expect(onChange).toHaveBeenLastCalledWith(filters);
});

const noFilters: OrdersFiltersState = {
  search: "",
  agentId: null,
  status: null,
  hasDebt: null,
  period: { from: null, to: null },
};

const agentOptions = [
  { id: "agent-a", name: "First agent" },
  { id: "agent-b", name: "Second agent" },
];

function agentFilter(agentId: string | null, agents = agentOptions) {
  return (
    <OrdersFilters
      filters={{ ...noFilters, agentId }}
      onChange={vi.fn()}
      showAgentFilter
      agentOptions={agents}
    />
  );
}

it("preserves typed agent text when equivalent options are rebuilt", () => {
  const { rerender } = render(agentFilter(null));
  const input = screen.getByPlaceholderText("Обрати агента");
  fireEvent.change(input, { target: { value: "Sec" } });
  expect(input).toHaveProperty("value", "Sec");

  rerender(
    agentFilter(
      null,
      agentOptions.map((agent) => ({ ...agent })),
    ),
  );
  expect(input).toHaveProperty("value", "Sec");
});

it("shows the label when an agent is selected externally", () => {
  const { rerender } = render(agentFilter("agent-a"));
  const input = screen.getByPlaceholderText("Обрати агента");
  expect(input).toHaveProperty("value", "First agent");

  rerender(agentFilter("agent-b"));
  expect(input).toHaveProperty("value", "Second agent");
});

it("clears the agent field when the external selection is reset", () => {
  const { rerender } = render(agentFilter("agent-a"));
  const input = screen.getByPlaceholderText("Обрати агента");
  expect(input).toHaveProperty("value", "First agent");

  rerender(agentFilter(null));
  expect(input).toHaveProperty("value", "");
});

it("applies and clears a selected status without a submit action", () => {
  const onChange = vi.fn();
  const filters: OrdersFiltersState = {
    search: "",
    agentId: null,
    status: null,
    hasDebt: null,
    period: { from: null, to: null },
  };
  render(<OrdersFilters filters={filters} onChange={onChange} />);
  fireEvent.click(screen.getByRole("button", { name: "Відкрити статус заявки" }));
  fireEvent.click(screen.getByRole("option", { name: "Нова заявка" }));
  expect(onChange).toHaveBeenLastCalledWith({ ...filters, status: "Нова заявка" });
  fireEvent.click(screen.getByRole("button", { name: "Очистити статус заявки" }));
  expect(onChange).toHaveBeenLastCalledWith(filters);
});

it("applies both debt option keys and clears the selected debt filter", () => {
  const onChange = vi.fn();
  const filters: OrdersFiltersState = {
    search: "",
    agentId: null,
    status: null,
    hasDebt: null,
    period: { from: null, to: null },
  };
  render(<OrdersFilters filters={filters} onChange={onChange} />);
  fireEvent.click(screen.getByRole("button", { name: "Відкрити залишок до сплати" }));
  fireEvent.click(screen.getByRole("option", { name: "Так" }));
  expect(onChange).toHaveBeenLastCalledWith({ ...filters, hasDebt: "так" });
  fireEvent.click(screen.getByRole("button", { name: "Відкрити залишок до сплати" }));
  fireEvent.click(screen.getByRole("option", { name: "Ні" }));
  expect(onChange).toHaveBeenLastCalledWith({ ...filters, hasDebt: "ні" });
  fireEvent.click(screen.getByRole("button", { name: "Очистити залишок до сплати" }));
  expect(onChange).toHaveBeenLastCalledWith(filters);
});
