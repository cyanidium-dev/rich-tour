export const ORDER_STATUSES = [
  {
    id: "35",
    label: "Нова заявка",
    completed: false,
  },
  {
    id: "36",
    label: "Нова заявка",
    completed: false,
  },
  {
    id: "39",
    label: "В роботі",
    completed: false,
  },
  {
    id: "40",
    label: "Дані внесено",
    completed: false,
  },
  {
    id: "41",
    label: "Відправлено на підтвердження",
    completed: false,
  },
  {
    id: "42",
    label: "Відмова від заявки",
    completed: true,
  },
  {
    id: "43",
    label: "Підтверджено. Чекаю оплату завдатку",
    completed: false,
  },
  {
    id: "44",
    label: "Оплачено завдаток",
    completed: false,
  },
  {
    id: "45",
    label: "Оплата залишкової вартості туру",
    completed: false,
  },
  {
    id: "46",
    label: "Відправлено на оплату",
    completed: false,
  },
  {
    id: "47",
    label: "Повна оплата",
    completed: false,
  },
  {
    id: "48",
    label: "Тур завершено",
    completed: true,
  },
  {
    id: "84",
    label: "Кошти повернуто",
    completed: true,
  },
] as const satisfies readonly { id: string; label: string; completed: boolean }[];

export type OrderStatusId = (typeof ORDER_STATUSES)[number]["id"];

export function isOrderStatusId(value: unknown): value is OrderStatusId {
  return ORDER_STATUSES.some(({ id }) => id === value);
}

const labels: Record<string, string> = Object.fromEntries(
  ORDER_STATUSES.map(({ id, label }) => [id, label]),
);

export function getOrderStatusName(statusId: string | number) {
  return labels[statusId] || `Статус CRM #${statusId}`;
}

export const completedOrderStatusIds: ReadonlySet<OrderStatusId> = new Set(
  ORDER_STATUSES.filter(({ completed }) => completed).map(({ id }) => id),
);

export const orderStatusFilterOptions = [...new Set(ORDER_STATUSES.map(({ label }) => label))].map(
  (label) => ({ key: label, label }),
);
