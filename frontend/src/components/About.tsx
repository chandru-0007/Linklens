import { Database, Zap, Shield, Cpu } from "lucide-react";

export default function About() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 animate-fade-in space-y-12">
      {/* Page Header */}
      <div className="text-center">
        <h2 className="text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
          About LinkLens
        </h2>
        <p className="mt-4 text-base text-gray-500 max-w-xl mx-auto">
          An ultra-fast, serverless URL shortener and analytics engine powered by Cloudflare's global edge network.
        </p>
      </div>

      {/* Architecture Cards Grid */}
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm flex gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Cpu className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Cloudflare Workers</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">
              Handles incoming requests and API routes within milliseconds from edge locations closest to the user, bypassing traditional centralized hosting delays.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm flex gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Database className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Cloudflare D1</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">
              A distributed SQLite database integrated into the Cloudflare Worker environment, used for storing shortened URLs and structured click logs.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm flex gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
            <Zap className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Cloudflare KV</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">
              A key-value data store used to track visitor IP addresses and timestamps for the 10 request-per-minute API rate limits.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm flex gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider">Edge-level Security</h3>
            <p className="mt-2 text-sm text-gray-500 leading-relaxed">
              Validates all input URLs, escapes user entries, blocks malicious protocol handlers (`javascript:`, `data:`), and leverages prepared statements to mitigate SQL injection risk.
            </p>
          </div>
        </div>
      </div>

      {/* How it works workflow */}
      <div className="rounded-2xl border border-gray-100 bg-gray-50/50 p-6 md:p-8 space-y-6">
        <h3 className="text-lg font-bold text-gray-900 border-b border-gray-100 pb-3">How LinkLens Works</h3>
        
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">1</div>
            <div>
              <h4 className="text-sm font-bold text-gray-800">Shortening a Link</h4>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                When you input a URL, the app checks if the URL is valid, enforces the rate limits via KV, and generates a random 6-character code (or stores your custom alias).
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">2</div>
            <div>
              <h4 className="text-sm font-bold text-gray-800">Redirection & Click Capture</h4>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                When a visitor accesses a shortened link, the request is intercepted by the Worker. The Worker queries D1 for the target destination, runs checks for expiration or password protection, writes visitor metrics (User-Agent, country, referrer, IP), and triggers an HTTP 302 redirect.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">3</div>
            <div>
              <h4 className="text-sm font-bold text-gray-800">Interactive Analytics</h4>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                The frontend pulls raw click statistics from the stats API. Daily click frequency is dynamically plotted on our custom SVG graph, while browsers, operating systems, and countries are itemized.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
