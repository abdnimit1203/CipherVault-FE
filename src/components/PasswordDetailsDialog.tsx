"use client";

import { useState, useEffect } from "react";
import { Copy, Eye, Lock, ShieldCheck, Loader2, Edit3, Trash2, Save, X, RefreshCw, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { deriveMasterKey, encryptVaultItem } from "@/lib/crypto";
import { auth } from "@/lib/firebase";
import { PinInput } from "@/components/ui/PinInput";
import axios from "axios";

export function PasswordDetailsDialog({ 
  isOpen, 
  onClose, 
  item,
  onItemUpdated,
  onItemDeleted
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  item: any;
  onItemUpdated?: () => void;
  onItemDeleted?: () => void;
}) {
  const [isRevealed, setIsRevealed] = useState(false);
  const [showSecurityPrompt, setShowSecurityPrompt] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [pinOrPassword, setPinOrPassword] = useState("");
  const [countdown, setCountdown] = useState(15);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  // Edit mode state
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editUsername, setEditUsername] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editOwner, setEditOwner] = useState("Personal");
  const [editNotes, setEditNotes] = useState("");

  const { user, masterKey, dbUser, setDbUser } = useAuth();
  const hasPinConfigured = Boolean(dbUser?.securityPin);

  // Reset state on item load
  useEffect(() => {
    if (item) {
      setEditTitle(item.title || "");
      setEditUsername(item.username || "");
      setEditPassword(item.password || "");
      setEditUrl(item.url || "");
      setEditOwner(item.owner || "Personal");
      setEditNotes(item.notes || "");
      setIsEditing(false);
      setIsRevealed(false);
      setShowSecurityPrompt(false);
      setShowDeleteConfirm(false);
      setPinOrPassword("");
    }
  }, [item]);

  // Timer for auto-hide
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRevealed && countdown > 0) {
      timer = setInterval(() => setCountdown((prev) => prev - 1), 1000);
    } else if (countdown === 0) {
      setIsRevealed(false);
    }
    return () => clearInterval(timer);
  }, [isRevealed, countdown]);

  const handleRevealRequest = () => {
    setShowSecurityPrompt(true);
  };

  const handleStartEdit = () => {
    if (!isRevealed) {
      setShowSecurityPrompt(true);
    } else {
      setIsEditing(true);
    }
  };

  const handleVerifyOrSetPin = async (overridePin?: string) => {
    const pinToUse = (overridePin !== undefined ? overridePin : pinOrPassword).trim();
    if (!pinToUse) {
      toast.error("Please enter your 4-digit Security PIN or Master Password.");
      return;
    }

    if (!auth.currentUser) {
      toast.error("User session invalid.");
      return;
    }

    setIsVerifying(true);
    const token = await auth.currentUser.getIdToken();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

    try {
      // 1. If user has no Security PIN yet, set this as their new Security PIN!
      if (!hasPinConfigured && pinToUse.length >= 4) {
        const pinRes = await axios.put(
          `${apiUrl}/auth/pin`,
          { pin: pinToUse },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (dbUser) setDbUser({ ...dbUser, securityPin: pinRes.data.user.securityPin });
        toast.success("Security PIN configured successfully!");
        setShowSecurityPrompt(false);
        setIsRevealed(true);
        setPinOrPassword("");
        setCountdown(15);
        return;
      }

      // 2. Try verifying PIN via API
      try {
        const verifyRes = await axios.post(
          `${apiUrl}/auth/verify-pin`,
          { pin: pinToUse },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (verifyRes.data.success) {
          setShowSecurityPrompt(false);
          setIsRevealed(true);
          setPinOrPassword("");
          setCountdown(15);
          toast.success("Private PIN code verified. Access granted!");
          return;
        }
      } catch (pinErr: any) {
        // Fallback to Master Password verification if PIN fails
        if (masterKey && dbUser?.email) {
          const derived = await deriveMasterKey(pinToUse, dbUser.email);
          const isValid = derived.length === masterKey.length && derived.every((val, i) => val === masterKey[i]);
          
          if (isValid) {
            setShowSecurityPrompt(false);
            setIsRevealed(true);
            setPinOrPassword("");
            setCountdown(15);
            toast.success("Master Password verified. Access granted!");
            return;
          }
        }
        
        toast.error(pinErr.response?.data?.error || "Incorrect Security PIN code.");
      }
    } catch (err) {
      console.error("Verification error:", err);
      toast.error("Verification failed.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleGeneratePassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+~";
    let pass = "";
    for (let i = 0; i < 18; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setEditPassword(pass);
    toast.success("Generated strong password!");
  };

  const handleSaveChanges = async () => {
    if (!editTitle.trim()) {
      toast.error("Title cannot be empty.");
      return;
    }
    if (!masterKey || !auth.currentUser) {
      toast.error("Encryption context missing.");
      return;
    }

    setIsSaving(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

      const payloadToEncrypt = {
        username: editUsername,
        password: editPassword,
        url: editUrl,
        owner: editOwner,
        notes: editNotes,
      };

      const { encryptedData, iv } = await encryptVaultItem(payloadToEncrypt, masterKey);

      await axios.put(`${apiUrl}/vault/${item.id}`, {
        title: editTitle,
        category: item.category || "Logins",
        encryptedData,
        iv
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success("Credential updated successfully!");
      setIsEditing(false);
      if (onItemUpdated) onItemUpdated();
      onClose();
    } catch (err) {
      console.error("Failed to update item:", err);
      toast.error("Failed to save changes.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!auth.currentUser) return;
    setIsDeleting(true);
    try {
      const token = await auth.currentUser.getIdToken();
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

      await axios.delete(`${apiUrl}/vault/${item.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success("Credential deleted successfully.");
      if (onItemDeleted) onItemDeleted();
      onClose();
    } catch (err) {
      console.error("Failed to delete item:", err);
      toast.error("Failed to delete credential.");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard!`);
  };

  if (!item) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md bg-[#0e1e34] border border-cyan-500/30 text-slate-100 rounded-3xl p-6 shadow-2xl backdrop-blur-2xl">
        
        {showDeleteConfirm ? (
          /* CUSTOM DARK-GLASSY DELETE CONFIRMATION VIEW */
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2.5 text-rose-400 font-bold text-xl">
                <Trash2 className="w-5 h-5 text-rose-400 shrink-0" />
                <span>Delete Credential</span>
              </DialogTitle>
              <DialogDescription className="text-slate-300 text-sm leading-relaxed pt-2">
                Are you sure you want to permanently delete <b className="text-white font-bold">{item.title}</b>? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center justify-end gap-3 pt-6">
              <Button 
                variant="ghost" 
                onClick={() => setShowDeleteConfirm(false)} 
                disabled={isDeleting}
                className="text-slate-400 hover:text-white rounded-2xl"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleDelete} 
                disabled={isDeleting} 
                className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-6 rounded-2xl shadow-lg shadow-rose-600/30 flex items-center gap-2"
              >
                {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Delete Permanently"}
              </Button>
            </div>
          </>
        ) : !showSecurityPrompt ? (
          <>
            {/* Dialog Header with Edit & Delete Actions */}
            <DialogHeader className="flex flex-row items-center justify-between gap-4 pb-2 border-b border-white/10">
              <DialogTitle className="flex items-center gap-3 text-white">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500/20 to-indigo-500/20 text-cyan-300 flex items-center justify-center font-bold text-lg border border-white/15 shrink-0">
                  {item.icon}
                </div>
                <div>
                  {!isEditing ? (
                    <>
                      <h3 className="font-extrabold text-xl text-white tracking-wide">{item.title}</h3>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 mt-1">
                        Owner: {item.owner || "Personal"}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm font-bold text-cyan-400 uppercase tracking-wider">
                      Edit Credential
                    </span>
                  )}
                </div>
              </DialogTitle>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isEditing ? (
                  <>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={handleStartEdit}
                      className="w-9 h-9 rounded-xl bg-white/5 hover:bg-cyan-500/20 text-cyan-400 border border-white/10"
                      title="Edit Item"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={isDeleting}
                      className="w-9 h-9 rounded-xl bg-white/5 hover:bg-rose-500/20 text-rose-400 border border-white/10"
                      title="Delete Item"
                    >
                      {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                    </Button>
                  </>
                ) : (
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={() => setIsEditing(false)}
                    className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 border border-white/10"
                    title="Cancel Edit"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </DialogHeader>

            {/* Read-Only View vs Edit Form View */}
            {!isEditing ? (
              <div className="space-y-5 py-4">
                <div className="space-y-1.5">
                  <Label className="text-slate-300 font-semibold text-xs">Username / Account</Label>
                  <div className="flex items-center gap-2">
                    <Input 
                      value={item.username} 
                      readOnly 
                      className="bg-white/5 border-white/15 text-slate-100 font-medium focus-visible:ring-cyan-400/50" 
                    />
                    <Button 
                      variant="outline" 
                      size="icon" 
                      onClick={() => handleCopy(item.username, "Username")}
                      className="border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 shrink-0"
                    >
                      <Copy className="w-4 h-4 text-cyan-300" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-slate-300 font-semibold text-xs">Password</Label>
                    {isRevealed && (
                      <span className="text-xs text-emerald-400 font-bold">Auto-hides in {countdown}s</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Input 
                      type={isRevealed ? "text" : "password"} 
                      value={isRevealed ? (item?.password || "") : "••••••••••••••••"} 
                      readOnly 
                      className={`font-mono bg-white/5 border-white/15 ${isRevealed ? "text-cyan-300 font-bold text-base" : "text-slate-400"}`}
                    />
                    {!isRevealed ? (
                      <Button 
                        onClick={handleRevealRequest} 
                        className="gap-2 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold px-4 shrink-0 shadow-lg shadow-cyan-500/20"
                      >
                        <Eye className="w-4 h-4" /> Reveal
                      </Button>
                    ) : (
                      <Button 
                        variant="outline" 
                        size="icon" 
                        onClick={() => handleCopy(item.password || "", "Password")}
                        className="border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 shrink-0"
                      >
                        <Copy className="w-4 h-4 text-cyan-300" />
                      </Button>
                    )}
                  </div>
                </div>

                {item.url && (
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <Label className="text-slate-300 font-semibold text-xs">Website URL</Label>
                    <div className="flex items-center gap-2">
                      <Input 
                        value={item.url} 
                        readOnly 
                        className="bg-white/5 border-white/15 text-slate-200" 
                      />
                      <Button 
                        variant="outline" 
                        size="icon" 
                        onClick={() => handleCopy(item.url, "URL")}
                        className="border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 shrink-0"
                      >
                        <Copy className="w-4 h-4 text-cyan-300" />
                      </Button>
                    </div>
                  </div>
                )}

                {item.notes && (
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <Label className="text-slate-300 font-semibold text-xs">Secure Notes</Label>
                    <textarea 
                      value={item.notes} 
                      readOnly 
                      className="flex w-full rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-slate-200 shadow-sm focus-visible:outline-none min-h-[80px]" 
                    />
                  </div>
                )}
              </div>
            ) : (
              /* EDIT MODE FORM */
              <div className="space-y-4 py-4">
                <div className="space-y-1.5">
                  <Label className="text-slate-300 font-semibold text-xs">Item Title</Label>
                  <Input 
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="bg-white/5 border-white/15 text-white" 
                    placeholder="e.g. Netflix, Github"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-slate-300 font-semibold text-xs">Username / Email</Label>
                  <Input 
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                    className="bg-white/5 border-white/15 text-white" 
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-slate-300 font-semibold text-xs">Password</Label>
                    <button 
                      type="button" 
                      onClick={handleGeneratePassword} 
                      className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
                    >
                      <RefreshCw className="w-3 h-3" /> Generate
                    </button>
                  </div>
                  <Input 
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    className="bg-white/5 border-white/15 text-white font-mono" 
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-slate-300 font-semibold text-xs">Owner Tag</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {["Personal", "Family", "Friend", "Other"].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setEditOwner(tag)}
                        className={`py-1.5 px-2 rounded-xl text-xs font-bold border transition-all ${
                          editOwner === tag 
                            ? "bg-cyan-500/20 border-cyan-400 text-cyan-300" 
                            : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-slate-300 font-semibold text-xs">Website URL</Label>
                  <Input 
                    value={editUrl}
                    onChange={(e) => setEditUrl(e.target.value)}
                    className="bg-white/5 border-white/15 text-white" 
                    placeholder="https://example.com"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-slate-300 font-semibold text-xs">Secure Notes</Label>
                  <textarea 
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="flex w-full rounded-2xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-slate-200 shadow-sm focus-visible:outline-none min-h-[70px]" 
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button 
                    variant="ghost" 
                    onClick={() => setIsEditing(false)} 
                    disabled={isSaving}
                    className="text-slate-400 hover:text-white hover:bg-white/5"
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleSaveChanges} 
                    disabled={isSaving}
                    className="bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold gap-2"
                  >
                    {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Save Changes
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          /* SECURITY PIN / PRIVATE CODE VERIFICATION PROMPT */
          <div className="py-2 space-y-6">
            <div className="flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-slate-900/90 border border-cyan-500/30 flex items-center justify-center shadow-[0_0_25px_rgba(0,242,254,0.25)] relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-t from-cyan-500/10 to-transparent pointer-events-none" />
                <Lock className="w-8 h-8 text-cyan-300 filter drop-shadow-[0_0_8px_rgba(0,242,254,0.6)]" />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-extrabold tracking-tight text-white">
                  {hasPinConfigured ? "4-digit code" : "Set 4-Digit Security PIN"}
                </h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                  {hasPinConfigured ? (
                    <>Please enter your 4-digit PIN to reveal credentials for <span className="font-semibold text-cyan-300">{item.title}</span>.</>
                  ) : (
                    <>Create your 4-digit Private PIN to protect credentials for <span className="font-semibold text-cyan-300">{item.title}</span>.</>
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <PinInput
                value={pinOrPassword}
                onChange={setPinOrPassword}
                onComplete={(pin) => handleVerifyOrSetPin(pin)}
                disabled={isVerifying}
                autoFocus
                length={4}
              />

              <div className="flex items-center justify-center gap-3 pt-2">
                <Button 
                  variant="ghost" 
                  onClick={() => {
                    setShowSecurityPrompt(false);
                    setPinOrPassword("");
                  }} 
                  disabled={isVerifying}
                  className="rounded-full px-5 text-slate-400 hover:text-white hover:bg-white/5 text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button 
                  onClick={() => handleVerifyOrSetPin()} 
                  disabled={isVerifying || pinOrPassword.length < 4} 
                  className="rounded-full px-6 bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/25"
                >
                  {isVerifying ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : hasPinConfigured ? (
                    "Verify PIN"
                  ) : (
                    "Set PIN"
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

      </DialogContent>
    </Dialog>
  );
}
