import { useState, useEffect } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./components/Home";
import Analytics from "./components/Analytics";
import About from "./components/About";
import { Sun, Moon } from "lucide-react";

export default function App() {
  const [currentTab, setCurrentTab] = useState<"home" | "analytics" | "about">("home");
  const [selectedCode, setSelectedCode] = useState<string>("");
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return (
      localStorage.getItem("theme") === "dark" ||
      (!localStorage.getItem("theme") && window.matchMedia("(prefers-color-scheme: dark)").matches)
    );
  });

  // Simple path routing listener
  useEffect(() => {
    const handleLocationChange = () => {
      const path = window.location.pathname;
      if (path === "/analytics") {
        setCurrentTab("analytics");
      } else if (path === "/about") {
        setCurrentTab("about");
      } else {
        setCurrentTab("home");
      }
    };

    // Run on initial mount
    handleLocationChange();

    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  // Sync Dark mode with DOM
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50/50 dark:bg-gray-950 transition-colors duration-300">
      {/* Navbar */}
      <Navbar currentTab={currentTab} setCurrentTab={setCurrentTab} />

      {/* Floating Dark Mode Toggle */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 shadow-lg border border-gray-150 dark:border-gray-700 transition hover:scale-105 active:scale-95"
          title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {darkMode ? <Sun className="h-5 w-5 text-yellow-500" /> : <Moon className="h-5 w-5 text-indigo-600" />}
        </button>
      </div>

      {/* Main Content Area */}
      <main className="flex-grow">
        {currentTab === "home" && (
          <Home setCurrentTab={setCurrentTab} setSelectedCode={setSelectedCode} />
        )}
        {currentTab === "analytics" && (
          <Analytics selectedCode={selectedCode} setSelectedCode={setSelectedCode} />
        )}
        {currentTab === "about" && <About />}
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
