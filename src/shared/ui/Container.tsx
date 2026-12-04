import type { ReactNode } from "react";

import { cn } from "@/shared/lib";

type ContainerProps = {
  children: ReactNode;
  className?: string;
};

export default function Container({ children, className = "" }: ContainerProps) {
  return (
    <div
      className={cn(
        "container xs:min-w-full sm:min-w-[640px] md:min-w-[768px] lg:min-w-[1024px] xl:max-w-[1280px] xl:min-w-[1280px]",
        className,
      )}
    >
      {children}
    </div>
  );
}
