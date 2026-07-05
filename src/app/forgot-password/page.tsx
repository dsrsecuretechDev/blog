"use client";

import Link from "next/link";
import { useState } from "react";
import { useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import { BookOpen, Mail, Loader2, ArrowRight, ArrowLeft, Clipboard, Check } from "lucide-react";

export default function ForgotPasswordPage() {
  const dispatch = useAppDispatch();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResetToken(null);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Recovery failed.");
      }

      setResetToken(data.resetToken);
      dispatch(
        addToast({
          type: "success",
          text: "Mock reset link generated successfully!",
        })
      );
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (resetToken) {
      navigator.clipboard.writeText(resetToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      dispatch(addToast({ type: "info", text: "Token copied to clipboard!" }));
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center py-6">
      <div className="max-w-md w-full glass border border-border/50 rounded-2xl shadow-xl p-8 space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-2">
            <BookOpen className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Recover Password</h2>
          <p className="text-sm text-muted-foreground">
            Enter your email to generate a mock recovery token.
          </p>
        </div>

        {resetToken ? (
          <div className="space-y-4 p-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 text-center">
            <h3 className="text-sm font-bold text-emerald-500">Recovery Token Generated</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Because this is a local Docker environment, we bypass SMTP emails and provide your reset token directly:
            </p>
            <div className="flex items-center gap-2 bg-secondary/50 p-2.5 rounded-xl border border-border/40 font-mono text-xs text-foreground justify-between">
              <span className="truncate max-w-[200px]">{resetToken}</span>
              <button onClick={handleCopy} className="p-1.5 rounded-lg hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
                {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Clipboard className="h-4 w-4" />}
              </button>
            </div>
            <Link
              href={`/reset-password?token=${resetToken}`}
              className="w-full inline-flex py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-xs items-center justify-center gap-1 hover:bg-primary/95 transition-all shadow-md active:scale-95"
            >
              <span>Go to Password Reset page</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="admin@knowledgeshare.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/95 transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:pointer-events-none"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Generate Token</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        {/* Back Link */}
        <Link href="/login" className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold transition-colors mt-2">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Sign In</span>
        </Link>

      </div>
    </div>
  );
}
