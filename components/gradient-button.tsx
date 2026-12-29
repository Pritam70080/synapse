import type { ComponentProps } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type GradientButtonProps = Omit<
  ComponentProps<typeof Button>,
  "variant"
>

export function GradientButton({
  className,
  ...props
}: GradientButtonProps) {
  return (
    <Button
      {...props}
      className={cn(
        "rounded-full border border-primary/20 bg-clip-padding",
        "bg-linear-to-b",
        "from-[color-mix(in_oklab,var(--primary),white_22%)]",
        "via-[color-mix(in_oklab,var(--primary),black_4%)]",
        "to-[color-mix(in_oklab,var(--primary),black_18%)]",
        "text-primary-foreground",
        "ring-1 ring-inset ring-white/40",
        "ring-offset-2 ring-offset-[color-mix(in_oklab,var(--primary),black_32%)]",
        "shadow-[0_2px_8px_color-mix(in_oklab,var(--primary),transparent_72%),0_1px_2px_var(--primary)/20]",
        "transition-[filter,box-shadow,transform]",
        "hover:brightness-105",
        "active:brightness-95",
        "dark:from-[color-mix(in_oklab,var(--primary),white_30%)]",
        "dark:via-[color-mix(in_oklab,var(--primary),white_8%)]",
        "dark:to-[color-mix(in_oklab,var(--primary),black_12%)]",
        "dark:ring-white/30",
        "dark:ring-offset-[color-mix(in_oklab,var(--primary),black_38%)]",
        className,
      )}
    />
  )
}
