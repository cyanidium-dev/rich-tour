import { cn } from "@/shared/lib";

import styles from "./Loader.module.css";

export default function Loader({ className = "w-dvw h-[700px]" }: { className?: string }) {
  return (
    <div className={cn("flex items-center justify-center", className)}>
      <div className={styles.loader}></div>
    </div>
  );
}
