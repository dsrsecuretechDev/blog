"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import {
  ArrowLeft,
  Loader2,
  Twitter,
  Github,
  Globe,
  Calendar,
  Heart,
  MessageSquare,
  Clock,
  ShieldAlert,
  X,
  Search,
  UserMinus,
  UserPlus
} from "lucide-react";
import Link from "next/link";

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user: currentUser, isAuthenticated } = useAppSelector((state) => state.auth);

  const profileUserId = params.id as string;

  const [profileUser, setProfileUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);

  // Roster details state
  const [isRosterModalOpen, setIsRosterModalOpen] = useState(false);
  const [rosterType, setRosterType] = useState<"followers" | "following">("followers");
  const [rosterUsers, setRosterUsers] = useState<any[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [rosterSearch, setRosterSearch] = useState("");
  
  // Follow maps to track states inside the roster list
  const [followingMap, setFollowingMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function fetchProfile() {
      try {
        setLoading(true);
        const res = await fetch(`/api/profile/${profileUserId}`);
        if (!res.ok) throw new Error("Profile not found.");
        const data = await res.json();
        
        setProfileUser(data.user);
        setFollowersCount(data.user.followersCount);

        // Fetch follow list to see if currently logged in user is following this profile user
        if (isAuthenticated && currentUser) {
          const followRes = await fetch(`/api/profile/${profileUserId}/follow`);
          if (followRes.ok) {
            const followData = await followRes.json();
            const selfFollowersIds = followData.followers.map((u: any) => u.id);
            setIsFollowing(selfFollowersIds.includes(currentUser.id));
          }
        }
      } catch (err: any) {
        dispatch(addToast({ type: "error", text: err.message }));
        router.push("/");
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, [profileUserId, router, dispatch, isAuthenticated, currentUser]);

  const handleFollowToggle = async () => {
    if (!isAuthenticated) {
      dispatch(addToast({ type: "warning", text: "Please sign in to follow users." }));
      router.push(`/login?callbackUrl=/profile/${profileUserId}`);
      return;
    }

    try {
      const res = await fetch(`/api/profile/${profileUserId}/follow`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.following);
        setFollowersCount((prev) => (data.following ? prev + 1 : prev - 1));
        dispatch(addToast({ type: "success", text: data.message }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to follow user." }));
    }
  };

  const handleOpenRoster = async (type: "followers" | "following") => {
    setRosterType(type);
    setIsRosterModalOpen(true);
    setLoadingRoster(true);
    setRosterSearch("");
    try {
      const res = await fetch(`/api/profile/${profileUserId}/follow`);
      if (res.ok) {
        const data = await res.json();
        setRosterUsers(type === "followers" ? data.followers : data.following);
        
        // Load initial mapping of who the current user follows
        if (isAuthenticated && currentUser) {
          const selfRes = await fetch(`/api/profile/${currentUser.id}/follow`);
          if (selfRes.ok) {
            const selfData = await selfRes.json();
            const selfFollowingIds = selfData.following.map((u: any) => u.id);
            const initialMap: Record<string, boolean> = {};
            selfFollowingIds.forEach((id: string) => {
              initialMap[id] = true;
            });
            setFollowingMap(initialMap);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load roster list:", err);
    } finally {
      setLoadingRoster(false);
    }
  };

  const handleRosterFollowToggle = async (targetId: string) => {
    if (!isAuthenticated) {
      dispatch(addToast({ type: "warning", text: "Please sign in to follow users." }));
      return;
    }
    try {
      const res = await fetch(`/api/profile/${targetId}/follow`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setFollowingMap((prev) => ({
          ...prev,
          [targetId]: data.following,
        }));
        dispatch(addToast({ type: "success", text: data.message }));
        
        // Sync main page user follow state if they matched
        if (targetId === profileUserId) {
          setIsFollowing(data.following);
          setFollowersCount((prev) => (data.following ? prev + 1 : prev - 1));
        }
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to update follow relationship." }));
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-sm font-semibold text-muted-foreground">Loading profile details...</p>
      </div>
    );
  }

  if (!profileUser) return null;


  return (
    <div className="space-y-8">
      
      {/* Back Button */}
      <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold transition-colors">
        <ArrowLeft className="h-4 w-4" />
        <span>Back</span>
      </button>

      {/* Profile Header Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Side: Bio Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="p-6 rounded-2xl border border-border/40 bg-card flex flex-col items-center text-center space-y-4 shadow-sm">
            <img
              src={profileUser.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80"}
              alt={profileUser.name}
              className="w-24 h-24 rounded-2xl object-cover border border-border"
            />
            
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-foreground">{profileUser.name}</h2>
              <span className="inline-flex px-2.5 py-0.5 rounded-lg bg-primary/10 text-primary text-[10px] font-extrabold uppercase tracking-wider">
                {profileUser.role}
              </span>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {profileUser.profile?.bio || "This user hasn't written a bio yet."}
            </p>

            {/* Follow stats */}
            <div className="flex justify-around w-full border-t border-b border-border/40 py-3 text-xs">
              <button
                type="button"
                onClick={() => handleOpenRoster("followers")}
                className="flex-1 hover:bg-secondary/40 py-1 rounded-xl transition-all group"
                title="Click to view followers list"
              >
                <p className="font-extrabold text-foreground group-hover:text-primary transition-colors">{followersCount}</p>
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Followers</p>
              </button>
              <div className="border-l border-border/40"></div>
              <button
                type="button"
                onClick={() => handleOpenRoster("following")}
                className="flex-1 hover:bg-secondary/40 py-1 rounded-xl transition-all group"
                title="Click to view following list"
              >
                <p className="font-extrabold text-foreground group-hover:text-primary transition-colors">{profileUser.followingCount || 0}</p>
                <p className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">Following</p>
              </button>
            </div>

            {/* Social details */}
            <div className="flex items-center gap-3 text-muted-foreground pt-1">
              {profileUser.profile?.twitter && (
                <a href={`https://twitter.com/${profileUser.profile.twitter}`} target="_blank" className="hover:text-primary transition-colors">
                  <Twitter className="h-4 w-4" />
                </a>
              )}
              {profileUser.profile?.github && (
                <a href={`https://github.com/${profileUser.profile.github}`} target="_blank" className="hover:text-primary transition-colors">
                  <Github className="h-4 w-4" />
                </a>
              )}
              {profileUser.profile?.website && (
                <a href={profileUser.profile.website} target="_blank" className="hover:text-primary transition-colors">
                  <Globe className="h-4 w-4" />
                </a>
              )}
            </div>

            {/* Actions: Follow / Settings */}
            {currentUser?.id === profileUser.id ? (
              <Link
                href="/settings"
                className="w-full text-center py-2.5 rounded-xl border border-border bg-secondary/35 hover:bg-secondary text-foreground text-xs font-bold transition-all"
              >
                Edit Profile
              </Link>
            ) : (
              <button
                onClick={handleFollowToggle}
                className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all border active:scale-95 ${
                  isFollowing
                    ? "bg-secondary text-foreground border-border hover:bg-secondary/80"
                    : "bg-primary text-primary-foreground border-primary hover:bg-primary/95 shadow-sm"
                }`}
              >
                {isFollowing ? "Following" : "Follow"}
              </button>
            )}

          </div>
        </div>

        {/* Right Side: Timeline Feeds */}
        <div className="lg:col-span-3 space-y-6">
          <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <span className="w-1.5 h-6 rounded-full bg-primary" />
            <span>Published Stories ({profileUser.posts?.length || 0})</span>
          </h3>

          {profileUser.posts && profileUser.posts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {profileUser.posts.map((post: any) => (
                <article key={post.id} className="group bg-card rounded-2xl overflow-hidden border border-border/40 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
                  <div>
                    {post.coverImage && (
                      <div className="aspect-video relative overflow-hidden bg-muted">
                        <img src={post.coverImage} alt={post.title} className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" />
                      </div>
                    )}
                    
                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {post.categories.map((c: any) => (
                          <span key={c.id} className="text-[9px] font-extrabold uppercase tracking-wide text-primary bg-primary/10 px-2 py-0.5 rounded">
                            {c.name}
                          </span>
                        ))}
                      </div>

                      <Link href={`/posts/${post.slug}`}>
                        <h4 className="text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                          {post.title}
                        </h4>
                      </Link>

                      <p className="text-xs text-muted-foreground line-clamp-2">{post.summary}</p>
                    </div>
                  </div>

                  <div className="p-5 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(post.createdAt).toLocaleDateString()}</span>
                    
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-0.5"><Heart className="h-3 w-3 text-rose-500" /> {post._count.likes}</span>
                      <span className="flex items-center gap-0.5"><MessageSquare className="h-3 w-3 text-primary" /> {post._count.comments}</span>
                      <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" /> {post.readingTime}m</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="p-12 rounded-2xl border border-dashed border-border/60 text-center space-y-3 bg-secondary/5">
              <ShieldAlert className="h-8 w-8 text-muted-foreground mx-auto" />
              <h4 className="text-sm font-bold text-foreground">No stories yet</h4>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">This user hasn't published any articles or tutorials yet.</p>
            </div>
          )}
        </div>

      </div>

      {/* -------------------- FOLLOW ROSTER MODAL -------------------- */}
      {isRosterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-lg rounded-2xl border border-border p-6 shadow-xl space-y-4 max-h-[85vh] flex flex-col justify-between animate-in fade-in zoom-in duration-200 font-sans">
            
            <div className="flex justify-between items-center pb-2 border-b border-border/40">
              <div>
                <h4 className="text-base font-bold text-foreground capitalize">
                  {rosterType} list ({rosterUsers.length})
                </h4>
                <p className="text-[10px] text-muted-foreground font-medium">Explore connection list for {profileUser.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setIsRosterModalOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search user by name or email..."
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-9 pr-4 py-2 rounded-xl border border-border/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex-1 overflow-y-auto pr-1 space-y-3 min-h-[300px] max-h-[450px]">
              {loadingRoster ? (
                <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <span className="text-xs font-semibold">Fetching lists...</span>
                </div>
              ) : rosterUsers.filter(u => 
                u.name.toLowerCase().includes(rosterSearch.toLowerCase()) || 
                u.email.toLowerCase().includes(rosterSearch.toLowerCase())
              ).length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground space-y-2">
                  <ShieldAlert className="h-8 w-8 text-muted-foreground/50" />
                  <p className="text-xs font-bold text-foreground">No users found</p>
                  <p className="text-[10px]">No matches exist under this roster filter.</p>
                </div>
              ) : (
                rosterUsers
                  .filter(u => 
                    u.name.toLowerCase().includes(rosterSearch.toLowerCase()) || 
                    u.email.toLowerCase().includes(rosterSearch.toLowerCase())
                  )
                  .map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const currentlyFollowing = followingMap[u.id] || false;
                    return (
                      <div key={u.id} className="flex items-center justify-between p-3 rounded-xl border border-border/30 bg-secondary/10 hover:bg-secondary/20 transition-all">
                        <Link
                          href={`/profile/${u.id}`}
                          onClick={() => setIsRosterModalOpen(false)}
                          className="flex items-center gap-3 flex-1 mr-4"
                        >
                          <img
                            src={u.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80"}
                            alt={u.name}
                            className="w-10 h-10 rounded-lg object-cover border border-border/40 shrink-0"
                          />
                          <div className="text-left">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-foreground hover:underline">{u.name}</span>
                              <span className="text-[8px] font-extrabold uppercase bg-primary/15 text-primary px-1.5 py-0.2 rounded">
                                {u.role}
                              </span>
                            </div>
                            <span className="text-[9px] text-muted-foreground block line-clamp-1">{u.email}</span>
                            {u.bio && <span className="text-[10px] text-muted-foreground line-clamp-1 leading-normal font-medium mt-0.5">{u.bio}</span>}
                          </div>
                        </Link>

                        {!isSelf && isAuthenticated && (
                          <button
                            onClick={() => handleRosterFollowToggle(u.id)}
                            className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold border transition-all active:scale-95 flex items-center gap-1 shrink-0 ${
                              currentlyFollowing
                                ? "bg-secondary text-foreground hover:bg-secondary/80 border-border"
                                : "bg-primary text-primary-foreground hover:bg-primary/95 border-primary shadow-sm"
                            }`}
                          >
                            {currentlyFollowing ? (
                              <>
                                <UserMinus className="h-3 w-3" />
                                <span>Unfollow</span>
                              </>
                            ) : (
                              <>
                                <UserPlus className="h-3 w-3" />
                                <span>Follow</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    );
                  })
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-border/40">
              <button
                type="button"
                onClick={() => setIsRosterModalOpen(false)}
                className="px-4 py-2 bg-secondary text-foreground text-xs font-bold rounded-xl active:scale-95 transition-all hover:bg-secondary/80"
              >
                Close List
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
