import { cn } from "@/shared/lib";
import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";
import type { OrderTableRow } from "@/entities/order";

import OrderItem from "./OrderItem";

type CategoryProps = {
  category: { orders: OrderTableRow[] };
  showTourDetails: (id: string | number) => void;
  variant?: "agent" | "agency";
};

export default function Category({ showTourDetails, category, variant = "agent" }: CategoryProps) {
  const { orders } = category;
  const isAgency = variant === "agency";

  return (
    <AnimatedWrapper animation={fadeInAnimation({ y: 30, delay: 0.4 })} className="relative">
      <div className="scrollbar w-full overflow-x-auto scrollbar-h-[2.5px]">
        <table
          className={cn(isAgency ? "w-[1224px]" : "w-[1240px]", "table-fixed border-collapse")}
        >
          <colgroup>
            {isAgency && <col className="w-[105px]" />}
            <col className={cn(isAgency ? "w-[85px]" : "w-[96px]")} />
            <col className={cn(isAgency ? "w-[145px]" : "w-[150px]")} />
            {!isAgency && <col className="w-[70px]" />}
            <col className={cn(isAgency ? "w-[155px]" : "w-[170px]")} />
            <col className="w-[120px]" />
            <col className="w-[130px]" />
            <col className={cn(isAgency ? "w-[85px]" : "w-[94px]")} />
            <col className={cn(isAgency ? "w-[95px]" : "w-[100px]")} />
            <col className={cn(isAgency ? "w-[115px]" : "w-[116px]")} />
            <col className={cn(isAgency ? "w-[95px]" : "w-[102px]")} />
            <col className={cn(isAgency ? "w-[93px]" : "w-[90px]")} />
          </colgroup>

          <thead>
            <tr className="bg-main text-[12px] font-normal text-white uppercase">
              {isAgency && (
                <th className="rounded-tl-lg rounded-bl-lg px-2 py-[18px] text-left font-normal">
                  Агент
                </th>
              )}
              <th
                className={cn(
                  !isAgency && "rounded-tl-lg rounded-bl-lg",
                  "px-2 py-[18px] text-left font-normal",
                )}
              >
                Номер замовлення
              </th>
              <th className="px-2 py-[18px] text-left font-normal">
                Назва <br /> туру
              </th>
              {!isAgency && (
                <th className="px-2 py-[18px] text-left font-normal">
                  Кількість <br /> днів
                </th>
              )}
              <th className="px-2 py-[18px] text-left font-normal">
                Дані <br /> туристів
              </th>
              <th className="px-2 py-[18px] text-left font-normal">Повна вартість заявки</th>
              <th className="px-2 py-[18px] text-left font-normal">Комісія</th>
              <th className="px-2 py-[18px] text-left font-normal">Внесено коштів</th>
              <th className="px-2 py-[18px] text-left font-normal">Залишок до сплати</th>
              <th className="px-2 py-[18px] text-left font-normal">Дата початку і завершення</th>
              <th className="px-2 py-[18px] text-left font-normal">Статус заявки</th>
              <th className="rounded-tr-lg rounded-br-lg px-2 py-[18px] text-left font-normal">
                Коментар
              </th>
            </tr>
          </thead>

          <tbody>
            {orders.map((order) => (
              <OrderItem
                showTourDetails={showTourDetails}
                key={order.id}
                order={order}
                variant={variant}
              />
            ))}
          </tbody>
        </table>
      </div>
    </AnimatedWrapper>
  );
}
