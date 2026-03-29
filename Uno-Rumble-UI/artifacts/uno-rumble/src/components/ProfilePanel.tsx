import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Wallet, History, Upload, User, LogOut, ShieldCheck, RefreshCw } from "lucide-react";
import { useLocation } from "wouter";
import { usePlayer } from "@/hooks/use-player";
import { formatRupiah, cn } from "@/lib/utils";
import { NeonButton, NeonInput } from "./NeonElements";

interface ProfilePanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfilePanel({ isOpen, onClose }: ProfilePanelProps) {
  const [, setLocation] = useLocation();
  const { player, refreshBalance, logout, addTransaction, updatePlayer } = usePlayer();
  const [activeTab, setActiveTab] = useState<"balance" | "profile" | "deposit" | "withdraw" | "history">("balance");

  const [depAmount, setDepAmount] = useState<number | "">("");
  const [isDepositing, setIsDepositing] = useState(false);
  const [depSuccess, setDepSuccess] = useState(false);

  const [wdAmount, setWdAmount] = useState<number | "">("");
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [wdSuccess, setWdSuccess] = useState(false);

  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [passMsg, setPassMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);

  if (!player) return null;

  const handleDeposit = () => {
    if (!depAmount || depAmount < 10000) return;
    setIsDepositing(true);
    setTimeout(() => {
      addTransaction({ type: "deposit", amount: Number(depAmount) });
      setIsDepositing(false);
      setDepSuccess(true);
      setTimeout(() => { setDepSuccess(false); setDepAmount(""); setActiveTab("history"); }, 2500);
    }, 1500);
  };

  const handleWithdraw = () => {
    if (!wdAmount || wdAmount < 10000 || wdAmount > player.balance) return;
    setIsWithdrawing(true);
    setTimeout(() => {
      addTransaction({ type: "withdraw", amount: Number(wdAmount) });
      setIsWithdrawing(false);
      setWdSuccess(true);
      setTimeout(() => { setWdSuccess(false); setWdAmount(""); setActiveTab("history"); }, 2500);
    }, 1500);
  };

  const handleResetPass = () => {
    if (!newPass || newPass !== confirmPass) {
      setPassMsg({ ok: false, text: "Kata sandi tidak cocok atau kosong." });
      return;
    }
    setPassMsg({ ok: true, text: "Kata sandi berhasil diperbarui!" });
    setNewPass(""); setConfirmPass("");
    setTimeout(() => setPassMsg(null), 3000);
  };

  const handleRefreshBalance = () => {
    setIsRefreshing(true);
    setTimeout(() => { refreshBalance(); setIsRefreshing(false); }, 1200);
  };

  const handleLogout = () => {
    logout();
    onClose();
    setLocation("/");
  };

