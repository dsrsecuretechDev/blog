"use client";

import { useAppDispatch, useAppSelector } from "@/store";
import { toggleTheme, setTheme } from "@/store/slices/uiSlice";
import { useEffect } from "react";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const dispatch = useAppDispatch();
  const theme = useAppSelector((state) => state.ui.theme);

  // Sync theme with localStorage or system scheme preference
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") as "light" | "dark" | null;
    const initialTheme =
      savedTheme ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    dispatch(setTheme(initialTheme));
  }, [dispatch]);

  // Handle document class mutations
  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [theme]);

  return (
    <button
      onClick={() => dispatch(toggleTheme())}
      className="p-2 rounded-xl bg-secondary/40 hover:bg-secondary text-foreground transition-all duration-300 active:scale-95 flex items-center justify-center border border-border/40"
      title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
    >
      {theme === "dark" ? (
        <Sun className="h-5 w-5 text-yellow-400 hover:rotate-45 transition-transform duration-300" />
      ) : (
        <Moon className="h-5 w-5 text-indigo-600 hover:-rotate-12 transition-transform duration-300" />
      )}
    </button>
  );
}
