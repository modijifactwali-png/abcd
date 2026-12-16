import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ArrowRight,
  ExternalLink,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { CATEGORIES, TOOLS } from '../data/toolsCatalog';
import { Link } from '../lib/router';
import { useSEO } from '../lib/seo';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useToast } from '../lib/toast';

function LegalShell({
  title,
  subtitle,
  path,
  seoTitle,
  seoDescription,
  faqs,
  framed = true,
  children,
}: {
  title: string;
  subtitle: string;
  path: string;
  seoTitle: string;
  seoDescription: string;
  faqs?: Array<{ question: string; answer: string }>;
  framed?: boolean;
  children: React.ReactNode;
}) {
  const breadcrumbs = [
    { name: 'Home', path: '/' },
    { name: title, path },
  ];

  useSEO({
    title: seoTitle,
    description: seoDescription,
    path,
    breadcrumbs,
    faqs,
  });

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Breadcrumbs items={breadcrumbs} />
      <header className="mb-8 border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-[#475569]">{subtitle}</p>
      </header>
      {framed ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 lg:p-10">
          <div className="max-w-3xl space-y-8 text-sm leading-relaxed text-[#334155]">
            {children}
          </div>
        </div>
      ) : (
        <div className="space-y-8 text-sm leading-relaxed text-[#334155]">{children}</div>
      )}
    </article>
  );
}

export function AboutPage() {
  return (
    <LegalShell
      title="About Toolixoo"
      subtitle={`An independent, privacy-first suite of ${TOOLS.length} free browser-based utilities and practical digital guides built to help students, professionals, and creators finish everyday work safely without uploads or sign-up walls.`}
      path="/about/"
      seoTitle="About Toolixoo — Free Browser-Local Tools & Mission"
      seoDescription={`Discover how Toolixoo builds ${TOOLS.length} free browser-local and AI tools plus practical guides—fast, private, and no login.`}
    >
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#0F172A]">Our Mission</h2>
        <p>
          Routine digital tasks—compressing a passport photo to 100KB for an exam portal, merging PDF documents, checking SSC or UPSC negative marking scores, calculating a home loan EMI, or formatting a JSON payload—should never require installing heavy desktop apps, paying surprise fees, or uploading private documents to unknown servers.
        </p>
        <p>
          Toolixoo brings {TOOLS.length} carefully engineered tools across {CATEGORIES.length} categories alongside original, plain-English how-to guides into one fast, accessible workspace. Every utility is free to open on desktop and mobile browsers, with transparent formulas and predictable output.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#0F172A]">Built for 100% Local Browser Processing</h2>
        <p>
          Unlike traditional cloud converter websites that transmit your photos, PDFs, or videos to remote servers, Toolixoo executes file processing inside your own browser tab using open web standards:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Images &amp; Graphics:</strong> Compression, resizing, cropping, editing, and background removal run locally via the HTML5 Canvas API.
          </li>
          <li>
            <strong>PDF Documents:</strong> Merging, splitting, compression, rotation, watermarking, and PDF-to-JPG conversion execute locally with <code className="font-mono text-xs">pdf-lib</code> and Mozilla PDF.js.
          </li>
          <li>
            <strong>Video &amp; Audio:</strong> Video conversion, trimming, resolution enhancement, and audio extraction run locally via WebGL, HTML5 Canvas, Web Audio API, and MediaRecorder.
          </li>
          <li>
            <strong>Security &amp; Calculators:</strong> Passwords use the hardware-backed Web Crypto API (<code className="font-mono text-xs">crypto.getRandomValues</code>), and exam/financial calculators compute results transparently in browser memory.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#0F172A]">Editorial &amp; Accuracy Standards</h2>
        <p>
          Every calculator formula, exam negative-marking preset, and practical tutorial published on Toolixoo is written and reviewed for clarity and factual accuracy. When exam rules, tax slabs, or browser format standards change, we update both our tools and our accompanying{' '}
          <Link to="/guides/" className="font-semibold text-[#2563EB] hover:underline">
            Guides &amp; Tutorials
          </Link>{' '}
          promptly.
        </p>
        <p>
          Toolixoo is independently operated and supported by non-intrusive advertising so all {TOOLS.length} tools remain 100% free and unlimited without paywalls or watermarks.
        </p>
      </section>

      <section className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-6">
        <h2 className="text-lg font-bold text-[#0F172A]">Explore Toolixoo</h2>
        <p className="mt-2 text-[#64748B]">
          Browse all {CATEGORIES.length} tool categories, read our in-depth guides, or contact our team with suggestions and bug reports.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/all-tools/" className="btn-primary">
            Explore All {TOOLS.length} Tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/guides/" className="btn-secondary">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Read Practical Guides
          </Link>
          <Link to="/contact/" className="btn-secondary">
            Contact Us
          </Link>
        </div>
      </section>
    </LegalShell>
  );
}

