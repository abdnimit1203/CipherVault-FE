"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ShieldCheck, Plus, Search, AlertTriangle, ShieldAlert, ChevronRight, ArrowLeft,
  LayoutList, Clock, X,
} from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { useRouter, useSearchParams } from "next/navigation";

const PasswordDetailsDialog = dynamic(
  () => import("@/components/PasswordDetailsDialog").then(mod => mod.PasswordDetailsDialog),
  { ssr: false }
);
import { useAuth } from "@/context/AuthContext";
import { useVault, type DecryptedVaultItem } from "@/context/VaultContext";
import { VaultItemSkeleton } from "@/components/ui/VaultItemSkeleton";
import {
  FOLDER_NAMES, FOLDER_STYLES, folderOf, isFolderName, isWeakPassword, type FolderName,
} from "@/lib/vaultFolders";

/** Which list the screen is showing. `null` = the folder home screen. */
type View = FolderName | "all" | "weak" | "reused" | null;

const parseView = (v: string | null): View =>
  isFolderName(v) || v === "all" || v === "weak" || v === "reused" ? v : null;

// Set when we push a view from inside the app, so the in-app back arrow can use
// history.back() (matches the phone's back gesture) instead of stacking entries.
let pushedFromHome = false;

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-4 max-w-5xl mx-auto"><VaultItemSkeleton count={4} /></div>}>
      <Dashboard />
    </Suspense>
  );
}

