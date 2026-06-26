import { useState, useEffect } from "react";
import { Search, BarChart2, Globe, Laptop, Compass, Link2, Eye, Calendar, ArrowLeft, Download, PlusCircle, Activity } from "lucide-react";

interface AnalyticsProps {
  selectedCode: string;
  setSelectedCode: (code: string | "") => void;
}

interface GlobalStats {
  total_links: number;
  total_clicks: number;
  popular_link: { short_code: string; original_url: string; total_clicks: number } | null;
  recent_links: Array<{ short_code: string; original_url: string; created_at: string; total_clicks: number }>;
  recent_clicks: Array<{ short_code: string; timestamp: string; browser: string; operating_system: string; country: string }>;
}

interface LinkStats {
  short_code: string;
  original_url: string;
  created_at: string;
  total_clicks: number;
  clicks_today: number;
  clicks_this_week: number;
  clicks_this_month: number;
  first_click: string | null;
  last_click: string | null;
  analytics: {
    browsers: Array<{ name: string; count: number }>;
    os: Array<{ name: string; count: number }>;
    countries: Array<{ name: string; count: number }>;
    referrers: Array<{ name: string; count: number }>;
    clicks_by_day: Array<{ date: string; count: number }>;
  };
}

export default function Analytics({ selectedCode, setSelectedCode }: AnalyticsProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [globalStats, setGlobalStats] = useState<GlobalStats | null>(null);
  const [linkStats, setLinkStats] = useState<LinkStats | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Load global stats or selected code stats
  useEffect(() => {
    if (selectedCode) {
      fetchLinkStats(selectedCode);
      setSearchQuery(selectedCode);
    } else {
      fetchGlobalStats();
    }
  }, [selectedCode]);

  const fetchGlobalStats = async () => {
    setLoading(true);
    setError("");
    setLinkStats(null);
    try {
      const res = await fetch("/api/stats");
      if (!res.ok) throw new Error("Failed to load database statistics");
      const data = await res.json();
      setGlobalStats(data);
    } catch (err: any) {
      setError(err.message || "An error occurred fetching statistics");
    } finally {
      setLoading(false);
    }
  };

  const fetchLinkStats = async (code: string) => {
    setLoading(true);
    setError("");
    setGlobalStats(null);
    try {
      const res = await fetch(`/api/stats/${code}`);
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error(`Short code "/${code}" not found.`);
        }
        throw new Error("Failed to load statistics for this link");
      }
      const data = await res.json();
      setLinkStats(data);
    } catch (err: any) {
      setError(err.message || "An error occurred fetching statistics");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = searchQuery.replace(/^https?:\/\/[^\/]+\//, "").trim();
    if (!cleanCode) return;
    setSelectedCode(cleanCode);
  };

  const handleBackToGlobal = () => {
    setSelectedCode("");
    setSearchQuery("");
    setLinkStats(null);
  };

  // CSV Export utility
  const exportToCSV = () => {
    if (!linkStats) return;

    const data = [
      ["Metric", "Value"],
      ["Short Code", `/${linkStats.short_code}`],
      ["Original URL", linkStats.original_url],
      ["Created At", linkStats.created_at],
      ["Total Clicks", linkStats.total_clicks],
      ["Clicks Today", linkStats.clicks_today],
      ["Clicks This Week", linkStats.clicks_this_week],
      ["Clicks This Month", linkStats.clicks_this_month],
      ["First Click", linkStats.first_click || "N/A"],
      ["Last Click", linkStats.last_click || "N/A"],
      [],
      ["Browser", "Clicks"],
      ...linkStats.analytics.browsers.map(item => [item.name, item.count]),
      [],
      ["Operating System", "Clicks"],
      ...linkStats.analytics.os.map(item => [item.name, item.count]),
      [],
      ["Country", "Clicks"],
      ...linkStats.analytics.countries.map(item => [item.name, item.count]),
      [],
      ["Referrer", "Clicks"],
      ...linkStats.analytics.referrers.map(item => [item.name, item.count])
    ];

    const csvContent = "data:text/csv;charset=utf-8," 
      + data.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(",")).join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `linklens_${linkStats.short_code}_analytics.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Render Custom Premium SVG Bar Chart
  const renderSVGChart = (data: Array<{ date: string; count: number }>) => {
    const chartHeight = 180;
    const chartWidth = 500;
    const paddingLeft = 40;
    const paddingRight = 10;
    const paddingTop = 20;
    const paddingBottom = 30;

    const width = chartWidth - paddingLeft - paddingRight;
    const height = chartHeight - paddingTop - paddingBottom;

    if (!data || data.length === 0) {
      return (
        <div className="flex h-44 items-center justify-center rounded-xl bg-gray-50 border border-gray-100 text-xs text-gray-400 font-medium">
          No click data recorded yet for the last 14 days
        </div>
      );
    }

    // Ensure we show at least 7 items for aesthetics
    const chartData = [...data];
    while (chartData.length < 7) {
      const firstDate = chartData[0] ? new Date(chartData[0].date) : new Date();
      const prevDate = new Date(firstDate.getTime() - 24 * 60 * 60 * 1000);
      chartData.unshift({
        date: prevDate.toISOString().split("T")[0],
        count: 0
      });
    }

    const counts = chartData.map((d) => d.count);
    const maxVal = Math.max(...counts, 5); // Minimum peak scale of 5 clicks
    
    // Y-Axis markers
    const yTicks = [0, Math.round(maxVal / 2), maxVal];
    const barWidth = Math.max(5, (width / chartData.length) - 10);
    const stepX = width / chartData.length;

    return (
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full min-w-[450px]">
          <defs>
            <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
          </defs>
          
          {/* Horizontal Gridlines */}
          {yTicks.map((tick, i) => {
            const y = paddingTop + height - (tick / maxVal) * height;
            return (
              <g key={i}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={chartWidth - paddingRight}
                  y2={y}
                  stroke="#f1f5f9"
                  strokeWidth="1.5"
                />
                <text
                  x={paddingLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-gray-400 text-[10px] font-semibold"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* Render Bars */}
          {chartData.map((d, i) => {
            const barHeight = (d.count / maxVal) * height;
            const x = paddingLeft + (i * stepX) + (stepX - barWidth) / 2;
            const y = paddingTop + height - barHeight;
            
            // Format date string (e.g. Jun 26)
            const dateObj = new Date(d.date + "T00:00:00");
            const dateStr = dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" });

            return (
              <g key={i} className="group cursor-pointer">
                <title>{`${d.count} clicks on ${dateStr}`}</title>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  fill="url(#barGrad)"
                  rx="4"
                  ry="4"
                  className="transition-all duration-300 hover:brightness-105"
                />
                {/* Invisible hover area for wider target */}
                <rect
                  x={x - 2}
                  y={paddingTop}
                  width={barWidth + 4}
                  height={height}
                  fill="transparent"
                />
                {/* Date Label (Only show some to avoid cluttering) */}
                {(chartData.length < 10 || i % 2 === 0) && (
                  <text
                    x={x + barWidth / 2}
                    y={chartHeight - paddingBottom + 16}
                    textAnchor="middle"
                    className="fill-gray-400 text-[9px] font-semibold"
                  >
                    {dateStr}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  };

  const getCountryName = (code: string) => {
    // Basic country code translator or just return code
    if (code === "Unknown") return "Direct / VPN";
    try {
      const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
      return regionNames.of(code) || code;
    } catch (e) {
      return code;
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      {/* Search Header */}
      <div className="flex flex-col gap-6 border-b border-gray-100 pb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Analytics Dashboard</h2>
          <p className="text-sm text-gray-500 mt-1">
            {selectedCode ? `Viewing details for /${selectedCode}` : "Observe performance across the database."}
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="relative w-full max-w-sm">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            required
            placeholder="Search by short code..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="block w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-20 text-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/5 placeholder:text-gray-400"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1.5 rounded-lg bg-blue-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-blue-700"
          >
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600 font-semibold flex items-center justify-between">
          <span>{error}</span>
          {!selectedCode && <button onClick={fetchGlobalStats} className="underline text-xs">Retry</button>}
          {selectedCode && <button onClick={handleBackToGlobal} className="underline text-xs">Back to Global Stats</button>}
        </div>
      )}

      {loading && (
        <div className="flex h-64 flex-col items-center justify-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
          <span className="text-sm text-gray-400 font-semibold">Loading stats...</span>
        </div>
      )}

      {/* 1. VIEWING GLOBAL DATABASE STATS */}
      {!loading && !error && globalStats && (
        <div className="mt-8 space-y-8 animate-fade-in">
          {/* Quick Metrics */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Links Created</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900">{globalStats.total_links}</span>
                <span className="text-xs text-gray-500">shortened</span>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Clicks Tracked</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-bold text-gray-900">{globalStats.total_clicks}</span>
                <span className="text-xs text-gray-500">visits</span>
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Most Popular Link</span>
              {globalStats.popular_link ? (
                <div className="mt-2">
                  <span className="text-lg font-bold text-blue-600 block truncate hover:underline cursor-pointer" onClick={() => setSelectedCode(globalStats.popular_link!.short_code)}>
                    /{globalStats.popular_link.short_code}
                  </span>
                  <span className="text-xs text-gray-400 block truncate mt-0.5">
                    {globalStats.popular_link.total_clicks} clicks &bull; {globalStats.popular_link.original_url}
                  </span>
                </div>
              ) : (
                <div className="mt-2 text-sm text-gray-400 font-medium">No click stats yet</div>
              )}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {/* Recent Shortened Links */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <PlusCircle className="h-4 w-4 text-blue-500" />
                <span>Recent Links Created</span>
              </h3>
              {globalStats.recent_links.length > 0 ? (
                <div className="divide-y divide-gray-50">
                  {globalStats.recent_links.map((link) => (
                    <div key={link.short_code} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1 pr-3">
                        <button
                          onClick={() => setSelectedCode(link.short_code)}
                          className="text-sm font-bold text-gray-800 hover:text-blue-600 text-left block"
                        >
                          /{link.short_code}
                        </button>
                        <span className="text-xs text-gray-400 truncate block mt-0.5">{link.original_url}</span>
                      </div>
                      <span className="text-xs font-semibold text-gray-600 bg-gray-50 rounded-md px-2 py-1">
                        {link.total_clicks} clicks
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-gray-400">No links shortened yet.</div>
              )}
            </div>

            {/* Recent Clicks activity log */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-blue-500 animate-pulse-subtle" />
                <span>Live Click Stream</span>
              </h3>
              {globalStats.recent_clicks.length > 0 ? (
                <div className="divide-y divide-gray-50">
                  {globalStats.recent_clicks.map((click, i) => (
                    <div key={i} className="flex items-center justify-between py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1 pr-3">
                        <span className="text-xs font-bold text-gray-700">
                          Visit on <button onClick={() => setSelectedCode(click.short_code)} className="text-blue-600 hover:underline">/{click.short_code}</button>
                        </span>
                        <span className="text-[10px] text-gray-400 block mt-0.5">
                          {click.browser} on {click.operating_system}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-semibold text-gray-600 block">
                          {click.country === "Unknown" ? "VPN/Direct" : click.country}
                        </span>
                        <span className="text-[9px] text-gray-400 block">
                          {new Date(click.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-gray-400">No visitor clicks recorded yet.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. VIEWING DETAILED STATS FOR SPECIFIC SHORT CODE */}
      {!loading && !error && linkStats && (
        <div className="mt-8 space-y-8 animate-fade-in">
          {/* Header row with back navigation and CSV export */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-gray-50 rounded-2xl p-4 border border-gray-100">
            <div className="min-w-0">
              <button
                onClick={handleBackToGlobal}
                className="flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-900 mb-1"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Global Stats</span>
              </button>
              <h3 className="text-lg font-bold text-gray-900 truncate">
                Stats for: <a href={`/${linkStats.short_code}`} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">/{linkStats.short_code}</a>
              </h3>
              <span className="text-xs text-gray-400 block truncate mt-0.5">
                Destination: {linkStats.original_url}
              </span>
            </div>

            <button
              onClick={exportToCSV}
              className="flex items-center gap-1.5 rounded-xl bg-white border border-gray-200 px-4 py-2 text-xs font-bold text-gray-700 shadow-sm transition hover:bg-gray-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          {/* Core Metrics Cards */}
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Eye className="h-3.5 w-3.5 text-blue-500" />
                <span>Total Clicks</span>
              </span>
              <span className="text-3xl font-extrabold text-gray-900 block mt-2">{linkStats.total_clicks}</span>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                <span>Clicks Today</span>
              </span>
              <span className="text-3xl font-extrabold text-gray-900 block mt-2">{linkStats.clicks_today}</span>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                <span>This Week</span>
              </span>
              <span className="text-3xl font-extrabold text-gray-900 block mt-2">{linkStats.clicks_this_week}</span>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                <span>This Month</span>
              </span>
              <span className="text-3xl font-extrabold text-gray-900 block mt-2">{linkStats.clicks_this_month}</span>
            </div>
          </div>

          {/* First/Last click logs */}
          <div className="grid gap-4 sm:grid-cols-2 text-xs text-gray-500">
            <div className="bg-white border border-gray-100 rounded-xl p-3.5 shadow-sm">
              <span className="font-semibold text-gray-400 uppercase tracking-wider block text-[10px]">Created At</span>
              <span className="text-gray-700 font-semibold block mt-1">
                {new Date(linkStats.created_at).toLocaleString()}
              </span>
            </div>
            <div className="bg-white border border-gray-100 rounded-xl p-3.5 shadow-sm">
              <span className="font-semibold text-gray-400 uppercase tracking-wider block text-[10px]">Activity Log</span>
              <span className="text-gray-700 font-semibold block mt-1 truncate">
                {linkStats.first_click 
                  ? `First: ${new Date(linkStats.first_click).toLocaleString()} | Last: ${new Date(linkStats.last_click!).toLocaleString()}`
                  : "No visits recorded yet"}
              </span>
            </div>
          </div>

          {/* SVG Chart Panel */}
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <BarChart2 className="h-4 w-4 text-blue-500" />
                <span>Click History (Last 14 Days)</span>
              </h3>
            </div>
            {renderSVGChart(linkStats.analytics.clicks_by_day)}
          </div>

          {/* Demographics Distributions Grid */}
          <div className="grid gap-6 sm:grid-cols-2">
            
            {/* Top Countries */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <Globe className="h-4 w-4 text-blue-500" />
                <span>Top Countries</span>
              </h3>
              {linkStats.analytics.countries.length > 0 ? (
                <div className="space-y-3.5">
                  {linkStats.analytics.countries.slice(0, 5).map((item, index) => {
                    const pct = Math.round((item.count / linkStats.total_clicks) * 100);
                    return (
                      <div key={index} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-gray-700">{getCountryName(item.name)}</span>
                          <span className="text-gray-400">{item.count} clicks ({pct}%)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-gray-100">
                          <div className="h-2 rounded-full bg-blue-500" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-gray-400">No geo data found.</div>
              )}
            </div>

            {/* Referrer Distribution */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <Link2 className="h-4 w-4 text-blue-500" />
                <span>Top Referrers</span>
              </h3>
              {linkStats.analytics.referrers.length > 0 ? (
                <div className="space-y-3.5">
                  {linkStats.analytics.referrers.slice(0, 5).map((item, index) => {
                    const pct = Math.round((item.count / linkStats.total_clicks) * 100);
                    return (
                      <div key={index} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span className="text-gray-700 truncate max-w-[200px]">{item.name}</span>
                          <span className="text-gray-400">{item.count} clicks ({pct}%)</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-gray-100">
                          <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${pct}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-gray-400">No referral data found.</div>
              )}
            </div>

            {/* Browser Distribution */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-blue-500" />
                <span>Top Browsers</span>
              </h3>
              {linkStats.analytics.browsers.length > 0 ? (
                <div className="space-y-3">
                  {linkStats.analytics.browsers.map((item, index) => (
                    <div key={index} className="flex items-center justify-between border-b border-gray-50 pb-2.5 last:border-b-0 last:pb-0 text-xs font-semibold">
                      <span className="text-gray-700">{item.name}</span>
                      <span className="text-gray-500">{item.count} visits</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-gray-400">No browser analytics.</div>
              )}
            </div>

            {/* OS Distribution */}
            <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                <Laptop className="h-4 w-4 text-blue-500" />
                <span>Top Operating Systems</span>
              </h3>
              {linkStats.analytics.os.length > 0 ? (
                <div className="space-y-3">
                  {linkStats.analytics.os.map((item, index) => (
                    <div key={index} className="flex items-center justify-between border-b border-gray-50 pb-2.5 last:border-b-0 last:pb-0 text-xs font-semibold">
                      <span className="text-gray-700">{item.name}</span>
                      <span className="text-gray-500">{item.count} visits</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-gray-400">No OS analytics.</div>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