export function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Tool Feedback');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 15) {
      setError('Please provide a message of at least 15 characters so we can assist effectively.');
      return;
    }

    setSubmitted(true);
    showToast('Your message has been prepared');
  };

  const mailtoHref = `mailto:${SITE_CONFIG.contactEmail}?subject=${encodeURIComponent(
    `[Toolixoo] ${topic} from ${name.trim() || 'Visitor'}`
  )}&body=${encodeURIComponent(
    `Name: ${name.trim()}\nEmail: ${email.trim()}\n\n${message.trim()}`
  )}`;

  return (
    <LegalShell
      title="Contact Us"
      subtitle="Have a bug report, exam preset update, privacy inquiry, or suggestion for a new tool or guide? Reach out directly to the Toolixoo team."
      path="/contact/"
      seoTitle="Contact Toolixoo — Feedback, Corrections & Support"
      seoDescription="Contact Toolixoo for new tool ideas, bug reports, guide corrections, or privacy questions. Reach our team directly for fast, helpful support."
      framed={false}
    >
      <div className="grid gap-8 md:grid-cols-12">
        <div className="md:col-span-7">
          {submitted ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 text-[#16A34A] shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-bold text-[#0F172A]">
                    Message Validated &amp; Ready to Send
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    Because Toolixoo is a privacy-first browser platform without third-party form trackers, click below to open your email client pre-filled with your message, or email us directly at{' '}
                    <strong className="text-[#0F172A]">{SITE_CONFIG.contactEmail}</strong>.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <a href={mailtoHref} className="btn-primary">
                  Open in Email Client
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName('');
                    setEmail('');
                    setMessage('');
                  }}
                  className="btn-secondary"
                >
                  Write Another Message
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="surface-card rounded-xl p-6 space-y-4"
            >
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#0F172A]">
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jordan Taylor"
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-[#0F172A]">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="contact-topic" className="block text-xs font-semibold text-[#0F172A]">
                  Topic
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="input-field mt-1.5"
                >
                  <option value="Tool Feedback">Tool Feedback</option>
                  <option value="Bug Report">Bug Report</option>
                  <option value="New Tool or Guide Request">New Tool or Guide Request</option>
                  <option value="Privacy, Copyright or Legal Inquiry">Privacy, Copyright or Legal Inquiry</option>
                </select>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-xs font-semibold text-[#0F172A]">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tell us which tool or guide you were using and how we can help..."
                  className="input-field mt-1.5"
                />
              </div>

              <button type="submit" className="btn-primary w-full py-2.5">
                Prepare Message
              </button>
            </form>
          )}
        </div>

        <aside className="space-y-4 md:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">Direct Support Email</h2>
            <p className="text-xs text-[#64748B]">
              For general support, bug reports, editorial feedback, or privacy/legal notices:
            </p>
            <a
              href={`mailto:${SITE_CONFIG.contactEmail}`}
              className="inline-block font-mono text-sm font-semibold text-[#2563EB] hover:underline"
            >
              {SITE_CONFIG.contactEmail}
            </a>
            <p className="text-[11px] text-[#64748B]">
              Typical response window: 1–2 business days.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">Before Reporting a File Issue</h2>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Please do not attach confidential PDFs, ID photos, or private passwords to support emails. Instead, mention your browser version, file format, approximate size, and the exact message displayed.
            </p>
          </div>
        </aside>
      </div>
    </LegalShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      subtitle="Transparent, plain-language explanation of how Toolixoo handles local file processing, browser storage, cookies, Google AdSense advertising, and your privacy rights."
      path="/privacy-policy/"
      seoTitle="Privacy Policy — Local Browser Processing | Toolixoo"
      seoDescription="Read Toolixoo's Privacy Policy covering 100% browser-local file processing, cookies, Google AdSense disclosures, opt-out controls, and privacy rights."
    >
      <p className="text-xs text-[#64748B]">
        Effective &amp; Last Updated: {new Date().getFullYear()} · Applies to{' '}
        <span className="font-mono">{SITE_CONFIG.productionUrl}</span>
      </p>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">1. Local In-Browser File Processing &amp; Stateless AI Tools</h2>
        <p>
          All non-AI tools across Toolixoo—including Image, PDF, Video, Audio, Calculator, Developer, Text, and Business utilities—execute 100% locally inside your web browser. Toolixoo does <strong>not</strong> upload your images, videos, audio tracks, PDF documents, invoices, or passwords to our servers when you use local tools; closing or refreshing your tab clears browser memory.
        </p>
        <p>
          When you explicitly click Generate or Ask inside the{' '}
          <Link to="/ai-tools/" className="font-semibold text-[#2563EB] hover:underline">
            AI Tools Hub
          </Link>{' '}
          (such as Chat with PDF, AI Resume Builder, AI Email Writer, AI Meeting Notes, AI Text Summarizer, or AI Grammar Assistant), document parsing and PDF export still happen locally in your browser, and only the text prompt you submit is transmitted over encrypted HTTPS to our stateless server-side AI endpoint. We do not store prompts, documents, or user accounts.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">2. Information We Do Not Collect</h2>
        <p>
          Toolixoo requires no user registration, login, or payment subscription. Accordingly, we do not collect account passwords, government ID numbers, payment card details, or personal document archives. If you voluntarily contact us by email, we use your email address solely to respond to your inquiry.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">3. Cookies, Consent Controls &amp; Local Browser Storage</h2>
        <p>
          Toolixoo uses lightweight browser storage (<code className="font-mono text-xs">localStorage</code>) strictly on your device to remember:
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Your chosen Light or Dark theme preference (<code className="font-mono text-xs">toolixoo_theme</code>).</li>
          <li>Your recently opened tools list on the current device (which you can clear with one click on the homepage).</li>
          <li>Your cookie &amp; privacy consent preference (<code className="font-mono text-xs">toolixoo_cookie_consent</code>) for Google Consent Mode.</li>
        </ul>
        <p>
          You can review, update, or withdraw your cookie preferences at any time by clicking <strong>Cookie Settings</strong> in the website footer, or by clearing/blocking cookies in your browser&rsquo;s privacy settings.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">
          4. Google AdSense &amp; Third-Party Advertising Cookies
        </h2>
        <p>
          To keep all {TOOLS.length} utilities and educational guides completely free for everyone, Toolixoo uses <strong>Google AdSense</strong> and may work with Google-certified third-party advertising vendors to display advertisements.
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong>Third-party vendors, including Google, use cookies</strong> to serve ads based on a visitor&rsquo;s prior visits to Toolixoo or other websites on the Internet.
          </li>
          <li>
            Google&rsquo;s use of advertising cookies (including the Google AdSense / DoubleClick cookie) enables Google and its partners to serve ads to users based on their visit to Toolixoo and/or other sites across the web.
          </li>
          <li>
            <strong>How to Opt Out of Personalized Advertising:</strong> You may opt out of personalized advertising at any time by visiting{' '}
            <a
              href="https://adssettings.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-[#2563EB] hover:underline"
            >
              Google Ads Settings
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            . Alternatively, you can opt out of a third-party vendor&rsquo;s use of cookies for personalized advertising by visiting{' '}
            <a
              href="https://optout.aboutads.info/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-[#2563EB] hover:underline"
            >
              www.aboutads.info
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            .
          </li>
          <li>
            To learn more about how Google collects and processes data on partner websites, please review{' '}
            <a
              href="https://policies.google.com/technologies/partner-sites"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-[#2563EB] hover:underline"
            >
              How Google uses data when you use our partners&rsquo; sites or apps
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            .
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">5. Standard Web Server Logs</h2>
        <p>
          Like all websites, our web hosting infrastructure may automatically record basic non-file server access logs (such as IP address, browser type, referring URL, requested page path, and timestamp) strictly to deliver web pages reliably, diagnose technical errors, and prevent automated abuse.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">
          6. EEA/UK (GDPR), California (CCPA/CPRA) &amp; Children&rsquo;s Privacy
        </h2>
        <p>
          Visitors in the European Economic Area (EEA), the United Kingdom, Switzerland, and US states with privacy legislation (including California) have the right to request information about personal data collected, choose Essential Only / non-personalized advertising via our Cookie Consent banner or the footer <strong>Cookie Settings</strong> link, and withdraw consent at any time.
        </p>
        <p>
          Toolixoo is a general-audience productivity website and does not knowingly collect personal information from children under 13 years of age.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">7. Contact Us About Privacy</h2>
        <p>
          If you have any questions or privacy requests regarding this policy, please contact us via our{' '}
          <Link to="/contact/" className="font-semibold text-[#2563EB] hover:underline">
            Contact page
          </Link>{' '}
          or by email at{' '}
          <a
            href={`mailto:${SITE_CONFIG.contactEmail}`}
            className="font-mono text-xs font-semibold text-[#2563EB] hover:underline"
          >
            {SITE_CONFIG.contactEmail}
          </a>
          .
        </p>
      </section>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      subtitle="Clear terms governing your access to and use of the Toolixoo website, browser-based online tools, and published guides."
      path="/terms/"
      seoTitle="Terms of Service — Free Online Tools | Toolixoo"
      seoDescription="Review Toolixoo's Terms of Service covering free tool usage, authorized file processing, intellectual property, and browser-based availability."
    >
      <p className="text-xs text-[#64748B]">Last updated: {new Date().getFullYear()}</p>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">1. Acceptance of Terms</h2>
        <p>
          By accessing or using Toolixoo (<span className="font-mono text-xs">{SITE_CONFIG.productionUrl}</span>), you agree to these Terms of Service and our{' '}
          <Link to="/privacy-policy/" className="font-semibold text-[#2563EB] hover:underline">
            Privacy Policy
          </Link>
          . If you do not agree with these terms, please discontinue use of the website.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">2. Free Use &amp; Acceptable Conduct</h2>
        <p>
          Toolixoo provides free online utilities and educational articles for lawful personal, academic, and commercial productivity. You agree not to disrupt, overload, scrape excessively, or attempt to compromise the security or availability of the platform.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">3. Authorized User Files &amp; Intellectual Property</h2>
        <p>
          You retain full ownership and legal responsibility for any images, videos, PDFs, text, or data you process using Toolixoo tools. You agree to process only files and media that you own or have explicit legal permission to edit, convert, or modify. Always keep backup copies of important original files before converting or editing them.
        </p>
        <p>
          All original Toolixoo website code, interface design, and editorial guides are the intellectual property of Toolixoo and may not be republished verbatim without permission.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">4. No Warranty</h2>
        <p>
          Toolixoo is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind, whether express or implied. While we carefully test every calculator, converter, and guide for accuracy, you should independently verify outputs used for official exam applications, tax filings, legal filings, financial commitments, or medical decisions.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">5. Changes to Terms</h2>
        <p>
          We may update these Terms periodically to reflect new utilities, policy requirements, or legal updates. Continued use of Toolixoo after updates are published constitutes acceptance of the revised Terms.
        </p>
      </section>
    </LegalShell>
  );
}

