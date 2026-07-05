import "@/styles/globals.css";
import type { Metadata } from "next";
import ReduxProvider from "@/components/layout/ReduxProvider";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import ToastContainer from "@/components/layout/ToastContainer";

export const metadata: Metadata = {
  title: "knowledgeshare - Modern Blogging for Builders & Writers",
  description: "A secure, production-ready blogging platform to share tech insights, design ideas, and developer stories. Built with Next.js 15, Tailwind, and Prisma.",
  keywords: ["Next.js 15", "Blogging", "Dev.to clone", "Medium clone", "TypeScript", "Tailwind CSS", "Prisma", "PostgreSQL"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Google Font Embed */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
        <style>{`
          body {
            font-family: 'Outfit', sans-serif !important;
          }
        `}</style>
      </head>
      <body className="flex flex-col min-h-screen">
        <ReduxProvider>
          <Header />
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </main>
          <Footer />
          <ToastContainer />
        </ReduxProvider>
      </body>
    </html>
  );
}
