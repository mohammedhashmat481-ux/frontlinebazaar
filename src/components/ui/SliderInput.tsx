"use client";

import { useId } from "react";

export interface SliderInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  minLabel?: string;
  maxLabel?: string;
  rightSlot?: React.ReactNode;
}

export function SliderInput({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  prefix,
  suffix,
  minLabel,
  maxLabel,
  rightSlot,
}: SliderInputProps) {
  const numberId = useId();
  const sliderId = useId();

  const clampedValue = Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : min;

  const handleNumberChange = (raw: string) => {
    if (raw.trim() === "") {
      onChange(min);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    onChange(Math.min(max, Math.max(min, parsed)));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={numberId} className="text-sm font-semibold text-[#0F172A]">
          {label}
        </label>
        <div className="flex items-center gap-2">
          {rightSlot}
          <div className="flex min-h-[44px] items-center rounded-[10px] border border-[#E7E5E4] bg-white px-3 focus-within:border-[#C2410C] focus-within:ring-2 focus-within:ring-[#C2410C]/15">
            {prefix && (
              <span className="mr-1 text-sm font-semibold text-[#475569]" aria-hidden="true">
                {prefix}
              </span>
            )}
            <input
              id={numberId}
              type="number"
              min={min}
              max={max}
              step={step}
              value={clampedValue}
              onChange={(e) => handleNumberChange(e.target.value)}
              className="w-28 bg-transparent text-right text-base font-semibold text-[#0F172A] focus:outline-none"
            />
            {suffix && (
              <span className="ml-1 text-sm font-semibold text-[#475569]" aria-hidden="true">
                {suffix}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex min-h-[44px] items-center">
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={clampedValue}
          aria-label={label}
          onChange={(e) => handleNumberChange(e.target.value)}
          className="nfb-slider"
        />
      </div>

      {(minLabel || maxLabel) && (
        <div className="flex justify-between text-xs font-medium text-[#475569]">
          <span>{minLabel ?? min}</span>
          <span>{maxLabel ?? max}</span>
        </div>
      )}
    </div>
  );
}
