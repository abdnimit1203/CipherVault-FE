"use client";

import { useEffect, useState } from "react";
import { Search, ShieldCheck, Filter, KeyRound, Globe, User, Tag, ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useVault } from "@/context/VaultContext";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { VaultItemSkeleton } from "@/components/ui/VaultItemSkeleton";

const PasswordDetailsDialog = dynamic(
  () => import("@/components/PasswordDetailsDialog").then(mod => mod.PasswordDetailsDialog),
  { ssr: false }
);

export default function SearchPage() {
  const { vaultItems, isLoading, refetchVaultItems } = useVault();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Dialog State
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Filter items dynamically
  const filteredItems = vaultItems.filter((item) => {
    const query = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !query ||
      item.title?.toLowerCase().includes(query) ||
      item.username?.toLowerCase().includes(query) ||
      item.category?.toLowerCase().includes(query) ||
      item.owner?.toLowerCase().includes(query) ||
      item.url?.toLowerCase().includes(query);

    const matchesCategory =
      selectedCategory === "All" ||
      item.category?.toLowerCase() === selectedCategory.toLowerCase() ||
      item.owner?.toLowerCase() === selectedCategory.toLowerCase();

    return matchesQuery && matchesCategory;
  });

  const categories = ["All", "General", "Personal", "Family", "Work", "Social"];

  return (
    <div className="flex-1 p-4 md:p-8 space-y-6 max-w-5xl mx-auto">
      <section className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
          <Search className="w-7 h-7 text-cyan-400" />
          <span>Vault Search</span>
        </h1>
        <p className="text-slate-400 text-sm md:text-base">
          Instant real-time search across your decrypted vault credentials.
        </p>
      </section>

      {/* Search Input Bar */}
      <div className="relative w-full">
        <Input
          type="text"
          placeholder="Search by title, username, category, owner, or URL..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-14 pr-14 h-14 bg-white/5 border-white/15 text-white placeholder:text-slate-500 rounded-2xl text-base focus-visible:ring-cyan-400/50 shadow-2xl"
          autoFocus
        />
        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 z-10 pointer-events-none flex items-center justify-center w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 shadow-[0_0_12px_rgba(0,242,254,0.25)]">
          <Search className="h-4 w-4 text-cyan-300" />
        </div>
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 z-10 text-xs font-bold text-slate-400 hover:text-white bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-lg transition-colors"
          >
            Clear
          </button>
        )}
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <span className="text-xs font-semibold text-slate-400 flex items-center gap-1 shrink-0 mr-1">
          <Filter className="w-3.5 h-3.5" /> Filter:
        </span>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 shrink-0 ${
              selectedCategory === cat
                ? "bg-gradient-to-r from-sky-500 to-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20"
                : "bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results List */}
      <div className="space-y-3 pt-2">
        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          Results ({filteredItems.length})
        </p>

        {isLoading ? (
          <VaultItemSkeleton count={3} />
        ) : filteredItems.length === 0 ? (
          <div className="text-center p-10 glass-card rounded-3xl border border-dashed border-white/15">
            <Search className="w-8 h-8 text-slate-500 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">No matching vault items found</h3>
            <p className="text-xs text-slate-400 mt-1">Try adjusting your search query or category filter.</p>
          </div>
        ) : (
          <div className="glass-card rounded-2xl sm:rounded-3xl border border-white/15 shadow-2xl overflow-hidden divide-y divide-white/10">
            {filteredItems.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => {
                  setSelectedItem(item);
                  setIsDialogOpen(true);
                }}
                className={cn(
                  "p-3.5 sm:p-4 md:p-4.5 flex items-center justify-between cursor-pointer transition-all duration-200 group",
                  idx % 2 === 0 ? "bg-transparent" : "bg-white/[0.035]",
                  "hover:bg-cyan-500/[0.08]"
                )}
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1 pr-2 sm:pr-4">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-xl sm:rounded-2xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 text-cyan-300 flex items-center justify-center font-bold text-lg sm:text-xl border border-white/15 shadow-inner shrink-0 group-hover:scale-105 transition-transform">
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-white text-sm sm:text-base group-hover:text-cyan-300 transition-colors leading-snug truncate max-w-[170px] xs:max-w-[220px] sm:max-w-none">
                        {item.title}
                      </h4>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 shrink-0">
                        {item.owner}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 truncate font-medium max-w-[200px] sm:max-w-xs md:max-w-md flex items-center gap-1.5">
                      <span className="truncate">{item.username || "No username"}</span>
                      {item.url && (
                        <span className="text-slate-500 truncate hidden sm:inline">
                          • {item.url.replace(/^https?:\/\//, '')}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button className="px-3.5 py-1.5 rounded-full bg-cyan-500/10 group-hover:bg-cyan-500/20 text-cyan-300 text-xs font-bold transition-all border border-cyan-500/25">
                    Details &rsaquo;
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Password Details Modal */}
      {selectedItem && (
        <PasswordDetailsDialog
          item={selectedItem}
          isOpen={isDialogOpen}
          onClose={() => {
            setIsDialogOpen(false);
            setSelectedItem(null);
          }}
          onItemDeleted={() => {
            refetchVaultItems();
            setSelectedItem(null);
            setIsDialogOpen(false);
          }}
          onItemUpdated={() => {
            refetchVaultItems();
            setIsDialogOpen(false);
          }}
        />
      )}
    </div>
  );
}
