import styles from "./Loader.module.css";

export default function Loader({ className = "w-dvw h-[700px]" }: { className?: string }) {
  return (
    <div className={`${className} flex items-center justify-center`}>
      <div className={styles.loader}></div>
    </div>
  );
}
