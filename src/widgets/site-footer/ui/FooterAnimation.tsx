"use client";

import { usePathname } from "next/navigation";

import { AnimatedWrapper, fadeInAnimation } from "@/shared/ui";

export default function FooterAnimation({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <AnimatedWrapper key={pathname} animation={fadeInAnimation({ y: 30 })}>
      {children}
    </AnimatedWrapper>
  );
}
