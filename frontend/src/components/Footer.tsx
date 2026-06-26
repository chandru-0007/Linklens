import { Link2 } from "lucide-react";

export default function Footer() {
  return (
    <footer className="w-full border-t border-gray-100 bg-white py-8 mt-auto">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          {/* Logo */}
          <div className="flex items-center gap-2 text-sm text-gray-500 font-semibold">
            <Link2 className="h-4 w-4 text-blue-500 rotate-45" />
            <span>LinkLens &copy; {new Date().getFullYear()}</span>
          </div>

          {/* Stack */}
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-gray-400">
            <span>Built with:</span>
            <span className="hover:text-gray-600 transition">Cloudflare Workers</span>
            <span>&bull;</span>
            <span className="hover:text-gray-600 transition">D1 Database</span>
            <span>&bull;</span>
            <span className="hover:text-gray-600 transition">KV Cache</span>
            <span>&bull;</span>
            <span className="hover:text-gray-600 transition">React &amp; Tailwind</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
