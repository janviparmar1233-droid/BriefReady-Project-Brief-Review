import type {
  BriefCategory,
  ClarificationQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  MissingDecisionItem,
  SampleRequest,
  ScopeNoteItem,
  StructuredBrief,
  VagueTermItem,
} from '../types/brief';

export interface QuoteSpan {
  quote: string;
  start: number;
  end: number;
}

type ClauseKind = 'current' | 'excluded' | 'future';

interface TextClause {
  text: string;
  start: number;
  end: number;
  kind: ClauseKind;
}

/**
 * Verifies that a quote is a non-empty exact substring of the original request.
 * Guarantees BriefReady never invents or paraphrases quotes.
 */
export function verifyExactQuote(source: string, quote: string): boolean {
  if (!source || !quote || quote.trim().length === 0) return false;
  return source.includes(quote);
}

/**
 * Verifies that a quote matches the exact source slice at [start, end].
 */
export function verifyQuoteSpan(
  source: string,
  quote: string,
  start?: number,
  end?: number
): boolean {
  if (!verifyExactQuote(source, quote)) return false;
  if (typeof start !== 'number' || typeof end !== 'number') return true;
  if (start < 0 || end > source.length || start >= end) return false;
  return source.slice(start, end) === quote;
}

/**
 * Extracts the exact containing sentence or line segment around a match index,
 * preserving exact character offsets [start, end] in `source`.
 */
export function extractExactQuoteSpan(
  source: string,
  matchIndex: number,
  matchLength: number
): QuoteSpan {
  const safeStart = Math.max(0, Math.min(matchIndex, source.length));
  const safeEnd = Math.max(safeStart, Math.min(matchIndex + matchLength, source.length));

  // Walk backward to sentence/line boundary
  let start = safeStart;
  while (start > 0) {
    const ch = source[start - 1];
    if (ch === '\n' || ch === '\r') break;
    if ((ch === '.' || ch === '!' || ch === '?') && start < safeStart) {
      const prevChar = start >= 2 ? source[start - 2] : '';
      const nextChar = source[start] ?? '';
      if (!/\d/.test(prevChar) && (nextChar === ' ' || nextChar === '\t')) {
        break;
      }
    }
    start--;
  }

  // Walk forward to sentence/line boundary
  let end = safeEnd;
  while (end < source.length) {
    const ch = source[end];
    if (ch === '\n' || ch === '\r') break;
    if (ch === '.' || ch === '!' || ch === '?') {
      const nextChar = source[end + 1] ?? '';
      if (nextChar === '' || nextChar === ' ' || nextChar === '\t' || nextChar === '\n' || nextChar === '\r') {
        end++;
        break;
      }
    }
    end++;
  }

  // Trim leading whitespace and bullet markers while adjusting start offset
  let trimStart = start;
  while (trimStart < end && /[\s•\-*]/.test(source[trimStart]) && !(source[trimStart] === '-' && /\d/.test(source[trimStart + 1] ?? ''))) {
    trimStart++;
  }
  let trimEnd = end;
  while (trimEnd > trimStart && /\s/.test(source[trimEnd - 1])) {
    trimEnd--;
  }

  if (trimEnd > trimStart) {
    const quote = source.slice(trimStart, trimEnd);
    if (source.slice(trimStart, trimEnd) === quote) {
      return { quote, start: trimStart, end: trimEnd };
    }
  }

  // Fallback to exact match range
  return {
    quote: source.slice(safeStart, safeEnd),
    start: safeStart,
    end: safeEnd,
  };
}

/**
 * Convenience wrapper returning only the exact quote string.
 */
