import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { LoaderCircle } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const primary = "bg-brand text-on-brand hover:bg-brand-pressed active:bg-brand-pressed";
const secondary = "border border-line-strong bg-surface text-ink hover:bg-brand-subtle active:bg-brand-subtle";
const buttonVariants = cva(
  "ui-control inline-flex min-h-12 min-w-12 items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  { variants: {
    variant: { default: primary, primary, secondary, outline: secondary,
      ghost: "text-ink underline underline-offset-4 hover:bg-brand-subtle active:bg-brand-subtle",
      link: "text-ink underline underline-offset-4 hover:bg-brand-subtle active:bg-brand-subtle",
      destructive: "bg-danger text-paper hover:opacity-90 active:opacity-80" },
    size: { default: "h-12 px-6", sm: "h-12 px-4", lg: "h-12 px-8", icon: "size-12" },
  }, defaultVariants: { variant: "default", size: "default" } },
);
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp ref={ref} className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {asChild ? children : <>{loading && <LoaderCircle className="animate-spin" aria-hidden="true" />}{children}</>}
    </Comp>;
  },
);
Button.displayName = "Button";
export { Button, buttonVariants };
