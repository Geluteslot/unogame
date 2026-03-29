import React, { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { NeonButton, NeonInput, ParticlesBg } from "@/components/NeonElements";
import { usePlayer } from "@/hooks/use-player";

const BANKS = ["DANA", "GOPAY", "BCA", "MANDIRI", "BNI", "BRI", "OVO"];

export default function Register() {
  const [, setLocation] = useLocation();
  const { updatePlayer } = usePlayer();

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    bank: "DANA",
    accountName: "",
    accountNumber: "",
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.accountNumber) return;
    setIsSaving(true);
    setTimeout(() => {
      updatePlayer(formData);
      setLocation("/loading");
    }, 1500);
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center relative px-4 py-8 overflow-y-auto overflow-x-hidden">
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-gradient-to-br from-red-800 via-orange-600 to-yellow-500 opacity-90" />
        <img
          src={`${import.meta.env.BASE_URL}images/uno-ref.jpg`}
          className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-overlay"
          alt=""
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_50%,rgba(255,100,0,0.3)_0%,transparent_70%)]" />
      </div>
      <ParticlesBg />

      <motion.div
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-md relative z-10"
      >
        <button
          onClick={() => setLocation("/")}
          className="flex items-center gap-2 text-orange-200 hover:text-white mb-5 transition-colors font-bold"
        >
          <ArrowLeft size={20} /> Kembali ke Login
        </button>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl shadow-2xl relative overflow-hidden"
          style={{ background: "linear-gradient(160deg,rgba(20,5,5,0.93) 0%,rgba(60,10,0,0.93) 100%)", border: "2px solid rgba(255,80,0,0.4)" }}
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-400 via-red-500 to-orange-400" />
          <div className="p-7">
            <div className="flex items-center gap-3 mb-6">
              <img src={`${import.meta.env.BASE_URL}images/uno-logo.png`} alt="UNO" className="w-12 h-auto drop-shadow-[0_0_8px_rgba(255,200,0,0.7)]" />
              <h2 className="text-2xl font-display text-yellow-300 tracking-widest" style={{ WebkitTextStroke: "1px #b80000" }}>
                DAFTAR AKUN
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-orange-200 text-sm font-bold mb-1 ml-1">Nama Pengguna</label>
                <NeonInput name="username" required placeholder="Masukkan nama pengguna" value={formData.username} onChange={handleChange} />
              </div>

              <div>
                <label className="block text-orange-200 text-sm font-bold mb-1 ml-1">Kata Sandi</label>
                <NeonInput name="password" type="password" required placeholder="Kata sandi" value={formData.password} onChange={handleChange} />
              </div>

              <div className="border-t border-orange-500/30 pt-4 mt-2">
                <h3 className="text-yellow-400 font-display tracking-widest text-base mb-3 flex items-center gap-2">
                  <span className="text-xl">🏦</span> Info Rekening Penarikan
                </h3>

                <div className="space-y-4">
                  <div>
                    <label className="block text-orange-200 text-sm font-bold mb-1 ml-1">Bank / E-Wallet</label>
                    <select
                      name="bank"
                      value={formData.bank}
                      onChange={handleChange}
                      className="w-full rounded-xl px-4 py-3 text-white focus:outline-none transition-all font-bold"
                      style={{ background: "rgba(0,0,0,0.55)", border: "2px solid rgba(255,140,0,0.4)" }}
                    >
                      {BANKS.map((b) => (
                        <option key={b} value={b} className="bg-slate-900 text-white">
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-orange-200 text-sm font-bold mb-1 ml-1">Nama Rekening</label>
                    <NeonInput name="accountName" required placeholder="Nama pemilik rekening" value={formData.accountName} onChange={handleChange} />
                  </div>

                  <div>
                    <label className="block text-orange-200 text-sm font-bold mb-1 ml-1">No Rekening</label>
                    <NeonInput name="accountNumber" type="number" required placeholder="Nomor rekening" value={formData.accountNumber} onChange={handleChange} />
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <NeonButton type="submit" color="yellow" size="lg" className="w-full" disabled={isSaving}>
                  {isSaving ? "MENYIMPAN..." : "DAFTAR SEKARANG"}
                </NeonButton>
              </div>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
