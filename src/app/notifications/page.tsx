"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import { Bell, CheckCheck, Heart, MessageSquare, UserPlus, Clock, Loader2, ArrowRight, ShieldAlert } from "lucide-react";
import Link from "next/link";

export default function NotificationsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications);
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to load notifications." }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login?callbackUrl=/notifications");
      return;
    }
    loadNotifications();
  }, [isAuthenticated, router]);

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}), // Empty body marks all as read
      });

      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        dispatch(addToast({ type: "success", text: "All notifications marked as read." }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to update notifications." }));
    }
  };

  const handleMarkSingleRead = async (id: string) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      });

      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
      }
    } catch (err) {
      console.error("Mark single read failed:", err);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-sm font-semibold text-muted-foreground">Loading your notification center...</p>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-8 max-w-3xl mx-auto">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Bell className="h-6 w-6 text-primary" />
            <span>Notification Activity</span>
          </h1>
          <p className="text-xs text-muted-foreground font-medium mt-1">Review feedback, follows, and interactions from the community.</p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border bg-card hover:bg-secondary text-foreground text-xs font-bold transition-all active:scale-95 shadow-sm"
          >
            <CheckCheck className="h-4 w-4 text-emerald-500" />
            <span>Mark all as read</span>
          </button>
        )}
      </div>

      {/* Notifications timeline list */}
      {notifications.length > 0 ? (
        <div className="space-y-4">
          {notifications.map((n) => {
            
            // Map types to beautiful micro icons and styling
            const iconMap: Record<string, React.ReactNode> = {
              LIKE: <Heart className="h-4 w-4 text-rose-500 fill-rose-500" />,
              COMMENT: <MessageSquare className="h-4 w-4 text-primary fill-primary/10" />,
              FOLLOW: <UserPlus className="h-4 w-4 text-emerald-500" />,
            };

            const bgClass = n.isRead ? "bg-card border-border/40" : "bg-primary/5 border-primary/20 shadow-sm";

            return (
              <div
                key={n.id}
                onClick={() => !n.isRead && handleMarkSingleRead(n.id)}
                className={`flex gap-4 p-4 rounded-2xl border transition-all hover:scale-[1.01] duration-300 ${bgClass}`}
              >
                
                {/* Micro icon badge */}
                <div className="p-2.5 rounded-xl bg-card border border-border/40 shrink-0 self-start shadow-sm">
                  {iconMap[n.type] || <Bell className="h-4 w-4 text-primary" />}
                </div>

                {/* Body details */}
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {new Date(n.createdAt).toLocaleDateString()}</span>
                    {!n.isRead && (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary" title="Unread Activity" />
                    )}
                  </div>

                  <p className="text-sm font-semibold text-foreground leading-snug">
                    <span className="font-bold text-primary">{n.source?.name}</span>{" "}
                    {n.type === "LIKE" && "liked your story"}
                    {n.type === "COMMENT" && "left a comment on your story"}
                    {n.type === "FOLLOW" && "started following you"}
                  </p>

                  {/* Context preview details */}
                  {n.post && (
                    <p className="text-xs text-muted-foreground font-semibold leading-relaxed pl-3 border-l-2 border-border/50 truncate max-w-md">
                      "{n.post.title}"
                    </p>
                  )}

                  {n.comment && (
                    <p className="text-xs text-muted-foreground italic font-medium leading-relaxed pl-3 border-l-2 border-primary/50 py-0.5 whitespace-pre-wrap max-w-md bg-secondary/20 rounded px-2">
                      "{n.comment.content}"
                    </p>
                  )}
                </div>

                {/* Direct links */}
                {n.post && (
                  <Link
                    href={`/posts/${n.post.slug}`}
                    className="p-2 rounded-xl bg-card border border-border/40 hover:bg-secondary shrink-0 self-center text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}

              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-16 rounded-2xl border border-dashed border-border/60 text-center space-y-4 bg-secondary/5">
          <ShieldAlert className="h-10 w-10 text-muted-foreground mx-auto" />
          <h4 className="text-sm font-bold text-foreground">No notifications yet</h4>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            You're completely caught up! We will notify you here when readers like your articles, follow you, or post comment replies.
          </p>
        </div>
      )}

    </div>
  );
}
