"use client";

import Link from "next/link";
import { useState } from "react";

import { Container, MainButton } from "@/shared/ui";
import BurgerMenu from "@/widgets/site-header/ui/BurgerMenu";
import BurgerMenuButton from "@/widgets/site-header/ui/BurgerMenuButton";
import CurrencyRate from "@/widgets/site-header/ui/currencyRate/CurrencyRate";
import LogoLink from "@/components/shared/logoLink/LogoLink";

interface HeaderMobProps {
  isAuthenticated: boolean;
  role?: "agent" | "agency";
  showSmartTours: boolean;
}

export default function HeaderMob({ isAuthenticated, role, showSmartTours }: HeaderMobProps) {
  const [isHeaderMenuOpened, setIsHeaderMenuOpened] = useState(false);

  const toggleHeaderMenuOpen = () => setIsHeaderMenuOpened((prev) => !prev);

  const cabinetHref = role === "agency" ? "/agency" : "/agent";

  return (
    <>
      <Container className="flex items-center justify-between py-4 lg:hidden">
        <LogoLink className="h-auto w-[44px] xl:w-[75px]" />

        <div className="flex items-center gap-x-2">
          <CurrencyRate />

          {isAuthenticated ? (
            <Link href={cabinetHref}>
              <MainButton className="text-10med xl:text-14med">Мій кабінет</MainButton>
            </Link>
          ) : (
            <Link href="/auth/sign-in">
              <MainButton className="text-10med xl:text-14med">Вхід для агентів</MainButton>
            </Link>
          )}

          <BurgerMenuButton
            isHeaderMenuOpened={isHeaderMenuOpened}
            toggleHeaderMenuOpen={toggleHeaderMenuOpen}
          />
        </div>
      </Container>

      <BurgerMenu
        isHeaderMenuOpened={isHeaderMenuOpened}
        setIsHeaderMenuOpened={setIsHeaderMenuOpened}
        showSmartTours={showSmartTours}
      />
    </>
  );
}
