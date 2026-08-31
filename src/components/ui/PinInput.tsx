"use client";

import React, { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

export interface PinInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
  error?: boolean;
  className?: string;
}

export function PinInput({
  value = "",
  onChange,
  onComplete,
  length = 4,
  disabled = false,
  autoFocus = false,
  error = false,
  className,
}: PinInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Split value into array of single digits (length = length)
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  useEffect(() => {
    if (autoFocus && inputRefs.current[0] && !disabled) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  const handleChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    // Extract only digits
    const cleanDigits = rawVal.replace(/\D/g, "");

    if (!cleanDigits) {
      // Empty / cleared
      const newDigits = [...digits];
      newDigits[index] = "";
      const newPin = newDigits.join("");
      onChange(newPin);
      return;
    }

    // If pasted or multiple digits entered in one box
    if (cleanDigits.length > 1) {
      const newDigits = [...digits];
      for (let i = 0; i < cleanDigits.length && index + i < length; i++) {
        newDigits[index + i] = cleanDigits[i];
      }
      const newPin = newDigits.join("").slice(0, length);
      onChange(newPin);

      const nextFocusIndex = Math.min(index + cleanDigits.length, length - 1);
      inputRefs.current[nextFocusIndex]?.focus();

      if (newPin.length === length && onComplete) {
        onComplete(newPin);
      }
      return;
    }

    // Single digit entry
    const newDigit = cleanDigits.slice(-1);
    const newDigits = [...digits];
    newDigits[index] = newDigit;
    const newPin = newDigits.join("");
    onChange(newPin);

    // Auto-advance to next box if not on last
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
      inputRefs.current[index + 1]?.select();
    }

    // Auto-submit if all digits filled
    if (newPin.length === length && onComplete) {
      onComplete(newPin);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!digits[index] && index > 0) {
        // Current box is already empty, move to previous box and clear it
        e.preventDefault();
        const newDigits = [...digits];
        newDigits[index - 1] = "";
        const newPin = newDigits.join("");
        onChange(newPin);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasteData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasteData) return;

    onChange(pasteData);

    const targetFocus = Math.min(pasteData.length, length - 1);
    inputRefs.current[targetFocus]?.focus();

    if (pasteData.length === length && onComplete) {
      onComplete(pasteData);
    }
  };

  return (
    <div className={cn("flex items-center justify-center gap-2.5 sm:gap-3.5", className)}>
      {Array.from({ length }).map((_, index) => {
        const isFilled = Boolean(digits[index]);
        return (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={1}
            value={digits[index]}
            disabled={disabled}
            onChange={(e) => handleChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            className={cn(
              "w-12 h-12 sm:w-14 sm:h-14 text-xl sm:text-2xl font-black text-center rounded-lg outline-none transition-all duration-200 select-none",
              "bg-slate-900/90 text-white border-2 backdrop-blur-md",
              isFilled
                ? "border-cyan-400/70 text-cyan-300 shadow-[0_0_15px_rgba(0,242,254,0.2)] bg-slate-900"
                : "border-white/15 text-white/90 hover:border-white/30 bg-slate-900/60",
              "focus:border-cyan-400 focus:ring-4 focus:ring-cyan-400/25 focus:shadow-[0_0_22px_rgba(0,242,254,0.4)] focus:scale-[1.04]",
              error && "border-rose-500 text-rose-300 ring-4 ring-rose-500/25 shadow-[0_0_18px_rgba(244,63,94,0.35)]",
              disabled && "opacity-50 cursor-not-allowed"
            )}
            aria-label={`PIN Digit ${index + 1}`}
          />
        );
      })}
    </div>
  );
}
