import { expect, it } from "vitest";

import { parseCrmOrders } from "./schema";
import {
  completedOrderStatusIds,
  getOrderStatusName,
  isOrderStatusId,
  orderStatusFilterOptions,
} from "./statuses";

const legacyStatuses = [
  ["36", "Нова заявка"],
  ["39", "В роботі"],
  ["40", "Дані внесено"],
  ["41", "Відправлено на підтвердження"],
  ["42", "Відмова від заявки"],
  ["43", "Підтверджено. Чекаю оплату завдатку"],
  ["44", "Оплачено завдаток"],
  ["45", "Оплата залишкової вартості туру"],
  ["46", "Відправлено на оплату"],
  ["47", "Повна оплата"],
  ["48", "Тур завершено"],
  ["84", "Кошти повернуто"],
] as const;

it.each(legacyStatuses)("keeps the legacy label for status %s", (id, label) => {
  expect(getOrderStatusName(id)).toBe(label);
  expect(getOrderStatusName(Number(id))).toBe(label);
});

it("keeps the fallback for an unknown CRM status", () => {
  expect(getOrderStatusName("999")).toBe("Статус CRM #999");
  expect(getOrderStatusName(999)).toBe("Статус CRM #999");
});

it("archives exactly the three normalized final status ids", () => {
  expect([...completedOrderStatusIds]).toEqual(["42", "48", "84"]);
  for (const order of parseCrmOrders(
    [42, 48, 84].map((statusid) => ({ id: statusid, statusid })),
  )) {
    expect(typeof order.statusid).toBe("string");
    expect(isOrderStatusId(order.statusid) && completedOrderStatusIds.has(order.statusid)).toBe(
      true,
    );
  }
  expect((completedOrderStatusIds as ReadonlySet<unknown>).has(42)).toBe(false);
});

it("recognizes exactly the supported string status ids", () => {
  expect(isOrderStatusId("35")).toBe(true);
  for (const [id] of legacyStatuses) expect(isOrderStatusId(id)).toBe(true);
  for (const value of [42, "999", "", null, undefined, {}, true])
    expect(isOrderStatusId(value)).toBe(false);
});

it("keeps unique filter labels in their legacy order", () => {
  expect(orderStatusFilterOptions).toEqual(
    legacyStatuses.map(([, label]) => ({ key: label, label })),
  );
  expect(orderStatusFilterOptions.filter(({ key }) => key === "Нова заявка")).toHaveLength(1);
});

it("names CRM status 35 as a new order", () => {
  expect(getOrderStatusName("35")).toBe("Нова заявка");
});