export function DisclaimerPage() {
  return (
    <LegalShell
      title="Disclaimer"
      subtitle="Important notices regarding informational accuracy, calculator outputs, browser processing, and third-party advertising on Toolixoo."
      path="/disclaimer/"
      seoTitle="Disclaimer — Calculators & Online Tools | Toolixoo"
      seoDescription="Read the Toolixoo Disclaimer covering calculator accuracy, exam marking scheme verification, browser file processing, and third-party notices."
    >
      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">General Informational &amp; Calculator Notice</h2>
        <p>
          All calculators (including Negative Marking, Loan EMI, SIP, GST, Salary, and Tax calculators), unit converters, file utilities, and editorial guides on Toolixoo are provided for general educational and everyday productivity purposes. They do not constitute official financial, tax, legal, accounting, or exam-authority advice. Always cross-check official exam notifications (SSC, UPSC, RRB, NTA, IBPS) or bank loan sanction documents before making final decisions.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">Verification of Processed Files</h2>
        <p>
          Browser-based file processing depends on your device hardware, browser codec support, and input file structure. Always inspect downloaded images, merged or compressed PDFs, exported videos, and generated QR codes before submitting them to official portals or printing them.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">Third-Party Advertisements &amp; External Links</h2>
        <p>
          Toolixoo may display advertisements served by Google AdSense and link to external reference documentation (such as Google Ads Settings). Toolixoo does not control or endorse the products, services, or privacy practices of external advertisers or third-party websites.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">Security &amp; Passwords</h2>
        <p>
          While our Password Generator uses the browser Web Crypto API for strong randomness, overall account security also depends on keeping your device free of malware, storing credentials safely in a trusted password manager, and enabling two-factor authentication wherever supported.
        </p>
      </section>
    </LegalShell>
  );
}

