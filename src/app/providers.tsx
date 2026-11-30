"use client";

import { I18nProvider } from "@react-aria/i18n";
import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

import SplashGate from "@/components/shared/animation/SplashGate";
import { CurrencyProvider } from "@/context/CurrencyContext";

interface ProvidersProps {
  children: ReactNode;
}

export default function Providers({ children }: ProvidersProps) {
  return (
    <MotionConfig reducedMotion="user">
      <SplashGate>
        <I18nProvider locale="uk-UA">
          <CurrencyProvider>{children}</CurrencyProvider>
        </I18nProvider>
      </SplashGate>
    </MotionConfig>
  );
}
