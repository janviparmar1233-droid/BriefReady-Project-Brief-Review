import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  analyzeClientRequest,
  extractExactQuote,
  extractExactQuoteSpan,
  formatCompleteBriefForCopy,
  formatSectionForCopy,
  SAMPLE_REQUESTS,
  verifyExactQuote,
  verifyQuoteSpan,
} from './briefAnalyzer.ts';

describe('verifyExactQuote', () => {
  it('returns true only for exact substrings', () => {
    const source = 'We want a modern website with a contact form.';
    assert.equal(verifyExactQuote(source, 'modern website'), true);
    assert.equal(verifyExactQuote(source, 'Modern website'), false);
    assert.equal(verifyExactQuote(source, 'a modern app'), false);
    assert.equal(verifyExactQuote(source, ''), false);
    assert.equal(verifyExactQuote(source, '   '), false);
  });
});

describe('extractExactQuote & extractExactQuoteSpan', () => {
  it('extracts a clean sentence that is always an exact substring with valid offsets', () => {
    const source =
      'Hello! We need a new website built in Webflow. Please make it modern and fast.';
    const idx = source.indexOf('Webflow');
    const span = extractExactQuoteSpan(source, idx, 'Webflow'.length);
    assert.equal(verifyExactQuote(source, span.quote), true);
    assert.equal(verifyQuoteSpan(source, span.quote, span.start, span.end), true);
    assert.equal(span.quote, 'We need a new website built in Webflow.');
    assert.equal(extractExactQuote(source, idx, 'Webflow'.length), span.quote);
  });

  it('handles bullet lines and decimals without breaking substring guarantees', () => {
    const source = '- Budget is $4.5k max.\n- Launch in 3 weeks.';
    const idx = source.indexOf('$4.5k');
    const span = extractExactQuoteSpan(source, idx, '$4.5k'.length);
    assert.equal(verifyQuoteSpan(source, span.quote, span.start, span.end), true);
    assert.ok(span.quote.includes('$4.5k'));
  });
});

