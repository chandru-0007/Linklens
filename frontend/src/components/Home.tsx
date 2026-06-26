import { useState, useEffect } from "react";
import { Link2, Sparkles, Copy, Check, QrCode, Lock, Calendar, Settings, ArrowRight, Trash2, Heart } from "lucide-react";
import QRCode from "qrcode";

interface FavoriteLink {
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  createdAt: string;
  hasPassword?: boolean;
  hasExpiration?: boolean;
  isFavorite?: boolean;
}

interface HomeProps {
  setCurrentTab: (tab: "home" | "analytics" | "about") => void;
  setSelectedCode: (code: string) => void;
}

export default function Home({ setCurrentTab, setSelectedCode }: HomeProps) {
  const [longUrl, setLongUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [password, setPassword] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);

  // States for response
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ shortCode: string; shortUrl: string } | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [copied, setCopied] = useState(false);

  // Local storage links
  const [linksList, setLinksList] = useState<FavoriteLink[]>([]);

  // Load history from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("linklens_links");
    if (saved) {
      try {
        setLinksList(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  // Save history to localStorage
  const saveLinks = (newLinks: FavoriteLink[]) => {
    setLinksList(newLinks);
    localStorage.setItem("linklens_links", JSON.stringify(newLinks));
  };

  const handleShorten = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!longUrl) return;

    setLoading(true);
    setError("");
    setResult(null);
    setQrCode("");

    try {
      // API call to our backend worker
      const res = await fetch("/api/shorten", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: longUrl,
          custom_alias: customAlias || undefined,
          expires_at: expiresAt || undefined,
          password: password || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong");
      }

      setResult({
        shortCode: data.short_code,
        shortUrl: data.short_url,
      });

      // Generate QR Code data URL
      const qrDataUrl = await QRCode.toDataURL(data.short_url, {
        width: 300,
        margin: 2,
        color: {
          dark: "#1e3a8a", // navy blue
          light: "#ffffff",
        },
      });
      setQrCode(qrDataUrl);

      // Add to local history list
      const newLink: FavoriteLink = {
        shortCode: data.short_code,
        shortUrl: data.short_url,
        originalUrl: longUrl,
        createdAt: new Date().toISOString(),
        hasPassword: !!password,
        hasExpiration: !!expiresAt,
        isFavorite: false,
      };

      // Check if duplicate is already in history to prevent visual duplicate
      const duplicateIndex = linksList.findIndex((l) => l.shortCode === data.short_code);
      if (duplicateIndex > -1) {
        // Just move to top
        const updated = [...linksList];
        updated.splice(duplicateIndex, 1);
        saveLinks([newLink, ...updated]);
      } else {
        saveLinks([newLink, ...linksList]);
      }

      // Reset advanced fields
      setCustomAlias("");
      setPassword("");
      setExpiresAt("");
      setShowAdvanced(false);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.shortUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLinkCopy = (url: string, index: number) => {
    navigator.clipboard.writeText(url);
    // Simple visual feedback
    const btn = document.getElementById(`copy-btn-${index}`);
    if (btn) {
      const originalHtml = btn.innerHTML;
      btn.innerHTML = `<span class="text-green-600 font-medium flex items-center gap-1 text-xs">Copied!</span>`;
      setTimeout(() => {
        btn.innerHTML = originalHtml;
      }, 1500);
    }
  };

  const handleDeleteHistory = (code: string) => {
    const updated = linksList.filter((l) => l.shortCode !== code);
    saveLinks(updated);
  };

  const toggleFavorite = (code: string) => {
    const updated = linksList.map((l) => {
      if (l.shortCode === code) {
        return { ...l, isFavorite: !l.isFavorite };
      }
      return l;
    });
    // Sort so favorites are first, then chronological
    updated.sort((a, b) => {
      if (a.isFavorite && !b.isFavorite) return -1;
      if (!a.isFavorite && b.isFavorite) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
    saveLinks(updated);
  };

  const navigateToStats = (code: string) => {
    setSelectedCode(code);
    setCurrentTab("analytics");
    window.history.pushState(null, "", `/analytics`);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:py-20">
      {/* Hero Header */}
      <div className="text-center">
        <div className="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Analytics Engine Enabled</span>
        </div>
        <h1 className="bg-gradient-to-b from-gray-900 via-gray-900 to-gray-700 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
          Shorten Links.<br />Understand Every Click.
        </h1>
        <p className="mt-4 text-base text-gray-500 sm:text-lg">
          Generate short URLs instantly and gain detailed insights into every visit.
        </p>
      </div>

      {/* Main Input Form */}
      <form onSubmit={handleShorten} className="mt-10 space-y-4">
        <div className="relative flex flex-col gap-2 sm:flex-row">
          <div className="relative w-full">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
              <Link2 className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              required
              placeholder="https://example.com/very-long-url"
              value={longUrl}
              onChange={(e) => setLongUrl(e.target.value)}
              className="block w-full rounded-2xl border border-gray-200 bg-white py-4 pl-12 pr-4 text-base text-gray-900 shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 placeholder:text-gray-400"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center justify-center rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:brightness-105 active:scale-[0.98] disabled:opacity-75"
          >
            {loading ? "Shortening..." : "Shorten URL"}
          </button>
        </div>

        {/* Error message */}
        {error && (
          <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-600 font-medium">
            {error}
          </div>
        )}

        {/* Advanced Options Accordion */}
        <div className="rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-gray-600 transition hover:bg-gray-50"
          >
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-gray-400" />
              <span>Advanced Settings (Optional)</span>
            </div>
            <span className="text-xs text-blue-500 font-medium hover:underline">
              {showAdvanced ? "Hide options" : "Customize link"}
            </span>
          </button>

          {showAdvanced && (
            <div className="border-t border-gray-50 bg-gray-50/50 p-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Custom Alias */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                    Custom Alias
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-gray-400 font-medium">
                      /
                    </span>
                    <input
                      type="text"
                      placeholder="e.g. promo-code"
                      value={customAlias}
                      onChange={(e) => setCustomAlias(e.target.value)}
                      className="block w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-6 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5"
                    />
                  </div>
                </div>

                {/* Password Protection */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                    Password Protection
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                      <Lock className="h-3.5 w-3.5 text-gray-400" />
                    </span>
                    <input
                      type="password"
                      placeholder="Set a password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5"
                    />
                  </div>
                </div>
              </div>

              {/* Expiration Date */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  Link Expiration Date
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                    <Calendar className="h-3.5 w-3.5 text-gray-400" />
                  </span>
                  <input
                    type="datetime-local"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    min={new Date().toISOString().split(".")[0].slice(0, 16)}
                    className="block w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 text-gray-700"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </form>

      {/* Results Display */}
      {result && (
        <div className="mt-8 rounded-3xl border border-gray-100 bg-white p-6 shadow-md shadow-gray-100/50 animate-fade-in space-y-6">
          <h3 className="text-base font-bold text-gray-900">Link Successfully Created!</h3>
          
          <div className="flex flex-col items-center justify-between gap-4 border-b border-gray-100 pb-5 sm:flex-row">
            <div className="w-full text-center sm:text-left">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Original URL</span>
              <span className="text-sm text-gray-600 block truncate mt-1 max-w-[280px] sm:max-w-[340px]">
                {longUrl}
              </span>
            </div>
            
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-50 text-gray-400">
              <ArrowRight className="h-4 w-4 rotate-90 sm:rotate-0" />
            </div>

            <div className="w-full text-center sm:text-left">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Short URL</span>
              <a
                href={result.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="text-base font-bold text-blue-600 hover:underline block truncate mt-1"
              >
                {result.shortUrl.replace(/^https?:\/\//, "")}
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row items-center">
            {/* Copy button & actions */}
            <div className="flex-1 w-full space-y-3">
              <button
                onClick={handleCopy}
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold transition duration-200 ${
                  copied
                    ? "bg-green-50 text-green-700 border border-green-200"
                    : "bg-blue-600 text-white shadow-md shadow-blue-500/10 hover:brightness-105"
                }`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Copied to Clipboard!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>

              <button
                onClick={() => navigateToStats(result.shortCode)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50"
              >
                View Analytics for this Link
              </button>
            </div>

            {/* QR Code image */}
            {qrCode && (
              <div className="flex flex-col items-center p-3 rounded-2xl border border-gray-100 bg-gray-50/50">
                <img src={qrCode} alt="Link QR Code" className="h-28 w-28 rounded-lg shadow-sm" />
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-2 flex items-center gap-1">
                  <QrCode className="h-3 w-3 text-gray-400" />
                  QR Code Image
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* History / Bookmarks List */}
      {linksList.length > 0 && (
        <div className="mt-12 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-2">
            <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">My Links History</h3>
            <span className="text-xs text-gray-400">{linksList.length} links saved</span>
          </div>

          <div className="divide-y divide-gray-50 rounded-2xl border border-gray-100 bg-white shadow-sm overflow-hidden">
            {linksList.map((link, idx) => (
              <div key={link.shortCode} className="group flex items-center justify-between p-4 transition hover:bg-gray-50/50">
                <div className="min-w-0 flex-1 pr-4">
                  <div className="flex items-center gap-2">
                    <a
                      href={link.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm font-bold text-gray-800 hover:text-blue-600 transition truncate"
                    >
                      /{link.shortCode}
                    </a>
                    
                    {/* Expiration/Password tags */}
                    {link.hasPassword && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                        <Lock className="h-2.5 w-2.5" />
                      </span>
                    )}
                    {link.hasExpiration && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-purple-50 px-1.5 py-0.5 text-[10px] font-semibold text-purple-700">
                        <Calendar className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 block truncate mt-0.5">
                    {link.originalUrl}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => toggleFavorite(link.shortCode)}
                    className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-red-500 transition"
                    title={link.isFavorite ? "Remove Favorite" : "Add Favorite"}
                  >
                    <Heart className={`h-4 w-4 ${link.isFavorite ? "fill-red-500 text-red-500" : ""}`} />
                  </button>

                  <button
                    onClick={() => navigateToStats(link.shortCode)}
                    className="hidden sm:inline-block rounded-lg border border-gray-100 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-600 transition hover:border-gray-200 hover:text-gray-900"
                  >
                    Analytics
                  </button>

                  <button
                    id={`copy-btn-${idx}`}
                    onClick={() => handleLinkCopy(link.shortUrl, idx)}
                    className="rounded-lg border border-gray-100 bg-white p-1.5 text-gray-500 transition hover:border-gray-200 hover:text-gray-800"
                    title="Copy Link"
                  >
                    <Copy className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => handleDeleteHistory(link.shortCode)}
                    className="p-1.5 rounded-lg text-gray-300 hover:bg-red-50 hover:text-red-500 transition opacity-0 group-hover:opacity-100"
                    title="Delete History"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
