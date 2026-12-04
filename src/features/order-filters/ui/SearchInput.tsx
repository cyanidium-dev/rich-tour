import { cn } from "@/shared/lib";
import { SearchIcon } from "@/shared/ui";

type SearchInputProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
};

export default function SearchInput({
  value,
  onChange,
  placeholder = "Пошук",
  className = "",
  disabled = false,
}: SearchInputProps) {
  return (
    <div className={cn("relative w-full", className)}>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        className="h-12 w-full rounded-full border border-black bg-white px-5 pr-12 text-14reg text-black outline-none placeholder:text-black/60 focus:ring-0 disabled:cursor-not-allowed disabled:opacity-60"
      />

      <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2">
        <SearchIcon />
      </span>
    </div>
  );
}
