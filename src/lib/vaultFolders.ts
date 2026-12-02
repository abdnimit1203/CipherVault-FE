import { User, Users, Heart, FolderOpen, type LucideIcon } from "lucide-react";
import type { DecryptedVaultItem } from "@/context/VaultContext";

// Folders map 1:1 to the existing `owner` field on vault items
// (enum in CipherVault-BE/src/models/VaultItem.ts), so no backend change is needed.
export const FOLDER_NAMES = ["Personal", "Family", "Friend", "Other"] as const;
export type FolderName = (typeof FOLDER_NAMES)[number];

export interface FolderStyle {
  icon: LucideIcon;
  /** icon tile: background + border + text colour */
  tile: string;
  /** small solid dot used in mixed lists */
  dot: string;
  /** letter-avatar colours for rows inside this folder */
  avatar: string;
  /** home-screen folder tile: tinted gradient + border + glow */
  card: string;
}

export const FOLDER_STYLES: Record<FolderName, FolderStyle> = {
  Personal: {
    icon: User,
    tile: "bg-cyan-500/15 border-cyan-400/30 text-cyan-300",
    dot: "bg-cyan-400",
    avatar: "from-cyan-500/25 to-sky-600/20 text-cyan-200",
    card: "bg-gradient-to-br from-cyan-500/25 via-sky-600/10 to-transparent border-cyan-400/35 shadow-lg shadow-cyan-500/10 hover:border-cyan-300/60",
  },
  Family: {
    icon: Users,
    tile: "bg-violet-500/15 border-violet-400/30 text-violet-300",
    dot: "bg-violet-400",
    avatar: "from-violet-500/25 to-indigo-600/20 text-violet-200",
    card: "bg-gradient-to-br from-violet-500/25 via-indigo-600/10 to-transparent border-violet-400/35 shadow-lg shadow-violet-500/10 hover:border-violet-300/60",
  },
  Friend: {
    icon: Heart,
    tile: "bg-amber-500/15 border-amber-400/30 text-amber-300",
    dot: "bg-amber-400",
    avatar: "from-amber-500/25 to-orange-600/20 text-amber-200",
    card: "bg-gradient-to-br from-amber-500/25 via-orange-600/10 to-transparent border-amber-400/35 shadow-lg shadow-amber-500/10 hover:border-amber-300/60",
  },
  Other: {
    icon: FolderOpen,
    tile: "bg-slate-400/15 border-slate-300/25 text-slate-300",
    dot: "bg-slate-400",
    avatar: "from-slate-400/25 to-slate-600/20 text-slate-200",
    card: "bg-gradient-to-br from-slate-400/25 via-slate-500/10 to-transparent border-slate-300/30 shadow-lg shadow-slate-400/10 hover:border-slate-200/50",
  },
};

export const folderOf = (item: DecryptedVaultItem): FolderName =>
  (FOLDER_NAMES as readonly string[]).includes(item.owner ?? "")
    ? (item.owner as FolderName)
    : "Personal";

export const isFolderName = (v: string | null): v is FolderName =>
  !!v && (FOLDER_NAMES as readonly string[]).includes(v);

export const isWeakPassword = (pass?: string) => {
  if (!pass) return true;
  if (pass.length < 10) return true;
  const hasUpper = /[A-Z]/.test(pass);
  const hasNum = /[0-9]/.test(pass);
  const hasSpecial = /[^A-Za-z0-9]/.test(pass);
  return !(hasUpper && (hasNum || hasSpecial));
};
