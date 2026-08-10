"use client";

import { useEffect, useState } from "react";
import { Lock, Loader2 } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { useVault } from "@/context/VaultContext";
import { deriveMasterKey } from "@/lib/crypto";
import { toast } from "sonner";

/**
 * Shown whenever the user is Firebase-authenticated but the in-memory Master
 * Key is missing (e.g. the browser was fully closed and reopened - the key
 * lives only in sessionStorage by design, so the vault can't be decrypted
 * without it). Without this gate, VaultContext's fetch guard silently
 * returns an empty vault with no explanation - see AuthContext/VaultContext.
 */
export function UnlockVaultModal() {
  const { user, setMasterKey, logout } = useAuth();
  const { vaultItems, isLoading } = useVault();

  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [awaitingVerification, setAwaitingVerification] = useState(false);

  const isGoogleUser = user?.providerData?.[0]?.providerId === "google.com";

  // Google-auth users have no master password to re-enter - their key is
  // derived from their stable Firebase uid, so we can silently re-derive it.
  useEffect(() => {
    if (!user || !isGoogleUser) return;
    (async () => {
      try {
        const key = await deriveMasterKey(user.uid, user.email || "");
        setAwaitingVerification(true);
        setMasterKey(key);
      } catch (error) {
        console.error("Auto-unlock error:", error);
        toast.error("Failed to unlock vault automatically.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isGoogleUser]);

  // After setMasterKey() triggers VaultContext's automatic refetch, check
  // whether the freshly-decrypted items actually decrypted correctly - a
  // wrong Master Password still "succeeds" at deriving *a* key, it just
  // can't decrypt anything real with it.
  useEffect(() => {
    if (!awaitingVerification || isLoading) return;

    const looksWrong =
      vaultItems.length > 0 &&
      vaultItems.every((item) => item.username === "Encryption Error");

    if (looksWrong) {
      setMasterKey(null);
      toast.error("Incorrect Master Password. Please try again.");
    } else {
      toast.success("Vault unlocked!");
    }
    setAwaitingVerification(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.email || !password) return;

    setIsSubmitting(true);
    try {
      const key = await deriveMasterKey(password, user.email);
      setAwaitingVerification(true);
      setMasterKey(key);
    } catch (error) {
      console.error("Unlock error:", error);
      toast.error("Failed to unlock vault. Please try again.");
    } finally {
      setIsSubmitting(false);
      setPassword("");
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center justify-center space-y-3 text-center">
          <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 shadow-inner">
            <Image
              src="/app-logo-icon.svg"
              alt="ABD-CipherVault Logo"
              width={40}
              height={40}
              className="w-10 h-10 filter drop-shadow-[0_0_12px_rgba(0,242,254,0.7)]"
              priority
            />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            {isGoogleUser ? "Unlocking your vault..." : "Vault Locked"}
          </h1>
          <p className="text-sm text-slate-400 max-w-xs">
            {isGoogleUser
              ? "Re-establishing your zero-knowledge encryption key."
              : "Your session is still active, but your encryption key was cleared when the browser closed. Re-enter your Master Password to unlock your vault."}
          </p>
        </div>

        {isGoogleUser ? (
          <div className="flex justify-center py-4">
            <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
          </div>
        ) : (
          <Card className="glass-card border-white/15 shadow-2xl rounded-3xl">
            <form onSubmit={handleUnlock}>
              <CardContent className="pt-6 space-y-2">
                <Label htmlFor="unlock-password" className="text-slate-300">
                  Master Password
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="unlock-password"
                    type="password"
                    placeholder="••••••••••••"
                    className="pl-10"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
              </CardContent>

              <CardFooter className="flex flex-col space-y-3 pb-6 pt-2">
                <Button
                  type="submit"
                  variant="default"
                  className="w-full h-11 rounded-full text-base font-semibold shadow-lg shadow-sky-500/25 flex items-center justify-center gap-2"
                  disabled={isSubmitting || !password}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Unlocking...</span>
                    </>
                  ) : (
                    "Unlock Vault"
                  )}
                </Button>
                <button
                  type="button"
                  onClick={logout}
                  className="text-xs text-slate-400 hover:text-cyan-300 transition-colors font-medium"
                >
                  Not you? Sign out
                </button>
              </CardFooter>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
