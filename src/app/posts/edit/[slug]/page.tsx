"use client";

import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";
import { ArrowLeft, Loader2, Save, Send, Image, Eye, Edit3, HelpCircle } from "lucide-react";
import RichTextEditor from "@/components/RichTextEditor";


interface Category {
  id: string;
  name: string;
}

export default function EditPostPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const slug = params.slug as string;

  // Inputs
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [coverImage, setCoverImage] = useState("");
  
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [tagsInput, setTagsInput] = useState("");

  // States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [previewActive, setPreviewActive] = useState(false);

  // 1. Fetch categories and article details
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        // Categories list
        const catRes = await fetch("/api/categories");
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategoriesList(catData.categories);
        }

        // Post detail
        const postRes = await fetch(`/api/posts/${slug}`);
        if (!postRes.ok) throw new Error("Article not found.");
        const postData = await postRes.json();
        const { post } = postData;

        setTitle(post.title);
        setSummary(post.summary);
        setContent(post.content);
        setCoverImage(post.coverImage || "");
        setSelectedCategories(post.categories.map((c: any) => c.id));
        setTagsInput(post.tags.map((t: any) => t.name).join(", "));

      } catch (err: any) {
        dispatch(addToast({ type: "error", text: err.message }));
        router.push("/dashboard");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [slug, router, dispatch]);

  // Dynamic Syntax block wrapping & copy handlers for preview active state
  useEffect(() => {
    if (!previewActive || !content) return;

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
  }, [previewActive, content]);


  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImage(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed.");

      setCoverImage(data.url);
      dispatch(addToast({ type: "success", text: "Cover image uploaded successfully!" }));
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleUpdate = async (isPublished: boolean) => {
    if (!title.trim() || !content.trim() || !summary.trim()) {
      dispatch(addToast({ type: "error", text: "Please fill in all core fields (Title, Summary, Content)." }));
      return;
    }

    setSaving(true);
    const tagsArray = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    try {
      const res = await fetch(`/api/posts/${slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          summary,
          content,
          coverImage: coverImage || null,
          categories: selectedCategories,
          tags: tagsArray,
          published: isPublished,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Saving failed.");
      }

      dispatch(
        addToast({
          type: "success",
          text: isPublished ? "Story updated and published!" : "Draft updated successfully!",
        })
      );
      router.push("/dashboard");
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
    } finally {
      setSaving(false);
    }
  };

  const toggleCategorySelection = (id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-sm font-semibold text-muted-foreground">Loading story files...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="p-2 rounded-xl bg-secondary/35 text-foreground hover:bg-secondary transition-colors border border-border/40">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Edit Your Story</h1>
            <p className="text-xs text-muted-foreground font-medium">Update, adjust categories, and save changes.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Preview Toggler */}
          <button
            onClick={() => setPreviewActive(!previewActive)}
            className="px-4 py-2 rounded-xl text-xs font-bold border border-border bg-card hover:bg-secondary/40 text-foreground transition-all flex items-center gap-1.5 active:scale-95"
          >
            {previewActive ? <Edit3 className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{previewActive ? "Editor" : "Live Preview"}</span>
          </button>

          <button
            onClick={() => handleUpdate(false)}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-xs font-bold border border-border bg-card hover:bg-secondary/40 text-foreground transition-all flex items-center gap-1.5 active:scale-95 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            onClick={() => handleUpdate(true)}
            disabled={saving}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-primary-foreground transition-all flex items-center gap-1.5 shadow-md active:scale-95 disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Publish Story</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Editor columns */}
        <div className="lg:col-span-2 space-y-6">
          {previewActive ? (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-foreground">Live Story Preview</h2>
              <div className="p-6 rounded-2xl border border-border/40 bg-card/60 min-h-[500px]">
                {coverImage && (
                  <div className="aspect-video w-full rounded-xl overflow-hidden mb-6 bg-muted">
                    <img src={coverImage} alt="Cover Preview" className="object-cover w-full h-full" />
                  </div>
                )}
                <h1 className="text-3xl font-black text-foreground mb-4">{title || "Untitled Story"}</h1>
                <p className="text-base text-muted-foreground leading-relaxed italic border-l-4 border-primary pl-4 mb-6">{summary || "Write a summary..."}</p>
                <article className="prose-editor" dangerouslySetInnerHTML={{ __html: content || "<p className='text-muted-foreground italic text-sm'>Write content in the editor to see it here...</p>" }} />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Article Title</label>
                <input
                  type="text"
                  placeholder="Give your story a catchy title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground px-4 py-3 rounded-xl border border-border/50 text-base font-bold focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Summary / Hook</label>
                <textarea
                  rows={2}
                  placeholder="Explain in one or two sentences what this article is about (SEO summary)..."
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground p-3.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Content Body (Rich Editor enabled)</label>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1 font-medium"><HelpCircle className="h-3 w-3" /> Use the toolbar below to insert styles, photos, and code blocks.</span>
                </div>
                <RichTextEditor
                  value={content}
                  onChange={setContent}
                  placeholder="Write your beautiful story here... Use the toolbar above to style your content, insert multiple photos, and add code blocks..."
                  minHeight="500px"
                />
              </div>
            </div>
          )}
        </div>

        {/* Sidebar settings */}
        <div className="space-y-6">
          
          {/* Cover image upload */}
          <div className="p-6 rounded-2xl border border-border/40 bg-card space-y-4">
            <h3 className="text-sm font-bold text-foreground">Cover Image</h3>
            
            {coverImage ? (
              <div className="space-y-3">
                <div className="aspect-video w-full rounded-xl overflow-hidden bg-muted border">
                  <img src={coverImage} alt="Cover preview" className="object-cover w-full h-full" />
                </div>
                <button
                  onClick={() => setCoverImage("")}
                  className="w-full py-2 rounded-xl border border-rose-500/20 bg-rose-500/5 hover:bg-rose-500/10 text-rose-500 text-xs font-bold transition-colors"
                >
                  Remove Cover
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="border-2 border-dashed border-border rounded-2xl p-6 text-center bg-secondary/10 relative hover:bg-secondary/20 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    disabled={uploadingImage}
                  />
                  {uploadingImage ? (
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="h-5 w-5 text-primary animate-spin" />
                      <span className="text-[10px] text-muted-foreground font-semibold">Uploading...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <Image className="h-6 w-6 text-muted-foreground" />
                      <span className="text-xs font-bold text-foreground">Choose File</span>
                      <span className="text-[10px] text-muted-foreground">JPG, PNG, WEBP (Max 5MB)</span>
                    </div>
                  )}
                </div>

                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-border/40"></div>
                  <span className="flex-shrink mx-3 text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Or Paste URL</span>
                  <div className="flex-grow border-t border-border/40"></div>
                </div>

                <input
                  type="text"
                  placeholder="https://unsplash.com/..."
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground px-3 py-2 rounded-xl border border-border/50 text-xs focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Categories Connector */}
          <div className="p-6 rounded-2xl border border-border/40 bg-card space-y-4">
            <h3 className="text-sm font-bold text-foreground">Select Categories</h3>
            <div className="flex flex-col gap-2">
              {categoriesList.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => toggleCategorySelection(cat.id)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold border transition-all ${
                    selectedCategories.includes(cat.id)
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-secondary/20 border-border/50 text-muted-foreground hover:bg-secondary/40"
                  }`}
                >
                  <span>{cat.name}</span>
                  {selectedCategories.includes(cat.id) && (
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Tags Maker */}
          <div className="p-6 rounded-2xl border border-border/40 bg-card space-y-3">
            <h3 className="text-sm font-bold text-foreground">Story Tags</h3>
            <p className="text-[10px] text-muted-foreground leading-normal font-medium">Keywords. Separate tags with commas.</p>
            <input
              type="text"
              placeholder="nextjs, react, webdev..."
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground px-3 py-2.5 rounded-xl border border-border/50 text-xs focus:outline-none"
            />
          </div>

        </div>

      </div>

    </div>
  );
}
