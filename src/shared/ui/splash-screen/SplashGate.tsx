"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { useClientValue } from "@/shared/lib";

const LottieSplashScreen = dynamic(() => import("./LottieSplashScreen"), {
  ssr: false,
});

function readSplashMode() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "skip";
  return sessionStorage.getItem("splashPlayed") ? "skip" : "play";
}

export default function SplashGate({ children }: { children: React.ReactNode }) {
  const mode = useClientValue(readSplashMode, "pending");
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (mode !== "play") return;
    const timer = setTimeout(() => {
      sessionStorage.setItem("splashPlayed", "true");
      setFinished(true);
    }, 2200);
    return () => clearTimeout(timer);
  }, [mode]);

  return (
    <>
      <LottieSplashScreen visible={mode === "play" && !finished} />
      <div
        style={{
          display: mode === "skip" || finished ? "block" : "none",
        }}
      >
        {children}
      </div>
    </>
  );
}
