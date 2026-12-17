import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail, AlertCircle, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";

const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!isSupabaseConfigured) {
      setError("Password recovery is temporarily unavailable. Please try again later.");
      return;
    }
    setLoading(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: `${window.location.origin}/reset-password` }
      );
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Recovery email could not be sent.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.main initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-xl bg-white border border-[#E0E0E0] p-8 space-y-6 shadow-sm">
        <Link to="/login" className="inline-flex items-center gap-2 text-xs text-[#666666] hover:text-[#E63946]"><ArrowLeft size={15} /> Back to login</Link>
        <div className="text-center space-y-2">
          <Mail className="mx-auto text-[#E63946]" size={30} />
          <h1 className="font-serif-display text-3xl font-bold text-[#1A1A1A]">Forgot password?</h1>
          <p className="text-sm text-[#666666]">Enter your account email and we’ll send you a secure password reset link.</p>
        </div>
        {error && <div role="alert" className="p-3 rounded-md bg-red-50 border border-red-200 text-sm text-red-700 flex gap-2"><AlertCircle size={16} />{error}</div>}
        {sent ? (
          <div role="status" className="p-4 rounded-md bg-green-50 border border-green-200 text-sm text-green-800 flex gap-2"><CheckCircle2 size={18} className="shrink-0" /><span>If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.</span></div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-xs font-semibold text-[#1A1A1A]" htmlFor="recovery-email">Email address</label>
            <input id="recovery-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-md border border-[#D8D8D8] px-3 py-3 text-sm outline-none focus:border-[#E63946]" placeholder="name@example.com" />
            <button type="submit" disabled={loading} className="w-full rounded-md bg-[#E63946] text-white py-3 text-sm font-semibold disabled:opacity-60">{loading ? "Sending..." : "Send reset link"}</button>
          </form>
        )}
      </div>
    </motion.main>
  );
};

export default ForgotPasswordPage;
