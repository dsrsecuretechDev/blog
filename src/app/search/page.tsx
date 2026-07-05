"use client";

import { useSearchParams } from "next/navigation";
import { useState, useEffect, Suspense } from "react";
import { useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import { Search, Loader2, Calendar, Heart, MessageSquare, Clock, ShieldAlert } from "lucide-react";
import Link from "next/link";

function SearchContent() {
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const query = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";

  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSearchResults() {
      try {
        setLoading(true);
        let url = `/api/posts?`;
        if (query) url += `search=${encodeURIComponent(query)}&`;
        if (category) url += `category=${encodeURIComponent(category)}&`;

        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          setPosts(data.posts);
        }
      } catch (err) {
        dispatch(addToast({ type: "error", text: "Search failed. Please try again." }));
      } finally {
        setLoading(false);
      }
    }
    fetchSearchResults();
  }, [query, category, dispatch]);

  return (
    <div className="space-y-8">
      
      {/* Search status header */}
      <div className="border-b border-border/40 pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Search className="h-6 w-6 text-primary" />
          <span>
            {category
              ? `Category: ${category.charAt(0).toUpperCase() + category.slice(1)}`
              : `Search Results for "${query}"`}
          </span>
        </h1>
        <p className="text-xs text-muted-foreground font-medium mt-1">Found {posts.length} articles matching your criteria.</p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
          <p className="text-xs font-semibold text-muted-foreground">Searching knowledgeshare database...</p>
        </div>
      ) : posts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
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
                    <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                      {post.title}
                    </h3>
                  </Link>

                  <p className="text-xs text-muted-foreground line-clamp-2">{post.summary}</p>
                </div>
              </div>

              <div className="p-5 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                <div className="flex items-center gap-2">
                  <img
                    src={post.author.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80"}
                    alt={post.author.name}
                    className="w-6 h-6 rounded-md object-cover"
                  />
                  <span className="font-semibold text-foreground/80 truncate max-w-[90px]">{post.author.name}</span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="flex items-center gap-0.5"><Heart className="h-3 w-3 text-rose-500" /> {post._count.likes}</span>
                  <span>•</span>
                  <span className="flex items-center gap-0.5"><Clock className="h-3 w-3" /> {post.readingTime}m</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="p-16 rounded-2xl border border-dashed border-border/60 text-center space-y-4 bg-secondary/5">
          <ShieldAlert className="h-10 w-10 text-muted-foreground mx-auto" />
          <h4 className="text-sm font-bold text-foreground font-sans">No search results found</h4>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            We couldn't find any articles matching your search tags or topics. Try checking spelling or explore other categories.
          </p>
          <Link
            href="/"
            className="inline-flex px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded-xl shadow-sm active:scale-95 transition-all"
          >
            Go Back Home
          </Link>
        </div>
      )}

    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
        <Loader2 className="h-8 w-8 text-primary animate-spin" />
        <p className="text-xs font-semibold text-muted-foreground">Initializing search space...</p>
      </div>
    }>
      <SearchContent />
    </Suspense>
  );
}
