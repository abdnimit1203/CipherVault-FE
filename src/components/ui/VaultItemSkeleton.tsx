"use client";

import { cn } from "@/lib/utils";

interface VaultItemSkeletonProps {
  count?: number;
}

export function VaultItemSkeleton({ count = 4 }: VaultItemSkeletonProps) {
  return (
    <div className="glass-card rounded-2xl sm:rounded-3xl border border-white/15 shadow-2xl overflow-hidden divide-y divide-white/10" data-testid="vault-item-skeleton">
      {Array.from({ length: count }).map((_, i) => (
        <div 
          key={i} 
          className={cn(
            "p-3.5 sm:p-4 md:p-4.5 flex items-center justify-between animate-pulse",
            i % 2 === 0 ? "bg-transparent" : "bg-white/[0.03]"
          )}
        >
          <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
            <div className="w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-xl sm:rounded-2xl bg-white/10 shrink-0" />
            <div className="space-y-1.5 min-w-0">
              <div className="h-4 w-28 sm:w-40 bg-white/15 rounded-md" />
              <div className="h-3 w-20 sm:w-28 bg-white/10 rounded-md" />
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden md:block h-6 w-20 bg-white/10 rounded-full" />
            <div className="w-8 h-8 rounded-full bg-white/10" />
          </div>
        </div>
      ))}
    </div>
  );
}
