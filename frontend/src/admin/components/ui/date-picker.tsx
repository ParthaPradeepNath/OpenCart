import { type ReactNode, useEffect, useState } from "react";

import { Calendar, ChevronDown } from "@/admin/components/common/icons";
import { Button } from "@/admin/components/ui/button";
import { Calendar as CalendarPanel } from "@/admin/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/admin/components/ui/popover";
import { cn } from "@/utils/cn";
import { formatIsoDay, parseIsoDay, toIsoDay } from "@/admin/utils/format";

type DatePickerProps = {
  value?: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  "aria-label"?: string;
  disabled?: boolean;
  invalid?: boolean;
  clearable?: boolean;
  className?: string;
  align?: "start" | "center" | "end";
  fromYear?: number;
  toYear?: number;
};

function monthRange(fromYear = 2000, toYear = new Date().getFullYear() + 5) {
  return {
    startMonth: new Date(fromYear, 0, 1),
    endMonth: new Date(toYear, 11, 31),
  };
}

export function DatePicker({
  value = "",
  onChange,
  id,
  placeholder = "Pick a date",
  "aria-label": ariaLabel,
  disabled = false,
  invalid = false,
  clearable = false,
  className,
  align = "start",
  fromYear = 2000,
  toYear = new Date().getFullYear() + 5,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseIsoDay(value);
  const range = monthRange(fromYear, toYear);

  const commit = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="secondary"
          size="sm"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          className={cn(
            "h-10 w-full justify-start gap-2 px-3 text-left text-sm font-normal shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
            "focus-visible:border-primary/60 focus-visible:ring-primary/12 focus-visible:ring-4 focus-visible:outline-none",
            !value && "text-subtle-foreground",
            invalid &&
              "border-danger focus-visible:border-danger focus-visible:ring-danger/15",
            className
          )}
        >
          <Calendar className="text-muted-foreground size-4 shrink-0" />
          <span className="truncate">
            {selected ? formatIsoDay(value) : placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={6}
        className="w-auto p-0"
        onEscapeKeyDown={(event) => event.stopPropagation()}
      >
        <CalendarPanel
          mode="single"
          captionLayout="dropdown"
          selected={selected}
          defaultMonth={selected ?? new Date()}
          onSelect={(date) => {
            if (date) commit(toIsoDay(date));
          }}
          {...range}
        />
        <div className="border-border flex items-center justify-between gap-2 border-t px-3 py-2">
          <button
            type="button"
            onClick={() => commit(toIsoDay(new Date()))}
            className="text-muted-foreground hover:bg-surface-hover hover:text-foreground rounded-[8px] px-2 py-1 text-[12px] font-medium transition-colors"
          >
            Today
          </button>
          {clearable && value ? (
            <button
              type="button"
              onClick={() => commit("")}
              className="text-danger hover:bg-danger-soft rounded-[8px] px-2 py-1 text-[12px] font-medium transition-colors"
            >
              Clear
            </button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export type DateRangeValue = { from?: string; to?: string };

type DateRangePickerProps = {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  presets?: readonly { value: string; label: string }[];
  activePreset?: string;
  onPresetSelect?: (preset: string) => void;
  label?: ReactNode;
  placeholder?: string;
  className?: string;
  align?: "start" | "center" | "end";
};

function formatRange(range: { from?: Date; to?: Date }): string {
  if (!range.from) return "Pick a start date";
  if (!range.to) return "Pick an end date";
  return `${range.from.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} – ${range.to.toLocaleDateString(
    "en-US",
    { month: "short", day: "numeric", year: "numeric" }
  )}`;
}

function formatStoredRange(value: DateRangeValue): string {
  const from = parseIsoDay(value.from);
  const to = parseIsoDay(value.to);
  if (!from) return "";
  if (!to || toIsoDay(from) === toIsoDay(to)) return formatIsoDay(value.from);
  if (from.getFullYear() === to.getFullYear()) {
    return `${formatIsoDay(value.from, { year: undefined })} – ${formatIsoDay(value.to)}`;
  }
  return `${formatIsoDay(value.from)} – ${formatIsoDay(value.to)}`;
}

export function DateRangePicker({
  value,
  onChange,
  presets = [],
  activePreset,
  onPresetSelect,
  label,
  placeholder = "Pick a date range",
  className,
  align = "end",
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<{
    from: Date | undefined;
    to?: Date | undefined;
  }>({ from: undefined });
  const range = monthRange();
  const storedLabel = formatStoredRange(value);

  useEffect(() => {
    if (open)
      setDraft({ from: parseIsoDay(value.from), to: parseIsoDay(value.to) });
  }, [open, value.from, value.to]);

  const apply = () => {
    if (!draft.from) return;
    const from = toIsoDay(draft.from);
    const to = toIsoDay(draft.to ?? draft.from);
    onChange({ from, to });
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          className={cn("bg-surface h-9 gap-2", className)}
        >
          <Calendar className="text-muted-foreground size-4" />
          <span className="text-[12.5px] font-medium">
            {label ?? (storedLabel || placeholder)}
          </span>
          <ChevronDown className="text-subtle-foreground size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="w-auto p-0"
        onEscapeKeyDown={(event) => event.stopPropagation()}
      >
        <div className="flex w-[min(calc(100vw-2rem),300px)] flex-col sm:w-auto sm:min-w-[420px] sm:flex-row">
          {presets.length > 0 ? (
            <div className="border-border flex flex-col gap-0.5 border-b p-2 sm:w-[148px] sm:border-r sm:border-b-0">
              <p className="text-subtle-foreground px-2 py-1.5 text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                Quick pick
              </p>
              {presets.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => {
                    onPresetSelect?.(preset.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-8 items-center rounded-[8px] px-2 text-left text-[12.5px] font-medium transition-colors",
                    activePreset === preset.value
                      ? "bg-primary-soft text-primary"
                      : "text-foreground hover:bg-surface-hover"
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          ) : null}
          <div className="flex min-w-0 flex-1 flex-col">
            <CalendarPanel
              mode="range"
              numberOfMonths={1}
              captionLayout="dropdown"
              selected={draft}
              defaultMonth={draft.from ?? parseIsoDay(value.from) ?? new Date()}
              onSelect={(next) => setDraft(next ?? { from: undefined })}
              {...range}
            />
            <div className="border-border flex items-center justify-between gap-2 border-t px-3 py-2">
              <span className="text-muted-foreground truncate text-[11.5px]">
                {formatRange(draft)}
              </span>
              <div className="flex shrink-0 gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-[12px]"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  className="h-7 px-2.5 text-[12px]"
                  disabled={!draft.from}
                  onClick={apply}
                >
                  Apply
                </Button>
              </div>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
