import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { BookOpen, TrendingUp, Calendar, Clock, Heart, MessageSquare, Compass, ArrowRight } from "lucide-react";

export const revalidate = 0; // Disable caching to fetch live entries

export default async function HomePage() {
  // Fetch posts and categories in parallel directly from database
  const [featuredPost, recentPosts, trendingPosts, categories] = await Promise.all([
    // Featured: Top published post with cover image
    prisma.post.findFirst({
      where: { published: true, coverImage: { not: null } },
      orderBy: { createdAt: "desc" },
      include: {
        author: { include: { profile: true } },
        categories: true,
        tags: true,
        _count: { select: { likes: true, comments: true } },
      },
    }),
    
    // Recent Posts: Next 5 published posts
    prisma.post.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: {
        author: { include: { profile: true } },
        categories: true,
        tags: true,
        _count: { select: { likes: true, comments: true } },
      },
    }),

    // Trending: Top 3 by viewCount
    prisma.post.findMany({
      where: { published: true },
      orderBy: { viewCount: "desc" },
      take: 3,
      include: {
        author: { include: { profile: true } },
        categories: true,
        _count: { select: { likes: true, comments: true } },
      },
    }),

    // Categories list
    prisma.category.findMany({
      include: {
        _count: { select: { posts: true } },
      },
      take: 5,
    }),
  ]);

  return (
    <div className="space-y-12">
      
      {/* 1. Stunning Hero Section */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-900 via-slate-900 to-violet-950 text-white p-8 sm:p-12 lg:p-16 shadow-2xl border border-white/10 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(139,92,246,0.15),transparent_60%)] pointer-events-none" />
        <div className="max-w-xl space-y-6 relative z-10 text-center md:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold tracking-wider text-violet-300">
            <Compass className="h-3.5 w-3.5" />
            <span>EXPLAIN AND SHARE WITH THE WORLD</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-none bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
            Where knowledge <br className="hidden sm:inline" /> meets structure.
          </h1>
          <p className="text-lg text-slate-300 font-medium max-w-md">
            Join the premium community of authors, creators, and engineers sharing their experiences, tutorials, and career journals.
          </p>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
            <Link
              href="#explore"
              className="px-6 py-3 rounded-xl bg-white text-slate-950 font-semibold text-sm hover:bg-slate-100 transition-all active:scale-95 shadow-lg"
            >
              Start Reading
            </Link>
            <Link
              href="/register"
              className="px-6 py-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white font-semibold text-sm hover:bg-white/15 transition-all active:scale-95 flex items-center gap-1.5"
            >
              <span>Create Account</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {/* Dynamic Mockup Card */}
        <div className="relative z-10 max-w-sm w-full bg-white/5 backdrop-blur-xl border border-white/10 p-6 rounded-2xl shadow-xl flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
            <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
            <span className="text-[10px] text-slate-400 font-mono ml-auto">knowledgeshare.js</span>
          </div>
          <div className="space-y-2">
            <div className="h-4 bg-white/15 rounded w-3/4" />
            <div className="h-3 bg-white/10 rounded w-1/2" />
            <div className="h-2 bg-white/5 rounded w-full" />
            <div className="h-2 bg-white/5 rounded w-full" />
            <div className="h-2 bg-white/5 rounded w-4/5" />
          </div>
          <div className="border-t border-white/10 pt-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/40" />
            <div>
              <div className="h-3 bg-white/15 rounded w-20 mb-1" />
              <div className="h-2 bg-white/10 rounded w-12" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Spotlight & Core timeline splits */}
      <div id="explore" className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* Main Content (Featured & Recents) */}
        <div className="lg:col-span-2 space-y-12">
          
          {/* Featured Spotlight */}
          {featuredPost && (
            <div className="space-y-4">
              <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-foreground">
                <span className="w-1.5 h-6 rounded-full bg-primary" />
                <span>Featured Spotlight</span>
              </h2>

              <Link href={`/posts/${featuredPost.slug}`} className="group block rounded-2xl overflow-hidden border border-border/40 bg-card hover:shadow-xl transition-all duration-300">
                <div className="aspect-video relative overflow-hidden bg-muted">
                  <img
                    src={featuredPost.coverImage || ""}
                    alt={featuredPost.title}
                    className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-4 left-4 flex gap-2">
                    {featuredPost.categories.map((c) => (
                      <span key={c.id} className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md text-white border border-white/10">
                        {c.name}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={featuredPost.author.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80"}
                      alt={featuredPost.author.name}
                      className="w-8 h-8 rounded-lg object-cover"
                    />
                    <div>
                      <p className="text-sm font-semibold text-foreground">{featuredPost.author.name}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(featuredPost.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {featuredPost.readingTime} min read</span>
                      </div>
                    </div>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                    {featuredPost.title}
                  </h3>
                  <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                    {featuredPost.summary}
                  </p>

                  <div className="border-t border-border/40 pt-4 flex items-center justify-between text-muted-foreground text-xs">
                    <div className="flex items-center gap-4">
                      <span className="flex items-center gap-1 font-medium"><Heart className="h-4 w-4 text-rose-500" /> {featuredPost._count.likes}</span>
                      <span className="flex items-center gap-1 font-medium"><MessageSquare className="h-4 w-4 text-primary" /> {featuredPost._count.comments}</span>
                    </div>
                    <span className="font-semibold text-primary inline-flex items-center gap-0.5 group-hover:gap-1.5 transition-all">Read Story <ArrowRight className="h-3.5 w-3.5" /></span>
                  </div>
                </div>
              </Link>
            </div>
          )}

          {/* Recent Feed */}
          <div className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2 text-foreground">
              <span className="w-1.5 h-6 rounded-full bg-primary" />
              <span>Recent Stories</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {recentPosts.filter(p => p.id !== featuredPost?.id).map((post) => (
                <article key={post.id} className="group relative bg-card rounded-2xl overflow-hidden border border-border/40 hover:shadow-lg transition-all duration-300 flex flex-col justify-between">
                  <div>
                    <div className="aspect-video relative overflow-hidden bg-muted">
                      <img
                        src={post.coverImage || ""}
                        alt={post.title}
                        className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    
                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {post.categories.map((c) => (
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

                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {post.summary}
                      </p>
                    </div>
                  </div>

                  <div className="p-5 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <img
                        src={post.author.profile?.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&auto=format&fit=crop&q=80"}
                        alt={post.author.name}
                        className="w-6 h-6 rounded-md object-cover"
                      />
                      <span className="font-semibold text-foreground/80 truncate max-w-[100px]">{post.author.name}</span>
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
          </div>

        </div>

        {/* Sidebar widgets */}
        <div className="space-y-8">
          
          {/* Trending Stories */}
          <div className="p-6 rounded-2xl border border-border/40 bg-card space-y-6">
            <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <span>Trending Articles</span>
            </h3>

            <div className="space-y-5">
              {trendingPosts.map((post, idx) => (
                <div key={post.id} className="flex gap-4 items-start group">
                  <span className="text-3xl font-extrabold text-muted-foreground/35 select-none font-mono">
                    0{idx + 1}
                  </span>
                  <div className="space-y-1">
                    <Link href={`/posts/${post.slug}`}>
                      <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                        {post.title}
                      </h4>
                    </Link>
                    <p className="text-[11px] text-muted-foreground font-medium">
                      By {post.author.name} • {post.viewCount} views
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top Categories */}
          <div className="p-6 rounded-2xl border border-border/40 bg-card space-y-6">
            <h3 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              <Compass className="h-5 w-5 text-primary" />
              <span>Top Categories</span>
            </h3>

            <div className="flex flex-wrap gap-2.5">
              {categories.map((c) => (
                <Link
                  key={c.id}
                  href={`/search?category=${c.slug}`}
                  className="px-3.5 py-1.5 rounded-xl border border-border/50 text-xs font-semibold hover:border-primary hover:text-primary transition-colors"
                >
                  <span>{c.name}</span>
                  <span className="ml-1 text-[10px] text-muted-foreground">({c._count.posts})</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Newsletter Box */}
          <div className="p-6 rounded-2xl border border-white/5 bg-gradient-to-br from-violet-600/90 to-primary/95 text-white space-y-4">
            <h3 className="text-base font-bold">Weekly Insights</h3>
            <p className="text-xs text-violet-100 leading-relaxed">
              Get the best articles and developer trends delivered directly into your inbox every Thursday. No spam, ever.
            </p>
            <div className="space-y-2">
              <input
                type="email"
                placeholder="you@email.com"
                className="w-full bg-white/10 border border-white/20 rounded-xl px-3.5 py-2 text-xs placeholder:text-violet-200 text-white focus:outline-none focus:ring-1 focus:ring-white"
              />
              <button className="w-full bg-white text-slate-950 font-bold text-xs py-2 rounded-xl active:scale-95 transition-all shadow-md">
                Subscribe
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