  const tabs = [
    { id: "balance",  icon: Wallet,      label: "Saldo"    },
    { id: "profile",  icon: User,        label: "Profil"   },
    { id: "deposit",  icon: Upload,      label: "Deposit"  },
    { id: "withdraw", icon: ShieldCheck, label: "Tarik"    },
    { id: "history",  icon: History,     label: "Riwayat"  },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm z-40"
          />
          <motion.div
            initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 220 }}
            className="fixed inset-y-0 left-0 w-full sm:w-[400px] z-50 flex flex-col"
            style={{ background: "linear-gradient(180deg,#1a0505 0%,#0d0202 100%)", borderRight: "2px solid rgba(255,120,0,0.3)", boxShadow: "20px 0 60px rgba(200,50,0,0.2)" }}
          >
            {/* Header */}
            <div className="p-5 border-b border-orange-500/20 flex justify-between items-center"
              style={{ background: "linear-gradient(90deg,rgba(200,50,0,0.12),transparent)" }}>
              <div className="flex gap-3 items-center">
                <img
                  src={`${import.meta.env.BASE_URL}images/avatar-default.png`}
                  alt="Avatar"
                  className="w-14 h-14 rounded-full border-2 border-yellow-400 shadow-[0_0_12px_rgba(255,200,0,0.5)]"
                />
                <div>
                  <h2 className="text-xl font-display text-white tracking-wide">{player.displayName}</h2>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-yellow-300 font-bold text-sm tracking-wider">{formatRupiah(player.balance)}</span>
                  </div>
                </div>
              </div>
              <button onClick={onClose} className="p-2 text-white/40 hover:text-white transition-colors">
                <X size={22} />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex px-3 py-2 gap-1 border-b border-white/10 overflow-x-auto no-scrollbar"
              style={{ background: "rgba(0,0,0,0.4)" }}>
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2 rounded-lg font-bold text-xs transition-all whitespace-nowrap",
                    activeTab === tab.id
                      ? "bg-orange-500/25 text-orange-300 border border-orange-500/50"
                      : "text-white/50 hover:text-white hover:bg-white/5"
                  )}
                >
                  <tab.icon size={14} />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 no-scrollbar space-y-4">

              {/* FEATURE 1: Balance */}
              {activeTab === "balance" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                  <div className="rounded-2xl p-5 text-center"
                    style={{ background: "linear-gradient(135deg,rgba(200,80,0,0.25),rgba(255,200,0,0.1))", border: "1px solid rgba(255,150,0,0.3)" }}>
                    <p className="text-white/60 text-sm mb-1 font-bold tracking-widest uppercase">Nama Pemain</p>
                    <p className="text-2xl font-display text-white mb-4">{player.displayName}</p>
                    <p className="text-white/60 text-sm mb-1 font-bold tracking-widest uppercase">Sisa Saldo</p>
                    <motion.p
                      key={player.balance}
                      initial={{ scale: 1.2, color: "#ffcc00" }}
                      animate={{ scale: 1, color: "#fde047" }}
                      className="text-4xl font-display text-yellow-300 mb-5"
                      style={{ textShadow: "0 0 15px rgba(255,200,0,0.5)" }}
                    >
                      {formatRupiah(player.balance)}
                    </motion.p>
                    <NeonButton color="yellow" size="sm" className="mx-auto flex items-center gap-2" onClick={handleRefreshBalance} disabled={isRefreshing}>
                      <motion.span animate={isRefreshing ? { rotate: 360 } : {}} transition={{ duration: 0.8, repeat: isRefreshing ? Infinity : 0, ease: "linear" }}>
                        <RefreshCw size={15} />
                      </motion.span>
                      {isRefreshing ? "Memperbarui..." : "Refresh Saldo"}
                    </NeonButton>
                  </div>
                </motion.div>
              )}

              {/* FEATURE 2: Profile */}
              {activeTab === "profile" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                  <div className="rounded-2xl p-5 space-y-3"
                    style={{ background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,150,0,0.2)" }}>
                    <h3 className="text-base font-display text-orange-300 tracking-widest border-b border-white/10 pb-2">Info Akun</h3>
                    {[
                      { label: "Nama Pengguna", val: player.username },
                      { label: "Bank / E-Wallet", val: player.bank },
                      { label: "Nama Rekening", val: player.accountName },
                      { label: "No Rekening",   val: player.accountNumber },
                    ].map((row) => (
                      <div key={row.label} className="flex justify-between items-center text-sm py-1 border-b border-white/5">
                        <span className="text-white/50">{row.label}</span>
                        <span className="font-bold text-white">{row.val || "-"}</span>
                      </div>
                    ))}
                  </div>

                  {/* Reset Password */}
                  <div className="rounded-2xl p-5 space-y-3"
                    style={{ background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,150,0,0.2)" }}>
                    <h3 className="text-base font-display text-orange-300 tracking-widest border-b border-white/10 pb-2">Reset Kata Sandi</h3>
                    <div>
                      <label className="text-xs text-white/50 font-bold mb-1 block">Kata Sandi Baru</label>
                      <NeonInput type="password" placeholder="Kata sandi baru" value={newPass} onChange={e => setNewPass(e.target.value)} />
                    </div>
                    <div>
                      <label className="text-xs text-white/50 font-bold mb-1 block">Konfirmasi Kata Sandi</label>
                      <NeonInput type="password" placeholder="Ulangi kata sandi" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} />
                    </div>
                    {passMsg && (
                      <p className={cn("text-sm font-bold text-center", passMsg.ok ? "text-green-400" : "text-red-400")}>
                        {passMsg.text}
                      </p>
                    )}
                    <NeonButton color="yellow" size="sm" className="w-full" onClick={handleResetPass}>
                      SIMPAN PERUBAHAN
                    </NeonButton>
                  </div>

                  <NeonButton color="red" variant="outline" className="w-full flex items-center justify-center gap-2" onClick={handleLogout}>
                    <LogOut size={16} /> Keluar (Logout)
                  </NeonButton>
                </motion.div>
              )}

              {/* FEATURE 3: Deposit */}
              {activeTab === "deposit" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                  <div className="rounded-xl p-4"
                    style={{ background: "linear-gradient(135deg,rgba(0,80,0,0.3),transparent)", border: "1px solid rgba(0,200,0,0.3)" }}>
                    <h4 className="font-bold text-green-400 mb-2 text-sm">Rekening Tujuan Deposit</h4>
                    <p className="text-white text-xl font-display tracking-widest">0551553280</p>
                    <p className="text-white/70 text-sm">a/n <strong className="text-white">Hafidz Setiawan</strong></p>
                    <p className="text-yellow-400 text-xs mt-2 font-bold">⚠️ Harap transfer tepat nominal yang dipilih</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/60 uppercase tracking-widest">Pilih Nominal</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[10000, 20000, 30000, 40000].map((amt) => (
                        <button key={amt} onClick={() => setDepAmount(amt)}
                          className={cn("py-2.5 rounded-xl font-bold text-sm border transition-all",
                            depAmount === amt ? "border-orange-400 bg-orange-500/20 text-white shadow-[0_0_10px_rgba(255,120,0,0.5)]" : "border-white/20 text-white/60 hover:border-white/50"
                          )}>
                          {formatRupiah(amt)}
                        </button>
                      ))}
                      <button onClick={() => setDepAmount(50000)}
                        className={cn("col-span-2 py-3 rounded-xl font-bold border transition-all relative overflow-hidden",
                          depAmount === 50000 ? "border-yellow-400 bg-yellow-500/20 text-white shadow-[0_0_10px_rgba(255,200,0,0.5)]" : "border-yellow-500/50 text-yellow-400 hover:border-yellow-400"
                        )}>
                        <span className="absolute top-0 right-0 bg-yellow-400 text-black text-[10px] px-2 py-0.5 font-bold rounded-bl-lg">+30% BONUS!</span>
                        {formatRupiah(50000)}
                      </button>
                    </div>
                    <div className="pt-1">
                      <label className="text-xs text-white/40 mb-1 block">Atau isi manual</label>
                      <NeonInput type="number" placeholder="Nominal lainnya (min 10.000)" value={depAmount === "" ? "" : depAmount}
                        onChange={e => setDepAmount(Number(e.target.value) || "")} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/60 uppercase tracking-widest">Upload Bukti Transfer</label>
                    <label className="flex flex-col items-center justify-center w-full h-28 rounded-xl cursor-pointer hover:bg-white/5 transition-all"
                      style={{ border: "2px dashed rgba(255,150,0,0.35)" }}>
                      <Upload className="text-orange-400/60 mb-2" size={22} />
                      <span className="text-sm text-white/40">Klik untuk upload foto bukti</span>
                      <input type="file" className="hidden" accept="image/*" />
                    </label>
                  </div>

                  {depSuccess ? (
                    <div className="rounded-xl p-4 text-center" style={{ background: "rgba(0,100,0,0.3)", border: "1px solid rgba(0,200,0,0.4)" }}>
                      <p className="text-green-400 font-bold">✓ Deposit sedang diproses</p>
                      <p className="text-white/60 text-sm mt-1">Harap tunggu 3-5 menit, lalu refresh saldo.</p>
                    </div>
                  ) : (
                    <NeonButton color="green" size="lg" className="w-full" disabled={!depAmount || isDepositing} onClick={handleDeposit}>
                      {isDepositing ? "Memproses..." : "KIRIM DEPOSIT"}
                    </NeonButton>
                  )}
                </motion.div>
              )}

              {/* FEATURE 4: Withdraw */}
              {activeTab === "withdraw" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
                  <div className="rounded-2xl p-5 space-y-2"
                    style={{ background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,150,0,0.2)" }}>
                    <h4 className="font-bold text-orange-300 mb-3 text-sm">Rekening Tujuan Penarikan</h4>
                    {[
                      { label: "Bank",       val: player.bank },
                      { label: "No Rekening",val: player.accountNumber },
                      { label: "Atas Nama",  val: player.accountName },
                    ].map(r => (
                      <div key={r.label} className="flex justify-between text-sm border-b border-white/5 py-1">
                        <span className="text-white/50">{r.label}</span>
                        <span className="font-bold text-white">{r.val || "-"}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-white/60 flex justify-between uppercase tracking-widest">
                      <span>Nominal Penarikan</span>
                      <span className="text-yellow-400">Maks: {formatRupiah(player.balance)}</span>
                    </label>
                    <NeonInput type="number" placeholder="Min. 10.000" value={wdAmount}
                      onChange={e => setWdAmount(Number(e.target.value))}
                      error={wdAmount && wdAmount > player.balance ? "Saldo tidak cukup" : ""} />
                  </div>

                  {wdSuccess ? (
                    <div className="rounded-xl p-4 text-center" style={{ background: "rgba(0,100,0,0.3)", border: "1px solid rgba(0,200,0,0.4)" }}>
                      <p className="text-green-400 font-bold">✓ Penarikan sedang diproses</p>
                      <p className="text-white/60 text-sm mt-1">Harap tunggu 3-5 menit.</p>
                    </div>
                  ) : (
                    <NeonButton color="pink" size="lg" className="w-full" disabled={!wdAmount || isWithdrawing || wdAmount > player.balance} onClick={handleWithdraw}>
                      {isWithdrawing ? "Memproses..." : "TARIK DANA"}
                    </NeonButton>
                  )}
                </motion.div>
              )}

              {/* FEATURE 5: History */}
              {activeTab === "history" && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                  <h3 className="text-sm font-display text-orange-300 tracking-widest uppercase">Riwayat Transaksi</h3>
                  {player.transactions.length === 0 ? (
                    <div className="text-center text-white/30 py-12 text-sm">Belum ada transaksi</div>
                  ) : (
                    player.transactions.map((tx, i) => (
                      <motion.div
                        key={tx.id}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="rounded-xl p-4 flex items-center justify-between"
                        style={{ background: "rgba(0,0,0,0.45)", border: "1px solid rgba(255,150,0,0.15)" }}
                      >
                        <div className="flex items-center gap-3">
                          <div className={cn("w-9 h-9 rounded-full flex items-center justify-center text-lg font-bold",
                            tx.type === "deposit" ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
                          )}>
                            {tx.type === "deposit" ? "+" : "-"}
                          </div>
                          <div>
                            <div className="font-bold text-sm capitalize text-white">
                              {tx.type === "deposit" ? "Deposit" : "Penarikan"}
                            </div>
                            <div className="text-xs text-white/40">{new Date(tx.date).toLocaleDateString("id-ID")}</div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={cn("font-bold font-display tracking-wider text-sm", tx.type === "deposit" ? "text-green-400" : "text-white")}>
                            {formatRupiah(tx.amount)}
                          </div>
                          <div className={cn("text-[10px] uppercase font-bold px-2 py-0.5 rounded-full inline-block mt-1",
                            tx.status === "success" ? "bg-green-500/20 text-green-400" :
                            tx.status === "pending" ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400"
                          )}>
                            {tx.status === "pending" ? "Pending" : tx.status === "success" ? "Berhasil" : "Gagal"}
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                </motion.div>
              )}
            </div>

            {/* Footer logout shortcut */}
            <div className="p-4 border-t border-white/10">
              <button onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-red-400/70 hover:text-red-400 text-sm font-bold transition-colors hover:bg-red-500/10">
                <LogOut size={15} /> Keluar
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