const GENERAL_FAQS = [
  {
    question: 'Do I need to create an account or pay to use Toolixoo?',
    answer: `No. All ${TOOLS.length} tools and guides on Toolixoo are completely free to access immediately with no registration, credit card, trial limits, or software download.`,
  },
  {
    question: 'Where are my uploaded images, videos, and PDFs processed?',
    answer:
      'Directly inside your web browser. Toolixoo uses HTML5 Canvas, WebGL, MediaRecorder, pdf-lib, PDF.js, and client-side JavaScript so your files never leave your device.',
  },
  {
    question: 'Why are there file size recommendations on Image and PDF tools?',
    answer:
      'Because processing runs locally inside your browser memory, keeping individual images under 25 MB and PDFs under 50 MB ensures fast processing without slowing down mobile devices or laptops.',
  },
  {
    question: 'How does Toolixoo stay 100% free without paywalls?',
    answer:
      'Because files run locally on your own browser rather than expensive cloud conversion servers, our hosting costs stay low and are supported by non-intrusive Google AdSense advertising.',
  },
  {
    question: 'How secure is the Password Generator?',
    answer:
      'It uses window.crypto.getRandomValues() with rejection sampling to avoid modulo bias—never Math.random(). Generated passwords exist only in local page memory.',
  },
  {
    question: 'Which browsers are supported?',
    answer:
      'Toolixoo works across modern versions of Google Chrome, Apple Safari, Microsoft Edge, and Mozilla Firefox on desktop, tablet, and mobile devices.',
  },
];

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <LegalShell
      title="Frequently Asked Questions"
      subtitle="Clear answers to common questions about Toolixoo privacy, local browser processing, supported formats, and free access."
      path="/faq/"
      seoTitle="Toolixoo FAQ — Privacy, Speed & Free Online Tools"
      seoDescription={`Get quick answers about Toolixoo's ${TOOLS.length} free browser-local tools, zero file uploads, supported PDF, image, and video formats, and instant no-login access.`}
      faqs={GENERAL_FAQS}
      framed={false}
    >
      <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {GENERAL_FAQS.map((item, idx) => {
          const isOpen = openIdx === idx;
          const panelId = `general-faq-panel-${idx}`;
          return (
            <div key={idx}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-6 py-4.5 text-left text-sm font-semibold text-[#0F172A] hover:bg-slate-50/70 transition-colors cursor-pointer"
              >
                <span>{item.question}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? 'rotate-180 text-[#2563EB]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div
                  id={panelId}
                  className="px-6 pb-5 text-sm leading-relaxed text-[#475569]"
                >
                  {item.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 text-[#16A34A] shrink-0" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Still have a question?</h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Browse our in-depth Guides or send us a note on our contact page.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/guides/" className="btn-secondary">
            Read Guides
          </Link>
          <Link to="/contact/" className="btn-primary">
            Contact Support
          </Link>
        </div>
      </div>
    </LegalShell>
  );
}
