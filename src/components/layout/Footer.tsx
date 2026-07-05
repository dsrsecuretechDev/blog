import Link from "next/link";
import { BookOpen } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-card text-foreground border-t border-border/40 py-12 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <span className="font-bold text-base tracking-tight bg-gradient-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              knowledgeshare
            </span>
          </div>

          <div className="flex gap-6 text-sm text-muted-foreground">
            <Link href="/" className="hover:text-foreground transition-colors">Feed</Link>
            <Link href="/about" className="hover:text-foreground transition-colors">About</Link>
            <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
            <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
          </div>

          <p className="text-xs text-muted-foreground text-center md:text-right">
            &copy; {new Date().getFullYear()} knowledgeshare. All rights reserved. Powered by Next.js 15 & Prisma.
          </p>
        </div>
      </div>
    </footer>
  );
}
