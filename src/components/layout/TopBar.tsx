"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import { User, LogOut, Sun, Moon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function TopBar() {
  const pathname = usePathname();
  const { user, dbUser, logout } = useAuth();

  if (pathname === "/login" || pathname === "/signup" || pathname === "/") return null;

  const avatarUrl = dbUser?.profilePictureUrl || user?.photoURL;

  return (
    <header className="md:hidden sticky top-0 left-0 w-full glass-nav border-b border-white/10 z-40 h-16 flex items-center px-4 justify-between gap-2">
      <Link href="/" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity shrink-0">
        <Image 
          src="/app-logo-icon.svg" 
          alt="ABD-CipherVault Logo" 
          width={28} 
          height={28} 
          className="w-7 h-7 filter drop-shadow-[0_0_6px_rgba(0,242,254,0.6)] shrink-0" 
          priority 
        />
        <div className="flex flex-col justify-center">
          <span className="text-[9px] font-extrabold tracking-widest uppercase text-cyan-400 font-orbitron leading-none">
            ABD
          </span>
          <span className="font-orbitron font-extrabold text-sm sm:text-base tracking-wide bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-300 bg-clip-text text-transparent leading-tight">
            CipherVault
          </span>
        </div>
      </Link>

      <div className="flex items-center gap-2">
        {/* Theme Switch Icon Button */}
        <button
          type="button"
          aria-label="Toggle light/dark theme"
          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/15 active:scale-95 border border-white/15 text-amber-300 hover:text-amber-200 flex items-center justify-center transition-all shadow-sm shrink-0 cursor-pointer"
        >
          <Sun className="w-4 h-4" />
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 bg-white/10 hover:bg-white/15 px-2.5 py-1 rounded-full border border-white/15 backdrop-blur-md outline-none transition-all">
            {avatarUrl ? (
              <img src={avatarUrl} alt="User Avatar" className="w-6 h-6 rounded-full object-cover border border-cyan-400/50" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs">
                {dbUser?.fullName?.charAt(0) || user?.email?.charAt(0) || <User className="w-3.5 h-3.5 text-cyan-400" />}
              </div>
            )}
            <span className="text-xs font-semibold text-slate-200 truncate max-w-[80px] xs:max-w-none">{dbUser?.fullName?.split(' ')[0] || user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || "User"}</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 mt-2 bg-[#0c192c]/95 border border-cyan-500/30 text-slate-100 backdrop-blur-2xl shadow-2xl rounded-2xl p-2 z-50">
            <div className="px-3 py-2 border-b border-white/10 mb-1">
              <p className="text-xs font-bold text-white truncate">{dbUser?.fullName || user?.displayName || user?.email?.split('@')[0] || "User Account"}</p>
              <p className="text-[11px] text-cyan-300/80 truncate font-mono mt-0.5">{dbUser?.email || user?.email}</p>
            </div>
            <DropdownMenuItem className="cursor-pointer text-slate-200 focus:text-white focus:bg-cyan-500/20 rounded-xl my-0.5">
              <Link href="/dashboard/settings" className="flex items-center gap-2 w-full">
                <User className="w-4 h-4 text-cyan-400" />
                <span>Profile Settings</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={logout} className="cursor-pointer text-rose-300 focus:text-rose-200 focus:bg-rose-500/20 gap-2 rounded-xl mt-1 border-t border-white/10 pt-2">
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
