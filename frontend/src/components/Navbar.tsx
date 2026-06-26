import { Link2, BarChart2, Info } from "lucide-react";

interface NavbarProps {
  currentTab: "home" | "analytics" | "about";
  setCurrentTab: (tab: "home" | "analytics" | "about") => void;
}

export default function Navbar({ currentTab, setCurrentTab }: NavbarProps) {
  const handleNavClick = (tab: "home" | "analytics" | "about", e: React.MouseEvent) => {
    e.preventDefault();
    setCurrentTab(tab);
    window.history.pushState(null, "", tab === "home" ? "/" : `/${tab}`);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-100 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        {/* Logo */}
        <a
          href="/"
          onClick={(e) => handleNavClick("home", e)}
          className="flex items-center gap-2 font-bold text-xl tracking-tight text-gray-900 transition hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-md shadow-blue-500/25">
            <Link2 className="h-5 w-5 rotate-45" />
          </div>
          <span>
            Link<span className="bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Lens</span>
          </span>
        </a>

        {/* Navigation */}
        <nav className="flex items-center gap-1 sm:gap-2">
          <a
            href="/"
            onClick={(e) => handleNavClick("home", e)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
              currentTab === "home"
                ? "bg-blue-50 text-blue-700"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <Link2 className="h-4 w-4" />
            <span>Home</span>
          </a>
          <a
            href="/analytics"
            onClick={(e) => handleNavClick("analytics", e)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
              currentTab === "analytics"
                ? "bg-blue-50 text-blue-700"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <BarChart2 className="h-4 w-4" />
            <span>Analytics</span>
          </a>
          <a
            href="/about"
            onClick={(e) => handleNavClick("about", e)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200 ${
              currentTab === "about"
                ? "bg-blue-50 text-blue-700"
                : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
            }`}
          >
            <Info className="h-4 w-4" />
            <span>About</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
