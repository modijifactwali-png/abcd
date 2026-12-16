import { Link } from '../lib/router';
import { CATEGORIES, TOOL_MAP, TOOLS, type ToolSlug } from '../data/toolsCatalog';
import { SITE_CONFIG } from '../config/siteConfig';
import { openCookiePreferences } from '../lib/cookieConsent';
import { BrandLogo } from './BrandLogo';

const FOOTER_PRIORITY_SLUGS: ToolSlug[] = [
  'chat-with-pdf',
  'ai-resume-builder',
  'image-compressor',
  'image-to-pdf',
  'pdf-merger',
  'pdf-ocr',
  'invoice-generator',
  'loan-emi-calculator',
  'json-formatter',
];

export function Footer() {
  const popularTools = FOOTER_PRIORITY_SLUGS.map((slug) => TOOL_MAP[slug]).filter(Boolean);

  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand column */}
          <div className="lg:col-span-4">
            <Link
              to="/"
              className="inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 transition-opacity hover:opacity-90"
              aria-label="Toolixoo Home"
            >
              <BrandLogo />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#64748B]">
              {SITE_CONFIG.tagline} Practical, privacy-conscious online tools built to run directly inside your web browser—free to use with no account required.
            </p>
            <p className="mt-4 text-xs text-[#64748B]">
              Client-side processing · Free access · No registration
            </p>
          </div>

          {/* Categories column */}
          <div className="lg:col-span-3">
            <h2 className="text-sm font-bold text-[#0F172A]">Tool Categories</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#64748B]">
              {CATEGORIES.map((category) => (
                <li key={category.id}>
                  <Link
                    to={category.path}
                    className="hover:text-[#2563EB] transition-colors"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/all-tools/"
                  className="font-medium text-[#2563EB] hover:text-[#1D4ED8] transition-colors"
                >
                  Browse All {TOOLS.length} Tools
                </Link>
              </li>
            </ul>
          </div>

          {/* Popular Tools column */}
          <div className="lg:col-span-3">
            <h2 className="text-sm font-bold text-[#0F172A]">Popular Tools</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#64748B]">
              {popularTools.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    to={tool.path}
                    className="hover:text-[#2563EB] transition-colors"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Legal column */}
          <div className="lg:col-span-2">
            <h2 className="text-sm font-bold text-[#0F172A]">Company &amp; Legal</h2>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#64748B]">
              <li>
                <Link to="/guides/" className="font-medium text-[#2563EB] hover:text-[#1D4ED8] transition-colors">
                  Guides &amp; Tutorials
                </Link>
              </li>
              <li>
                <Link to="/about/" className="hover:text-[#2563EB] transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact/" className="hover:text-[#2563EB] transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/faq/" className="hover:text-[#2563EB] transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy/" className="hover:text-[#2563EB] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms/" className="hover:text-[#2563EB] transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/disclaimer/" className="hover:text-[#2563EB] transition-colors">
                  Disclaimer
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openCookiePreferences}
                  className="hover:text-[#2563EB] transition-colors cursor-pointer text-left"
                >
                  Cookie Settings
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {SITE_CONFIG.copyrightYear} {SITE_CONFIG.brandName}. All rights reserved.
          </p>
          <p>
            Browser tools process files locally on your device; AI Hub tools run statelessly with zero document storage.
          </p>
        </div>
      </div>
    </footer>
  );
}
