import { useId, type Dispatch, type SetStateAction } from "react";

import { cn } from "@/shared/lib";
import { CloseModalIcon } from "@/shared/ui";
import type { OrderTableRow } from "@/entities/order";

type DetailsItem = NonNullable<OrderTableRow["details"]>[number];

type ModalProps = {
  isPopUpShown: boolean;
  setIsPopUpShown: Dispatch<SetStateAction<boolean>>;
  className?: string;
  comment?: string;
  confirmationUrl?: string | null | undefined;
  details?: DetailsItem[] | undefined;
  mealType?: string | null | undefined;
  totalCost?: number | null;
  commission?: number | null | undefined;
  costWithoutCommission?: number | null;
};

const moneyFormatter = new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 2 });

function formatMoney(amount: number | null | undefined): string {
  return amount != null && Number.isFinite(amount) ? `${moneyFormatter.format(amount)} €` : "—";
}

function formatRoomType(amount: number | null | undefined): string {
  return amount != null && Number.isFinite(amount) && amount !== 0
    ? `Superior · ${formatMoney(amount)}`
    : "Standard";
}

function formatService(selected: string | null | undefined, amount: number | null | undefined) {
  if (!selected && amount == null) return "—";
  return `${selected || "—"} · ${formatMoney(amount)}`;
}

const touristHeaders = [
  "П/П",
  "ПІБ",
  "Дата народження",
  "Номер телефону",
  "Серія і номер паспорту",
  "Дійсний до",
  "Виїзд з",
];
const costHeaders = [
  "Турист",
  "Тариф",
  "Номер / котедж",
  "Проживання",
  "Харчування",
  "Тип номеру",
  "Страховка",
  "Передні місця",
  "Туристичний збір",
  "Загальна сума",
  "Комісія",
  "Без комісії",
];