export function extractExactQuote(
  source: string,
  matchIndex: number,
  matchLength: number
): string {
  return extractExactQuoteSpan(source, matchIndex, matchLength).quote;
}

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index}-${Math.random().toString(36).slice(2, 6)}`;
}

/* -------------------------------------------------------------------------- */
/* Clause Segmentation & Scope Polarity Detection                             */
/* -------------------------------------------------------------------------- */

const EXCLUDED_CLAUSE_RE =
  /^\s*(?:no|not|without|skip|exclude|excluding|omit|leave out|we don't (?:need|want)|we do not (?:need|want)|no need for)\b|\b(?:out of scope|not needed|not required|not included|won't need|will not need|do not include|don't include|don't need|do not need|don't want|do not want|without (?:any )?(?:online|payment|booking|delivery|blog|login|cms|store|ecommerce|e-commerce|chat|forms?))\b/i;

const FUTURE_CLAUSE_RE =
  /\b(?:maybe later|later on|later phase|phase\s*(?:2|two)|in the future|future phase|down the road|eventually|someday|nice to have|could add|might add|may add|possibly add|plan to add later|add (?:it |them |this |that )?later|next version|version\s*2|v2\b|after launch we (?:could|might|may)|for now.*later)\b/i;

function classifyClause(text: string): ClauseKind {
  if (EXCLUDED_CLAUSE_RE.test(text)) return 'excluded';
  if (FUTURE_CLAUSE_RE.test(text)) return 'future';
  return 'current';
}

function trimSpan(source: string, rawStart: number, rawEnd: number): { text: string; start: number; end: number } | null {
  let s = rawStart;
  let e = rawEnd;
  while (s < e && /[\s•*]/.test(source[s])) s++;
  if (s < e && source[s] === '-' && /\s/.test(source[s + 1] ?? '')) {
    s++;
    while (s < e && /\s/.test(source[s])) s++;
  }
  while (e > s && /\s/.test(source[e - 1])) e--;
  if (e <= s) return null;
  return { text: source.slice(s, e), start: s, end: e };
}

/**
 * Splits `source` into sentences/clauses preserving exact character offsets,
 * and classifies each clause as current (confirmed scope), excluded, or future.
 */
function segmentClauses(source: string): TextClause[] {
  const sentences: Array<{ start: number; end: number }> = [];
  let cursor = 0;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (ch === '\n' || ch === '\r') {
      if (i > cursor) sentences.push({ start: cursor, end: i });
      if (ch === '\r' && source[i + 1] === '\n') i++;
      cursor = i + 1;
      continue;
    }
    if (ch === '.' || ch === '!' || ch === '?') {
      const prev = i > 0 ? source[i - 1] : '';
      const next = source[i + 1] ?? '';
      // Avoid splitting decimals like $4.5k
      const isDecimal = ch === '.' && /\d/.test(prev) && /\d/.test(next);
      const isBoundary = !isDecimal && (next === '' || next === ' ' || next === '\t' || next === '\n' || next === '\r');
      if (isBoundary) {
        sentences.push({ start: cursor, end: i + 1 });
        cursor = i + 1;
      }
    }
  }
  if (cursor < source.length) {
    sentences.push({ start: cursor, end: source.length });
  }

  const clauses: TextClause[] = [];

  for (const seg of sentences) {
    const trimmed = trimSpan(source, seg.start, seg.end);
    if (!trimmed) continue;

    // Check for inline contrast splitting (e.g. "We need X, but no Y" or "We want X; maybe later add Y")
    const contrastSplitRe = /(?:\s*;\s*|\s*,\s*(?:but|except|however|although|maybe later|later on)\b\s*)/gi;
    const parts: Array<{ start: number; end: number }> = [];
    let partCursor = trimmed.start;
    let m: RegExpExecArray | null;
    while ((m = contrastSplitRe.exec(trimmed.text)) !== null) {
      const absStart = trimmed.start + m.index;
      const keepMarkerMatch = /(maybe later|later on)/i.exec(m[0]);
      const nextStart = keepMarkerMatch
        ? trimmed.start + m.index + keepMarkerMatch.index
        : trimmed.start + m.index + m[0].length;
      // Only split when the trailing clause actually introduces excluded/future scope
      const tailText = source.slice(nextStart, trimmed.end);
      if (EXCLUDED_CLAUSE_RE.test(tailText) || FUTURE_CLAUSE_RE.test(tailText)) {
        const left = trimSpan(source, partCursor, absStart);
        if (left) parts.push({ start: left.start, end: left.end });
        partCursor = nextStart;
      }
    }
    const lastPart = trimSpan(source, partCursor, trimmed.end);
    if (lastPart) parts.push({ start: lastPart.start, end: lastPart.end });

    if (parts.length > 1) {
      for (const p of parts) {
        const pText = source.slice(p.start, p.end);
        clauses.push({
          text: pText,
          start: p.start,
          end: p.end,
          kind: classifyClause(pText),
        });
      }
    } else {
      clauses.push({
        text: trimmed.text,
        start: trimmed.start,
        end: trimmed.end,
        kind: classifyClause(trimmed.text),
      });
    }
  }

  return clauses;
}

/* -------------------------------------------------------------------------- */
/* Confirmed Requirement Rules                                                */
/* -------------------------------------------------------------------------- */

interface RequirementRule {
  id: string;
  title: string;
  category: BriefCategory;
  pattern: RegExp;
  explicitDeliverable?: string;
  /** Optional custom formatter to build concise natural title from matched phrase. */
  formatTitle?: (match: RegExpExecArray) => string;
  formatDeliverable?: (match: RegExpExecArray) => string;
}

const MONTH_NAMES =
  '(?:january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)';

const CONCRETE_DEADLINE_RE = new RegExp(
  `\\b(?:(?:by|before|on|ready by|launch(?:ing)? (?:on|by|in)|due(?: on| by)?)\\s+(?:\\d{1,2}(?:st|nd|rd|th)?\\s+${MONTH_NAMES}|${MONTH_NAMES}\\s+\\d{1,2}(?:st|nd|rd|th)?|${MONTH_NAMES}(?:\\s+\\d{4})?|q[1-4](?:\\s+\\d{4})?|end of (?:the )?(?:week|month|quarter|year)|next (?:week|month|quarter)|\\d{1,2}\\/\\d{1,2}(?:\\/\\d{2,4})?)|within\\s+\\d+\\s*(?:days?|weeks?|months?)|in\\s+\\d+\\s*(?:days?|weeks?|months?))`,
  'i'
);

const CONCRETE_BUDGET_RE =
  /(?:[$€£₹]\s?\d[\d,]*(?:\.\d{1,2})?\s*k?(?:\s*(?:[-–]|to)\s*[$€£₹]?\s?\d[\d,]*\s*k?)?|\b\d[\d,]*\s*(?:usd|eur|gbp|inr|dollars|euros|pounds)\b|\bbudget(?:\s+is|\s+of|:)?\s*[$€£₹]?\s*\d[\d,]*\s*k?\b)/i;

const REQUIREMENT_RULES: RequirementRule[] = [
  // Scope / Project Type
  {
    id: 'redesign',
    title: 'Website redesign or rebuild',
    category: 'Scope',
    pattern: /\b(redesign|rebuild|rework|overhaul|refresh|update our (?:current |existing )?(?:site|website))\b/i,
    explicitDeliverable: 'Redesigned website',
  },
  {
    id: 'new-website',
    title: 'New website build',
    category: 'Scope',
    pattern: /\b(?:new\s+)?(?:[a-z]+\s+){0,2}(?:website|site)\b(?:\s+for\s+(?:my|our|a|an)\s+([a-z][a-z\s-]{2,36}?)(?=\s+(?:with|that|and|to|in|on|by)\b|[.,!?\n]|$))?/i,
    formatTitle: (m) => {
      const subject = m[1]?.trim().replace(/\s+/g, ' ');
      if (subject && !/^(website|site)$/i.test(subject)) {
        const cleanSubject = /^(small|local|new|my|our|a|an)\b/i.test(subject)
          ? subject
          : subject;
        const article = /^[aeiou]/i.test(cleanSubject) ? 'an' : 'a';
        return `Website for ${article} ${cleanSubject}`;
      }
      return 'New website build';
    },
    formatDeliverable: (m) => {
      const subject = m[1]?.trim().replace(/\s+/g, ' ');
      if (subject && !/^(website|site)$/i.test(subject)) {
        const article = /^[aeiou]/i.test(subject) ? 'an' : 'a';
        return `Website for ${article} ${subject}`;
      }
      return 'Custom website build';
    },
  },
  {
    id: 'landing-page',
    title: 'Landing page',
    category: 'Page',
    pattern: /\blanding page(s)?\b/i,
    explicitDeliverable: 'Landing page',
  },
  {
    id: 'web-app',
    title: 'Web application or portal',
    category: 'Scope',
    pattern: /\b(web app|web application|client portal|customer portal|member portal|dashboard)\b/i,
    explicitDeliverable: 'Web application / portal',
  },
  // Specific Pages
  {
    id: 'page-home',
    title: 'Home page',
    category: 'Page',
    pattern: /\bhome\s*page\b|\bhomepage\b/i,
    explicitDeliverable: 'Home page',
  },
  {
    id: 'page-about',
    title: 'About page',
    category: 'Page',
    pattern: /\babout(?:\s+us)?\s+page\b|\babout\s+section\b/i,
    explicitDeliverable: 'About page',
  },
  {
    id: 'page-services',
    title: 'Services page',
    category: 'Page',
    pattern: /\bservices?\s+page\b|\bservice\s+pages\b/i,
    explicitDeliverable: 'Services page',
  },
  {
    id: 'page-pricing',
    title: 'Pricing page',
    category: 'Page',
    pattern: /\bpricing(?:\s+page|\s+table|\s+plans?)?\b/i,
    explicitDeliverable: 'Pricing page',
  },
  {
    id: 'page-faq',
    title: 'FAQ page or section',
    category: 'Page',
    pattern: /\bfaq(s)?(?:\s+page|\s+section)?\b|\bfrequently asked questions\b/i,
    explicitDeliverable: 'FAQ page / section',
  },
  {
    id: 'page-contact',
    title: 'Contact page',
    category: 'Page',
    pattern: /\bcontact(?:\s+us)?\s+page\b/i,
    explicitDeliverable: 'Contact page',
  },
  {
    id: 'page-count',
    title: 'Approximate page count stated',
    category: 'Page',
    pattern: /\b(\d{1,2}\s*(?:to|-)\s*\d{1,2}|\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b/i,
  },
  // Features & Functionality
  {
    id: 'product-display',
    title: 'Customers should be able to see products',
    category: 'Feature',
    pattern: /\b(?:see|view|browse|show|display|showcase|list)\s+(?:our\s+|the\s+|my\s+)?products?\b|\bproduct\s+(?:showcase|listing|display|grid|pages?)\b/i,
    explicitDeliverable: 'Product showcase / catalog section',
  },
  {
    id: 'ecommerce',
    title: 'Online store / e-commerce functionality',
    category: 'Feature',
    pattern: /\b(e-?commerce|online store|online shop|online orders?|sell products?|shopping cart|product catalog|storefront|checkout)\b/i,
    explicitDeliverable: 'Online store & ordering flow',
  },
  {
    id: 'booking',
    title: 'Booking or appointment scheduling',
    category: 'Feature',
    pattern: /\b(book(?:ing)?(?: system| flow| form| online| consultations?)?|appointments?|schedul(?:e|ing)|reservations?|calendar booking)\b/i,
    explicitDeliverable: 'Booking / scheduling flow',
  },
  {
    id: 'delivery',
    title: 'Delivery option',
    category: 'Feature',
    pattern: /\b(home delivery|local delivery|delivery options?|delivery service|food delivery)\b/i,
    explicitDeliverable: 'Delivery option setup',
  },
  {
    id: 'contact',
    title: 'Customers should be able to contact the business',
    category: 'Feature',
    pattern: /\b(contact form|inquiry form|enquiry form|quote form|lead form|request a quote form|intake form|contact\s+(?:me|us|our team|the business)|reach\s+(?:me|us)|get in touch)\b/i,
    formatDeliverable: (m) =>
      /form/i.test(m[0]) ? 'Contact / inquiry form' : 'Contact option / section',
  },
  {
    id: 'blog',
    title: 'Blog or news section',
    category: 'Feature',
    pattern: /\b(blog|news section|articles? section|journal|case stud(?:y|ies))\b/i,
    explicitDeliverable: 'Blog / case studies section',
  },
  {
    id: 'portfolio',
    title: 'Portfolio or photo gallery',
    category: 'Feature',
    pattern: /\b(portfolio|photo gallery|image gallery|project gallery|gallery|showcase)\b/i,
    formatTitle: (m) =>
      /photo gallery/i.test(m[0])
        ? 'Photo gallery'
        : /image gallery/i.test(m[0])
          ? 'Image gallery'
          : /gallery/i.test(m[0])
            ? 'Gallery section'
            : 'Portfolio or image gallery',
    formatDeliverable: (m) =>
      /photo gallery/i.test(m[0])
        ? 'Photo gallery'
        : /gallery/i.test(m[0])
          ? 'Image gallery section'
          : 'Portfolio / gallery section',
  },
  {
    id: 'auth',
    title: 'User accounts or login',
    category: 'Feature',
    pattern: /\b(login|sign[- ]?in|user accounts?|account creation|create an account|member(?:ship)? area|authentication|password reset)\b/i,
    explicitDeliverable: 'User authentication & account area',
  },
  {
    id: 'payments',
    title: 'Payment processing',
    category: 'Integration',
    pattern: /\b(online payments?|payments?|stripe|paypal|square|subscriptions?|billing|invoicing)\b/i,
    explicitDeliverable: 'Payment processing integration',
  },
  {
    id: 'newsletter',
    title: 'Newsletter or email signup',
    category: 'Feature',
    pattern: /\b(newsletter|email signup|mailing list|waitlist|subscribe form|mailchimp|klaviyo|convertkit)\b/i,
    explicitDeliverable: 'Newsletter / email capture form',
  },
  {
    id: 'search-filter',
    title: 'Search or filtering controls',
    category: 'Feature',
    pattern: /\b(search bar|site search|filter(?:s|ing)?|sort by|category filter)\b/i,
    explicitDeliverable: 'Search and filtering interface',
  },
  {
    id: 'multilingual',
    title: 'Multiple languages / localization',
    category: 'Feature',
    pattern: /\b(multilingual|multi-language|bilingual|translated|languages?|spanish|french|german|hindi|japanese)\b/i,
    explicitDeliverable: 'Multi-language content support',
  },
  {
    id: 'cms',
    title: 'Content management (CMS) editing',
    category: 'Platform',
    pattern: /\b(cms|content management|edit(?:ing)? (?:our own )?(?:content|text|pages)|update (?:it |pages |posts )?(?:ourselves|myself|easily))\b/i,
    explicitDeliverable: 'CMS setup for self-service editing',
  },
  {
    id: 'mobile-responsive',
    title: 'Website should work on mobile',
    category: 'Design',
    pattern: /\b(mobile[- ]friendly|mobile[- ]first|responsive|work(?:s|ing)? on (?:phones?|mobile|desktop|tablets?)|phone and desktop|on mobile|on phones)\b/i,
    explicitDeliverable: 'Mobile-friendly responsive layout',
  },
  {
    id: 'accessibility',
    title: 'Accessibility compliance',
    category: 'Design',
    pattern: /\b(wcag|accessible|accessibility|ada compliant|screen reader)\b/i,
    explicitDeliverable: 'Accessibility check & fixes',
  },
  {
    id: 'seo',
    title: 'Search engine optimization (SEO)',
    category: 'Feature',
    pattern: /\b(seo|search engine optimization|google ranking|meta tags|sitemap\.xml)\b/i,
    explicitDeliverable: 'On-page SEO setup',
  },
  {
    id: 'analytics',
    title: 'Analytics tracking',
    category: 'Integration',
    pattern: /\b(analytics|google analytics|ga4|plausible|posthog|mixpanel|tracking pixel|hotjar)\b/i,
    explicitDeliverable: 'Analytics tracking integration',
  },
  // Platform & Third-party integrations
  {
    id: 'platform',
    title: 'Preferred platform or tech stack mentioned',
    category: 'Platform',
    pattern: /\b(shopify|webflow|wordpress|squarespace|wix|framer|next\.?js|react|vue|vercel|netlify|hubspot|salesforce|airtable|notion|zapier|calendly|zendesk|intercom)\b/i,
  },
  // Content / Brand Assets
  {
    id: 'brand-assets',
    title: 'Existing brand assets or copy mentioned',
    category: 'Content',
    pattern: /\b(we have (?:a |the )?(?:logo|brand|photos|copy|content|guidelines|figma|designs?)|existing (?:logo|brand|branding|photos|copy)|brand guidelines|logo is ready)\b/i,
  },
  {
    id: 'copywriting',
    title: 'Copywriting or content creation mentioned',
    category: 'Content',
    pattern: /\b(copywriting|write the (?:copy|text|content)|need (?:help with )?(?:copy|photos|content|branding)|stock photos|photography)\b/i,
    explicitDeliverable: 'Copywriting / content assistance',
  },
  // Concrete Budget
  {
    id: 'concrete-budget',
    title: 'Numeric budget or range stated',
    category: 'Budget',
    pattern: CONCRETE_BUDGET_RE,
    formatTitle: (m) => `Budget stated: ${m[0].replace(/^budget\s*(?:is|of|:)?\s*/i, '').trim()}`,
  },
  // Concrete Timeline
  {
    id: 'concrete-timeline',
    title: 'Target timeline or launch date stated',
    category: 'Timeline',
    pattern: CONCRETE_DEADLINE_RE,
    formatTitle: (m) => `Target deadline: ${m[0].replace(/^(?:ready|launch(?:ing)?|due)\s+/i, '').trim()}`,
  },
  // Hosting & Domain
  {
    id: 'hosting',
    title: 'Hosting or domain mentioned',
    category: 'Hosting',
    pattern: /\b(hosting|domain(?:\s+name)?|godaddy|namecheap|cloudflare|aws|gcp|azure|dns|ssl certificate|cpanel|server)\b/i,
  },
  // Maintenance
  {
    id: 'maintenance',
    title: 'Ongoing maintenance or support mentioned',
    category: 'Maintenance',
    pattern: /\b(maintenance|ongoing support|monthly retainer|updates after launch|post-?launch support|bug fixes|care plan|backups?)\b/i,
    explicitDeliverable: 'Post-launch maintenance / support plan',
  },
];

/* -------------------------------------------------------------------------- */
/* Excluded & Future Scope Extractors (General Rules)                         */
/* -------------------------------------------------------------------------- */

const KNOWN_SCOPE_LABELS: Array<{ pattern: RegExp; title: string; category: BriefCategory }> = [
  { pattern: /\bonline payments?\b/i, title: 'Online payments', category: 'Integration' },
  { pattern: /\bpayments?\b/i, title: 'Payments', category: 'Integration' },
  { pattern: /\bbooking\b|\bappointments?\b|\breservations?\b/i, title: 'Booking', category: 'Feature' },
  { pattern: /\bdelivery\b/i, title: 'Delivery', category: 'Feature' },
  { pattern: /\bonline orders?\b|\be-?commerce\b|\bonline store\b/i, title: 'Online ordering / store', category: 'Feature' },
  { pattern: /\blogin\b|\buser accounts?\b|\bauthentication\b/i, title: 'User accounts / login', category: 'Feature' },
  { pattern: /\bblog\b|\barticles?\b/i, title: 'Blog', category: 'Feature' },
  { pattern: /\bnewsletter\b|\bemail signup\b/i, title: 'Newsletter signup', category: 'Feature' },
  { pattern: /\blive chat\b|\bchatbot\b/i, title: 'Live chat', category: 'Feature' },
  { pattern: /\bmulti-?language\b|\bmultilingual\b/i, title: 'Multi-language support', category: 'Feature' },
  { pattern: /\bcms\b/i, title: 'CMS editing', category: 'Platform' },
  { pattern: /\banalytics\b/i, title: 'Analytics tracking', category: 'Integration' },
  { pattern: /\bmobile app\b/i, title: 'Mobile app', category: 'Scope' },
  { pattern: /\bshipping\b/i, title: 'Shipping', category: 'Feature' },
  { pattern: /\bsubscriptions?\b/i, title: 'Subscriptions', category: 'Integration' },
  { pattern: /\bforum\b|\bcommunity\b/i, title: 'Community / forum', category: 'Feature' },
  { pattern: /\bsearch\b/i, title: 'Search', category: 'Feature' },
];

function extractScopeNotes(
  clauses: TextClause[],
  kind: 'excluded' | 'future'
): ScopeNoteItem[] {
  const results: ScopeNoteItem[] = [];
  const seenTitles = new Set<string>();

  clauses
    .filter((c) => c.kind === kind)
    .forEach((clause, cIdx) => {
      let matchedAny = false;
      KNOWN_SCOPE_LABELS.forEach((label, lIdx) => {
        if (!label.pattern.test(clause.text)) return;
        // Avoid matching both "Online payments" and "Payments" on the same phrase
        const key = label.title.toLowerCase();
        if (
          key === 'payments' &&
          seenTitles.has('online payments')
        ) {
          return;
        }
        if (seenTitles.has(key)) return;
        seenTitles.add(key);
        matchedAny = true;
        results.push({
          id: makeId(kind === 'excluded' ? 'excl' : 'fut', cIdx * 20 + lIdx),
          title: label.title,
          category: label.category,
          kind,
          quote: clause.text,
          quoteStart: clause.start,
          quoteEnd: clause.end,
        });
      });

      // Fallback so arbitrary excluded/future requests are never lost
      if (!matchedAny) {
        const cleaned = clause.text.replace(/[.;,]+$/, '').trim();
        const key = cleaned.toLowerCase();
        if (cleaned.length > 0 && !seenTitles.has(key)) {
          seenTitles.add(key);
          results.push({
            id: makeId(kind === 'excluded' ? 'excl' : 'fut', cIdx * 20),
            title: cleaned,
            category: 'Scope',
            kind,
            quote: clause.text,
            quoteStart: clause.start,
            quoteEnd: clause.end,
          });
        }
      }
    });

  return results;
}

/* -------------------------------------------------------------------------- */
/* Vague Term Rules                                                           */
/* -------------------------------------------------------------------------- */

interface VagueRule {
  id: string;
  pattern: RegExp;
  category: BriefCategory;
  explanation: string;
  questionTemplate: (term: string) => string;
  /** If true, merge with matching missing-decision question instead of duplicating. */
  coversMissingId?: string;
}

const VAGUE_RULES: VagueRule[] = [
  {
    id: 'aesthetic-modern',
    pattern: /\b(modern|sleek|fresh|contemporary|up-to-date|cutting-edge)\b/i,
    category: 'Design',
    explanation: 'Subjective visual description. Without reference sites or brand examples, designer and client often picture very different aesthetics.',
    questionTemplate: (t) => `When you say "${t}", could you share 2–3 reference websites whose visual style matches what you have in mind?`,
  },
  {
    id: 'aesthetic-clean',
    pattern: /\b(clean|minimal|minimalist|simple look|uncluttered)\b/i,
    category: 'Design',
    explanation: 'Can mean generous whitespace with minimal text, or a dense layout with muted colors. Needs concrete examples or layout preferences.',
    questionTemplate: (t) => `To align on "${t}", should the layout keep copy very short and visual, or include detailed information inside expandable sections?`,
  },
  {
    id: 'aesthetic-subjective',
    pattern: /\b(attractive|appealing|pretty|beautiful|professional|premium|luxury|high-end|stunning|amazing|eye-catching|pop|cool|nice|bold|vibrant|classy|wow factor|good[- ]looking)\b/i,
    category: 'Design',
    explanation: 'Taste-based adjective that cannot be measured or signed off objectively during design review.',
    questionTemplate: (t) => `What specific elements (colors, typography, photography, or layout mood) make a website feel "${t}" to your customers?`,
  },
  {
    id: 'scope-simple',
    pattern: /\b(simple|basic|small(?!\s+(?:\w+\s+)?(?:business(?:es)?|company|companies|shop|store|bakery|studio|team|agency|agencies|firm|restaurant|clinic|salon|cafe|brand|practice|nonprofit))|lightweight|standard|straightforward|just a quick|nothing too fancy|nothing crazy)\b/i,
    category: 'Scope',
    explanation: 'Different stakeholders define "simple" or "basic" differently—it hides the exact number of pages, sections, and custom behaviors.',
    questionTemplate: (t) => `You mentioned "${t}"—which exact pages and features must be included in version one, and what can wait for later?`,
  },
  {
    id: 'scope-quantity',
    pattern: /\b(a few|several|some|various|a couple of|handful of|multiple)\b(?:\s+\w+){0,2}/i,
    category: 'Scope',
    explanation: 'Open-ended quantity prevents accurate estimation of design, copy, and development effort.',
    questionTemplate: (t) => `Can you confirm the exact count behind "${t}" so we can estimate pages, templates, or items accurately?`,
  },
  {
    id: 'scope-etc',
    pattern: /\b(etc\.?|and more|and stuff|things like that|all the usual|you know the drill|the basics)\b/i,
    category: 'Scope',
    explanation: 'Implies unstated requirements that could become scope creep once build starts.',
    questionTemplate: (t) => `You wrote "${t}"—could you list every remaining item or feature you expect included?`,
  },
  {
    id: 'scope-comparison',
    pattern: /\b(like\s+[A-Z][a-zA-Z0-9]+|similar to\s+[a-zA-Z0-9\s]{2,20}|inspired by\s+[a-zA-Z0-9\s]{2,20})\b/,
    category: 'Scope',
    explanation: 'Comparing to another brand leaves unclear whether you mean visual style, layout structure, or full feature parity.',
    questionTemplate: (t) => `Regarding "${t}", are you referencing its visual style, specific workflows, or exact feature set?`,
  },
  {
    id: 'scope-buzz',
    pattern: /\b(full-featured|scalable|flexible|robust|all-in-one|seamless|smart|ai-powered)\b/i,
    category: 'Scope',
    explanation: 'Broad capability term without technical criteria, user workflows, or measurable acceptance boundaries.',
    questionTemplate: (t) => `What specific workflows or volume requirements define "${t}" for launch?`,
  },
  {
    id: 'timeline-vague',
    pattern: /\b(asap|as soon as possible|soon|quickly|urgent|rush|pretty fast|not too long|whenever|eventually|sometime)\b/i,
    category: 'Timeline',
    explanation: 'Urgency phrasing without a calendar date creates conflicting expectations for milestones, feedback speed, and launch.',
    questionTemplate: (t) => `You asked to finish "${t}"—what exact calendar deadline or launch milestone do you need to hit?`,
    coversMissingId: 'miss-deadline',
  },
  {
    id: 'budget-vague',
    pattern: /\b(affordable|cheap|reasonable|fair price|cost-effective|not too expensive|low cost|tight budget|small budget|flexible budget|open budget)\b/i,
    category: 'Budget',
    explanation: 'Relative cost labels vary wildly across industries and regions; sharing a real range avoids proposing an unworkable scope.',
    questionTemplate: (t) => `You mentioned "${t}"—what approximate budget range are you comfortable allocating for this project?`,
    coversMissingId: 'miss-budget',
  },
  {
    id: 'ux-vague',
    pattern: /\b(user-friendly|intuitive|easy to use|smooth|good ux|great experience)\b/i,
    category: 'Feature',
    explanation: 'Usability goal without naming the key user task or friction point that needs to improve.',
    questionTemplate: (t) => `Which main tasks should feel especially "${t}" for visitors on your site (e.g., booking, finding pricing, or checking out)?`,
  },
  {
    id: 'perf-vague',
    pattern: /\b(fast|super fast|seo-friendly|optimized|high converting|convert better|more traffic|more leads|grow our business)\b/i,
    category: 'Feature',
    explanation: 'Outcome goal without a concrete benchmark, baseline metric, or technical scope attached.',
    questionTemplate: (t) => `How will you measure success for "${t}" after launch (for example, form submissions, load time target, or search keywords)?`,
  },
  {
    id: 'easy-update',
    pattern: /\b(easy to update|manage it ourselves|update it easily|edit it myself|without a developer)\b/i,
    category: 'Platform',
    explanation: 'Needs clarity on exactly which fields the team wants to edit (text only, blog posts, product inventory, or full page layouts).',
    questionTemplate: (t) => `For "${t}", which parts of the site will your team edit regularly, and do you prefer a specific CMS or builder?`,
  },
  {
    id: 'automate-integrate',
    pattern: /\b(automate(?: everything| stuff| it)?|integrate with our (?:tools|systems|software)|connect (?:it )?to our)\b/i,
    category: 'Integration',
    explanation: 'References automation or integrations without naming the exact third-party tools, data direction, or triggers.',
    questionTemplate: (t) => `Which exact software tools and workflows should be connected for "${t}"?`,
  },
  {
    id: 'make-better',
    pattern: /\b(better|improved|stronger|more engaging|refresh everything|feels outdated)\b/i,
    category: 'Scope',
    explanation: 'Describes dissatisfaction with the current state without specifying what must change or stay the same.',
    questionTemplate: (t) => `What specifically isn't working today that would make the result feel "${t}"?`,
  },
];