function Dashboard() {
  const { user, dbUser } = useAuth();
  const { vaultItems, isLoading, refetchVaultItems } = useVault();
  const router = useRouter();
  const searchParams = useSearchParams();
  const view = parseView(searchParams.get("f"));
  const rootRef = useRef<HTMLDivElement>(null);

  const [greeting, setGreeting] = useState("Good Day");
  const [greetingIcon, setGreetingIcon] = useState("👋");
  const [currentTime, setCurrentTime] = useState("");
  const [currentDate, setCurrentDate] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedItem, setSelectedItem] = useState<DecryptedVaultItem | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      const hour = now.getHours();
      if (hour < 5) { setGreeting("Good Late Night"); setGreetingIcon("🌙"); }
      else if (hour < 12) { setGreeting("Good Morning"); setGreetingIcon("🌅"); }
      else if (hour < 18) { setGreeting("Good Afternoon"); setGreetingIcon("☀️"); }
      else { setGreeting("Good Evening"); setGreetingIcon("🌆"); }
      setCurrentTime(now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      // en-GB → day before month ("Wed, 2 Dec")
      setCurrentDate(now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }));
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);

  // Reset search whenever the user switches folder/view (adjust-state-during-render
  // pattern, avoids a setState-in-effect cascade), and scroll the <main> back to top.
  const [prevView, setPrevView] = useState<View>(view);
  if (prevView !== view) {
    setPrevView(view);
    setSearchQuery("");
  }
  useEffect(() => {
    rootRef.current?.closest("main")?.scrollTo({ top: 0 });
  }, [view]);

  const firstName = (() => {
    if (dbUser?.fullName?.trim()) return dbUser.fullName.trim().split(" ")[0];
    if (user?.displayName?.trim()) return user.displayName.trim().split(" ")[0];
    if (user?.email) {
      const clean = user.email.split("@")[0].split(/[._-]/)[0];
      if (clean) return clean.charAt(0).toUpperCase() + clean.slice(1);
    }
    return "User";
  })();

  // ---- Security analysis -------------------------------------------------
  const { weakIds, reusedIds } = useMemo(() => {
    const counts: Record<string, number> = {};
    vaultItems.forEach(i => { if (i.password) counts[i.password] = (counts[i.password] || 0) + 1; });
    return {
      weakIds: new Set(vaultItems.filter(i => isWeakPassword(i.password)).map(i => i.id)),
      reusedIds: new Set(vaultItems.filter(i => i.password && counts[i.password] > 1).map(i => i.id)),
    };
  }, [vaultItems]);
  const weakCount = weakIds.size;
  const reusedCount = reusedIds.size;
  const healthScore = vaultItems.length === 0
    ? 100
    : Math.max(0, Math.min(100, Math.round(100 - weakCount * 15 - reusedCount * 25)));
  const health = healthScore >= 80
    ? { label: "Optimal", ring: "border-emerald-400", text: "text-emerald-400" }
    : healthScore >= 50
      ? { label: "Warning", ring: "border-amber-400", text: "text-amber-400" }
      : { label: "Critical", ring: "border-rose-500", text: "text-rose-400" };

  // ---- Lists ---------------------------------------------------------------
  const folderCounts = useMemo(() => {
    const c = Object.fromEntries(FOLDER_NAMES.map(f => [f, 0])) as Record<FolderName, number>;
    vaultItems.forEach(i => { c[folderOf(i)]++; });
    return c;
  }, [vaultItems]);

  const recentItems = useMemo(
    () => [...vaultItems]
      .sort((a, b) => (b.updatedAt ?? b.createdAt ?? "").localeCompare(a.updatedAt ?? a.createdAt ?? ""))
      .slice(0, 4),
    [vaultItems]
  );

  const query = searchQuery.toLowerCase().trim();
  const matches = (item: DecryptedVaultItem) =>
    !query ||
    item.title?.toLowerCase().includes(query) ||
    item.username?.toLowerCase().includes(query) ||
    item.category?.toLowerCase().includes(query) ||
    item.owner?.toLowerCase().includes(query);

  const listItems = useMemo(() => {
    let base = vaultItems;
    if (isFolderName(view)) base = base.filter(i => folderOf(i) === view);
    else if (view === "weak") base = base.filter(i => weakIds.has(i.id));
    else if (view === "reused") base = base.filter(i => reusedIds.has(i.id));
    return base
      .filter(matches)
      .sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: "base" }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vaultItems, view, query, weakIds, reusedIds]);

  // ---- Navigation ------------------------------------------------------------
  const openView = (v: Exclude<View, null>) => {
    pushedFromHome = true;
    router.push(`/dashboard?f=${v}`, { scroll: false });
  };
  const goHome = () => {
    if (pushedFromHome) { pushedFromHome = false; router.back(); }
    else router.replace("/dashboard", { scroll: false });
  };
  const openItem = (item: DecryptedVaultItem) => { setSelectedItem(item); setIsDialogOpen(true); };

  const isSearchingHome = view === null && query.length > 0;

  const viewMeta = (() => {
    if (isFolderName(view)) return { title: view, subtitle: `${folderCounts[view]} items`, style: FOLDER_STYLES[view] };
    if (view === "all") return { title: "All items", subtitle: `${vaultItems.length} items`, style: null };
    if (view === "weak") return { title: "Weak passwords", subtitle: "Shorter than 10 chars or missing uppercase + number/symbol", style: null };
    if (view === "reused") return { title: "Reused passwords", subtitle: "Same password used on more than one item", style: null };
    return null;
  })();

  return (
    <div ref={rootRef} className="flex-1 px-3.5 pt-3.5 pb-6 sm:p-4 md:p-8 space-y-4 md:space-y-6 max-w-5xl mx-auto">

      {view === null ? (
        /* ---------- Compact header: greeting + vault health in one card ---------- */
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="glass-card rounded-2xl sm:rounded-3xl relative overflow-hidden border border-cyan-500/20 shadow-xl bg-gradient-to-r from-cyan-950/20 via-sky-950/10 to-indigo-950/20"
        >
          <div className="absolute -top-16 -right-16 w-56 h-56 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 p-3.5 sm:p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-xl font-bold tracking-tight text-white truncate">
                <span className="mr-1.5">{greetingIcon}</span>{greeting}, {firstName}!
              </h1>
              <p className="mt-0.5 text-[11px] sm:text-xs text-slate-400 font-medium flex items-center gap-1.5 min-w-0">
                {currentTime && (
                  <span className="font-mono text-cyan-300 shrink-0">{currentTime} · {currentDate}</span>
                )}
                <span className="text-slate-600 shrink-0">|</span>
                <ShieldCheck className="w-3 h-3 text-cyan-400 shrink-0" />
                <span className="truncate">AES-256 zero-knowledge</span>
              </p>
            </div>
            <Link
              href="/dashboard/add"
              className={cn(buttonVariants({ variant: "default" }), "hidden md:flex gap-2 rounded-full shadow-lg shadow-sky-500/25 shrink-0")}
            >
              <Plus className="w-4 h-4" /> Add Password
            </Link>
          </div>

          <div className="relative z-10 flex items-center gap-2.5 px-3.5 sm:px-5 py-2.5 border-t border-white/10 bg-white/[0.03]">
            <div className={cn("flex items-center justify-center w-9 h-9 rounded-xl bg-slate-900 border-2 shrink-0", health.ring)}>
              <span className={cn("text-sm font-black", health.text)}>{isLoading ? "…" : healthScore}</span>
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[11px] text-slate-400 font-semibold">Vault health</p>
              <p className={cn("text-xs font-bold uppercase tracking-wide", health.text)}>{health.label}</p>
            </div>
            <HealthChip
              icon={AlertTriangle} label="Weak" count={weakCount}
              tone="text-amber-300 border-amber-400/30 bg-amber-500/10"
              onClick={() => openView("weak")}
            />
            <HealthChip
              icon={ShieldAlert} label="Reused" count={reusedCount}
              tone="text-rose-300 border-rose-400/30 bg-rose-500/10"
              onClick={() => openView("reused")}
            />
          </div>
        </motion.section>
      ) : (
        /* ---------- Folder / filter header with back arrow ---------- */
        <div className="flex items-center gap-3">
          <button
            onClick={goHome}
            aria-label="Back to folders"
            className="w-10 h-10 rounded-full flex items-center justify-center bg-white/5 border border-white/15 text-slate-200 hover:bg-white/10 shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          {viewMeta?.style && (
            <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center shrink-0", viewMeta.style.tile)}>
              <viewMeta.style.icon className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white truncate">{viewMeta?.title}</h1>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium truncate">{viewMeta?.subtitle}</p>
          </div>
        </div>
      )}

      {/* ---------- Sticky search ---------- */}
      <div className="sticky top-0 z-30 -mx-3.5 px-3.5 py-2 sm:mx-0 sm:px-0 bg-[#0b1728]/80 backdrop-blur-xl">
        <div className="relative">
          <input
            type="text"
            placeholder={view === null ? "Search all vault items…" : `Search in ${viewMeta?.title ?? "list"}…`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-10 h-11 bg-white/5 border border-white/15 text-white placeholder:text-slate-500 rounded-xl text-sm outline-none focus:ring-2 focus:ring-cyan-400/40 focus:border-cyan-400/40"
          />
          <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center w-6 h-6 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            <Search className="h-3.5 w-3.5" />
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <VaultItemSkeleton count={4} />
      ) : view === null && !isSearchingHome ? (
        /* ================= HOME: folders + recent ================= */
        <>
          <section className="space-y-2.5">
            <div className="flex items-end justify-between">
              <h2 className="text-base sm:text-lg font-bold text-white">Folders</h2>
              <button
                onClick={() => openView("all")}
                className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
              >
                <LayoutList className="w-3.5 h-3.5" /> All {vaultItems.length} items
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
              {FOLDER_NAMES.map((name) => {
                const s = FOLDER_STYLES[name];
                const count = folderCounts[name];
                return (
                  <button
                    key={name}
                    onClick={() => openView(name)}
                    className={cn(
                      "relative overflow-hidden text-left rounded-2xl border p-3 sm:p-4 flex flex-col gap-3 transition-all backdrop-blur-md",
                      "hover:brightness-125 active:scale-[0.98]",
                      s.card,
                      count === 0 && "opacity-60"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className={cn("w-10 h-10 rounded-xl border flex items-center justify-center", s.tile)}>
                        <s.icon className="w-5 h-5" />
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                    <div>
                      <p className="font-bold text-white text-sm sm:text-base leading-tight">{name}</p>
                      <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
                        {count} {count === 1 ? "item" : "items"}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {recentItems.length > 0 ? (
            <section className="space-y-2.5">
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" /> Recently updated
              </h2>
              <ItemList items={recentItems} weakIds={weakIds} reusedIds={reusedIds} showFolder onOpen={openItem} />
            </section>
          ) : (
            <EmptyState isVaultEmpty />
          )}
        </>
      ) : (
        /* ================= LIST: folder / all / weak / reused / search ================= */
        <section className="space-y-2.5">
          {isSearchingHome && (
            <p className="text-xs text-slate-400 font-medium">
              {listItems.length} result{listItems.length === 1 ? "" : "s"} across all folders
            </p>
          )}
          {listItems.length === 0 ? (
            <EmptyState
              isVaultEmpty={false}
              message={query ? "No matching items found" : view === "weak" || view === "reused" ? "Nothing here — nice work! 🎉" : "This folder is empty"}
              onReset={query ? () => setSearchQuery("") : undefined}
            />
          ) : listItems.length > 8 && !query ? (
            <GroupedList items={listItems} weakIds={weakIds} reusedIds={reusedIds} showFolder={!isFolderName(view)} onOpen={openItem} />
          ) : (
            <ItemList items={listItems} weakIds={weakIds} reusedIds={reusedIds} showFolder={!isFolderName(view)} onOpen={openItem} />
          )}
        </section>
      )}

      {/* Mobile FAB */}
      <div className="md:hidden fixed bottom-20 right-5 z-40">
        <Link href="/dashboard/add" aria-label="Add password" className="w-14 h-14 rounded-full bg-gradient-to-r from-sky-400 to-indigo-600 text-white shadow-xl shadow-cyan-500/40 flex items-center justify-center border border-white/30 active:scale-95 transition-transform">
          <Plus className="w-7 h-7" />
        </Link>
      </div>

      <PasswordDetailsDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        item={selectedItem}
        onItemUpdated={refetchVaultItems}
        onItemDeleted={refetchVaultItems}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function HealthChip({ icon: Icon, label, count, tone, onClick }: {
  icon: typeof AlertTriangle; label: string; count: number; tone: string; onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={count === 0}
      className={cn(
        "flex items-center gap-1.5 h-8 px-2.5 rounded-full border text-[11px] font-bold transition-all shrink-0",
        "hover:brightness-125 active:scale-95 disabled:opacity-40 disabled:pointer-events-none",
        tone
      )}
    >
      <Icon className="w-3.5 h-3.5" />
      <span className="hidden min-[380px]:inline">{label}</span>
      <span className="text-white">{count}</span>
    </button>
  );
}

interface ListProps {
  items: DecryptedVaultItem[];
  weakIds: Set<string>;
  reusedIds: Set<string>;
  showFolder: boolean;
  onOpen: (item: DecryptedVaultItem) => void;
}

function ItemList(props: ListProps) {
  return (
    <div className="glass-card rounded-2xl sm:rounded-3xl border border-white/15 shadow-xl overflow-hidden divide-y divide-white/[0.07]">
      {props.items.map((item) => <ItemRow key={item.id} item={item} {...props} />)}
    </div>
  );
}

function GroupedList(props: ListProps) {
  const groups = props.items.reduce((acc, item) => {
    const ch = item.title.charAt(0).toUpperCase();
    const key = /[A-Z]/.test(ch) ? ch : "#";
    (acc[key] ||= []).push(item);
    return acc;
  }, {} as Record<string, DecryptedVaultItem[]>);

  return (
    <div className="space-y-3">
      {Object.entries(groups).map(([letter, items]) => (
        <div key={letter} className="space-y-1.5">
          <p className="px-1 text-[11px] font-bold tracking-widest text-cyan-400/80">{letter}</p>
          <ItemList {...props} items={items} />
        </div>
      ))}
    </div>
  );
}

function ItemRow({ item, weakIds, reusedIds, showFolder, onOpen }: ListProps & { item: DecryptedVaultItem }) {
  const folder = folderOf(item);
  const style = FOLDER_STYLES[folder];
  const weak = weakIds.has(item.id);
  const reused = reusedIds.has(item.id);

  return (
    <button
      onClick={() => onOpen(item)}
      className="w-full text-left px-3 sm:px-4 py-2.5 flex items-center gap-3 hover:bg-cyan-500/[0.08] transition-colors group"
    >
      <div className={cn(
        "w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br border border-white/12 flex items-center justify-center font-bold text-base shrink-0",
        style.avatar
      )}>
        {item.icon}
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-semibold text-white text-sm leading-snug truncate group-hover:text-cyan-300 transition-colors">
          {item.title}
        </p>
        <p className="text-[11px] sm:text-xs text-slate-400 truncate font-medium">
          {item.username || "No username"}
        </p>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {showFolder && (
          <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-400">
            <span className={cn("w-1.5 h-1.5 rounded-full", style.dot)} />
            <span className="hidden min-[380px]:inline">{folder}</span>
          </span>
        )}
        {weak && <span title="Weak password" className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_6px] shadow-amber-400/60" />}
        {reused && <span title="Reused password" className="w-2 h-2 rounded-full bg-rose-500 shadow-[0_0_6px] shadow-rose-500/60" />}
        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300" />
      </div>
    </button>
  );
}

function EmptyState({ isVaultEmpty, message, onReset }: { isVaultEmpty: boolean; message?: string; onReset?: () => void }) {
  return (
    <div className="text-center p-8 glass-card rounded-3xl border border-dashed border-white/20">
      <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto mb-3 text-cyan-400">
        <ShieldCheck className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-white">{isVaultEmpty ? "Your vault is empty" : message}</h3>
      {isVaultEmpty && (
        <>
          <p className="text-sm text-slate-400 mb-5 mt-1 max-w-sm mx-auto">
            Start building your secure encrypted vault by adding your first credential.
          </p>
          <Link href="/dashboard/add" className={cn(buttonVariants({ variant: "default" }), "rounded-full shadow-lg shadow-sky-500/25 px-6")}>
            <Plus className="w-4 h-4 mr-2" /> Add Item
          </Link>
        </>
      )}
      {onReset && (
        <Button onClick={onReset} variant="outline" className="mt-4 rounded-full px-6 border-white/20 text-white">
          Clear search
        </Button>
      )}
    </div>
  );
}