function TableHeader({ headers }: { headers: string[] }) {
  return (
    <thead>
      <tr className="bg-main text-[12px] text-white uppercase">
        {headers.map((header) => (
          <th
            key={header}
            scope="col"
            className="px-3 py-[18px] text-left font-normal first:rounded-l-lg last:rounded-r-lg"
          >
            {header}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export default function DetailsModal({
  isPopUpShown,
  setIsPopUpShown,
  className = "",
  comment,
  confirmationUrl,
  details = [],
  mealType,
  totalCost,
  commission,
  costWithoutCommission,
}: ModalProps) {
  const titleId = useId();
  const touristsId = useId();
  const costId = useId();
  const totals = [
    { label: "Повна вартість заявки", amount: totalCost },
    { label: "Комісія агента", amount: commission },
    { label: "Вартість без комісії агента", amount: costWithoutCommission },
  ];

  return (
    <div
      role="dialog"
      aria-modal={isPopUpShown || undefined}
      aria-hidden={!isPopUpShown}
      aria-labelledby={titleId}
      inert={!isPopUpShown}
      className={cn(
        isPopUpShown
          ? "-translate-y-1/2 scale-100 opacity-100"
          : "pointer-events-none -translate-y-1/2 scale-90 opacity-0",
        "fixed top-1/2 left-1/2 z-[60] flex max-h-[calc(100dvh-32px)] w-[92%] max-w-[1100px] -translate-x-1/2 flex-col rounded-2xl border border-main bg-white p-4 transition duration-[600ms] ease-out sm:max-h-[calc(100dvh-80px)] sm:p-[25px] xl:p-[40px]",
        className,
      )}
    >
      <div className="flex shrink-0 items-start justify-between gap-4">
        <h3 id={titleId} className="text-24semi text-black xl:text-32semi">
          Інформація про заявку
        </h3>
        <button
          type="button"
          aria-label="Закрити інформацію про заявку"
          onClick={() => setIsPopUpShown(false)}
          className="flex size-10 shrink-0 items-center justify-center rounded-full hover:bg-panel-strong focus-visible:outline-2 focus-visible:outline-main"
        >
          <CloseModalIcon className="size-[18px]" />
        </button>
      </div>
      {confirmationUrl && (
        <a
          href={confirmationUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex min-h-11 shrink-0 items-center gap-2 self-start rounded-md py-2 text-14med text-main underline decoration-main/40 underline-offset-4 transition-colors hover:decoration-main focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-main"
        >
          <svg
            aria-hidden="true"
            focusable="false"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5 shrink-0"
          >
            <path d="M12 3v12m-5-5 5 5 5-5" />
            <path d="M5 15v5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5" />
          </svg>
          <span>Завантажити підтвердження заявки</span>
        </a>
      )}
      <div className="popup-scroll scrollbar min-h-0 scrollbar-thumb-main scrollbar-track-transparent overflow-y-auto overscroll-contain pt-6 pr-1 scrollbar-thumb-rounded-full scrollbar-w-[3px]">
        {comment && (
          <div className="mb-7">
            <p className="text-16med text-black xl:text-20med">Коментар</p>
            <p className="mt-2 break-words whitespace-pre-wrap">{comment}</p>
          </div>
        )}

        <h4 id={touristsId} className="mb-4 text-16med xl:text-20med">
          Інформація про туристів
        </h4>
        <div
          role="region"
          aria-labelledby={touristsId}
          tabIndex={0}
          className="scrollbar w-full scrollbar-thumb-main overflow-x-auto scrollbar-h-[3px]"
        >
          <table aria-labelledby={touristsId} className="w-full min-w-[850px] border-collapse">
            <TableHeader headers={touristHeaders} />
            <tbody>
              {details.map((item) => (
                <tr key={item.index} className="border-b border-line text-14semi">
                  {[
                    item.index,
                    item.pib,
                    item.birthday,
                    item.phone,
                    item.passport,
                    item.passportFinish,
                    item.city,
                  ].map((value, index) => (
                    <td key={index} className="px-3 py-5">
                      {value || "—"}
                    </td>
                  ))}
                </tr>
              ))}
              {!details.length && (
                <tr>
                  <td colSpan={touristHeaders.length} className="px-3 py-5">
                    Інформація про туристів відсутня
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <h4 id={costId} className="mt-8 mb-4 text-16med xl:text-20med">
          Деталізація вартості
        </h4>
        <p className="mb-4 text-14reg">Тип харчування: {mealType || "—"}</p>
        <div
          role="region"
          aria-labelledby={costId}
          tabIndex={0}
          className="scrollbar w-full scrollbar-thumb-main overflow-x-auto scrollbar-h-[3px]"
        >
          <table aria-labelledby={costId} className="w-full min-w-[1500px] border-collapse">
            <TableHeader headers={costHeaders} />
            <tbody>
              {details.map((item) => (
                <tr key={item.index} className="border-b border-line text-14semi">
                  <th scope="row" className="min-w-[180px] px-3 py-5 text-left font-semibold">
                    {item.pib || "—"}
                  </th>
                  {[
                    formatMoney(item.cost?.tariff),
                    item.cost?.room || "—",
                    formatMoney(item.cost?.accommodation),
                    formatMoney(item.cost?.meals),
                    formatRoomType(item.cost?.airConditioning),
                    formatService(item.cost?.insurance, item.cost?.insuranceAmount),
                    formatService(item.cost?.frontSeats, item.cost?.frontSeatsAmount),
                    formatMoney(item.cost?.touristTax),
                    formatMoney(item.cost?.total),
                    formatMoney(item.cost?.commission),
                    formatMoney(item.cost?.withoutCommission),
                  ].map((value, index) => (
                    <td key={index} className="px-3 py-5 whitespace-nowrap">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
              {!details.length && (
                <tr>
                  <td colSpan={costHeaders.length} className="px-3 py-5">
                    Деталізація вартості відсутня
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <dl className="mt-6 grid gap-4 rounded-xl bg-panel p-4 text-14semi sm:grid-cols-3">
          {totals.map(({ label, amount }) => (
            <div key={label}>
              <dt className="font-normal">{label}</dt>
              <dd className="mt-2 text-16med">{formatMoney(amount)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
