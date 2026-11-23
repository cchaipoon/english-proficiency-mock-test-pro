import React, { useState } from 'react';
import { Coffee, Share2, Check, ExternalLink, HeartHandshake, HelpCircle, ShieldCheck, FileText } from 'lucide-react';
import { getBuyMeACoffeeUrl } from '../config/supportConfig';
import { ACADEMIC_SET_COUNT, GT_SET_COUNT, TOTAL_SET_COUNT } from '../config/examCatalogConfig';

export const SupportSection: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const bmcUrl = getBuyMeACoffeeUrl();

  const handleCopyShareLink = async () => {
    const shareUrl =
      typeof window !== 'undefined' ? window.location.href.split('#')[0].split('?')[0] : '';
    if (!shareUrl) return;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2500);
        return;
      }
    } catch {
      // Fall back to textarea selection copy below
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = shareUrl;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore if clipboard is blocked by browser sandbox
    }
  };

  return (
    <section
      aria-labelledby="support-project-heading"
      className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden"
    >
      <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex items-center gap-2 text-amber-800">
            <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              Free Forever &bull; Community Supported
            </span>
          </div>

          <h3
            id="support-project-heading"
            className="text-xl font-bold text-stone-900 tracking-tight"
          >
            Support This Free Practice Platform
          </h3>

          <p className="text-sm text-stone-600 leading-relaxed">
            Every mock test across all {TOTAL_SET_COUNT.toLocaleString()} sets ({ACADEMIC_SET_COUNT} Academic
            and {GT_SET_COUNT} General Training), multi-voice listening audio, and instant on-device
            9-band scoring is 100% free with zero paywalls, accounts, or ads. If this tool helped you
            prepare for your exam, you can optionally support its ongoing maintenance with a coffee.
          </p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-stone-500">
            <a
              href={`${import.meta.env.BASE_URL}support/`}
              className="inline-flex items-center gap-1.5 font-medium text-stone-600 hover:text-stone-900 underline underline-offset-2 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
              Help &amp; FAQ
            </a>
            <a
              href={`${import.meta.env.BASE_URL}terms/`}
              className="inline-flex items-center gap-1.5 font-medium text-stone-600 hover:text-stone-900 underline underline-offset-2 transition-colors"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Terms of Use
            </a>
            <a
              href={`${import.meta.env.BASE_URL}privacy/`}
              className="inline-flex items-center gap-1.5 font-medium text-stone-600 hover:text-stone-900 underline underline-offset-2 transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Privacy Policy (100% Local Data)
            </a>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <a
            href={bmcUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Buy me a coffee on buymeacoffee.com (opens in a new tab)"
            className="inline-flex items-center justify-center gap-2.5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFDD00] hover:bg-[#f2d100] active:bg-[#e5c500] text-stone-900 font-semibold text-sm border border-amber-400/80 shadow-xs transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
          >
            <Coffee className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Buy Me a Coffee</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200/80 text-stone-800 font-medium text-sm border border-stone-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span className="text-emerald-800">Link Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-stone-600 shrink-0" aria-hidden="true" />
                <span>Share Free App</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
