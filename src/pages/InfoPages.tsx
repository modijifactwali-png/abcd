import React, { useState } from 'react';
import { CheckCircle2, AlertCircle, ChevronDown, ArrowRight } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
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
      subtitle="A dependable collection of 90 free browser-based utilities designed to simplify everyday digital work without registration or clutter."
      path="/about/"
      seoTitle="About Toolixoo — Free Privacy-Conscious Online Tools"
      seoDescription="Learn about Toolixoo, our commitment to fast browser-based tools, privacy-conscious local file processing, and free access worldwide."
    >
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#0F172A]">Our Mission</h2>
        <p>
          Everyday digital tasks—compressing a photo for a web form, merging two PDF receipts, calculating an exact stacked discount, formatting an API JSON response, or creating a scannable Wi-Fi QR code—should not require downloading bloated desktop utilities or creating throwaway accounts.
        </p>
        <p>
          Toolixoo brings 90 carefully engineered tools into one clean, consistent workspace. Every utility is free to open, responsive on mobile and desktop screens, and built around clear validation and predictable output.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#0F172A]">Built for Local Browser Processing</h2>
        <p>
          Rather than uploading your documents and images to remote servers for conversion, Toolixoo executes core operations inside your own browser session:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Image compression, resizing, format conversion, and cropping run on the HTML5 Canvas API.</li>
          <li>PDF merging and splitting use client-side <code className="font-mono text-xs">pdf-lib</code>, and PDF-to-JPG rendering uses Mozilla PDF.js locally.</li>
          <li>Password generation uses the operating-system-backed Web Crypto API (<code className="font-mono text-xs">crypto.getRandomValues</code>).</li>
          <li>Text counters, case converters, JSON validation, Base64, URL encoding, and unit calculators execute instantaneously in memory.</li>
        </ul>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold text-[#0F172A]">Start Using Toolixoo</h2>
        <p className="mt-2 text-[#64748B]">
          Explore all seven categories or reach out with feedback and tool suggestions.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/all-tools/" className="btn-primary">
            Explore All 90 Tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
      subtitle="Have a bug report, accessibility suggestion, or idea for a new online tool? Reach out to the Toolixoo team."
      path="/contact/"
      seoTitle="Contact Toolixoo — Feedback & Support"
      seoDescription="Contact the Toolixoo team with tool requests, bug reports, privacy inquiries, or general feedback."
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
                    Because Toolixoo is a static privacy-first platform without backend form tracking, click below to open your email client pre-filled with your message, or email us directly at{' '}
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
                  <option value="New Tool Request">New Tool Request</option>
                  <option value="Privacy or Legal Inquiry">Privacy or Legal Inquiry</option>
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
                  placeholder="Tell us which tool you were using and how we can help..."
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
              For general support, bug reports, or legal notices:
            </p>
            <p className="font-mono text-sm font-semibold text-[#2563EB]">
              {SITE_CONFIG.contactEmail}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <h2 className="text-base font-bold text-[#0F172A]">Before Reporting a File Issue</h2>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Please do not attach confidential PDFs or private passwords to support emails. Instead, mention your browser version, file format, and the exact error message displayed.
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
      subtitle="Clear, plain-language explanation of how Toolixoo handles files, inputs, cookies, and optional future advertising or analytics."
      path="/privacy-policy/"
      seoTitle="Privacy Policy — Toolixoo"
      seoDescription="Read the Toolixoo Privacy Policy explaining our client-side file processing, zero document storage, and transparent handling of analytics and advertising."
    >
      <p className="text-xs text-[#64748B]">Last updated: {new Date().getFullYear()}</p>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">1. Local In-Browser File Processing</h2>
        <p>
          All 90 tools on Toolixoo—including Image Compressor, Image Resizer, Image Converter, Image Cropper, PDF Merger, PDF Splitter, PDF to JPG, Word Counter, Case Converter, Text Repeater, JSON Formatter, Base64 Encoder/Decoder, QR Code Generator, Password Generator, Unit Converter, Color Picker, URL Encoder/Decoder, and Calculators—process your files and text inputs locally inside your web browser.
        </p>
        <p>
          Toolixoo does not upload your uploaded images, PDF documents, text drafts, JSON payloads, or generated passwords to our servers, nor do we permanently store copies of your user files.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">2. Information We Do Not Collect</h2>
        <p>
          Because Toolixoo requires no user accounts or sign-ins, we do not collect account passwords, payment card details, or personal document archives.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">3. Standard Hosting Logs &amp; Optional Analytics</h2>
        <p>
          Like standard websites, our web hosting provider may record basic server access metadata (such as IP address, browser user-agent, requested URL, and timestamp) strictly to deliver pages reliably and defend against abuse. If optional analytics (such as Google Analytics 4) are enabled by the site operator in the future, this policy and applicable consent notices will be updated accordingly.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">4. Advertising &amp; Third-Party Services</h2>
        <p>
          Toolixoo is designed to remain free to use and may display clearly labeled third-party advertisements (such as Google AdSense) if approved and configured by the site operator. Where applicable in jurisdictions such as the EEA, UK, or US states with privacy laws, users will be presented with appropriate consent choices before personalized advertising cookies are used.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">5. Contact</h2>
        <p>
          If you have any questions about this Privacy Policy, please contact us via our{' '}
          <Link to="/contact/" className="font-semibold text-[#2563EB] hover:underline">
            Contact page
          </Link>{' '}
          or at <span className="font-mono text-xs">{SITE_CONFIG.contactEmail}</span>.
        </p>
      </section>
    </LegalShell>
  );
}

