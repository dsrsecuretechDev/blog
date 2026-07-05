"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import { Heart, Bookmark, Share2, Calendar, Clock, Edit2, Trash2, ArrowLeft, Loader2, MessageSquare, Send, CornerDownRight } from "lucide-react";
import Link from "next/link";

interface Comment {
  id: string;
  postId: string;
  authorId: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    profile?: {
      avatarUrl?: string;
    };
  };
  replies?: Comment[];
}

export default function PostDetailPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  const slug = params.slug as string;

  const [post, setPost] = useState<any>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);

  // Interaction states
  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);

  // Posting comment states
  const [newCommentText, setNewCommentText] = useState("");
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [commenting, setCommenting] = useState(false);

  // Edit comment states
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");

  // Load Post details and Comments
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        // Fetch post
        const postRes = await fetch(`/api/posts/${slug}`);
        if (!postRes.ok) throw new Error("Article not found.");
        const postData = await postRes.json();
        
        setPost(postData.post);
        setIsLiked(postData.isLiked);
        setLikesCount(postData.post._count.likes);
        setIsBookmarked(postData.isBookmarked);
        setIsFollowing(postData.isFollowingAuthor);

        // Fetch comments
        const commentsRes = await fetch(`/api/posts/${slug}/comments`);
        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData.comments);
        }
      } catch (err: any) {
        dispatch(addToast({ type: "error", text: err.message }));
        router.push("/");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [slug, router, dispatch]);

  // Dynamic Syntax block wrapping & copy handlers
  useEffect(() => {
    if (loading || !post || !post.content) return;

    const timer = setTimeout(() => {
      const container = document.querySelector(".prose-editor");
      if (!container) return;

      const preElements = container.querySelectorAll("pre");
      preElements.forEach((pre) => {
        if (pre.parentElement?.classList.contains("code-block-wrapper")) return;

        const codeElement = pre.querySelector("code");
        const codeText = codeElement ? codeElement.innerText : pre.innerText;

        let lang = "Code";
        if (codeElement) {
          const classes = Array.from(codeElement.classList);
          const langClass = classes.find((c) => c.startsWith("language-"));
          if (langClass) {
            lang = langClass.replace("language-", "");
          }
        }

        const wrapper = document.createElement("div");
        wrapper.className = "code-block-wrapper my-6 rounded-xl overflow-hidden border border-border bg-card shadow-sm font-sans";

        const header = document.createElement("div");
        header.className = "flex items-center justify-between px-4 py-2 bg-secondary/40 border-b border-border text-xs text-muted-foreground font-semibold uppercase tracking-wider";

        const badge = document.createElement("span");
        badge.className = "font-mono font-bold text-primary";
        badge.innerText = lang;
        header.appendChild(badge);

        const copyBtn = document.createElement("button");
        copyBtn.className = "px-2 py-1 rounded bg-secondary/70 hover:bg-secondary hover:text-foreground transition-all active:scale-95 text-[10px] font-bold";
        copyBtn.innerText = "Copy";
        copyBtn.onclick = () => {
          navigator.clipboard.writeText(codeText.trim());
          copyBtn.innerText = "Copied!";
          setTimeout(() => {
            copyBtn.innerText = "Copy";
          }, 2000);
        };
        header.appendChild(copyBtn);

        pre.parentNode?.insertBefore(wrapper, pre);
        wrapper.appendChild(header);
        wrapper.appendChild(pre);

        pre.className = "p-4 m-0 font-mono text-sm overflow-x-auto bg-transparent border-0 rounded-none leading-relaxed text-foreground";
      });
    }, 100);

    return () => clearTimeout(timer);
  }, [post, loading]);


  const handleLikeToggle = async () => {
    if (!isAuthenticated) {
      dispatch(addToast({ type: "warning", text: "Please sign in to like articles!" }));
      router.push(`/login?callbackUrl=/posts/${slug}`);
      return;
    }

    try {
      const res = await fetch(`/api/posts/${slug}/like`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setIsLiked(data.liked);
        setLikesCount((prev) => (data.liked ? prev + 1 : prev - 1));
        dispatch(addToast({ type: "success", text: data.message }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to toggle like." }));
    }
  };

  const handleBookmarkToggle = async () => {
    if (!isAuthenticated) {
      dispatch(addToast({ type: "warning", text: "Please sign in to bookmark articles!" }));
      router.push(`/login?callbackUrl=/posts/${slug}`);
      return;
    }

    try {
      const res = await fetch(`/api/posts/${slug}/bookmark`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setIsBookmarked(data.bookmarked);
        dispatch(addToast({ type: "success", text: data.message }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to toggle bookmark." }));
    }
  };

  const handleFollowToggle = async () => {
    if (!isAuthenticated) {
      dispatch(addToast({ type: "warning", text: "Please sign in to follow authors!" }));
      router.push(`/login?callbackUrl=/posts/${slug}`);
      return;
    }

    try {
      const res = await fetch(`/api/profile/${post.authorId}/follow`, { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.following);
        dispatch(addToast({ type: "success", text: data.message }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to toggle follow status." }));
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    dispatch(addToast({ type: "success", text: "Link copied to clipboard! Share it with your friends." }));
  };

  const handlePostComment = async (parentId: string | null = null) => {
    if (!isAuthenticated) {
      dispatch(addToast({ type: "warning", text: "Please sign in to write comments!" }));
      router.push(`/login?callbackUrl=/posts/${slug}`);
      return;
    }

    const content = parentId ? replyText : newCommentText;
    if (!content.trim()) return;

    setCommenting(true);
    try {
      const res = await fetch(`/api/posts/${slug}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, parentId }),
      });

      if (res.ok) {
        const data = await res.json();
        
        // Refresh comments list
        const commentsRes = await fetch(`/api/posts/${slug}/comments`);
        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData.comments);
        }

        if (parentId) {
          setReplyText("");
          setReplyTargetId(null);
        } else {
          setNewCommentText("");
        }

        dispatch(addToast({ type: "success", text: "Comment posted!" }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to post comment." }));
    } finally {
      setCommenting(false);
    }
  };

  const handleDeleteComment = async (id: string) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;

    try {
      const res = await fetch(`/api/comments/${id}`, { method: "DELETE" });
      if (res.ok) {
        // Refresh comments list
        const commentsRes = await fetch(`/api/posts/${slug}/comments`);
        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData.comments);
        }
        dispatch(addToast({ type: "success", text: "Comment deleted." }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to delete comment." }));
    }
  };

  const handleEditComment = async (id: string) => {
    if (!editText.trim()) return;

    try {
      const res = await fetch(`/api/comments/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: editText }),
      });

      if (res.ok) {
        // Refresh comments
        const commentsRes = await fetch(`/api/posts/${slug}/comments`);
        if (commentsRes.ok) {
          const commentsData = await commentsRes.json();
          setComments(commentsData.comments);
        }
        setEditingCommentId(null);
        setEditText("");
        dispatch(addToast({ type: "success", text: "Comment updated." }));
      }
    } catch (err) {
      dispatch(addToast({ type: "error", text: "Failed to edit comment." }));
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-sm font-semibold text-muted-foreground">Loading story details...</p>
      </div>
    );
  }

  return (
    <div className="relative space-y-8">
      
      {/* Back Button */}
      <button onClick={() => router.back()} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold transition-colors">
        <ArrowLeft className="h-4 w-4" />
        <span>Back</span>
      </button>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-10">
        
        {/* Left Side: Dynamic Interaction Strip */}
        <div className="hidden lg:block lg:col-span-1">
          <div className="sticky top-24 p-5 rounded-2xl border border-border/40 bg-card space-y-6 text-center">
            
            {/* Liker */}
            <div className="space-y-1">
              <button
                onClick={handleLikeToggle}
                className={`p-4 rounded-full border transition-all active:scale-90 ${
                  isLiked
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-500"
                    : "bg-secondary/40 border-border hover:bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                <Heart className={`h-6 w-6 ${isLiked ? "fill-rose-500" : ""}`} />
              </button>
              <p className="text-xs font-bold text-muted-foreground">{likesCount} Likes</p>
            </div>

            {/* Bookmarker */}
            <div className="space-y-1">
              <button
                onClick={handleBookmarkToggle}
                className={`p-4 rounded-full border transition-all active:scale-90 ${
                  isBookmarked
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-500"
                    : "bg-secondary/40 border-border hover:bg-secondary text-muted-foreground hover:text-foreground"
                }`}
              >
                <Bookmark className={`h-6 w-6 ${isBookmarked ? "fill-amber-500" : ""}`} />
              </button>
              <p className="text-xs font-bold text-muted-foreground">Bookmark</p>
            </div>

            {/* Share link */}
            <div className="space-y-1">
              <button
                onClick={handleShare}
                className="p-4 rounded-full border bg-secondary/40 border-border hover:bg-secondary text-muted-foreground hover:text-foreground transition-all active:scale-90"
              >
                <Share2 className="h-6 w-6" />
              </button>
              <p className="text-xs font-bold text-muted-foreground">Copy Link</p>
            </div>

          </div>
        </div>

        {/* Center/Right Content Panel */}
        <div className="lg:col-span-3 space-y-10">
          
          {/* Post Header */}
          <div className="space-y-6">
            
            <div className="flex flex-wrap gap-2">
              {post.categories.map((c: any) => (
                <span key={c.id} className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-lg">
                  {c.name}
                </span>
              ))}
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground tracking-tight leading-tight">
              {post.title}
            </h1>

            <p className="text-lg text-muted-foreground font-medium leading-relaxed italic border-l-4 border-primary pl-4">
              {post.summary}
            </p>

            {/* Author box */}
            <div className="flex items-center justify-between p-4 rounded-2xl border border-border/40 bg-card/50">
              <div className="flex items-center gap-3">
                <Link href={`/profile/${post.authorId}`}>
                  <img
                    src={post.author.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"}
                    alt={post.author.name}
                    className="w-11 h-11 rounded-xl object-cover hover:opacity-90 transition-opacity"
                  />
                </Link>
                <div>
                  <Link href={`/profile/${post.authorId}`} className="font-bold text-foreground text-sm hover:underline">
                    {post.author.name}
                  </Link>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium mt-0.5">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(post.createdAt).toLocaleDateString()}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {post.readingTime}m read</span>
                  </div>
                </div>
              </div>

              {/* Follow toggler */}
              {user?.id !== post.authorId && (
                <button
                  onClick={handleFollowToggle}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all border active:scale-95 ${
                    isFollowing
                      ? "bg-secondary text-foreground border-border hover:bg-secondary/80"
                      : "bg-primary text-primary-foreground border-primary hover:bg-primary/95 shadow-sm"
                  }`}
                >
                  {isFollowing ? "Following" : "Follow"}
                </button>
              )}
            </div>

            {/* Cover Image */}
            {post.coverImage && (
              <div className="aspect-video w-full rounded-2xl overflow-hidden bg-muted border border-border/40">
                <img src={post.coverImage} alt={post.title} className="object-cover w-full h-full" />
              </div>
            )}

          </div>

          {/* Article Main Text Body */}
          <article className="prose-editor" dangerouslySetInnerHTML={{ __html: post.content }} />

          {/* Tag Timeline */}
          <div className="flex flex-wrap gap-2 pt-4">
            {post.tags.map((t: any) => (
              <span key={t.id} className="text-xs font-semibold text-muted-foreground bg-secondary/50 px-2.5 py-1 rounded-lg border border-border/30">
                #{t.name}
              </span>
            ))}
          </div>

          {/* Comments Panel */}
          <div className="border-t border-border/40 pt-10 space-y-6">
            <h3 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              <span>Comments ({comments.length + comments.reduce((acc, c) => acc + (c.replies?.length || 0), 0)})</span>
            </h3>

            {/* Comment Write Field */}
            {isAuthenticated ? (
              <div className="flex gap-3">
                <img
                  src={user?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"}
                  alt={user?.name}
                  className="w-8 h-8 rounded-lg object-cover"
                />
                <div className="flex-1 space-y-2">
                  <textarea
                    rows={3}
                    placeholder="Join the discussion... write your thoughts..."
                    value={newCommentText}
                    onChange={(e) => setNewCommentText(e.target.value)}
                    className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground p-3.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={() => handlePostComment(null)}
                      disabled={commenting || !newCommentText.trim()}
                      className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary text-primary-foreground flex items-center gap-1.5 active:scale-95 transition-all hover:bg-primary/95 disabled:opacity-50"
                    >
                      {commenting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                      <span>Post Comment</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl border border-dashed border-border/60 text-center space-y-3 bg-secondary/5">
                <p className="text-xs text-muted-foreground font-medium">Please sign in to read replies and leave comments.</p>
                <Link href={`/login?callbackUrl=/posts/${slug}`} className="inline-flex px-4 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-xl active:scale-95 transition-all">
                  Sign In to Comment
                </Link>
              </div>
            )}

            {/* Comments Hierarchical Feed */}
            <div className="space-y-6 pt-4">
              {comments.map((comment) => (
                <div key={comment.id} className="space-y-4">
                  
                  {/* Single Comment Item */}
                  <div className="flex gap-3 bg-card p-4 rounded-2xl border border-border/40">
                    <img
                      src={comment.author.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80"}
                      alt={comment.author.name}
                      className="w-8 h-8 rounded-lg object-cover"
                    />
                    <div className="flex-1 space-y-1.5">
                      
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="font-bold text-sm text-foreground">{comment.author.name}</span>
                          <span className="text-[10px] text-muted-foreground font-medium ml-2">{new Date(comment.createdAt).toLocaleDateString()}</span>
                        </div>
                        
                        {/* Manage own comment */}
                        {user?.id === comment.authorId && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setEditingCommentId(comment.id);
                                setEditText(comment.content);
                              }}
                              className="p-1 text-muted-foreground hover:text-primary transition-colors rounded hover:bg-secondary/40"
                              title="Edit comment"
                            >
                              <Edit2 className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              className="p-1 text-muted-foreground hover:text-rose-500 transition-colors rounded hover:bg-secondary/40"
                              title="Delete comment"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>

                      {editingCommentId === comment.id ? (
                        <div className="space-y-2 pt-1.5">
                          <textarea
                            rows={2}
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            className="w-full bg-secondary/35 text-foreground p-2 rounded-xl border border-border/50 text-sm focus:outline-none"
                          />
                          <div className="flex gap-2 justify-end">
                            <button onClick={() => setEditingCommentId(null)} className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-secondary">
                              Cancel
                            </button>
                            <button onClick={() => handleEditComment(comment.id)} className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold">
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-foreground/90 whitespace-pre-line leading-relaxed">{comment.content}</p>
                      )}

                      <div className="pt-2">
                        {replyTargetId !== comment.id ? (
                          <button
                            onClick={() => {
                              setReplyTargetId(comment.id);
                              setReplyText("");
                            }}
                            className="text-xs text-primary hover:underline font-semibold"
                          >
                            Reply
                          </button>
                        ) : (
                          <div className="space-y-2 mt-2">
                            <textarea
                              rows={2}
                              placeholder="Write a reply..."
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground p-2 rounded-xl border border-border/50 text-sm focus:outline-none"
                            />
                            <div className="flex gap-2 justify-end">
                              <button onClick={() => setReplyTargetId(null)} className="px-3 py-1 bg-secondary text-foreground text-xs font-semibold rounded-lg">
                                Cancel
                              </button>
                              <button onClick={() => handlePostComment(comment.id)} className="px-3 py-1 bg-primary text-primary-foreground text-xs font-semibold rounded-lg">
                                Reply
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                    </div>
                  </div>

                  {/* Replies (Nested items) */}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="pl-6 md:pl-10 space-y-4">
                      {comment.replies.map((reply) => (
                        <div key={reply.id} className="flex gap-3 bg-secondary/15 p-3.5 rounded-xl border border-border/20">
                          <CornerDownRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                          <img
                            src={reply.author.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80"}
                            alt={reply.author.name}
                            className="w-7 h-7 rounded-lg object-cover shrink-0"
                          />
                          <div className="flex-1 space-y-1">
                            <div className="flex justify-between items-center">
                              <div>
                                <span className="font-bold text-xs text-foreground">{reply.author.name}</span>
                                <span className="text-[9px] text-muted-foreground ml-2">{new Date(reply.createdAt).toLocaleDateString()}</span>
                              </div>

                              {user?.id === reply.authorId && (
                                <button
                                  onClick={() => handleDeleteComment(reply.id)}
                                  className="p-1 text-muted-foreground hover:text-rose-500 rounded"
                                  title="Delete reply"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-foreground/90 whitespace-pre-line leading-relaxed">{reply.content}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                </div>
              ))}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
