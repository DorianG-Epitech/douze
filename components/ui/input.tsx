import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-12 w-full rounded-2xl border border-line bg-white/80 px-4 text-base text-ink outline-none placeholder:text-ink-soft/50 focus:border-terracotta",
        className,
      )}
      {...props}
    />
  );
}