export function TermsPage() {
  return (
    <LegalShell
      title="Terms of Service"
      subtitle="Terms governing your access to and use of the Toolixoo website and browser-based online tools."
      path="/terms/"
      seoTitle="Terms of Service — Toolixoo"
      seoDescription="Review the Toolixoo Terms of Service covering acceptable use, intellectual property, and service availability."
    >
      <p className="text-xs text-[#64748B]">Last updated: {new Date().getFullYear()}</p>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">1. Acceptance of Terms</h2>
        <p>
          By accessing or using Toolixoo, you agree to these Terms of Service and our Privacy Policy. If you do not agree, please discontinue use of the website.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">2. Free Use &amp; Acceptable Conduct</h2>
        <p>
          Toolixoo provides free online utilities for personal, educational, and commercial productivity. You agree not to abuse, disrupt, scrape excessively, or attempt to compromise the security or availability of the platform.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">3. User Files &amp; Responsibility</h2>
        <p>
          You retain full ownership and responsibility for any images, PDFs, text, or data you process using Toolixoo tools. Always keep backup copies of important original files before modifying or converting them.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">4. No Warranty</h2>
        <p>
          Toolixoo is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without warranties of any kind, whether express or implied. While we engineer every calculator and converter for accuracy, you should independently verify outputs used for legal, medical, financial, or safety-critical decisions.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">5. Changes to Terms</h2>
        <p>
          We may update these Terms periodically to reflect new tools or legal requirements. Continued use of Toolixoo after changes are posted constitutes acceptance of the revised Terms.
        </p>
      </section>
    </LegalShell>
  );
}

export function DisclaimerPage() {
  return (
    <LegalShell
      title="Disclaimer"
      subtitle="Important notices regarding informational accuracy, tool output verification, and external links on Toolixoo."
      path="/disclaimer/"
      seoTitle="Disclaimer — Toolixoo"
      seoDescription="Read the Toolixoo Disclaimer covering general utility accuracy, calculations, and third-party notices."
    >
      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">General Utility Notice</h2>
        <p>
          All calculators, unit converters, file utilities, and explanatory guides on Toolixoo are provided for general informational and everyday productivity purposes. They do not constitute financial, tax, legal, accounting, or professional engineering advice.
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xl font-bold text-[#0F172A]">Verification of Outputs</h2>
        <p>
          Browser-based file processing depends on your device hardware, browser version, and input file structure. Please inspect downloaded images, merged or split PDFs, QR codes, and calculation figures before publishing, printing, or submitting them officially.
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
    answer:
      'No. All 90 tools on Toolixoo are free to access immediately with no registration, credit card, or software download.',
  },
  {
    question: 'Where are my uploaded images and PDFs processed?',
    answer:
      'Directly inside your web browser. Toolixoo uses HTML5 Canvas, pdf-lib, PDF.js, and client-side JavaScript so your files never leave your device.',
  },
  {
    question: 'Why are there file size limits on Image and PDF tools?',
    answer:
      'Because processing runs inside your browser memory, reasonable per-file limits (25 MB for images, 50 MB for PDFs) help prevent slowdowns or tab crashes on mobile devices and laptops.',
  },
  {
    question: 'Are QR codes generated on Toolixoo static or dynamic?',
    answer:
      'They are 100% static QR codes encoding your exact text, URL, Wi-Fi details, or vCard directly into the pattern. They never expire and do not pass through tracking redirects.',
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
      subtitle="Answers to common questions about Toolixoo privacy, browser processing, file limits, and free access."
      path="/faq/"
      seoTitle="Frequently Asked Questions — Toolixoo"
      seoDescription="Find answers to common questions about Toolixoo free online tools, privacy-first browser processing, supported file formats, and security."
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
        <div>
          <h2 className="text-base font-bold text-[#0F172A]">Still have a question?</h2>
          <p className="mt-1 text-xs text-[#64748B]">
            Send us a note on our contact page and we will be glad to help.
          </p>
        </div>
        <Link to="/contact/" className="btn-primary">
          Contact Support
        </Link>
      </div>
    </LegalShell>
  );
}
