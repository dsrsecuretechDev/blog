"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { clearCredentials, setCredentials } from "@/store/slices/authSlice";
import ThemeToggle from "./ThemeToggle";
import { Search, Bell, BookOpen, Edit, LogOut, LayoutDashboard, User, Bookmark, Settings, Shield, Menu, X } from "lucide-react";
import { addToast } from "@/store/slices/uiSlice";

export default function Header() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  // 1. Sync session status on header load
  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            dispatch(setCredentials(data.user));
          }
        }
      } catch (err) {
        console.error("Session sync failed:", err);
      }
    }
    checkSession();
  }, [dispatch]);

  // 2. Poll notifications count if authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    async function fetchUnreadCount() {
      try {
        const res = await fetch("/api/notifications");
        if (res.ok) {
          const data = await res.json();
          const unread = data.notifications.filter((n: any) => !n.isRead).length;
          setUnreadNotifications(unread);
        }
      } catch (err) {
        console.error("Notifications poll error:", err);
      }
    }
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setMobileMenuOpen(false);
    }
  };

  const handleLogout = async () => {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        dispatch(clearCredentials());
        dispatch(addToast({ type: "success", text: "Logged out successfully." }));
        router.push("/");
        setDropdownOpen(false);
      }
    } catch (error) {
      dispatch(addToast({ type: "error", text: "Logout failed." }));
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full glass border-b border-border/40 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
          <BookOpen className="h-6 w-6 text-primary" />
          <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
            knowledgeshare
          </span>
        </Link>

        {/* Search Bar (Desktop) */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative max-w-sm w-full mx-8">
          <input
            type="text"
            placeholder="Search stories, topics, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-1.5 rounded-full border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary transition-all"
          />
          <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground" />
        </form>

        {/* Right Section controls */}
        <div className="flex items-center gap-4">
          <ThemeToggle />

          {isAuthenticated && user ? (
            <div className="flex items-center gap-3">
              
              {/* Write Post Portal */}
              <Link
                href="/posts/create"
                className="hidden sm:flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl text-primary-foreground bg-primary hover:bg-primary/95 transition-all shadow-md active:scale-95"
              >
                <Edit className="h-3.5 w-3.5" />
                <span>Write</span>
              </Link>

              {/* Notifications bell */}
              <Link href="/notifications" className="relative p-2 rounded-xl bg-secondary/40 hover:bg-secondary/70 transition-all border border-border/40 text-foreground">
                <Bell className="h-5 w-5" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-background animate-bounce">
                    {unreadNotifications}
                  </span>
                )}
              </Link>

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-1.5 focus:outline-none rounded-xl p-0.5 border border-border/50 hover:bg-secondary/25 transition-all"
                >
                  <img
                    src={user.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"}
                    alt={user.name}
                    className="h-8 w-8 rounded-lg object-cover"
                  />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-3 w-56 glass border border-border/50 rounded-xl shadow-xl p-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="px-3 py-2 border-b border-border/40 mb-1">
                      <p className="font-semibold text-sm text-foreground truncate">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.role}</p>
                    </div>
                    
                    <Link
                      href={`/profile/${user.id}`}
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-secondary/40 transition-colors"
                    >
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      href="/dashboard"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-secondary/40 transition-colors"
                    >
                      <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      href="/bookmarks"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-secondary/40 transition-colors"
                    >
                      <Bookmark className="h-4 w-4 text-muted-foreground" />
                      <span>Bookmarks</span>
                    </Link>

                    {user.role === "ADMIN" && (
                      <Link
                        href="/admin"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-secondary/40 transition-colors"
                      >
                        <Shield className="h-4 w-4 text-muted-foreground" />
                        <span>Admin Panel</span>
                      </Link>
                    )}

                    <Link
                      href="/settings"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-secondary/40 transition-colors"
                    >
                      <Settings className="h-4 w-4 text-muted-foreground" />
                      <span>Settings</span>
                    </Link>

                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-rose-500 hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="px-4 py-2 text-xs font-semibold text-foreground hover:bg-secondary/50 rounded-xl transition-all">
                Sign In
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 text-xs font-semibold text-primary-foreground bg-primary hover:bg-primary/95 rounded-xl transition-all shadow-md active:scale-95"
              >
                Sign Up
              </Link>
            </div>
          )}

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl bg-secondary/40 hover:bg-secondary border border-border/40 text-foreground"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-card/95 backdrop-blur-lg border-b border-border/50 p-4 animate-in slide-in-from-top duration-300">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center mb-4">
            <input
              type="text"
              placeholder="Search knowledgeshare..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2 rounded-xl border border-border/50 text-sm focus:outline-none"
            />
            <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground" />
          </form>

          {isAuthenticated && user && (
            <div className="flex flex-col gap-2">
              <Link
                href="/posts/create"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg text-sm text-foreground hover:bg-secondary/40"
              >
                <Edit className="h-4 w-4" />
                <span>Write Post</span>
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg text-sm text-foreground hover:bg-secondary/40"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>My Dashboard</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
