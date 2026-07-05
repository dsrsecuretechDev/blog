"use client";

import React, { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  Quote,
  List,
  Link2,
  Code,
  Image,
  Globe,
  Loader2,
  X,
  Plus
} from "lucide-react";
import { useAppDispatch } from "@/store";
import { addToast } from "@/store/slices/uiSlice";

interface RichTextEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
  minHeight?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Write your beautiful story here...",
  rows = 15,
  minHeight = "400px"
}: RichTextEditorProps) {
  const dispatch = useAppDispatch();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // States for Modals
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");

  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);
  const [codeSnippet, setCodeSnippet] = useState("");
  const [codeLanguage, setCodeLanguage] = useState("javascript");

  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageCaption, setImageCaption] = useState("");

  const [uploadingImage, setUploadingImage] = useState(false);

  // General Text Injection helper
  const insertTextAtCursor = (before: string, after: string, placeholderText: string = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentVal = textarea.value;

    const selectedText = currentVal.substring(start, end);
    const replacement = before + (selectedText || placeholderText) + after;

    const newVal = currentVal.substring(0, start) + replacement + currentVal.substring(end);
    onChange(newVal);

    // Refocus and place cursor
    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + before.length + (selectedText || placeholderText).length + after.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 50);
  };

  // Direct injection
  const injectDirectHTML = (html: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentVal = textarea.value;

    const newVal = currentVal.substring(0, start) + html + currentVal.substring(end);
    onChange(newVal);

    setTimeout(() => {
      textarea.focus();
      const newCursorPos = start + html.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
    }, 50);
  };

  // Link Dialog submit
  const handleInsertLink = () => {
    if (!linkUrl.trim()) {
      dispatch(addToast({ type: "error", text: "Please enter a valid URL." }));
      return;
    }
    const txt = linkText.trim() || linkUrl;
    const html = `<a href="${linkUrl}" class="text-primary hover:underline font-semibold" target="_blank" rel="noopener noreferrer">${txt}</a>`;
    injectDirectHTML(html);
    
    // reset states
    setLinkUrl("");
    setLinkText("");
    setIsLinkModalOpen(false);
    dispatch(addToast({ type: "success", text: "Link inserted successfully!" }));
  };

  // Code Block Dialog submit
  const handleInsertCode = () => {
    if (!codeSnippet.trim()) {
      dispatch(addToast({ type: "error", text: "Please enter code content." }));
      return;
    }
    const html = `\n<pre><code class="language-${codeLanguage}">${codeSnippet}</code></pre>\n`;
    injectDirectHTML(html);

    setCodeSnippet("");
    setCodeLanguage("javascript");
    setIsCodeModalOpen(false);
    dispatch(addToast({ type: "success", text: "Code snippet inserted!" }));
  };

  // Direct Image URL submit
  const handleInsertImageUrl = () => {
    if (!imageUrl.trim()) {
      dispatch(addToast({ type: "error", text: "Please enter an image URL." }));
      return;
    }
    const alt = imageCaption.trim() || "Story Image";
    const html = `\n<figure class="my-6 block text-center"><img src="${imageUrl}" class="rounded-xl w-full object-cover shadow-md mx-auto" alt="${alt}" />${imageCaption ? `<figcaption class="text-xs text-muted-foreground mt-2 font-medium italic">${imageCaption}</figcaption>` : ""}</figure>\n`;
    injectDirectHTML(html);

    setImageUrl("");
    setImageCaption("");
    setIsImageModalOpen(false);
    dispatch(addToast({ type: "success", text: "Image URL inserted!" }));
  };

  // File Upload Dialog for multiple photos
  const handleMultiplePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    let uploadedCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData
        });

        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || `Failed to upload ${file.name}`);
        }

        const data = await res.json();
        const alt = file.name.split(".")[0];
        const imgHtml = `\n<figure class="my-6 block text-center"><img src="${data.url}" class="rounded-xl w-full object-cover shadow-md mx-auto" alt="${alt}" /><figcaption class="text-xs text-muted-foreground mt-2 font-medium italic">${alt}</figcaption></figure>\n`;
        
        injectDirectHTML(imgHtml);
        uploadedCount++;
      }

      dispatch(
        addToast({
          type: "success",
          text: `Successfully uploaded and inserted ${uploadedCount} image(s) between your content!`
        })
      );
    } catch (err: any) {
      dispatch(addToast({ type: "error", text: err.message || "Failed to upload files." }));
    } finally {
      setUploadingImage(false);
      // Reset input element value to allow uploading same file again
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-3 relative">
      
      {/* RICH TOOLBAR */}
      <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl border border-border/50 bg-card/75 backdrop-blur-md sticky top-0 z-10 shadow-sm">
        
        {/* Formatting actions */}
        <button
          type="button"
          onClick={() => insertTextAtCursor("<strong>", "</strong>", "bold text")}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Bold (<strong>)"
        >
          <Bold className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => insertTextAtCursor("<em>", "</em>", "italic text")}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Italic (<em>)"
        >
          <Italic className="h-4 w-4" />
        </button>

        <div className="w-[1px] h-5 bg-border/50 mx-1" />

        <button
          type="button"
          onClick={() => insertTextAtCursor("<h2>", "</h2>", "Sub-heading")}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Heading 2 (<h2>)"
        >
          <Heading2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => insertTextAtCursor("<h3>", "</h3>", "Topic Heading")}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Heading 3 (<h3>)"
        >
          <Heading3 className="h-4 w-4" />
        </button>

        <div className="w-[1px] h-5 bg-border/50 mx-1" />

        <button
          type="button"
          onClick={() => insertTextAtCursor("<blockquote>", "</blockquote>", "Write your quote here...")}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Blockquote (<blockquote>)"
        >
          <Quote className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => insertTextAtCursor("<ul>\n  <li>", "</li>\n</ul>", "List item")}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Bullet List (<ul>)"
        >
          <List className="h-4 w-4" />
        </button>

        <div className="w-[1px] h-5 bg-border/50 mx-1" />

        {/* Action Link Modal trigger */}
        <button
          type="button"
          onClick={() => setIsLinkModalOpen(true)}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Insert Link"
        >
          <Link2 className="h-4 w-4" />
        </button>

        {/* Action Code Snippet trigger */}
        <button
          type="button"
          onClick={() => setIsCodeModalOpen(true)}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Insert Code Snippet"
        >
          <Code className="h-4 w-4" />
        </button>

        <div className="w-[1px] h-5 bg-border/50 mx-1" />

        {/* Dynamic Image Upload trigger */}
        <div className="relative">
          <input
            type="file"
            id="multiple-photo-upload"
            multiple
            accept="image/*"
            className="hidden"
            onChange={handleMultiplePhotoUpload}
            disabled={uploadingImage}
          />
          <label
            htmlFor="multiple-photo-upload"
            className={`p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all flex items-center cursor-pointer ${
              uploadingImage ? "pointer-events-none opacity-50" : ""
            }`}
            title="Upload Multiple Photos between paragraphs"
          >
            {uploadingImage ? (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            ) : (
              <Image className="h-4 w-4" />
            )}
          </label>
        </div>

        {/* Web Image url trigger */}
        <button
          type="button"
          onClick={() => setIsImageModalOpen(true)}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 active:scale-95 transition-all"
          title="Insert Image URL"
        >
          <Globe className="h-4 w-4" />
        </button>

      </div>

      {/* CORE TEXTAREA */}
      <textarea
        ref={textareaRef}
        rows={rows}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ minHeight }}
        className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground p-4 rounded-xl border border-border/50 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed shadow-inner"
      />

      {/* -------------------- MODALS -------------------- */}

      {/* 1. LINK INSERTER MODAL */}
      {isLinkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-md rounded-2xl border border-border p-6 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center">
              <h4 className="text-base font-bold text-foreground">Insert Link</h4>
              <button
                type="button"
                onClick={() => setIsLinkModalOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Link Text</label>
                <input
                  type="text"
                  placeholder="e.g. Visit Google"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground px-3.5 py-2 rounded-xl border border-border/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">URL / Address</label>
                <input
                  type="text"
                  placeholder="https://google.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground px-3.5 py-2 rounded-xl border border-border/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsLinkModalOpen(false)}
                className="px-4 py-2 bg-secondary text-foreground text-xs font-bold rounded-xl active:scale-95 transition-all hover:bg-secondary/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInsertLink}
                className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl active:scale-95 transition-all shadow-md"
              >
                Insert Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. CODE SNIPPET MODAL */}
      {isCodeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-lg rounded-2xl border border-border p-6 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center">
              <h4 className="text-base font-bold text-foreground">Insert Code Snippet</h4>
              <button
                type="button"
                onClick={() => setIsCodeModalOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Language Syntax</label>
                <select
                  value={codeLanguage}
                  onChange={(e) => setCodeLanguage(e.target.value)}
                  className="w-full bg-secondary/50 text-foreground px-3.5 py-2 rounded-xl border border-border/50 text-xs font-semibold focus:outline-none"
                >
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="python">Python</option>
                  <option value="html">HTML</option>
                  <option value="css">CSS</option>
                  <option value="json">JSON</option>
                  <option value="sql">SQL</option>
                  <option value="rust">Rust</option>
                  <option value="go">Go</option>
                  <option value="bash">Shell/Bash</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Source Code</label>
                <textarea
                  rows={8}
                  placeholder="// Paste your script code snippet here..."
                  value={codeSnippet}
                  onChange={(e) => setCodeSnippet(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground p-3 rounded-xl border border-border/50 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsCodeModalOpen(false)}
                className="px-4 py-2 bg-secondary text-foreground text-xs font-bold rounded-xl active:scale-95 transition-all hover:bg-secondary/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInsertCode}
                className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl active:scale-95 transition-all shadow-md"
              >
                Insert Code
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. IMAGE URL INSERTER MODAL */}
      {isImageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card w-full max-w-md rounded-2xl border border-border p-6 shadow-xl space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center">
              <h4 className="text-base font-bold text-foreground">Insert Photo via URL</h4>
              <button
                type="button"
                onClick={() => setIsImageModalOpen(false)}
                className="p-1 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Image Web Address (URL)</label>
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/photo..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground px-3.5 py-2 rounded-xl border border-border/50 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Optional Caption</label>
                <input
                  type="text"
                  placeholder="e.g. Photography of nature"
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  className="w-full bg-secondary/35 text-foreground placeholder:text-muted-foreground px-3.5 py-2 rounded-xl border border-border/50 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setIsImageModalOpen(false)}
                className="px-4 py-2 bg-secondary text-foreground text-xs font-bold rounded-xl active:scale-95 transition-all hover:bg-secondary/80"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInsertImageUrl}
                className="px-4 py-2 bg-primary text-primary-foreground text-xs font-bold rounded-xl active:scale-95 transition-all shadow-md"
              >
                Insert Photo
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
