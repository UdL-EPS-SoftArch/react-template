import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "field py-1 placeholder:text-muted-foreground file:border-0 file:bg-transparent file:text-sm aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
