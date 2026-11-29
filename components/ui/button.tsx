import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "bg-terracotta text-foam hover:bg-terracotta-deep",
        ink: "bg-ink text-foam hover:bg-ink/90",
        pine: "bg-pine text-foam hover:bg-pine/90",
        outline: "border border-line bg-transparent text-ink hover:bg-paper-2",
        ghost: "bg-transparent text-inherit hover:bg-white/10",
        night: "bg-foam text-ink hover:bg-white",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-3 text-xs",
        lg: "h-12 px-6",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
