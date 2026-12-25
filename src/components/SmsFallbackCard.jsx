import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageSquareText,
  Send,
} from 'lucide-react';
import { SMS_HOTLINE_NUMBER } from '../data/catbaloganData.js';
import { t } from '../data/i18n.js';
import { buildSmsHref } from '../utils/smsProtocol.js';
import { playLiquidTap } from '../utils/liquidSound.js';

export default function SmsFallbackCard({
  lang,
  smsBody,
  defaultExpanded = false,
  hotline = SMS_HOTLINE_NUMBER,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);

  const smsHref = buildSmsHref(hotline, smsBody);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(smsBody);
      setCopied(true);
      playLiquidTap('confirm');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = smsBody;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
      } catch {
        setCopied(false);
      }
    }
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="ios-grouped">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((prev) => !prev)}
        className="ios-press flex min-h-[48px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <MessageSquareText
            className="h-[18px] w-[18px] shrink-0 text-[#007AFF] dark:text-[#0A84FF]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <span className="block truncate text-[14px] font-medium text-[#1C1C1E] dark:text-white">
              {t(lang, 'sms.cardTitle')}
            </span>
            <span className="block truncate text-[12px] font-normal text-[#6C6C70] dark:text-[#98989D]">
              {t(lang, 'sms.cardSub')}
            </span>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-[#8E8E93]" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-[#8E8E93]" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div className="ios-hairline-t space-y-3 px-4 pt-3 pb-4">
          <div>
            <code className="block break-words rounded-[10px] bg-black/[0.05] px-3 py-2 font-mono text-[12px] font-medium text-[#1C1C1E] dark:bg-white/[0.08] dark:text-white">
              {smsBody}
            </code>
            <div className="mt-1.5 flex items-center justify-between text-[12px] font-normal text-[#6C6C70] tabular-nums dark:text-[#98989D]">
              <span>{t(lang, 'sms.hotlineLabel', { number: hotline })}</span>
              <span>{t(lang, 'sms.charCount', { count: smsBody.length })}</span>
            </div>
            {smsBody.includes('PINXXXX') && (
              <p className="mt-1.5 text-[11.5px] leading-snug font-medium text-[#B25000] dark:text-[#FF9F0A]">
                {t(lang, 'sms.pinHint')}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <a
              href={smsHref}
              className="ios-btn-primary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3 text-[13px]"
            >
              <Send className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
              {t(lang, 'sms.openApp')}
            </a>

            <button
              type="button"
              onClick={handleCopy}
              className="lg-sub-pill ios-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[#121826] dark:text-white"
            >
              {copied ? (
                <>
                  <Check className="lg-icon-pop h-3.5 w-3.5 text-[#248A3D] dark:text-[#30D158]" aria-hidden="true" />
                  {t(lang, 'sms.copied')}
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#6C6C70] dark:text-[#98989D]" aria-hidden="true" />
                  {t(lang, 'sms.copyBtn')}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
