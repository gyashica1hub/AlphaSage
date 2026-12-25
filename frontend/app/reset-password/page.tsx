"use client";

import { FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { MotionConfig, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { AuroraBackdrop, EASE_PREMIUM } from "../../components/ui/MotionPrimitives";
import { AlphaSageLogo } from "../../components/ui/AlphaSageLogo";

function ResetPasswordForm() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState(params.get("otp") || "");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const body = await apiFetch<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), otp: otp.trim(), password }),
      });
      setMessage(body.message || "Password updated successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "This reset code is invalid or expired.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.section
      className="auth-gate-card"
      initial={{ opacity: 0, y: 20, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: EASE_PREMIUM }}
    >
      <div className="brand" style={{ borderBottom: 0, padding: "0 0 28px" }}>
        <div className="brand-mark">
          <AlphaSageLogo size={38} />
        </div>
        <div>
          <strong>AlphaSage</strong>
          <span>INVESTMENT INTELLIGENCE</span>
        </div>
      </div>
      <div className="kicker">Account Security</div>
      <h2>Reset password</h2>
      <p className="auth-gate-copy">
        Enter your email, 6-digit one-time code, and choose a new password.
      </p>
      <form onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </label>
        <label>
          6-digit OTP code
          <input
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            required
            value={otp}
            onChange={(event) => setOtp(event.target.value)}
            placeholder="000000"
          />
        </label>
        <label>
          New password
          <input
            type="password"
            minLength={8}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
          />
        </label>
        {error && <p className="auth-error">{error}</p>}
        {message && <p className="auth-notice">{message}</p>}
        <button className="primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? "Updating…" : "Update password"}
        </button>
      </form>
      <Link
        href="/"
        className="forgot-link"
        style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14, textDecoration: "none" }}
      >
        <ArrowLeft size={13} /> Back to sign in
      </Link>
    </motion.section>
  );
}

export default function ResetPasswordPage() {
  return (
    <MotionConfig reducedMotion="user">
      <main className="auth-reset-wrap">
        <AuroraBackdrop />
        <Suspense
          fallback={
            <div className="auth-gate-card" style={{ textAlign: "center" }}>
              <div className="loading-spinner" style={{ margin: "0 auto 12px" }} />
              <p className="muted">Loading reset form…</p>
            </div>
          }
        >
          <ResetPasswordForm />
        </Suspense>
      </main>
    </MotionConfig>
  );
}
