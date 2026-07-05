"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import { Plus, Edit3, Trash2, Eye, Calendar, BookOpen, Clock, Loader2, BarChart2, ShieldAlert } from "lucide-react";
import Link from "next/link";

export default function UserDashboard() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"published" | "drafts">("published");

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.push("/login?callbackUrl=/dashboard");
      return;
    }

    async function loadAuthorPosts() {
      try {
        setLoading(true);
        // Call posts API with author filter and dashboard toggle to fetch drafts as well
        const res = await fetch(`/api/posts?author=${user.id}&dashboard=true`);
        if (res.ok) {
          const data = await res.json();
          setPosts(data.posts);
        }
      } catch (err) {
        dispatch(addToast({ type: "error", text: "Failed to load dashboard posts." }));
      } finally {
        setLoading(false);
      }
    }
    loadAuthorPosts();
  }, [user, isAuthenticated, router, dispatch]);

  const handleDeletePost = async (slug: string) => {
    if (!confirm("Are you sure you want to permanently delete this story?")) return;

    try {
      const res = await fetch(`/api/posts/${slug}`, { method: "DELETE" });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.slug !== slug));
        dispatch(addToast({ type: "success", text: "Story deleted successfully." }));
      } else {
        const data = await res.json();
        throw new Error(data.error || "Deletion failed.");
      }
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-sm font-semibold text-muted-foreground">Loading workspace details...</p>
      </div>
    );
  }

  const publishedPosts = posts.filter((p) => p.published);
  const draftPosts = posts.filter((p) => !p.published);

  const totalViews = publishedPosts.reduce((acc, p) => acc + p.viewCount, 0);
  const activePostsList = activeTab === "published" ? publishedPosts : draftPosts;

  return (
    <div className="space-y-8">
      
      {/* 1. Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Author Workspace</h1>
          <p className="text-xs text-muted-foreground font-medium">Manage drafts, edit stories, and review analytical view counts.</p>
        </div>
        <Link
          href="/posts/create"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground font-bold text-xs transition-all active:scale-95 shadow-md hover:bg-primary/95"
        >
          <Plus className="h-4 w-4" />
          <span>New Story</span>
        </Link>
      </div>

      {/* 2. Analytical widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl border border-border/40 bg-card flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-primary/10 text-primary">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Total Stories</p>
            <p className="text-2xl font-extrabold text-foreground">{posts.length}</p>
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-border/40 bg-card flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-emerald-500/10 text-emerald-500">
            <BarChart2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cumulative Views</p>
            <p className="text-2xl font-extrabold text-foreground">{totalViews}</p>
          </div>
        </div>

        <div className="p-6 rounded-2xl border border-border/40 bg-card flex items-center gap-4">
          <div className="p-3.5 rounded-xl bg-amber-500/10 text-amber-500">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Draft Count</p>
            <p className="text-2xl font-extrabold text-foreground">{draftPosts.length}</p>
          </div>
        </div>
      </div>

      {/* 3. Article management tabs */}
      <div className="space-y-6">
        
        {/* Tab Headers */}
        <div className="flex gap-4 border-b border-border/40">
          <button
            onClick={() => setActiveTab("published")}
            className={`pb-3 text-sm font-bold border-b-2 transition-colors relative ${
              activeTab === "published"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Published ({publishedPosts.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("drafts")}
            className={`pb-3 text-sm font-bold border-b-2 transition-colors relative ${
              activeTab === "drafts"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Drafts ({draftPosts.length})</span>
          </button>
        </div>

        {/* Tab body content */}
        {activePostsList.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {activePostsList.map((post) => (
              <div key={post.id} className="group bg-card rounded-2xl overflow-hidden border border-border/40 p-5 flex flex-col justify-between hover:border-border transition-colors">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1 font-semibold"><Calendar className="h-3.5 w-3.5" /> {new Date(post.createdAt).toLocaleDateString()}</span>
                    <span className="flex items-center gap-0.5 font-bold"><Eye className="h-3.5 w-3.5" /> {post.viewCount} views</span>
                  </div>

                  <h3 className="font-bold text-base text-foreground line-clamp-1 leading-snug">
                    {post.title}
                  </h3>
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{post.summary}</p>
                </div>

                <div className="border-t border-border/40 pt-4 mt-4 flex items-center justify-between">
                  <Link
                    href={`/posts/${post.slug}`}
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    View Post
                  </Link>

                  <div className="flex gap-2">
                    <Link
                      href={`/posts/edit/${post.slug}`}
                      className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/40 border border-border/40 transition-colors"
                      title="Edit Story"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      onClick={() => handleDeletePost(post.slug)}
                      className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 border border-rose-500/10 transition-colors"
                      title="Delete Story"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 rounded-2xl border border-dashed border-border/60 text-center space-y-4 bg-secondary/5">
            <ShieldAlert className="h-8 w-8 text-muted-foreground mx-auto" />
            <h4 className="text-sm font-bold text-foreground">No posts found</h4>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              You haven't written any {activeTab === "published" ? "published stories" : "draft entries"} yet.
            </p>
            <Link
              href="/posts/create"
              className="inline-flex px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow-sm active:scale-95 transition-all"
            >
              Write First Story
            </Link>
          </div>
        )}

      </div>

    </div>
  );
}
