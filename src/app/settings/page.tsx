"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store";
import { setCredentials } from "@/store/slices/authSlice";
import { addToast } from "@/store/slices/uiSlice";
import { Settings, Loader2, Save, User, FileText, Link2, Twitter, Github, Image } from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  // States
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [twitter, setTwitter] = useState("");
  const [github, setGithub] = useState("");
  const [website, setWebsite] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.push("/login?callbackUrl=/settings");
      return;
    }

    async function loadSettings() {
      try {
        setLoading(true);
        const res = await fetch(`/api/profile/${user.id}`);
        if (res.ok) {
          const data = await res.json();
          const { user: profileUser } = data;
          
          setName(profileUser.name || "");
          setBio(profileUser.profile?.bio || "");
          setAvatarUrl(profileUser.profile?.avatarUrl || "");
          setTwitter(profileUser.profile?.twitter || "");
          setGithub(profileUser.profile?.github || "");
          setWebsite(profileUser.profile?.website || "");
        }
      } catch (err) {
        dispatch(addToast({ type: "error", text: "Failed to load settings." }));
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, [user, isAuthenticated, router, dispatch]);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      if (!res.ok) throw new Error(data.error || "Avatar upload failed.");

      setAvatarUrl(data.url);
      dispatch(addToast({ type: "success", text: "Avatar updated!" }));
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const res = await fetch(`/api/profile/${user?.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          bio,
          avatarUrl,
          twitter,
          github,
          website,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update profile.");

      dispatch(setCredentials(data.user));
      dispatch(addToast({ type: "success", text: "Settings saved successfully!" }));
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message }));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
        <p className="text-sm font-semibold text-muted-foreground">Loading settings configurations...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      
      {/* Header Banner */}
      <div className="flex items-center gap-3 border-b border-border/40 pb-5">
        <div className="p-3 bg-primary/10 rounded-2xl text-primary">
          <Settings className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Profile Settings</h1>
          <p className="text-xs text-muted-foreground font-medium">Configure public display handles, profile bios, and social connections.</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Avatar Upload block */}
        <div className="p-6 rounded-2xl border border-border/40 bg-card space-y-4">
          <h3 className="text-sm font-bold text-foreground">Profile Avatar</h3>
          <div className="flex items-center gap-6">
            <img
              src={avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80"}
              alt="Avatar"
              className="w-16 h-16 rounded-2xl object-cover border border-border"
            />

            <div className="space-y-2">
              <div className="relative inline-flex px-4 py-2 rounded-xl border border-border text-xs font-bold hover:bg-secondary cursor-pointer transition-colors text-foreground select-none">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  disabled={uploadingImage}
                />
                {uploadingImage ? (
                  <span className="flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving...</span>
                ) : (
                  <span className="flex items-center gap-1.5"><Image className="h-3.5 w-3.5" /> Upload File</span>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground leading-normal">JPG, PNG, WEBP (Max 2MB). Ideal dimensions: 300x300px.</p>
            </div>
          </div>
        </div>

        {/* Public profile settings */}
        <div className="p-6 rounded-2xl border border-border/40 bg-card space-y-4">
          <h3 className="text-sm font-bold text-foreground">Public Details</h3>
          
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Display Name</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <User className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Public Biography</label>
              <div className="relative">
                <textarea
                  rows={3}
                  placeholder="Tell the knowledgeshare community a little bit about yourself, your career path, or coding interests..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <FileText className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          </div>
        </div>

        {/* Social connections */}
        <div className="p-6 rounded-2xl border border-border/40 bg-card space-y-4">
          <h3 className="text-sm font-bold text-foreground">Social Networks</h3>
          
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Twitter Username</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="twitter_handle"
                  value={twitter}
                  onChange={(e) => setTwitter(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <Twitter className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">GitHub Username</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="github_username"
                  value={github}
                  onChange={(e) => setGithub(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <Github className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Website URL</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="https://jane.io"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground pl-10 pr-4 py-2.5 rounded-xl border border-border/50 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <Link2 className="absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex justify-end gap-3">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/95 transition-all shadow-md active:scale-95 flex items-center gap-1.5 disabled:opacity-50 disabled:pointer-events-none"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save Settings</span>
          </button>
        </div>

      </form>

    </div>
  );
}
