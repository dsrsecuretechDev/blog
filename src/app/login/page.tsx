"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, Suspense } from "react";
import { useAppDispatch } from "@/store";
import { setCredentials } from "@/store/slices/authSlice";
import { addToast } from "@/store/slices/uiSlice";
import { BookOpen, Mail, Lock, Loader2, ArrowRight } from "lucide-react";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed.");
      }

      dispatch(setCredentials(data.user));
      dispatch(
        addToast({
          type: "success",
          text: `Welcome back, ${data.user.name}!`,
        })
      );
      router.push(callbackUrl);
    } catch (err: any) {
      setError(err.message);
      dispatch(addToast({ type: "error", text: err.message }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-6">
      <div className="max-w-md w-full glass border border-border/50 rounded-2xl shadow-xl p-8 space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex p-3 bg-primary/10 rounded-2xl text-primary mb-2">
            <BookOpen className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Sign In to knowledgeshare</h2>
          <p className="text-sm text-muted-foreground">
            Explore, write, and share your developer journey.
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-500 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                required
                placeholder="you@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                Password
              </label>
              <Link href="/forgot-password" className="text-xs text-primary hover:underline font-medium">
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
              />
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-muted-foreground" />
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
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Separator lines */}
        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-border/40"></div>
          <span className="flex-shrink mx-4 text-muted-foreground text-xs font-semibold uppercase tracking-wider">Or</span>
          <div className="flex-grow border-t border-border/40"></div>
        </div>

        {/* OAuth Buttons */}
        <Link
          href="/api/auth/oauth-mock"
          className="w-full py-2.5 rounded-xl border border-border/50 bg-secondary/20 hover:bg-secondary text-foreground text-sm font-semibold transition-all active:scale-95 flex items-center justify-center gap-2"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" width="24" height="24">
            <g transform="matrix(1, 0, 0, 1, 0, 0)">
              <path d="M21.35,11.1H12v2.7h5.38C16.88,16.29,14.68,18,12,18A6,6,0,1,1,18,12a5.81,5.81,0,0,1-.62,2.61l2,2A8.72,8.72,0,0,0,21,12,8.44,8.44,0,0,0,21.35,11.1Z" fill="#4285F4" />
              <path d="M12,18A6,6,0,0,1,6.59,8.53L4.62,6.59A8.93,8.93,0,0,0,3,12a9,9,0,0,0,9,9,8.76,8.76,0,0,0,6-2.28l-2-2A5.94,5.94,0,0,1,12,18Z" fill="#34A853" />
              <path d="M6.59,8.53A6,6,0,0,1,12,6a5.89,5.89,0,0,1,4,1.53l2-2A8.93,8.93,0,0,0,12,3,9,9,0,0,0,4.62,6.59Z" fill="#EA4335" />
              <path d="M18,12a5.89,5.89,0,0,1-1.53,4L18.41,18A8.93,8.93,0,0,0,21,12Z" fill="#FBBC05" />
            </g>
          </svg>
          <span>Continue with Google</span>
        </Link>

        {/* Redirect signups */}
        <p className="text-xs text-center text-muted-foreground font-medium">
          New to knowledgeshare?{" "}
          <Link href="/register" className="text-primary hover:underline font-bold">
            Create an Account
          </Link>
        </p>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
        <p className="text-xs font-semibold text-muted-foreground">Initializing login space...</p>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
