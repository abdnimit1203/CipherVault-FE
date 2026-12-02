"use client";

import { useState, useCallback, useEffect } from "react";
import { KeyRound, Copy, RefreshCw, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import Link from "next/link";

export default function GeneratorPage() {
  const [length, setLength] = useState(18);
  const [includeUpper, setIncludeUpper] = useState(true);
  const [includeLower, setIncludeLower] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  
  const [generatedPassword, setGeneratedPassword] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  const generatePassword = useCallback(() => {
    let chars = "";
    if (includeLower) chars += "abcdefghijklmnopqrstuvwxyz";
    if (includeUpper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (includeNumbers) chars += "0123456789";
    if (includeSymbols) chars += "!@#$%^&*()_+-=[]{}|;:,.<>?";

    if (!chars) {
      toast.error("Please select at least one character type.");
      return;
    }

    let pass = "";
    const array = new Uint32Array(length);
    window.crypto.getRandomValues(array);

    for (let i = 0; i < length; i++) {
      pass += chars[array[i] % chars.length];
    }

    setGeneratedPassword(pass);
    setIsCopied(false);
  }, [length, includeUpper, includeLower, includeNumbers, includeSymbols]);

  useEffect(() => {
    generatePassword();
  }, [generatePassword]);

  const handleCopy = () => {
    if (!generatedPassword) return;
    navigator.clipboard.writeText(generatedPassword);
    setIsCopied(true);
    toast.success("Password copied to clipboard!");
    setTimeout(() => setIsCopied(false), 2000);
  };

  // Password strength score
  const getStrength = () => {
    let score = 0;
    if (length >= 12) score += 1;
    if (length >= 16) score += 1;
    if (includeUpper) score += 1;
    if (includeNumbers) score += 1;
    if (includeSymbols) score += 1;
    return score;
  };

  const strength = getStrength();

  const getStrengthLabel = () => {
    if (strength <= 2) return { text: "Weak", color: "text-rose-400", bar: "bg-rose-500" };
    if (strength <= 3) return { text: "Medium", color: "text-amber-400", bar: "bg-amber-500" };
    if (strength <= 4) return { text: "Strong", color: "text-sky-400", bar: "bg-sky-400" };
    return { text: "Cryptographically Optimal", color: "text-emerald-400", bar: "bg-emerald-400" };
  };

  const strengthInfo = getStrengthLabel();

  return (
    <div className="flex-1 px-3.5 pt-4 pb-6 sm:p-4 md:p-8 space-y-4 md:space-y-6 max-w-2xl mx-auto">
      <section className="space-y-0.5">
        <h1 className="text-lg sm:text-2xl font-semibold tracking-tight text-white flex items-center gap-2">
          <KeyRound className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400" />
          <span>Password Generator</span>
        </h1>
        <p className="text-slate-400 text-xs sm:text-sm">
          Cryptographically random passwords in one tap.
        </p>
      </section>

      <Card className="glass-card border-cyan-500/30 bg-cyan-950/20 shadow-2xl rounded-2xl sm:rounded-3xl py-0 gap-0">
        <CardContent className="p-4 sm:p-6 space-y-5">

          {/* Output: password on its own full-width line, actions below */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-400">Generated Password</p>
            <div className="bg-slate-950/80 border border-white/15 rounded-xl px-3.5 py-3 shadow-inner">
              <span className="block font-mono text-[15px] sm:text-lg leading-relaxed text-cyan-300 font-medium tracking-wide break-all select-all">
                {generatedPassword || "Select options below"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={generatePassword}
                className="h-10 px-3.5 gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-cyan-300 border border-white/10 text-sm font-medium"
                title="Regenerate"
              >
                <RefreshCw className="w-4 h-4" />
                <span>New</span>
              </Button>
              <Button
                onClick={handleCopy}
                className="flex-1 h-10 gap-2 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-semibold text-sm rounded-xl shadow-lg shadow-cyan-500/20"
              >
                {isCopied ? <Check className="w-4 h-4 text-slate-950" /> : <Copy className="w-4 h-4" />}
                <span>{isCopied ? "Copied" : "Copy password"}</span>
              </Button>
            </div>
          </div>

          {/* Strength Bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs font-medium">
              <span className="text-slate-400">Security rating</span>
              <span className={strengthInfo.color}>{strengthInfo.text}</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden flex gap-1 p-0.5">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <div
                  key={lvl}
                  className={`flex-1 rounded-full transition-all duration-300 ${
                    lvl <= strength ? strengthInfo.bar : "bg-slate-700/50"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Length Slider */}
          <div className="space-y-2.5 pt-4 border-t border-white/10">
            <div className="flex justify-between items-center">
              <Label className="text-sm font-medium text-slate-200">Length</Label>
              <span className="font-mono font-medium text-cyan-300 text-sm bg-cyan-500/15 px-2.5 py-0.5 rounded-lg border border-cyan-500/30">
                {length} chars
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={64}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />
          </div>

          {/* Character Options */}
          <div className="grid grid-cols-2 gap-2">
            {([
              ["Uppercase", "A-Z", includeUpper, setIncludeUpper],
              ["Lowercase", "a-z", includeLower, setIncludeLower],
              ["Numbers", "0-9", includeNumbers, setIncludeNumbers],
              ["Symbols", "!@#$", includeSymbols, setIncludeSymbols],
            ] as const).map(([label, hint, checked, setChecked]) => (
              <label
                key={label}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-all min-w-0"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400 rounded shrink-0"
                />
                <span className="min-w-0 leading-tight">
                  <span className="block text-xs font-medium text-slate-200">{label}</span>
                  <span className="block text-[11px] font-mono text-slate-500">{hint}</span>
                </span>
              </label>
            ))}
          </div>

          {/* Save to Vault */}
          <div className="pt-4 border-t border-white/10">
            <Link
              href={`/dashboard/add?password=${encodeURIComponent(generatedPassword)}`}
              className="w-full h-11 rounded-xl bg-white/5 hover:bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-medium text-sm flex items-center justify-center gap-2 transition-all"
            >
              <Plus className="w-4 h-4" /> Save to Vault
            </Link>
          </div>

        </CardContent>
      </Card>
    </div>
  );
}
