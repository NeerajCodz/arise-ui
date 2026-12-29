import * as React from "react";
import { cn } from "@/lib/utils";
import { shouldUseShapeFrame } from "../_shared/shape-frame";

interface DigitalClockProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: Date
  showSeconds?: boolean
}

const DigitalClock = React.forwardRef<HTMLDivElement, DigitalClockProps>(
  ({ className, style, value, showSeconds = true, ...props }, ref) => {
    const [time, setTime] = React.useState(value || new Date())

    React.useEffect(() => {
      if (value) return
      const timer = setInterval(() => setTime(new Date()), 1000)
      return () => clearInterval(timer)
    }, [value])

    const framed = shouldUseShapeFrame(style);
    return (
      <div
        ref={ref}
        style={style}
        className={cn(
          "inline-flex items-center justify-center bg-[var(--hc-surface)] px-4 py-2 font-mono text-xl font-bold tracking-widest text-[var(--hc-accent)]",
          framed ? "cyber-shape-frame [--cyber-cut-tl:8px] [--cyber-cut-tr:0px] [--cyber-cut-br:0px] [--cyber-cut-bl:0px] [--cyber-border-width:1px] [--cyber-border-color:var(--hc-border)]" : "border border-[var(--hc-border)] [clip-path:polygon(10%_0,100%_0,100%_100%,0_100%,0_20%)]",
          className
        )}
        {...props}
      >
        {time.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: showSeconds ? "2-digit" : undefined,
        })}
      </div>
    )
  }
)
DigitalClock.displayName = "DigitalClock"

export { DigitalClock }