describe('analyzeClientRequest', () => {
  it('returns null for empty or whitespace-only input', () => {
    assert.equal(analyzeClientRequest(''), null);
    assert.equal(analyzeClientRequest('   \n\t  '), null);
  });

  it('extracts confirmed requirements with exact verbatim quotes and positions', () => {
    const input =
      'We need a redesign of our website with a booking system, contact form, and blog section. Budget is $5,000 and we want to launch within 4 weeks.';
    const result = analyzeClientRequest(input, 'Test Project');
    assert.ok(result !== null);

    const titles = result.confirmedRequirements.map((r) => r.title);
    assert.ok(titles.some((t) => /redesign/i.test(t)));
    assert.ok(titles.some((t) => /booking/i.test(t)));
    assert.ok(titles.some((t) => /contact/i.test(t)));
    assert.ok(titles.some((t) => /blog/i.test(t)));
    assert.ok(titles.some((t) => /budget/i.test(t)));
    assert.ok(titles.some((t) => /deadline|timeline/i.test(t)));

    for (const req of result.confirmedRequirements) {
      assert.equal(
        verifyQuoteSpan(result.originalRequest, req.quote, req.quoteStart, req.quoteEnd),
        true,
        `Quote span must match source exactly: "${req.quote}" [${req.quoteStart}:${req.quoteEnd}]`
      );
    }
  });

  it('flags vague terms with explanations, questions, exact quotes, and exact character positions', () => {
    const input =
      'Make it modern, clean, and affordable with a few pages and stuff, launched ASAP.';
    const result = analyzeClientRequest(input);
    assert.ok(result !== null);

    const terms = result.vagueTerms.map((v) => v.term.toLowerCase());
    assert.ok(terms.includes('modern'));
    assert.ok(terms.includes('clean'));
    assert.ok(terms.includes('affordable'));
    assert.ok(terms.includes('asap'));

    for (const vt of result.vagueTerms) {
      assert.ok(vt.explanation.length > 15);
      assert.equal(verifyQuoteSpan(result.originalRequest, vt.term, vt.termStart, vt.termEnd), true);
      assert.equal(verifyQuoteSpan(result.originalRequest, vt.quote, vt.quoteStart, vt.quoteEnd), true);
    }
    assert.ok(result.clarificationQuestions.length >= 4);
  });

  it('handles Test Input 1 (small clothing business) with exact expected counts and non-duplicate questions', () => {
    const input = `I need a modern website for my small clothing business.
It should look attractive and work on mobile.
I want customers to see products and contact me.
Please finish it quickly.`;

    const result = analyzeClientRequest(input);
    assert.ok(result !== null);

    // Exactly 4 confirmed requirements in natural reading order
    assert.equal(result.confirmedRequirements.length, 4);
    assert.deepEqual(
      result.confirmedRequirements.map((r) => r.title),
      [
        'Website for a small clothing business',
        'Website should work on mobile',
        'Customers should be able to see products',
        'Customers should be able to contact the business',
      ]
    );
    assert.equal(result.excludedRequirements?.length ?? 0, 0);
    assert.equal(result.futureRequirements?.length ?? 0, 0);

    // Exactly 3 vague terms; "small" must NOT be flagged
    assert.deepEqual(
      result.vagueTerms.map((v) => v.term.toLowerCase()),
      ['modern', 'attractive', 'quickly']
    );

    // Verify exact character spans for every confirmed and vague match
    for (const req of result.confirmedRequirements) {
      assert.equal(verifyQuoteSpan(result.originalRequest, req.quote, req.quoteStart, req.quoteEnd), true);
    }
    for (const vt of result.vagueTerms) {
      assert.equal(verifyQuoteSpan(result.originalRequest, vt.term, vt.termStart, vt.termEnd), true);
      assert.equal(verifyQuoteSpan(result.originalRequest, vt.quote, vt.quoteStart, vt.quoteEnd), true);
    }

    // Exactly 8 missing decisions
    assert.equal(result.missingDecisions.length, 8);
    assert.deepEqual(
      result.missingDecisions.map((m) => m.topic),
      [
        'Pages and sitemap',
        'Content, photography and brand assets',
        'Budget',
        'Exact deadline',
        'Domain, hosting and deployment',
        'Maintenance and post-launch support',
        'Content and branding responsibility',
        'Contact method and integrations',
      ]
    );

    // Explicit deliverables generated from confirmed requirements; exactly 2 suggested deliverables
    const explicit = result.deliverables.filter((d) => d.type === 'explicit');
    const suggested = result.deliverables.filter((d) => d.type === 'suggested');
    assert.equal(explicit.length, 4);
    assert.deepEqual(
      suggested.map((d) => d.title),
      [
        'Collect product details and images',
        'Check the layout on common phone screen sizes',
      ]
    );

    // Exactly 10 clarification questions; "quickly" merged into the single deadline question
    assert.equal(result.clarificationQuestions.length, 10);
    const deadlineQuestions = result.clarificationQuestions.filter((q) => q.category === 'Timeline');
    assert.equal(deadlineQuestions.length, 1);
    assert.ok(/quickly/i.test(deadlineQuestions[0].question));
  });

  it('handles Test Input 2 (bakery with exclusions and future ideas) accurately', () => {
    const input =
      'We need a website for our bakery with a photo gallery. Our budget is $800 and it must be ready by 15 March. No online payments. Maybe later we could add booking and delivery.';

    const result = analyzeClientRequest(input);
    assert.ok(result !== null);

    // Confirmed requirements include website, gallery, budget, deadline — NOT payments, booking, or delivery
    const confirmedTitles = result.confirmedRequirements.map((r) => r.title);
    assert.equal(confirmedTitles.length, 4);
    assert.ok(confirmedTitles.some((t) => /bakery/i.test(t)));
    assert.ok(confirmedTitles.some((t) => /photo gallery/i.test(t)));
    assert.ok(confirmedTitles.some((t) => /\$800/.test(t)));
    assert.ok(confirmedTitles.some((t) => /15 March/i.test(t)));
    assert.equal(confirmedTitles.some((t) => /payment/i.test(t)), false);
    assert.equal(confirmedTitles.some((t) => /booking/i.test(t)), false);
    assert.equal(confirmedTitles.some((t) => /delivery/i.test(t)), false);

    // Excluded requirements capture "No online payments."
    assert.equal(result.excludedRequirements?.length, 1);
    assert.equal(result.excludedRequirements?.[0].title, 'Online payments');
    assert.equal(
      verifyQuoteSpan(
        result.originalRequest,
        result.excludedRequirements![0].quote,
        result.excludedRequirements![0].quoteStart,
        result.excludedRequirements![0].quoteEnd
      ),
      true
    );

    // Future requirements capture "booking" and "delivery"
    assert.equal(result.futureRequirements?.length, 2);
    assert.deepEqual(
      result.futureRequirements?.map((f) => f.title),
      ['Booking', 'Delivery']
    );
    for (const fut of result.futureRequirements ?? []) {
      assert.equal(verifyQuoteSpan(result.originalRequest, fut.quote, fut.quoteStart, fut.quoteEnd), true);
    }

    // Explicit deliverables exclude payments, booking, and delivery
    const explicitTitles = result.deliverables.filter((d) => d.type === 'explicit').map((d) => d.title);
    assert.equal(explicitTitles.some((t) => /payment|booking|delivery/i.test(t)), false);
    assert.equal(explicitTitles.length, 2);

    // Budget and deadline are NOT missing
    const missingTopics = result.missingDecisions.map((m) => m.topic);
    assert.equal(missingTopics.includes('Budget'), false);
    assert.equal(missingTopics.includes('Exact deadline'), false);
    assert.equal(missingTopics.includes('Contact method and integrations'), false);

    // Markdown export includes Excluded and Future headings
    const fullMd = formatCompleteBriefForCopy(result);
    assert.ok(fullMd.includes('### Explicitly Excluded (Out of Scope)'));
    assert.ok(fullMd.includes('### Future / Optional Ideas (Not in V1)'));
  });

  it('splits inline contrast clauses for exclusions and future features', () => {
    const input = 'We need a blog, but no login. We want a contact page; maybe later add live chat.';
    const result = analyzeClientRequest(input);
    assert.ok(result !== null);

    const confirmedTitles = result.confirmedRequirements.map((r) => r.title);
    assert.ok(confirmedTitles.some((t) => /blog/i.test(t)));
    assert.ok(confirmedTitles.some((t) => /contact page/i.test(t)));
    assert.equal(confirmedTitles.some((t) => /login|account/i.test(t)), false);

    assert.equal(result.excludedRequirements?.some((e) => /login/i.test(e.title)), true);
    assert.equal(result.futureRequirements?.some((f) => /live chat/i.test(f.title)), true);
  });

  it('detects missing decisions and skips concretely stated ones', () => {
    const input =
      'We need a 5 page website in Webflow. Budget is $8,000 and deadline is within 6 weeks. We will provide the copy and logo.';
    const result = analyzeClientRequest(input);
    assert.ok(result !== null);

    const missingTopics = result.missingDecisions.map((m) => m.topic);
    assert.equal(missingTopics.includes('Budget'), false);
    assert.equal(missingTopics.includes('Exact deadline'), false);
    assert.equal(missingTopics.includes('Pages and sitemap'), false);
    assert.equal(missingTopics.includes('Content and branding responsibility'), false);
    assert.equal(missingTopics.includes('Maintenance and post-launch support'), true);
  });

  it('separates explicit deliverables from suggested deliverables', () => {
    const input = 'Build a landing page with a contact form and newsletter signup.';
    const result = analyzeClientRequest(input);
    assert.ok(result !== null);

    const explicit = result.deliverables.filter((d) => d.type === 'explicit');
    const suggested = result.deliverables.filter((d) => d.type === 'suggested');
    assert.ok(explicit.length >= 3);
    assert.ok(suggested.length >= 1);

    for (const d of explicit) {
      assert.ok(d.quote && verifyQuoteSpan(result.originalRequest, d.quote, d.quoteStart, d.quoteEnd));
    }
    for (const d of suggested) {
      assert.equal(d.checked, false);
    }
  });

  it('never invents quotes across all built-in sample requests', () => {
    for (const sample of SAMPLE_REQUESTS) {
      const brief = analyzeClientRequest(sample.text, sample.suggestedTitle);
      assert.ok(brief !== null);
      for (const req of brief.confirmedRequirements) {
        assert.equal(verifyQuoteSpan(brief.originalRequest, req.quote, req.quoteStart, req.quoteEnd), true);
      }
      for (const vt of brief.vagueTerms) {
        assert.equal(verifyQuoteSpan(brief.originalRequest, vt.quote, vt.quoteStart, vt.quoteEnd), true);
        assert.equal(verifyQuoteSpan(brief.originalRequest, vt.term, vt.termStart, vt.termEnd), true);
      }
      for (const d of brief.deliverables.filter((x) => x.type === 'explicit')) {
        assert.ok(d.quote);
        assert.equal(verifyQuoteSpan(brief.originalRequest, d.quote, d.quoteStart, d.quoteEnd), true);
      }
    }
  });

  it('formats copy sections and complete markdown brief accurately', () => {
    const sample = SAMPLE_REQUESTS[1];
    const brief = analyzeClientRequest(sample.text, sample.suggestedTitle)!;
    const confirmedText = formatSectionForCopy(brief, 'confirmed');
    const fullText = formatCompleteBriefForCopy(brief);

    assert.ok(confirmedText.includes('## Confirmed Requirements'));
    assert.ok(fullText.includes(`# Project Brief: ${sample.suggestedTitle}`));
    assert.ok(fullText.includes('## Unclear or Vague Terms'));
    assert.ok(fullText.includes('## Missing Decisions'));
    assert.ok(fullText.includes('## Deliverables Checklist'));
    assert.ok(fullText.includes('### Explicit Deliverables'));
    assert.ok(fullText.includes('### Suggested Deliverables'));
    assert.ok(fullText.includes('## Clarification Questions for the Client'));
    assert.ok(fullText.includes('## Original Client Request'));
    assert.ok(fullText.includes(sample.text.trim()));
  });

  it('does not misclassify newsletter signup as auth or "small business" as vague scope', () => {
    const bakery = analyzeClientRequest(SAMPLE_REQUESTS[0].text, SAMPLE_REQUESTS[0].suggestedTitle)!;
    const bakeryTitles = bakery.confirmedRequirements.map((r) => r.title);
    assert.equal(bakeryTitles.includes('User accounts or login'), false);
    assert.equal(bakeryTitles.includes('Online store / e-commerce functionality'), true);
    assert.equal(
      bakery.missingDecisions.some((m) => m.topic === 'Pages and sitemap'),
      true
    );

    const saas = analyzeClientRequest(SAMPLE_REQUESTS[1].text, SAMPLE_REQUESTS[1].suggestedTitle)!;
    const saasVagueTerms = saas.vagueTerms.map((v) => v.term.toLowerCase());
    assert.equal(saasVagueTerms.includes('small'), false);
    assert.equal(
      saas.missingDecisions.some((m) => m.topic === 'Pages and sitemap'),
      false
    );
  });
});
