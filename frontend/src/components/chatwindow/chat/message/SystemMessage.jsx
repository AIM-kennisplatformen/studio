import {
  CircleCheck,
  MonitorCog,
  PenLine,
  Play,
  RotateCcw,
} from "lucide-react";
import { Response } from "@/components/shadcn-io/ai/response";
import { cn } from "@/lib/utils";

export default function SystemMessage({
  value,
  reverted = false,
  previousName,
  onButtonClick,
  type,
  options,
}) {
  switch (type) {
    case "adaptiveTitleMessage":
      return (
        <div className="flex w-full flex-col items-start gap-1 pr-[5%]">
          <span className="text-muted-foreground flex items-center gap-1.5 text-[10px] font-semibold tracking-wider uppercase">
            <MonitorCog className="h-3 w-3" /> System Message
          </span>
          <div
            className={cn(
              "flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5",
              reverted
                ? "border-primary bg-primary"
                : "border-primary-dark bg-primary-dark/10"
            )}>
            <div
              className={cn(
                "flex h-6.5 w-6.5 flex-none items-center justify-center rounded-full transition-colors",
                reverted ? "bg-white/20" : "bg-primary/10"
              )}>
              {reverted ? (
                <CircleCheck
                  className="h-3.5 w-3.5 text-white"
                  strokeWidth={2.5}
                />
              ) : (
                <PenLine
                  className="text-primary h-3.5 w-3.5"
                  strokeWidth={2.2}
                />
              )}
            </div>

            <Response
              className={cn(
                "min-w-0 flex-1 text-[13.5px] leading-snug wrap-break-word",
                reverted ? "text-white" : "text-primary"
              )}>
              {reverted
                ? `Reverted to: ***${previousName}***`
                : `Chat renamed ${previousName ? `from ***${previousName}***` : ""} to: ***${value}***`}
            </Response>

            {!reverted && onButtonClick && (
              <button
                type="button"
                title="Undo title change"
                onClick={onButtonClick}
                className="text-primary/60 hover:text-primary flex-none rounded px-1 py-0.5 text-[10px] leading-none font-medium transition-colors">
                Undo
              </button>
            )}
          </div>

          <p className="text-muted-foreground pl-1 text-[11px] leading-snug">
            To disable these notifications, go to{" "}
            <span className="font-medium">
              Menu › Settings › Dynamic Chat Titles › Title change notifications
            </span>
          </p>
        </div>
      );

    case "replayTourMessage":
      return (
        <div className="chat-theme flex w-full flex-col gap-1 pr-[5%]">
          <span className="text-muted-foreground flex items-start gap-1.5 text-[10px] font-semibold tracking-wider uppercase">
            <MonitorCog className="h-3 w-3" /> System Message
          </span>
          <div
            className={
              "bg-primary/10 border-primary-dark/60 flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5"
            }>
            <Response
              className={
                "text-primary-dark h-auto min-w-0 flex-1 items-center! text-[13.5px] leading-snug wrap-break-word"
              }>
              {value}
            </Response>
            {onButtonClick && (
              <button
                className="text-primary-dark hover:text-primary/70 flex flex-row items-center gap-2 text-xs! hover:cursor-pointer"
                onClick={onButtonClick}>
                Replay tour
                <RotateCcw className="size-3.5" />
              </button>
            )}
          </div>
        </div>
      );

    default:
      return (
        <div className="flex w-full flex-col items-start gap-1 pr-[5%]">
          <span className="text-muted-foreground flex items-center gap-1.5 text-[10px] font-semibold tracking-wider uppercase">
            <MonitorCog className="h-3 w-3" /> System Message
          </span>
          <div
            className={
              "border-primary/20 bg-primary/10 flex w-full flex-col items-start gap-2.5 rounded-xl border px-3.5 py-2.5"
            }>
            <Response
              className={
                "text-primary-dark min-w-0 flex-1 text-[13.5px] leading-snug wrap-break-word"
              }>
              {value}
            </Response>
            {options?.length > 0 && (
              <div className="flex w-full flex-wrap py-2 pe-5">
                {options.map(({ label, action }) => (
                  <div
                    className="my-1 flex w-full flex-row items-center justify-between gap-2 rounded-md bg-white p-2 px-4 text-[13.5px]"
                    key={label}>
                    {label}
                    <button
                      className="flex flex-row items-center gap-2 text-xs!"
                      onClick={action}>
                      Start tour
                      <Play className="size-3 fill-white" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
  }
}