/* -------------------------------------------------------------------------- */
/* Missing Decision Rules (Non-duplicate core website scoping checklist)      */
/* -------------------------------------------------------------------------- */

interface MissingDecisionRule {
  id: string;
  topic: string;
  category: BriefCategory;
  concretePattern: RegExp;
  vaguePattern?: RegExp;
  /** Optional guard: only check this missing decision when relevant to the current request text. */
  onlyIfRelevant?: RegExp;
  reasonMissing: string;
  reasonVague: string;
  question: string;
}

const MISSING_DECISION_RULES: MissingDecisionRule[] = [
  {
    id: 'miss-pages',
    topic: 'Pages and sitemap',
    category: 'Page',
    concretePattern: /\b(\d{1,2}\s*(?:to|-)\s*\d{1,2}|\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s+pages?\b|\b(home\s*page|homepage|landing page)\b.*\b(about|services|contact|pricing|faq|blog)\b|\bsitemap\b/i,
    vaguePattern: /\b(pages?|landing page|sections?|a few pages|some pages|site structure)\b/i,
    reasonMissing: 'No page list or site structure was stated, making scope and estimate uncertain.',
    reasonVague: 'Pages were referenced loosely, without a complete list of required pages or templates.',
    question: 'Could you share the exact list of pages (and any recurring templates like product or gallery pages) needed for launch?',
  },
  {
    id: 'miss-content',
    topic: 'Content, photography and brand assets',
    category: 'Content',
    concretePattern: /\b(copy is ready|photos are ready|images are ready|brand guidelines (?:are )?ready|all assets (?:are )?ready|logo and colors (?:are )?ready)\b/i,
    vaguePattern: /\b(copy|content|photos|images|logo|brand|branding|assets|photography|videos?|gallery|products?)\b/i,
    reasonMissing: 'No mention of ready text, photography, logo, or brand colors needed to build the site.',
    reasonVague: 'Visual content or items were referenced, but it is unclear whether finished copy, photos, and logo assets already exist.',
    question: 'Do you already have finished website copy, photos, logo, and brand colors ready to share?',
  },
  {
    id: 'miss-budget',
    topic: 'Budget',
    category: 'Budget',
    concretePattern: CONCRETE_BUDGET_RE,
    vaguePattern: /\b(budget|affordable|cheap|reasonable|cost|price|pricing|expensive)\b/i,
    reasonMissing: 'No numeric budget or investment range was provided to guide platform and feature recommendations.',
    reasonVague: 'Cost was mentioned only subjectively, without a target range or ceiling.',
    question: 'Do you have a target budget range in mind so we can recommend the right scope and platform?',
  },
  {
    id: 'miss-deadline',
    topic: 'Exact deadline',
    category: 'Timeline',
    concretePattern: CONCRETE_DEADLINE_RE,
    vaguePattern: /\b(asap|soon|quickly|urgent|rush|deadline|timeline|launch|schedule)\b/i,
    reasonMissing: 'No target launch date or timeline window was stated.',
    reasonVague: 'Urgency or launch timing was mentioned without a concrete calendar date or milestone schedule.',
    question: 'When would you ideally like to launch, and are there any fixed dates driving that deadline?',
  },
  {
    id: 'miss-hosting',
    topic: 'Domain, hosting and deployment',
    category: 'Hosting',
    concretePattern: /\b(hosted on|hosting on|we use (?:shopify|webflow|wordpress|vercel|netlify|aws|squarespace|wix|cloudflare)|domain is on|domain with (?:godaddy|namecheap|cloudflare|google))\b/i,
    vaguePattern: /\b(hosting|domain|server|deploy|deployment|go live|shopify|webflow|wordpress|squarespace|wix|vercel)\b/i,
    reasonMissing: 'Domain ownership, hosting environment, and deployment access are not defined.',
    reasonVague: 'A platform or hosting term appeared, but it is unclear who owns the accounts and pays recurring hosting fees.',
    question: 'Do you already own a domain and hosting account, and who should manage deployment and ongoing platform billing?',
  },
  {
    id: 'miss-maintenance',
    topic: 'Maintenance and post-launch support',
    category: 'Maintenance',
    concretePattern: /\b(monthly retainer|care plan|no maintenance needed|we will maintain it|in-house team will maintain|6[- ]month support|12[- ]month support|\d+\s*days? (?:of )?warranty)\b/i,
    vaguePattern: /\b(maintenance|support|updates?|keep it updated|after launch|post-?launch|backups?|bug fixes)\b/i,
    reasonMissing: 'Post-launch ownership for security updates, bug fixes, backups, and minor edits is unspecified.',
    reasonVague: 'Ongoing updates were hinted at without specifying whether you want a retainer, ad-hoc hourly help, or full handoff.',
    question: 'After launch, would you like an ongoing maintenance plan, ad-hoc support as needed, or a clean handoff with training?',
  },
  {
    id: 'miss-content-responsibility',
    topic: 'Content and branding responsibility',
    category: 'Content',
    concretePattern: /\b(we (?:will )?(?:provide|supply|write|send) (?:the )?(?:copy|text|content|photos|images|logo)|you (?:will )?(?:write|create) (?:the )?(?:copy|content)|copywriter is assigned)\b/i,
    reasonMissing: 'It is not yet defined who is responsible for writing copy, organizing content, and making branding decisions.',
    reasonVague: 'Content and branding responsibilities need explicit assignment before kickoff.',
    question: 'Will your team handle writing copy and providing brand direction, or should content writing and branding be included in our scope?',
  },
  {
    id: 'miss-contact-method',
    topic: 'Contact method and integrations',
    category: 'Integration',
    concretePattern: /\b(stripe|paypal|square|calendly|mailchimp|klaviyo|hubspot|salesforce|airtable|zapier|ga4|google analytics|plausible|zendesk|intercom|whatsapp|email address|phone number)\b/i,
    vaguePattern: /\b(contact\s+(?:me|us|form)|inquiry form|form|forms|newsletter|crm|analytics|tracking|integrate|integration|connect)\b/i,
    onlyIfRelevant: /\b(contact\s+(?:me|us|form)|inquiry form|forms?|newsletter|crm|analytics|tracking|integrate|integration|connect|booking)\b/i,
    reasonMissing: 'No mention of how customer inquiries or form submissions should be delivered.',
    reasonVague: 'Customer contact or interactive features were requested without specifying the preferred method (contact form, email, phone, WhatsApp) or destination tool.',
    question: 'How should customers reach you (contact form, email, phone, or WhatsApp), and where should any form submissions be sent?',
  },
];

/* -------------------------------------------------------------------------- */
/* Contextual Suggested Deliverables                                          */
/* -------------------------------------------------------------------------- */

interface ContextualSuggestionRule {
  id: string;
  title: string;
  note: string;
  trigger: RegExp;
  skipIf?: RegExp;
}

const CONTEXTUAL_SUGGESTIONS: ContextualSuggestionRule[] = [
  {
    id: 'sug-product-details',
    title: 'Collect product details and images',
    note: 'Suggested because the request displays products and asset readiness is unconfirmed.',
    trigger: /\bproducts?\b/i,
    skipIf: /\b(product (?:details|photos|images) (?:are )?ready|we (?:will )?(?:provide|supply) product)\b/i,
  },
  {
    id: 'sug-mobile-check',
    title: 'Check the layout on common phone screen sizes',
    note: 'Suggested to verify the stated mobile requirement before launch.',
    trigger: /\b(mobile|phones?|responsive)\b/i,
  },
  {
    id: 'sug-gallery-assets',
    title: 'Collect and optimize gallery photographs',
    note: 'Suggested because the request includes a photo or image gallery.',
    trigger: /\b(photo gallery|image gallery|gallery|portfolio)\b/i,
    skipIf: /\b(photos are ready|images are ready)\b/i,
  },
  {
    id: 'sug-blog-setup',
    title: 'Set up article template and publishing workflow',
    note: 'Suggested to support the requested blog or news section.',
    trigger: /\b(blog|news section|articles? section|journal)\b/i,
  },
  {
    id: 'sug-booking-test',
    title: 'Test booking confirmation and calendar notifications',
    note: 'Suggested to confirm the booking flow before launch.',
    trigger: /\b(booking|appointments?|schedul(?:e|ing)|reservations?)\b/i,
  },
  {
    id: 'sug-payment-test',
    title: 'Test checkout flow and payment confirmation emails',
    note: 'Suggested when online payments or store checkout are included.',
    trigger: /\b(online payments?|checkout|stripe|paypal|online orders?)\b/i,
  },
  {
    id: 'sug-cms-handoff',
    title: 'Share a short walkthrough guide for editing content',
    note: 'Suggested when self-service content editing is requested.',
    trigger: /\b(cms|easy to update|update .* ourselves|edit .* myself)\b/i,
    skipIf: /\b(handoff guide|training session|walkthrough video)\b/i,
  },
  {
    id: 'sug-seo-verify',
    title: 'Verify page titles, meta descriptions, and analytics events',
    note: 'Suggested launch check when SEO or analytics are requested.',
    trigger: /\b(seo|google analytics|ga4|plausible|analytics)\b/i,
  },
];

/* -------------------------------------------------------------------------- */
/* Main Analyzer                                                              */
/* -------------------------------------------------------------------------- */

/**
 * Generates a structured, strictly quote-verified project brief using deterministic rules.
 * Tracks exact character positions and separates confirmed, excluded, and future scope.
 * Returns null when the trimmed input is empty.
 */
export function analyzeClientRequest(
  rawInput: string,
  projectTitle?: string
): StructuredBrief | null {
  const originalRequest = rawInput.trim();
  if (originalRequest.length === 0) {
    return null;
  }

  const now = new Date().toISOString();
  const clauses = segmentClauses(originalRequest);
  const currentClauses = clauses.filter((c) => c.kind === 'current');
  const currentTextCombined = currentClauses.map((c) => c.text).join('\n');

  // 1. Excluded & Future Requirements (kept strictly OUT of confirmed scope)
  const excludedRequirements = extractScopeNotes(clauses, 'excluded');
  const futureRequirements = extractScopeNotes(clauses, 'future');

  // 2. Confirmed Requirements (ONLY matched inside 'current' clauses!)
  const confirmedRequirements: ConfirmedRequirement[] = [];
  const explicitDeliverablesMap = new Map<string, DeliverableItem>();

  REQUIREMENT_RULES.forEach((rule, index) => {
    let matchedInClause: { match: RegExpExecArray; clause: TextClause } | null = null;
    for (const clause of currentClauses) {
      const m = rule.pattern.exec(clause.text);
      if (m) {
        matchedInClause = { match: m, clause };
        break;
      }
    }
    if (!matchedInClause) return;

    const { match, clause } = matchedInClause;
    const absMatchIndex = clause.start + match.index;
    const quoteSpan = extractExactQuoteSpan(originalRequest, absMatchIndex, match[0].length);
    if (!verifyQuoteSpan(originalRequest, quoteSpan.quote, quoteSpan.start, quoteSpan.end)) return;

    const title = rule.formatTitle ? rule.formatTitle(match) : rule.title;
    confirmedRequirements.push({
      id: makeId('req', index),
      title,
      category: rule.category,
      quote: quoteSpan.quote,
      quoteStart: quoteSpan.start,
      quoteEnd: quoteSpan.end,
    });

    const deliverableTitle = rule.formatDeliverable
      ? rule.formatDeliverable(match)
      : rule.explicitDeliverable;

    if (deliverableTitle && !explicitDeliverablesMap.has(deliverableTitle)) {
      explicitDeliverablesMap.set(deliverableTitle, {
        id: makeId('del-exp', index),
        title: deliverableTitle,
        type: 'explicit',
        checked: false,
        quote: quoteSpan.quote,
        quoteStart: quoteSpan.start,
        quoteEnd: quoteSpan.end,
        note: 'Explicitly mentioned in the client request.',
      });
    }
  });

  // Order confirmed requirements and explicit deliverables in natural source reading order
  confirmedRequirements.sort((a, b) => (a.quoteStart ?? 0) - (b.quoteStart ?? 0));
  const sortedExplicitDeliverables = Array.from(explicitDeliverablesMap.values()).sort(
    (a, b) => (a.quoteStart ?? 0) - (b.quoteStart ?? 0)
  );

  // 3. Unclear or Vague Terms (exact term & sentence positions inside 'current' clauses)
  const vagueTerms: VagueTermItem[] = [];
  const vagueCoveredMissingIds = new Map<string, VagueTermItem>();
  const seenVaguePhrases = new Set<string>();

  VAGUE_RULES.forEach((rule, index) => {
    let countForRule = 0;
    const globalRegex = new RegExp(
      rule.pattern.source,
      rule.pattern.flags.includes('g') ? rule.pattern.flags : `${rule.pattern.flags}g`
    );

    for (const clause of currentClauses) {
      if (countForRule >= 2) break;
      globalRegex.lastIndex = 0;
      let match: RegExpExecArray | null;

      while ((match = globalRegex.exec(clause.text)) !== null && countForRule < 2) {
        const rawMatch = match[0];
        const leadingWs = rawMatch.length - rawMatch.trimStart().length;
        const exactTerm = rawMatch.trim();
        const termStart = clause.start + match.index + leadingWs;
        const termEnd = termStart + exactTerm.length;
        const lowerKey = exactTerm.toLowerCase();

        if (!seenVaguePhrases.has(lowerKey) && verifyQuoteSpan(originalRequest, exactTerm, termStart, termEnd)) {
          const quoteSpan = extractExactQuoteSpan(originalRequest, termStart, exactTerm.length);
          if (verifyQuoteSpan(originalRequest, quoteSpan.quote, quoteSpan.start, quoteSpan.end)) {
            seenVaguePhrases.add(lowerKey);
            const item: VagueTermItem = {
              id: makeId('vague', index * 10 + countForRule),
              term: exactTerm,
              category: rule.category,
              explanation: rule.explanation,
              quote: quoteSpan.quote,
              termStart,
              termEnd,
              quoteStart: quoteSpan.start,
              quoteEnd: quoteSpan.end,
            };
            vagueTerms.push(item);
            if (rule.coversMissingId && !vagueCoveredMissingIds.has(rule.coversMissingId)) {
              vagueCoveredMissingIds.set(rule.coversMissingId, item);
            }
            countForRule++;
          }
        }
        if (match.index === globalRegex.lastIndex) {
          globalRegex.lastIndex++;
        }
      }
    }
  });

  // 4. Missing Decisions (evaluated against 'current' clauses so excluded/future don't cause false flags)
  const missingDecisions: MissingDecisionItem[] = [];
  const missingQuestions: ClarificationQuestion[] = [];

  MISSING_DECISION_RULES.forEach((rule, index) => {
    if (rule.onlyIfRelevant && !rule.onlyIfRelevant.test(currentTextCombined)) {
      return;
    }

    if (
      rule.id === 'miss-pages' &&
      /\b(a few other pages|other pages|usual pages|and stuff|etc\.?)\b/i.test(currentTextCombined)
    ) {
      missingDecisions.push({
        id: makeId('miss', index),
        topic: rule.topic,
        category: rule.category,
        status: 'Needs specifics',
        reason: rule.reasonVague,
      });
      missingQuestions.push({
        id: makeId('q-miss', index),
        question: rule.question,
        category: rule.category,
        selected: true,
        basedOn: `Missing decision: ${rule.topic}`,
      });
      return;
    }

    const hasConcrete = rule.concretePattern.test(currentTextCombined);
    if (hasConcrete) return;

    const hasVague = rule.vaguePattern ? rule.vaguePattern.test(currentTextCombined) : false;
    const status: MissingDecisionItem['status'] = hasVague ? 'Needs specifics' : 'Not mentioned';

    missingDecisions.push({
      id: makeId('miss', index),
      topic: rule.topic,
      category: rule.category,
      status,
      reason: hasVague ? rule.reasonVague : rule.reasonMissing,
    });

    // Merge question if a vague term (e.g. "quickly" or "affordable") already covers this decision
    const coveringVague = vagueCoveredMissingIds.get(rule.id);
    if (coveringVague) {
      const matchingRule = VAGUE_RULES.find((r) => r.coversMissingId === rule.id);
      const mergedQuestion = matchingRule
        ? matchingRule.questionTemplate(coveringVague.term)
        : rule.question;
      missingQuestions.push({
        id: makeId('q-miss', index),
        question: mergedQuestion,
        category: rule.category,
        selected: true,
        basedOn: `Missing decision: ${rule.topic} ("${coveringVague.term}")`,
      });
    } else {
      missingQuestions.push({
        id: makeId('q-miss', index),
        question: rule.question,
        category: rule.category,
        selected: true,
        basedOn: `Missing decision: ${rule.topic}`,
      });
    }
  });

  // 5. Deliverables Checklist (Explicit from current clauses + Contextual Suggested)
  const suggestedDeliverables: DeliverableItem[] = CONTEXTUAL_SUGGESTIONS.filter(
    (s) =>
      s.trigger.test(currentTextCombined) &&
      !(s.skipIf && s.skipIf.test(currentTextCombined))
  ).map((item, idx) => ({
    id: makeId('del-sug', idx),
    title: item.title,
    type: 'suggested',
    checked: false,
    note: item.note,
  }));

  if (suggestedDeliverables.length === 0) {
    suggestedDeliverables.push({
      id: makeId('del-sug-fallback', 0),
      title: 'Confirm page list and content readiness before design starts',
      type: 'suggested',
      checked: false,
      note: 'Suggested baseline to align scope prior to build.',
    });
  }

  const deliverables: DeliverableItem[] = [
    ...sortedExplicitDeliverables,
    ...suggestedDeliverables,
  ];

  // 6. Clarification Questions (deduplicated: skip vague-term questions merged into missing-decision questions)
  const clarificationQuestions: ClarificationQuestion[] = [];
  const seenQuestionText = new Set<string>();
  const mergedVagueIds = new Set<string>();
  missingDecisions.forEach((md) => {
    const matchedRule = MISSING_DECISION_RULES.find((r) => r.topic === md.topic);
    if (matchedRule && vagueCoveredMissingIds.has(matchedRule.id)) {
      mergedVagueIds.add(vagueCoveredMissingIds.get(matchedRule.id)!.id);
    }
  });

  vagueTerms.forEach((vt, idx) => {
    if (mergedVagueIds.has(vt.id)) return;
    const matchingRule = VAGUE_RULES.find((r) =>
      new RegExp(r.pattern.source, r.pattern.flags).test(vt.term)
    );
    const question = matchingRule
      ? matchingRule.questionTemplate(vt.term)
      : `Could you clarify what you mean by "${vt.term}"?`;
    const normalized = question.toLowerCase();
    if (!seenQuestionText.has(normalized)) {
      seenQuestionText.add(normalized);
      clarificationQuestions.push({
        id: makeId('q-vague', idx),
        question,
        category: vt.category,
        selected: true,
        basedOn: `Vague term: "${vt.term}"`,
      });
    }
  });

  missingQuestions.forEach((mq) => {
    const normalized = mq.question.toLowerCase();
    if (!seenQuestionText.has(normalized)) {
      seenQuestionText.add(normalized);
      clarificationQuestions.push(mq);
    }
  });

  const inferredTitle =
    projectTitle && projectTitle.trim().length > 0
      ? projectTitle.trim()
      : inferProjectTitle(originalRequest);

  return {
    id: `brief-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    projectTitle: inferredTitle,
    originalRequest,
    createdAt: now,
    updatedAt: now,
    confirmedRequirements,
    excludedRequirements,
    futureRequirements,
    vagueTerms,
    missingDecisions,
    deliverables,
    clarificationQuestions,
  };
}

function inferProjectTitle(text: string): string {
  const firstLine = text.split(/\r?\n/)[0]?.trim() ?? '';
  const cleaned = firstLine.replace(/^(hi|hello|hey|dear)[^,.!]*[,!.]?\s*/i, '').trim();
  const base = cleaned.length > 0 ? cleaned : firstLine;
  if (base.length <= 46) return base || 'Untitled Project Brief';
  return `${base.slice(0, 44).trim()}…`;
}

/**
 * Formats an individual section as clean, copy-ready Markdown text.
 */
export function formatSectionForCopy(
  brief: StructuredBrief,
  section: 'confirmed' | 'vague' | 'missing' | 'deliverables' | 'questions' | 'original'
): string {
  switch (section) {
    case 'confirmed': {
      const lines = ['## Confirmed Requirements'];
      if (brief.confirmedRequirements.length === 0) {
        lines.push('No confirmed requirements recorded.');
      } else {
        brief.confirmedRequirements.forEach((item, i) => {
          lines.push(`${i + 1}. **${item.title}** (${item.category})`);
          if (item.quote) lines.push(`   > "${item.quote}"`);
          else if (item.isUserAdded) lines.push('   _Added manually during review_');
        });
      }
      if (brief.excludedRequirements && brief.excludedRequirements.length > 0) {
        lines.push('', '### Explicitly Excluded (Out of Scope)');
        brief.excludedRequirements.forEach((item, i) => {
          lines.push(`${i + 1}. **${item.title}** (${item.category})`);
          if (item.quote) lines.push(`   > "${item.quote}"`);
        });
      }
      if (brief.futureRequirements && brief.futureRequirements.length > 0) {
        lines.push('', '### Future / Optional Ideas (Not in V1)');
        brief.futureRequirements.forEach((item, i) => {
          lines.push(`${i + 1}. **${item.title}** (${item.category})`);
          if (item.quote) lines.push(`   > "${item.quote}"`);
        });
      }
      return lines.join('\n');
    }

    case 'vague': {
      const lines = ['## Unclear or Vague Terms'];
      if (brief.vagueTerms.length === 0) {
        lines.push('No vague terms flagged.');
      } else {
        brief.vagueTerms.forEach((item, i) => {
          lines.push(`${i + 1}. **"${item.term}"** (${item.category})`);
          lines.push(`   Why it matters: ${item.explanation}`);
          if (item.quote) lines.push(`   > "${item.quote}"`);
        });
      }
      return lines.join('\n');
    }

    case 'missing': {
      const lines = ['## Missing Decisions'];
      if (brief.missingDecisions.length === 0) {
        lines.push('No missing decisions recorded.');
      } else {
        brief.missingDecisions.forEach((item, i) => {
          lines.push(`${i + 1}. **${item.topic}** — ${item.status}`);
          lines.push(`   ${item.reason}`);
          if (item.resolution) lines.push(`   Client decision: ${item.resolution}`);
        });
      }
      return lines.join('\n');
    }

    case 'deliverables': {
      const explicit = brief.deliverables.filter((d) => d.type === 'explicit');
      const suggested = brief.deliverables.filter((d) => d.type === 'suggested');
      const lines = ['## Deliverables Checklist', '', '### Explicit Deliverables'];
      if (explicit.length === 0) {
        lines.push('- None explicitly stated in the request.');
      } else {
        explicit.forEach((d) => {
          lines.push(`- [${d.checked ? 'x' : ' '}] ${d.title}${d.quote ? ` — Quote: "${d.quote}"` : ''}`);
        });
      }
      lines.push('', '### Suggested Deliverables');
      if (suggested.length === 0) {
        lines.push('- None added.');
      } else {
        suggested.forEach((d) => {
          lines.push(`- [${d.checked ? 'x' : ' '}] ${d.title}${d.note ? ` (${d.note})` : ''}`);
        });
      }
      return lines.join('\n');
    }

    case 'questions': {
      const active = brief.clarificationQuestions.filter((q) => q.selected);
      const list = active.length > 0 ? active : brief.clarificationQuestions;
      const lines = ['## Clarification Questions for the Client'];
      if (list.length === 0) {
        lines.push('No clarification questions added.');
      } else {
        list.forEach((q, i) => {
          lines.push(`${i + 1}. [${q.category}] ${q.question}`);
        });
      }
      return lines.join('\n');
    }

    case 'original':
      return ['## Original Client Request', '', brief.originalRequest].join('\n');
  }
}

/**
 * Formats the complete brief as clean, shareable Markdown.
 */
export function formatCompleteBriefForCopy(brief: StructuredBrief): string {
  const dateStr = new Date(brief.updatedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return [
    `# Project Brief: ${brief.projectTitle}`,
    `Reviewed with BriefReady (rule-based analysis) · ${dateStr}`,
    '',
    formatSectionForCopy(brief, 'confirmed'),
    '',
    formatSectionForCopy(brief, 'vague'),
    '',
    formatSectionForCopy(brief, 'missing'),
    '',
    formatSectionForCopy(brief, 'deliverables'),
    '',
    formatSectionForCopy(brief, 'questions'),
    '',
    formatSectionForCopy(brief, 'original'),
  ].join('\n');
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: 'bakery-site',
    label: 'Local Bakery Redesign',
    suggestedTitle: 'Harborview Bakery Website',
    summary: 'Vague redesign email with aesthetic terms, loose scope, and missing budget/content details.',
    text: `Hey! We need to redesign our bakery website so it feels modern, clean, and premium. Right now it feels outdated and isn't very user-friendly on phones.

We want a home page, about section, menu, and a few other pages like catering and stuff. Customers should be able to place simple online orders and book consultations for custom wedding cakes. We also want a contact form and newsletter signup, plus we'd like it to be easy to update ourselves.

We're hoping to launch soon—ideally ASAP before the holiday rush. We're looking for something affordable, similar to Tartine Bakery's vibe. Let us know what you think!`,
  },
  {
    id: 'saas-mvp',
    label: 'Startup Landing Page',
    suggestedTitle: 'Looma Analytics Launch Site',
    summary: 'SaaS founder request mentioning Webflow, pricing page, and vague timeline/growth goals.',
    text: `Hi team, we're launching our B2B analytics tool for small business founders and need a new website built in Webflow. Needs a landing page, pricing page, FAQ page, and a blog section so we can post articles and grow our traffic.

Please make it sleek, minimal, and high converting with smooth animations. We already have a logo ready, though we still need help polishing copy. We'd like to integrate with HubSpot for waitlist signups and add Google Analytics.

Budget is around $4,500–$6,000 and we'd love to go live within 5 weeks if possible. Can we also talk about ongoing maintenance later?`,
  },
  {
    id: 'studio-portfolio',
    label: 'Architecture Studio Inquiry',
    suggestedTitle: 'Northline Architects Portfolio',
    summary: 'Short, ambiguous client message loaded with missing operational decisions.',
    text: `Hello, looking for a professional and eye-catching portfolio website for our architecture studio. Just something simple with a photo gallery of several past projects, an inquiry form, and the usual pages.

We want it to look fast and SEO-friendly with a tight budget. Let's get started sometime next month.`,
  },
];
