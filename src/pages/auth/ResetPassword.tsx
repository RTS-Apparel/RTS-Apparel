import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, AlertCircle, CheckCircle2, LockKeyhole } from "lucide-react";
import { motion } from "framer-motion";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";

const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let alive = true;
    if (!isSupabaseConfigured) {
      setChecking(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (alive) {
        setHasSession(Boolean(data.session));
        setChecking(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (alive && (event === "PASSWORD_RECOVERY" || session)) setHasSession(true);
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password kam az kam 8 characters ka hona chahiye.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Dono passwords match nahi karte.");
      return;
    }
    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setSuccess(true);
      window.setTimeout(() => navigate("/login?password_updated=1", { replace: true }), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password update nahi ho saka. Reset link dobara mangwayein.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.main initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-xl bg-white border border-[#E0E0E0] p-8 space-y-6 shadow-sm">
        <Link to="/login" className="inline-flex items-center gap-2 text-xs text-[#666666] hover:text-[#E63946]"><ArrowLeft size={15} /> Back to login</Link>
        <div className="text-center space-y-2">
          <LockKeyhole className="mx-auto text-[#E63946]" size={30} />
          <h1 className="font-serif-display text-3xl font-bold text-[#1A1A1A]">Set a new password</h1>
          <p className="text-sm text-[#666666]">Choose a new password with at least 8 characters.</p>
        </div>
        {checking ? <p className="text-center text-sm text-[#666666]">Verifying secure reset link...</p> : !hasSession ? (
          <div className="space-y-4 text-center"><p className="text-sm text-[#666666]">This reset link is invalid or has expired. Request a new one.</p><Link to="/forgot-password" className="block rounded-md bg-[#E63946] text-white py-3 text-sm font-semibold">Request a new reset link</Link></div>
        ) : success ? (
          <div role="status" className="p-4 rounded-md bg-green-50 border border-green-200 text-sm text-green-800 flex gap-2"><CheckCircle2 size={18} />Password updated. Redirecting to login...</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <div role="alert" className="p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700 flex gap-2"><AlertCircle size={16} />{error}</div>}
            <div><label htmlFor="new-password" className="block text-xs font-semibold mb-1">New password</label><input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-md border border-[#D8D8D8] px-3 py-3 text-sm outline-none focus:border-[#E63946]" /></div>
            <div><label htmlFor="confirm-password" className="block text-xs font-semibold mb-1">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-md border border-[#D8D8D8] px-3 py-3 text-sm outline-none focus:border-[#E63946]" /></div>
            <button type="submit" disabled={loading} className="w-full rounded-md bg-[#E63946] text-white py-3 text-sm font-semibold disabled:opacity-60">{loading ? "Updating..." : "Update password"}</button>
          </form>
        )}
      </div>
    </motion.main>
  );
};

export default ResetPasswordPage;
