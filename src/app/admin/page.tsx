"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import {
  Users,
  BookOpen,
  BarChart2,
  MessageSquare,
  Shield,
  Trash2,
  CheckCircle2,
  UserCheck,
  Loader2,
  Search,
  ArrowLeft,
  ArrowRight,
  X,
  ExternalLink,
  Calendar,
  Heart,
  ShieldAlert,
  Key
} from "lucide-react";
import Link from "next/link";

export default function AdminDashboardPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  // Core Data
  const [metrics, setMetrics] = useState<any>(null);
  const [moderationData, setModerationData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [updatingUserRole, setUpdatingUserRole] = useState<string | null>(null);
  const [updatingPermission, setUpdatingPermission] = useState<string | null>(null);

  // Tab control
  const [activeSubTab, setActiveSubTab] = useState<"users" | "posts" | "comments">("users");

  // Search & Pagination States
  const [searchQueryUsers, setSearchQueryUsers] = useState("");
  const [currentPageUsers, setCurrentPageUsers] = useState(1);
  const itemsPerPageUsers = 5;

  const [searchQueryPosts, setSearchQueryPosts] = useState("");
  const [currentPagePosts, setCurrentPagePosts] = useState(1);
  const itemsPerPagePosts = 5;

  const [searchQueryComments, setSearchQueryComments] = useState("");
  const [currentPageComments, setCurrentPageComments] = useState(1);
  const itemsPerPageComments = 5;

  // USER INSPECTOR DETAILED OVERLAY MODAL STATES
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedUserData, setSelectedUserData] = useState<any>(null);
  const [loadingInspector, setLoadingInspector] = useState(false);
  const [inspectorSubTab, setInspectorSubTab] = useState<"follows" | "likes" | "comments">("follows");
  const [inspectorSearch, setInspectorSearch] = useState("");
  const [inspectorCurrentPage, setInspectorCurrentPage] = useState(1);
  const itemsPerPageInspector = 4;

  useEffect(() => {
    if (!isAuthenticated || user?.role !== "ADMIN") {
      dispatch(addToast({ type: "error", text: "Forbidden. Admin access required." }));
      router.push("/dashboard");
      return;
    }

    async function loadAdminData() {
      try {
        setLoading(true);
        // Fetch metrics
        const metricsRes = await fetch("/api/admin/analytics");
        if (metricsRes.ok) {
          const metricsData = await metricsRes.json();
          setMetrics(metricsData);
        }

        // Fetch moderation listings
        const modRes = await fetch("/api/admin/moderation");
        if (modRes.ok) {
          const modData = await modRes.json();
          setModerationData(modData);
        }
      } catch (err) {
        dispatch(addToast({ type: "error", text: "Failed to load administration data." }));
      } finally {
        setLoading(false);
      }
    }
    loadAdminData();
  }, [user, isAuthenticated, router, dispatch]);

  const handleUpdateRole = async (targetUserId: string, newRole: string) => {
    setUpdatingUserRole(targetUserId);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, newRole }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Role promotion failed.");

      // Update local state
      setModerationData((prev: any) => ({
        ...prev,
        users: prev.users.map((u: any) => (u.id === targetUserId ? { ...u, role: newRole } : u)),
      }));

      // If inspector is currently viewing this user, synchronize its state too
      if (selectedUserData && selectedUserData.user.id === targetUserId) {
        setSelectedUserData((prev: any) => ({
          ...prev,
          user: { ...prev.user, role: newRole }
        }));
      }

      dispatch(addToast({ type: "success", text: `User role successfully updated to ${newRole}.` }));
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
    } finally {
      setUpdatingUserRole(null);
    }
  };

  const handleTogglePermission = async (targetUserId: string, permissionName: string, currentlyHas: boolean) => {
    setUpdatingPermission(`${targetUserId}-${permissionName}`);
    const action = currentlyHas ? "revoke" : "grant";
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId, permissionName, action }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Permission change failed.");

      // Synchronize client component metrics
      setModerationData((prev: any) => ({
        ...prev,
        users: prev.users.map((u: any) =>
          u.id === targetUserId
            ? {
                ...u,
                permissions: data.permissions.map((pName: string) => ({ name: pName })),
              }
            : u
        ),
      }));

      // Synchronize inspector view if active
      if (selectedUserData && selectedUserData.user.id === targetUserId) {
        setSelectedUserData((prev: any) => ({
          ...prev,
          user: { ...prev.user, permissions: data.permissions }
        }));
      }

      dispatch(addToast({ type: "success", text: `Permission ${permissionName.replace("_", " ")} ${action === "grant" ? "granted" : "revoked"}.` }));
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
    } finally {
      setUpdatingPermission(null);
    }
  };

  const handleDeletePost = async (slug: string) => {
    if (!confirm("Are you sure you want to permanently delete this story for moderation?")) return;

    try {
      const res = await fetch(`/api/posts/${slug}`, { method: "DELETE" });
      if (res.ok) {
        setModerationData((prev: any) => ({
          ...prev,
          posts: prev.posts.filter((p: any) => p.slug !== slug),
        }));

        // If active user inspector contains this post inside their Likes, delete it
        if (selectedUserData) {
          setSelectedUserData((prev: any) => ({
            ...prev,
            likedPosts: prev.likedPosts.filter((p: any) => p.slug !== slug)
          }));
        }

        dispatch(addToast({ type: "success", text: "Story removed." }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to moderate post." }));
    }
  };

  const handleDeleteComment = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this comment for moderation?")) return;

    try {
      const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
      if (res.ok) {
        setModerationData((prev: any) => ({
          ...prev,
          comments: prev.comments.filter((c: any) => c.id !== id),
        }));

        // If user inspector is open, filter it out there too
        if (selectedUserData) {
          setSelectedUserData((prev: any) => ({
            ...prev,
            comments: prev.comments.filter((c: any) => c.id !== id)
          }));
        }

        dispatch(addToast({ type: "success", text: "Comment removed." }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to moderate comment." }));
    }
  };

  // Inspect User details modal trigger
  const handleInspectUser = async (userId: string) => {
    setSelectedUserId(userId);
    setIsRosterModalOpen(true); // Close roster if any
    setLoadingInspector(true);
    setSelectedUserData(null);
    setInspectorSubTab("follows");
    setInspectorSearch("");
    setInspectorCurrentPage(1);

    try {
      const res = await fetch(`/api/admin/users/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedUserData(data);
      } else {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to load user records.");
      }
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
      setSelectedUserId(null);
    } finally {
      setLoadingInspector(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-sm font-semibold text-muted-foreground">Loading Administrator controls...</p>
      </div>
    );
  }

  // ----------------- PAGINATION FILTERING COMPUTATIONS -----------------

  // 1. Users directory
  const filteredUsers = (moderationData?.users || []).filter((u: any) =>
    u.name.toLowerCase().includes(searchQueryUsers.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQueryUsers.toLowerCase())
  );
  const totalPagesUsers = Math.max(1, Math.ceil(filteredUsers.length / itemsPerPageUsers));
  const paginatedUsers = filteredUsers.slice(
    (currentPageUsers - 1) * itemsPerPageUsers,
    currentPageUsers * itemsPerPageUsers
  );

  // 2. Posts directory
  const filteredPosts = (moderationData?.posts || []).filter((p: any) =>
    p.title.toLowerCase().includes(searchQueryPosts.toLowerCase()) ||
    p.author.name.toLowerCase().includes(searchQueryPosts.toLowerCase())
  );
  const totalPagesPosts = Math.max(1, Math.ceil(filteredPosts.length / itemsPerPagePosts));
  const paginatedPosts = filteredPosts.slice(
    (currentPagePosts - 1) * itemsPerPagePosts,
    currentPagePosts * itemsPerPagePosts
  );

  // 3. Comments directory
  const filteredComments = (moderationData?.comments || []).filter((c: any) =>
    c.content.toLowerCase().includes(searchQueryComments.toLowerCase()) ||
    c.author.name.toLowerCase().includes(searchQueryComments.toLowerCase())
  );
  const totalPagesComments = Math.max(1, Math.ceil(filteredComments.length / itemsPerPageComments));
  const paginatedComments = filteredComments.slice(
    (currentPageComments - 1) * itemsPerPageComments,
    currentPageComments * itemsPerPageComments
  );

  // 4. Inspector lists
  let inspectorFilteredList: any[] = [];
  if (selectedUserData) {
    if (inspectorSubTab === "follows") {
      // Merge following and followers for simple search or display followers
      const list = [
        ...selectedUserData.followers.map((f: any) => ({ ...f, inspectType: "Follower" })),
        ...selectedUserData.following.map((f: any) => ({ ...f, inspectType: "Following" }))
      ];
      inspectorFilteredList = list.filter((u: any) =>
        u.name.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
        u.email.toLowerCase().includes(inspectorSearch.toLowerCase())
      );
    } else if (inspectorSubTab === "likes") {
      inspectorFilteredList = (selectedUserData.likedPosts || []).filter((p: any) =>
        p.title.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
        p.summary.toLowerCase().includes(inspectorSearch.toLowerCase())
      );
    } else if (inspectorSubTab === "comments") {
      inspectorFilteredList = (selectedUserData.comments || []).filter((c: any) =>
        c.content.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
        c.postTitle.toLowerCase().includes(inspectorSearch.toLowerCase())
      );
    }
  }
  const totalPagesInspector = Math.max(1, Math.ceil(inspectorFilteredList.length / itemsPerPageInspector));
  const paginatedInspectorList = inspectorFilteredList.slice(
    (inspectorCurrentPage - 1) * itemsPerPageInspector,
    inspectorCurrentPage * itemsPerPageInspector
  );

  return (
    <div className="space-y-8">
      
      {/* Header banner */}
      <div className="flex items-center gap-3 border-b border-border/40 pb-5">
        <div className="p-3 bg-primary/10 rounded-2xl text-primary">
          <Shield className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Administration Console</h1>
          <p className="text-xs text-muted-foreground font-medium">Verify system parameters, alter user clearances, and manage users, comments, and posts.</p>
        </div>
      </div>

      {/* Analytics grids */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-5 rounded-2xl border border-border/40 bg-card flex items-center gap-3 shadow-sm hover:shadow-md transition-all">
            <Users className="h-5 w-5 text-primary shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase">Global Users</p>
              <p className="text-xl font-black text-foreground">{metrics.metrics.totalUsers}</p>
            </div>
          </div>
          <div className="p-5 rounded-2xl border border-border/40 bg-card flex items-center gap-3 shadow-sm hover:shadow-md transition-all">
            <BookOpen className="h-5 w-5 text-emerald-500 shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase">Global Posts</p>
              <p className="text-xl font-black text-foreground">{metrics.metrics.totalPosts}</p>
            </div>
          </div>
          <div className="p-5 rounded-2xl border border-border/40 bg-card flex items-center gap-3 shadow-sm hover:shadow-md transition-all">
            <BarChart2 className="h-5 w-5 text-amber-500 shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase">Global Views</p>
              <p className="text-xl font-black text-foreground">{metrics.metrics.totalViews}</p>
            </div>
          </div>
          <div className="p-5 rounded-2xl border border-border/40 bg-card flex items-center gap-3 shadow-sm hover:shadow-md transition-all">
            <MessageSquare className="h-5 w-5 text-indigo-500 shrink-0" />
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase">Global Comments</p>
              <p className="text-xl font-black text-foreground">{metrics.metrics.totalComments}</p>
            </div>
          </div>
        </div>
      )}

      {/* Moderation board */}
      <div className="space-y-6">
        
        {/* Navigation toggles */}
        <div className="flex gap-4 border-b border-border/40 text-sm">
          <button
            onClick={() => setActiveSubTab("users")}
            className={`pb-3 font-bold border-b-2 transition-colors ${
              activeSubTab === "users" ? "border-primary text-primary" : "border-transparent text-muted-foreground"
            }`}
          >
            Users Directory
          </button>
          <button
            onClick={() => setActiveSubTab("posts")}
            className={`pb-3 font-bold border-b-2 transition-colors ${
              activeSubTab === "posts" ? "border-primary text-primary" : "border-transparent text-muted-foreground"
            }`}
          >
            Posts Library
          </button>
          <button
            onClick={() => setActiveSubTab("comments")}
            className={`pb-3 font-bold border-b-2 transition-colors ${
              activeSubTab === "comments" ? "border-primary text-primary" : "border-transparent text-muted-foreground"
            }`}
          >
            Comments Stream
          </button>
        </div>

        {/* Directory Card */}
        {moderationData && (
          <div className="p-6 rounded-2xl border border-border/40 bg-card shadow-sm overflow-hidden space-y-4">
            
            {/* -------------------- USERS TAB -------------------- */}
            {activeSubTab === "users" && (
              <div className="space-y-4">
                
                {/* Search query row */}
                <div className="relative max-w-sm">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search users by name or email..."
                    value={searchQueryUsers}
                    onChange={(e) => {
                      setSearchQueryUsers(e.target.value);
                      setCurrentPageUsers(1);
                    }}
                    className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-9 pr-4 py-2 rounded-xl border border-border/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/40 text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                        <th className="pb-3">User info (Click to inspect profile)</th>
                        <th className="pb-3">Clearance Role</th>
                        <th className="pb-3 text-right">Clearance Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {paginatedUsers.map((u: any) => (
                        <tr key={u.id} className="hover:bg-secondary/10 transition-colors">
                          <td className="py-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={u.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"}
                                alt={u.name}
                                className="w-8 h-8 rounded-lg object-cover"
                              />
                              <div>
                                <button
                                  type="button"
                                  onClick={() => handleInspectUser(u.id)}
                                  className="font-bold text-foreground hover:text-primary transition-colors text-left hover:underline"
                                  title="Inspect User Details"
                                >
                                  {u.name}
                                </button>
                                <p className="text-xs text-muted-foreground">{u.email}</p>
                              </div>
                            </div>
                            
                            {/* Permissions list */}
                            <div className="flex flex-wrap gap-1.5 mt-2 max-w-sm">
                              {["CREATE_POST", "DELETE_ANY_POST", "MODERATE_COMMENTS", "MANAGE_ROLES"].map((perm) => {
                                const userPerms = u.permissions?.map((p: any) => p.name) || [];
                                const hasPerm = userPerms.includes(perm);
                                const isPending = updatingPermission === `${u.id}-${perm}`;
                                return (
                                  <button
                                    key={perm}
                                    disabled={isPending || u.id === user?.id}
                                    onClick={() => handleTogglePermission(u.id, perm, hasPerm)}
                                    className={`text-[8px] font-extrabold px-2 py-0.5 rounded-lg border transition-all active:scale-95 ${
                                      hasPerm
                                        ? "bg-primary/10 border-primary/30 text-primary hover:bg-primary/20"
                                        : "bg-secondary/35 border-border/50 text-muted-foreground hover:bg-secondary/55 hover:text-foreground"
                                    } disabled:opacity-50`}
                                    title={`${hasPerm ? "Revoke" : "Grant"} ${perm.replace("_", " ")}`}
                                  >
                                    {perm.replace("_", " ").substring(0, 15)}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-4">
                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wide ${
                              u.role === "ADMIN" ? "bg-rose-500/10 text-rose-500" : u.role === "AUTHOR" ? "bg-emerald-500/10 text-emerald-500" : "bg-secondary text-foreground"
                            }`}>
                              {u.role}
                            </span>
                          </td>
                          <td className="py-4 text-right">
                            {u.id !== user?.id ? (
                              <div className="inline-flex gap-2">
                                {u.role !== "AUTHOR" && (
                                  <button
                                    onClick={() => handleUpdateRole(u.id, "AUTHOR")}
                                    disabled={updatingUserRole === u.id}
                                    className="px-2.5 py-1 rounded bg-secondary hover:bg-secondary/80 text-[10px] font-semibold border border-border/50 transition-all flex items-center gap-1 text-foreground"
                                  >
                                    <UserCheck className="h-3 w-3" />
                                    <span>Make Author</span>
                                  </button>
                                )}
                                {u.role !== "ADMIN" && (
                                  <button
                                    onClick={() => handleUpdateRole(u.id, "ADMIN")}
                                    disabled={updatingUserRole === u.id}
                                    className="px-2.5 py-1 rounded bg-primary text-primary-foreground hover:bg-primary/95 text-[10px] font-semibold transition-all flex items-center gap-1"
                                  >
                                    <Shield className="h-3 w-3" />
                                    <span>Promote Admin</span>
                                  </button>
                                )}
                                {u.role !== "USER" && (
                                  <button
                                    onClick={() => handleUpdateRole(u.id, "USER")}
                                    disabled={updatingUserRole === u.id}
                                    className="px-2.5 py-1 rounded bg-secondary hover:bg-secondary/80 text-[10px] font-semibold border border-border/50 transition-all flex items-center gap-1 text-foreground"
                                  >
                                    <span>Demote User</span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground italic font-medium">Logged Admin</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center justify-between border-t border-border/40 pt-4 text-xs text-muted-foreground font-semibold">
                  <span>Showing {paginatedUsers.length} of {filteredUsers.length} users</span>
                  <div className="flex gap-2">
                    <button
                      disabled={currentPageUsers === 1}
                      onClick={() => setCurrentPageUsers(prev => Math.max(1, prev - 1))}
                      className="p-1.5 rounded-lg border border-border bg-card hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-50"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <span className="flex items-center px-3 rounded-lg border border-border bg-secondary/20">
                      Page {currentPageUsers} of {totalPagesUsers}
                    </span>
                    <button
                      disabled={currentPageUsers === totalPagesUsers}
                      onClick={() => setCurrentPageUsers(prev => Math.min(totalPagesUsers, prev + 1))}
                      className="p-1.5 rounded-lg border border-border bg-card hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-50"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* -------------------- POSTS TAB -------------------- */}
            {activeSubTab === "posts" && (
              <div className="space-y-4">
                
                {/* Search */}
                <div className="relative max-w-sm">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search posts by title or author name..."
                    value={searchQueryPosts}
                    onChange={(e) => {
                      setSearchQueryPosts(e.target.value);
                      setCurrentPagePosts(1);
                    }}
                    className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-9 pr-4 py-2 rounded-xl border border-border/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/40 text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                        <th className="pb-3">Title</th>
                        <th className="pb-3">Author</th>
                        <th className="pb-3 text-right">Mod actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {paginatedPosts.map((p: any) => (
                        <tr key={p.id} className="hover:bg-secondary/10 transition-colors">
                          <td className="py-4">
                            <Link href={`/posts/${p.slug}`} className="font-bold text-foreground hover:text-primary hover:underline line-clamp-1">
                              {p.title}
                            </Link>
                            <p className="text-[10px] text-muted-foreground uppercase font-semibold">Views: {p.viewCount}</p>
                          </td>
                          <td className="py-4 text-xs text-muted-foreground">
                            {p.author.name} <br /> {p.author.email}
                          </td>
                          <td className="py-4 text-right">
                            <button
                              onClick={() => handleDeletePost(p.slug)}
                              className="p-1.5 rounded-lg border border-rose-500/10 text-rose-500 hover:bg-rose-500/10 transition-colors"
                              title="Moderate Post"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center justify-between border-t border-border/40 pt-4 text-xs text-muted-foreground font-semibold">
                  <span>Showing {paginatedPosts.length} of {filteredPosts.length} posts</span>
                  <div className="flex gap-2">
                    <button
                      disabled={currentPagePosts === 1}
                      onClick={() => setCurrentPagePosts(prev => Math.max(1, prev - 1))}
                      className="p-1.5 rounded-lg border border-border bg-card hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-50"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <span className="flex items-center px-3 rounded-lg border border-border bg-secondary/20">
                      Page {currentPagePosts} of {totalPagesPosts}
                    </span>
                    <button
                      disabled={currentPagePosts === totalPagesPosts}
                      onClick={() => setCurrentPagePosts(prev => Math.min(totalPagesPosts, prev + 1))}
                      className="p-1.5 rounded-lg border border-border bg-card hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-50"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* -------------------- COMMENTS TAB -------------------- */}
            {activeSubTab === "comments" && (
              <div className="space-y-4">
                
                {/* Search */}
                <div className="relative max-w-sm">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search comments by keyword or author name..."
                    value={searchQueryComments}
                    onChange={(e) => {
                      setSearchQueryComments(e.target.value);
                      setCurrentPageComments(1);
                    }}
                    className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-9 pr-4 py-2 rounded-xl border border-border/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border/40 text-muted-foreground text-xs font-semibold uppercase tracking-wider">
                        <th className="pb-3">Comment Text</th>
                        <th className="pb-3">Post Link</th>
                        <th className="pb-3 text-right">Mod actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/20">
                      {paginatedComments.map((c: any) => (
                        <tr key={c.id} className="hover:bg-secondary/10 transition-colors">
                          <td className="py-4">
                            <p className="font-medium text-foreground line-clamp-2 max-w-sm">{c.content}</p>
                            <p className="text-[10px] text-muted-foreground font-semibold">By {c.author.name}</p>
                          </td>
                          <td className="py-4 text-xs text-muted-foreground font-semibold truncate max-w-[150px]">
                            {c.post ? (
                              <Link href={`/posts/${c.post.slug}`} className="hover:text-primary hover:underline transition-colors">
                                {c.post.title}
                              </Link>
                            ) : (
                              "Deleted Story"
                            )}
                          </td>
                          <td className="py-4 text-right">
                            <button
                              onClick={() => handleDeleteComment(c.id)}
                              className="p-1.5 rounded-lg border border-rose-500/10 text-rose-500 hover:bg-rose-500/10 transition-colors"
                              title="Moderate Comment"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center justify-between border-t border-border/40 pt-4 text-xs text-muted-foreground font-semibold">
                  <span>Showing {paginatedComments.length} of {filteredComments.length} comments</span>
                  <div className="flex gap-2">
                    <button
                      disabled={currentPageComments === 1}
                      onClick={() => setCurrentPageComments(prev => Math.max(1, prev - 1))}
                      className="p-1.5 rounded-lg border border-border bg-card hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-50"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <span className="flex items-center px-3 rounded-lg border border-border bg-secondary/20">
                      Page {currentPageComments} of {totalPagesComments}
                    </span>
                    <button
                      disabled={currentPageComments === totalPagesComments}
                      onClick={() => setCurrentPageComments(prev => Math.min(totalPagesComments, prev + 1))}
                      className="p-1.5 rounded-lg border border-border bg-card hover:bg-secondary/40 text-foreground transition-colors disabled:opacity-50"
                    >
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

      </div>

      {/* -------------------- DYNAMIC USER INSPECTOR MODAL -------------------- */}
      {selectedUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-2xl rounded-2xl border border-border p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col justify-between animate-in fade-in zoom-in duration-200 font-sans">
            
            {/* Modal Header */}
            <div className="flex justify-between items-start pb-3 border-b border-border/40">
              <div>
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  <span>Administrative Profile Inspector</span>
                </h3>
                <p className="text-[10px] text-muted-foreground font-semibold">Perform security review, verify connection lines, inspect likes and comment details.</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                className="p-1.5 rounded-xl hover:bg-secondary text-muted-foreground hover:text-foreground active:scale-95 transition-all"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Loading Roster details */}
            {loadingInspector ? (
              <div className="flex flex-col items-center justify-center py-20 gap-2">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <span className="text-xs font-semibold text-muted-foreground">Pulling user transaction metrics...</span>
              </div>
            ) : !selectedUserData ? (
              <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground space-y-2">
                <ShieldAlert className="h-10 w-10 text-rose-500" />
                <p className="text-sm font-bold text-foreground">Failed to compile metrics</p>
                <p className="text-xs">Database failed to establish handshake or profile is corrupt.</p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-6 pr-1">
                
                {/* 1. Core Profile Card */}
                <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-xl border border-border bg-secondary/15">
                  <img
                    src={selectedUserData.user.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"}
                    alt={selectedUserData.user.name}
                    className="w-16 h-16 rounded-xl object-cover border border-border shrink-0 self-start"
                  />
                  <div className="space-y-1.5 text-left flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-foreground text-sm">{selectedUserData.user.name}</h4>
                      <span className="inline-flex px-2 py-0.2 rounded text-[8px] font-extrabold uppercase bg-primary/10 text-primary tracking-wide">
                        {selectedUserData.user.role}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground font-semibold">{selectedUserData.user.email} (UID: {selectedUserData.user.id})</p>
                    {selectedUserData.user.profile?.bio && (
                      <p className="text-xs text-foreground/90 italic leading-normal font-medium bg-card p-2 rounded-lg border border-border/30 mt-1">
                        "{selectedUserData.user.profile.bio}"
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-semibold pt-1">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>Registered on {new Date(selectedUserData.user.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Sub-tab Selection */}
                <div className="flex border-b border-border/40 gap-4 text-xs font-semibold text-muted-foreground">
                  <button
                    onClick={() => {
                      setInspectorSubTab("follows");
                      setInspectorCurrentPage(1);
                      setInspectorSearch("");
                    }}
                    className={`pb-2 border-b-2 ${inspectorSubTab === "follows" ? "border-primary text-primary" : "border-transparent"}`}
                  >
                    Follow Maps ({selectedUserData.followers.length + selectedUserData.following.length})
                  </button>
                  <button
                    onClick={() => {
                      setInspectorSubTab("likes");
                      setInspectorCurrentPage(1);
                      setInspectorSearch("");
                    }}
                    className={`pb-2 border-b-2 ${inspectorSubTab === "likes" ? "border-primary text-primary" : "border-transparent"}`}
                  >
                    Liked Posts ({selectedUserData.likedPosts.length})
                  </button>
                  <button
                    onClick={() => {
                      setInspectorSubTab("comments");
                      setInspectorCurrentPage(1);
                      setInspectorSearch("");
                    }}
                    className={`pb-2 border-b-2 ${inspectorSubTab === "comments" ? "border-primary text-primary" : "border-transparent"}`}
                  >
                    Written Comments ({selectedUserData.comments.length})
                  </button>
                </div>

                {/* 3. Search block */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder={`Search within ${inspectorSubTab}...`}
                    value={inspectorSearch}
                    onChange={(e) => {
                      setInspectorSearch(e.target.value);
                      setInspectorCurrentPage(1);
                    }}
                    className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-9 pr-4 py-2 rounded-xl border border-border/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>

                {/* 4. Paginated stream list display */}
                <div className="space-y-3 min-h-[220px]">
                  {paginatedInspectorList.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground space-y-1.5">
                      <ShieldAlert className="h-6 w-6 text-muted-foreground/60" />
                      <p className="text-xs font-bold text-foreground">Empty Records</p>
                      <p className="text-[10px]">No dynamic indices found matching queries.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {inspectorSubTab === "follows" &&
                        paginatedInspectorList.map((rosterUser: any) => (
                          <div key={rosterUser.id} className="flex items-center justify-between p-2 rounded-lg border border-border/30 bg-card hover:bg-secondary/15 transition-all text-xs font-medium">
                            <div className="flex items-center gap-2">
                              <img
                                src={rosterUser.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80"}
                                alt={rosterUser.name}
                                className="w-8 h-8 rounded-lg object-cover"
                              />
                              <div className="text-left">
                                <p className="font-bold text-foreground">
                                  {rosterUser.name}{" "}
                                  <span className="text-[8px] px-1 py-0.2 rounded font-extrabold uppercase bg-secondary text-foreground">
                                    {rosterUser.inspectType}
                                  </span>
                                </p>
                                <p className="text-[9px] text-muted-foreground">{rosterUser.email}</p>
                              </div>
                            </div>
                            <Link
                              href={`/profile/${rosterUser.id}`}
                              onClick={() => setSelectedUserId(null)}
                              className="p-1 rounded bg-secondary hover:bg-secondary/80 text-foreground transition-all"
                              title="Go to User Profile"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        ))}

                      {inspectorSubTab === "likes" &&
                        paginatedInspectorList.map((likedPost: any) => (
                          <div key={likedPost.id} className="flex items-center justify-between p-2 rounded-lg border border-border/30 bg-card hover:bg-secondary/15 transition-all text-xs">
                            <div className="text-left space-y-0.5">
                              <p className="font-bold text-foreground line-clamp-1">{likedPost.title}</p>
                              <p className="text-[9px] text-muted-foreground font-semibold">Written by {likedPost.author.name} • Read: {likedPost.readingTime}m</p>
                            </div>
                            <div className="inline-flex gap-2">
                              <button
                                onClick={() => handleDeletePost(likedPost.slug)}
                                className="p-1 rounded text-rose-500 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20"
                                title="Moderate/Delete Post"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                              <Link
                                href={`/posts/${likedPost.slug}`}
                                className="p-1 rounded bg-secondary hover:bg-secondary/80 text-foreground"
                                title="Read Post"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            </div>
                          </div>
                        ))}

                      {inspectorSubTab === "comments" &&
                        paginatedInspectorList.map((comment: any) => (
                          <div key={comment.id} className="flex items-center justify-between p-2.5 rounded-lg border border-border/30 bg-card hover:bg-secondary/15 transition-all text-xs">
                            <div className="text-left space-y-1 max-w-[80%]">
                              <p className="font-semibold text-foreground line-clamp-2 italic">"{comment.content}"</p>
                              <p className="text-[9px] text-muted-foreground font-semibold">
                                On story:{" "}
                                <span className="text-primary font-bold">{comment.postTitle}</span>
                              </p>
                            </div>
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              className="p-1 rounded text-rose-500 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 active:scale-90"
                              title="Delete/Moderate Comment"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Inspector Pagination Footer */}
                <div className="flex items-center justify-between border-t border-border/30 pt-3 text-[10px] text-muted-foreground font-semibold">
                  <span>Showing {paginatedInspectorList.length} of {inspectorFilteredList.length} records</span>
                  <div className="flex gap-1.5">
                    <button
                      disabled={inspectorCurrentPage === 1}
                      onClick={() => setInspectorCurrentPage(prev => Math.max(1, prev - 1))}
                      className="p-1 rounded border border-border bg-card hover:bg-secondary/40 text-foreground disabled:opacity-50"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <span className="flex items-center px-2 rounded border border-border bg-secondary/10">
                      Page {inspectorCurrentPage} of {totalPagesInspector}
                    </span>
                    <button
                      disabled={inspectorCurrentPage === totalPagesInspector}
                      onClick={() => setInspectorCurrentPage(prev => Math.min(totalPagesInspector, prev + 1))}
                      className="p-1 rounded border border-border bg-card hover:bg-secondary/40 text-foreground disabled:opacity-50"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>

              </div>
            )}

            {/* Modal Footer */}
            <div className="flex justify-between items-center pt-3 border-t border-border/40">
              <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">ADMIN CLEARANCE ACTIVE</span>
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                className="px-4 py-2 bg-secondary text-foreground text-xs font-bold rounded-xl hover:bg-secondary/80 active:scale-95 transition-all"
              >
                Close Inspector
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
