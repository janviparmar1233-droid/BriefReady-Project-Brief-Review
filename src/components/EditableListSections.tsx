import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type {
  BriefCategory,
  ClarificationQuestion,
  ConfirmedRequirement,
  DeliverableItem,
  MissingDecisionItem,
  ScopeNoteItem,
  VagueTermItem,
} from '../types/brief';
import { verifyExactQuote, verifyQuoteSpan } from '../lib/briefAnalyzer';

const CATEGORIES: BriefCategory[] = [
  'Scope',
  'Feature',
  'Page',
  'Platform',
  'Integration',
  'Content',
  'Design',
  'Timeline',
  'Budget',
  'Hosting',
  'Maintenance',
  'Audience',
  'Process',
];

function SectionHeader({
  index,
  title,
  countText,
  subtitle,
  isCopied,
  onCopy,
  copyLabel = 'Copy section',
  extraAction,
}: {
  index: string;
  title: string;
  countText: string;
  subtitle: string;
  isCopied: boolean;
  onCopy: () => void;
  copyLabel?: string;
  extraAction?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 border-b border-[#ADBBDA]/50 pb-4 sm:flex-row sm:items-start">
      <div>
        <div className="flex items-baseline gap-2.5">
          <span className="tabular-nums text-[12.5px] font-medium text-[#7091E6]">{index}.</span>
          <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-[#162044]">{title}</h3>
          <span className="tabular-nums text-[12.5px] text-[#8697C4]">{countText}</span>
        </div>
        <p className="mt-1 text-[13px] leading-relaxed text-[#253466]/75">{subtitle}</p>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {extraAction}
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#ADBBDA]/65 bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#3D52A0] transition-colors hover:border-[#3D52A0] hover:bg-[#EDE8F5]/60 hover:text-[#162044]"
        >
          {isCopied ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copyLabel}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Confirmed Requirements                                                  */
/* -------------------------------------------------------------------------- */

export function ConfirmedRequirementsSection({
  items,
  excludedItems = [],
  futureItems = [],
  originalRequest,
  isCopied,
  onCopy,
  onUpdate,
  onAdd,
  onDelete,
  onDeleteExcluded,
  onDeleteFuture,
}: {
  items: ConfirmedRequirement[];
  excludedItems?: ScopeNoteItem[];
  futureItems?: ScopeNoteItem[];
  originalRequest: string;
  isCopied: boolean;
  onCopy: () => void;
  onUpdate: (id: string, next: Partial<ConfirmedRequirement>) => void;
  onAdd: (item: Omit<ConfirmedRequirement, 'id'>) => void;
  onDelete: (id: string) => void;
  onDeleteExcluded?: (id: string) => void;
  onDeleteFuture?: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<BriefCategory>('Scope');
  const [draftQuote, setDraftQuote] = useState('');
  const [quoteWarning, setQuoteWarning] = useState('');

  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<BriefCategory>('Scope');
  const [newQuote, setNewQuote] = useState('');
  const [addWarning, setAddWarning] = useState('');

  const startEdit = (item: ConfirmedRequirement) => {
    setEditingId(item.id);
    setDraftTitle(item.title);
    setDraftCategory(item.category);
    setDraftQuote(item.quote);
    setQuoteWarning('');
  };

  const saveEdit = (id: string) => {
    if (!draftTitle.trim()) return;
    if (draftQuote.trim() && !verifyExactQuote(originalRequest, draftQuote.trim())) {
      setQuoteWarning('Quote must match the original client request exactly, or leave it blank.');
      return;
    }
    onUpdate(id, {
      title: draftTitle.trim(),
      category: draftCategory,
      quote: draftQuote.trim(),
    });
    setEditingId(null);
    setQuoteWarning('');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    if (newQuote.trim() && !verifyExactQuote(originalRequest, newQuote.trim())) {
      setAddWarning('To keep quotes truthful, paste an exact substring from the original request or leave blank.');
      return;
    }
    onAdd({
      title: newTitle.trim(),
      category: newCategory,
      quote: newQuote.trim(),
      isUserAdded: true,
    });
    setNewTitle('');
    setNewQuote('');
    setAddWarning('');
    setAdding(false);
  };

  return (
    <section
      aria-label="Confirmed requirements"
      className="rounded-xl border border-[#ADBBDA]/60 bg-white p-5 sm:p-6"
    >
      <SectionHeader
        index="01"
        title="Confirmed requirements"
        countText={`${items.length} item${items.length === 1 ? '' : 's'}`}
        subtitle="Explicitly stated needs backed by exact quotes from the client's original text."
        isCopied={isCopied}
        onCopy={onCopy}
        extraAction={
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        }
      />

      {adding && (
        <form
          onSubmit={handleAdd}
          className="mt-4 space-y-3 rounded-lg border border-[#ADBBDA]/60 bg-[#EDE8F5]/35 p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Requirement summary"
              className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044] placeholder:text-[#8697C4] sm:col-span-2"
              required
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as BriefCategory)}
              className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={newQuote}
            onChange={(e) => {
              setNewQuote(e.target.value);
              setAddWarning('');
            }}
            placeholder="Exact quote from original request (optional)"
            className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13px] text-[#162044] placeholder:text-[#8697C4]"
          />
          {addWarning && <p className="text-[12px] text-[#9A3412]">{addWarning}</p>}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setAddWarning('');
              }}
              className="rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-[#253466] hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#3D52A0] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#162044]"
            >
              Save requirement
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="mt-5 text-[13.5px] text-[#253466]/70">
          No explicit requirements were matched by the deterministic rules. You can add confirmed
          items manually above.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[#EDE8F5]">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <li key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                {isEditing ? (
                  <div className="space-y-2.5 rounded-lg border border-[#ADBBDA]/70 bg-[#EDE8F5]/30 p-3.5">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13.5px] text-[#162044] sm:col-span-2"
                        aria-label="Requirement title"
                      />
                      <select
                        value={draftCategory}
                        onChange={(e) => setDraftCategory(e.target.value as BriefCategory)}
                        className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13.5px] text-[#162044]"
                        aria-label="Requirement category"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={draftQuote}
                      onChange={(e) => {
                        setDraftQuote(e.target.value);
                        setQuoteWarning('');
                      }}
                      placeholder="Exact quote from original request (optional)"
                      className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13px] text-[#162044]"
                      aria-label="Supporting quote"
                    />
                    {quoteWarning && <p className="text-[12px] text-[#9A3412]">{quoteWarning}</p>}
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-medium text-[#253466] hover:bg-white"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#3D52A0] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#162044]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <p className="text-[14.5px] font-medium text-[#162044]">{item.title}</p>
                        <span className="text-[12px] text-[#8697C4]">
                          {item.category}
                          {item.isUserAdded ? ' · Added manually' : ''}
                        </span>
                      </div>
                      {item.quote ? (
                        <blockquote className="mt-2 rounded-md bg-[#EDE8F5]/55 px-3 py-2 text-[13px] leading-relaxed text-[#253466]">
                          &ldquo;{item.quote}&rdquo;
                        </blockquote>
                      ) : (
                        <p className="mt-1 text-[12.5px] italic text-[#8697C4]">
                          No source quote attached (manual entry).
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        aria-label={`Edit requirement ${item.title}`}
                        className="rounded-md p-1.5 text-[#8697C4] transition-colors hover:bg-[#EDE8F5] hover:text-[#162044]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Delete requirement ${item.title}`}
                        className="rounded-md p-1.5 text-[#8697C4] transition-colors hover:bg-[#EDE8F5] hover:text-[#9A3412]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {excludedItems.length > 0 && (
        <div className="mt-5 border-t border-[#ADBBDA]/45 pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-[13.5px] font-semibold text-[#9A3412]">
              Excluded requirements ({excludedItems.length})
            </h4>
            <span className="text-[12px] text-[#8697C4]">Explicitly out of scope</span>
          </div>
          <ul className="mt-2 divide-y divide-[#EDE8F5]">
            {excludedItems.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <p className="text-[14px] font-medium text-[#162044]">{item.title}</p>
                    <span className="text-[12px] text-[#9A3412]">Excluded</span>
                  </div>
                  {item.quote && (
                    <blockquote className="mt-1.5 rounded-md bg-[#FFF4F0] px-3 py-1.5 text-[12.5px] leading-relaxed text-[#9A3412]">
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>
                  )}
                </div>
                {onDeleteExcluded && (
                  <button
                    type="button"
                    onClick={() => onDeleteExcluded(item.id)}
                    aria-label={`Delete excluded requirement ${item.title}`}
                    className="rounded-md p-1.5 text-[#8697C4] transition-colors hover:bg-[#EDE8F5] hover:text-[#9A3412]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {futureItems.length > 0 && (
        <div className="mt-5 border-t border-[#ADBBDA]/45 pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-[13.5px] font-semibold text-[#3D52A0]">
              Future / optional requirements ({futureItems.length})
            </h4>
            <span className="text-[12px] text-[#8697C4]">Deferred — not confirmed for launch</span>
          </div>
          <ul className="mt-2 divide-y divide-[#EDE8F5]">
            {futureItems.map((item) => (
              <li key={item.id} className="flex items-start justify-between gap-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <p className="text-[14px] font-medium text-[#162044]">{item.title}</p>
                    <span className="text-[12px] text-[#3D52A0]">Future phase</span>
                  </div>
                  {item.quote && (
                    <blockquote className="mt-1.5 rounded-md bg-[#EDE8F5]/55 px-3 py-1.5 text-[12.5px] leading-relaxed text-[#253466]">
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>
                  )}
                </div>
                {onDeleteFuture && (
                  <button
                    type="button"
                    onClick={() => onDeleteFuture(item.id)}
                    aria-label={`Delete future requirement ${item.title}`}
                    className="rounded-md p-1.5 text-[#8697C4] transition-colors hover:bg-[#EDE8F5] hover:text-[#9A3412]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Unclear / Vague Terms                                                   */
/* -------------------------------------------------------------------------- */

export function VagueTermsSection({
  items,
  originalRequest,
  isCopied,
  onCopy,
  onUpdate,
  onAdd,
  onDelete,
}: {
  items: VagueTermItem[];
  originalRequest: string;
  isCopied: boolean;
  onCopy: () => void;
  onUpdate: (id: string, next: Partial<VagueTermItem>) => void;
  onAdd: (item: Omit<VagueTermItem, 'id'>) => void;
  onDelete: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTerm, setDraftTerm] = useState('');
  const [draftExplanation, setDraftExplanation] = useState('');
  const [adding, setAdding] = useState(false);
  const [newTerm, setNewTerm] = useState('');
  const [newExplanation, setNewExplanation] = useState('');
  const [newCategory, setNewCategory] = useState<BriefCategory>('Scope');
  const [newQuote, setNewQuote] = useState('');
  const [addWarning, setAddWarning] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerm.trim() || !newExplanation.trim()) return;
    if (newQuote.trim() && !verifyExactQuote(originalRequest, newQuote.trim())) {
      setAddWarning('Quote must match the original request exactly, or leave it blank.');
      return;
    }
    onAdd({
      term: newTerm.trim(),
      category: newCategory,
      explanation: newExplanation.trim(),
      quote: newQuote.trim(),
      isUserAdded: true,
    });
    setNewTerm('');
    setNewExplanation('');
    setNewQuote('');
    setAddWarning('');
    setAdding(false);
  };

  return (
    <section
      aria-label="Unclear or vague terms"
      className="rounded-xl border border-[#ADBBDA]/60 bg-white p-5 sm:p-6"
    >
      <SectionHeader
        index="02"
        title="Unclear or vague terms"
        countText={`${items.length} flagged`}
        subtitle="Subjective words, open-ended quantities, or soft deadlines that need agreement before estimating."
        isCopied={isCopied}
        onCopy={onCopy}
        extraAction={
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        }
      />

      {adding && (
        <form
          onSubmit={handleAdd}
          className="mt-4 space-y-3 rounded-lg border border-[#ADBBDA]/60 bg-[#EDE8F5]/35 p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              placeholder='Ambiguous phrase (e.g. "scalable")'
              className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044] sm:col-span-2"
              required
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as BriefCategory)}
              className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={newExplanation}
            onChange={(e) => setNewExplanation(e.target.value)}
            rows={2}
            placeholder="Why does this phrase need clarification?"
            className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13px] text-[#162044]"
            required
          />
          <input
            type="text"
            value={newQuote}
            onChange={(e) => {
              setNewQuote(e.target.value);
              setAddWarning('');
            }}
            placeholder="Exact quote from original request (optional)"
            className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13px] text-[#162044]"
          />
          {addWarning && <p className="text-[12px] text-[#9A3412]">{addWarning}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setAdding(false);
                setAddWarning('');
              }}
              className="rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-[#253466] hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#3D52A0] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#162044]"
            >
              Save term
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="mt-5 text-[13.5px] text-[#253466]/70">
          No ambiguous keywords were detected by the rule set.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[#EDE8F5]">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <li key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                {isEditing ? (
                  <div className="space-y-2.5 rounded-lg border border-[#ADBBDA]/70 bg-[#EDE8F5]/30 p-3.5">
                    <input
                      type="text"
                      value={draftTerm}
                      onChange={(e) => setDraftTerm(e.target.value)}
                      className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13.5px] text-[#162044]"
                      aria-label="Vague term"
                    />
                    <textarea
                      value={draftExplanation}
                      onChange={(e) => setDraftExplanation(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13px] text-[#162044]"
                      aria-label="Explanation"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-2.5 py-1 text-[12px] font-medium text-[#253466] hover:bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!draftTerm.trim()) return;
                          onUpdate(item.id, {
                            term: draftTerm.trim(),
                            explanation: draftExplanation.trim(),
                          });
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-[#3D52A0] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#162044]"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <p className="text-[14.5px] font-semibold text-[#162044]">
                          &ldquo;{item.term}&rdquo;
                        </p>
                        <span className="text-[12px] text-[#8697C4]">
                          {item.category}
                          {item.isUserAdded ? ' · Added manually' : ''}
                        </span>
                      </div>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-[#253466]/85">
                        {item.explanation}
                      </p>
                      {item.quote && (
                        <blockquote className="mt-2 rounded-md bg-[#F6F4FA] px-3 py-2 text-[12.5px] leading-relaxed text-[#3D52A0]">
                          &ldquo;{item.quote}&rdquo;
                        </blockquote>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setDraftTerm(item.term);
                          setDraftExplanation(item.explanation);
                        }}
                        aria-label={`Edit vague term ${item.term}`}
                        className="rounded-md p-1.5 text-[#8697C4] transition-colors hover:bg-[#EDE8F5] hover:text-[#162044]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Delete vague term ${item.term}`}
                        className="rounded-md p-1.5 text-[#8697C4] transition-colors hover:bg-[#EDE8F5] hover:text-[#9A3412]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Missing Decisions                                                       */
/* -------------------------------------------------------------------------- */

export function MissingDecisionsSection({
  items,
  isCopied,
  onCopy,
  onUpdate,
  onAdd,
  onDelete,
}: {
  items: MissingDecisionItem[];
  isCopied: boolean;
  onCopy: () => void;
  onUpdate: (id: string, next: Partial<MissingDecisionItem>) => void;
  onAdd: (item: Omit<MissingDecisionItem, 'id'>) => void;
  onDelete: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftResolution, setDraftResolution] = useState('');
  const [draftReason, setDraftReason] = useState('');
  const [adding, setAdding] = useState(false);
  const [newTopic, setNewTopic] = useState('');
  const [newReason, setNewReason] = useState('');
  const [newCategory, setNewCategory] = useState<BriefCategory>('Scope');

  const unresolvedCount = items.filter((i) => i.status !== 'Resolved').length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopic.trim() || !newReason.trim()) return;
    onAdd({
      topic: newTopic.trim(),
      category: newCategory,
      status: 'Not mentioned',
      reason: newReason.trim(),
      isUserAdded: true,
    });
    setNewTopic('');
    setNewReason('');
    setAdding(false);
  };

  return (
    <section
      aria-label="Missing decisions"
      className="rounded-xl border border-[#ADBBDA]/60 bg-white p-5 sm:p-6"
    >
      <SectionHeader
        index="03"
        title="Missing decisions"
        countText={`${unresolvedCount} open`}
        subtitle="Key scoping areas missing or under-specified. Record the client's answer once confirmed."
        isCopied={isCopied}
        onCopy={onCopy}
        extraAction={
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        }
      />

      {adding && (
        <form
          onSubmit={handleAdd}
          className="mt-4 space-y-3 rounded-lg border border-[#ADBBDA]/60 bg-[#EDE8F5]/35 p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="Missing decision topic"
              className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044] sm:col-span-2"
              required
            />
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as BriefCategory)}
              className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={newReason}
            onChange={(e) => setNewReason(e.target.value)}
            placeholder="Why this needs to be decided before build starts"
            className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13px] text-[#162044]"
            required
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-[#253466] hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#3D52A0] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#162044]"
            >
              Save gap
            </button>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="mt-5 text-[13.5px] text-[#253466]/70">
          All standard scoping areas appear covered in the pasted text.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-[#EDE8F5]">
          {items.map((item) => {
            const isEditing = editingId === item.id;
            const isResolved = item.status === 'Resolved';
            return (
              <li key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                {isEditing ? (
                  <div className="space-y-2.5 rounded-lg border border-[#ADBBDA]/70 bg-[#EDE8F5]/30 p-3.5">
                    <p className="text-[13.5px] font-semibold text-[#162044]">{item.topic}</p>
                    <input
                      type="text"
                      value={draftReason}
                      onChange={(e) => setDraftReason(e.target.value)}
                      className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13px] text-[#162044]"
                      aria-label="Reason missing"
                    />
                    <input
                      type="text"
                      value={draftResolution}
                      onChange={(e) => setDraftResolution(e.target.value)}
                      placeholder="Record client's decision to mark as resolved..."
                      className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13px] text-[#162044]"
                      aria-label="Client decision"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-2.5 py-1 text-[12px] font-medium text-[#253466] hover:bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onUpdate(item.id, {
                            reason: draftReason.trim() || item.reason,
                            resolution: draftResolution.trim() || undefined,
                            status: draftResolution.trim()
                              ? 'Resolved'
                              : item.status === 'Resolved'
                                ? 'Needs specifics'
                                : item.status,
                          });
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-[#3D52A0] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#162044]"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <p
                          className={`text-[14.5px] font-medium ${
                            isResolved ? 'text-[#8697C4] line-through' : 'text-[#162044]'
                          }`}
                        >
                          {item.topic}
                        </p>
                        <span
                          className={`text-[12px] font-medium ${
                            isResolved
                              ? 'text-[#1E6B52]'
                              : item.status === 'Needs specifics'
                                ? 'text-[#3D52A0]'
                                : 'text-[#8697C4]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-[#253466]/80">
                        {item.reason}
                      </p>
                      {item.resolution && (
                        <p className="mt-1.5 rounded-md bg-[#EDE8F5]/65 px-3 py-1.5 text-[13px] text-[#162044]">
                          <span className="font-medium text-[#3D52A0]">Decision: </span>
                          {item.resolution}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setDraftReason(item.reason);
                          setDraftResolution(item.resolution ?? '');
                        }}
                        aria-label={`Edit or resolve ${item.topic}`}
                        className="rounded-md px-2 py-1 text-[12px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5]"
                      >
                        {isResolved ? 'Edit' : 'Resolve'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Delete missing decision ${item.topic}`}
                        className="rounded-md p-1.5 text-[#8697C4] transition-colors hover:bg-[#EDE8F5] hover:text-[#9A3412]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Deliverables Checklist (Explicit vs Suggested)                          */
/* -------------------------------------------------------------------------- */

export function DeliverablesChecklistSection({
  items,
  isCopied,
  onCopy,
  onToggle,
  onUpdate,
  onAdd,
  onDelete,
}: {
  items: DeliverableItem[];
  isCopied: boolean;
  onCopy: () => void;
  onToggle: (id: string) => void;
  onUpdate: (id: string, title: string) => void;
  onAdd: (title: string, type: 'explicit' | 'suggested') => void;
  onDelete: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<'explicit' | 'suggested'>('explicit');

  const explicit = items.filter((d) => d.type === 'explicit');
  const suggested = items.filter((d) => d.type === 'suggested');
  const checkedCount = items.filter((d) => d.checked).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAdd(newTitle.trim(), newType);
    setNewTitle('');
    setAdding(false);
  };

  const renderGroup = (
    heading: string,
    caption: string,
    list: DeliverableItem[],
    emptyText: string
  ) => (
    <div className="mt-5 first:mt-4">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-[13.5px] font-semibold text-[#162044]">{heading}</h4>
        <span className="text-[12px] text-[#8697C4]">{caption}</span>
      </div>
      {list.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#ADBBDA]/70 px-3.5 py-3 text-[13px] text-[#8697C4]">
          {emptyText}
        </p>
      ) : (
        <ul className="divide-y divide-[#EDE8F5] rounded-lg border border-[#ADBBDA]/45">
          {list.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-[#EDE8F5]/25"
              >
                {isEditing ? (
                  <div className="flex w-full items-center gap-2">
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-[#ADBBDA] bg-white px-2.5 py-1 text-[13.5px] text-[#162044]"
                      aria-label="Deliverable title"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (draftTitle.trim()) onUpdate(item.id, draftTitle.trim());
                        setEditingId(null);
                      }}
                      className="rounded-lg bg-[#3D52A0] px-2.5 py-1 text-[12px] font-medium text-white"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg px-2 py-1 text-[12px] text-[#253466] hover:bg-[#EDE8F5]"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => onToggle(item.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#8697C4] accent-[#3D52A0]"
                      />
                      <div className="min-w-0 flex-1">
                        <span
                          className={`block text-[14px] leading-snug ${
                            item.checked ? 'text-[#8697C4] line-through' : 'text-[#162044]'
                          }`}
                        >
                          {item.title}
                        </span>
                        {item.quote ? (
                          <span className="mt-1 block text-[12px] leading-snug text-[#3D52A0]/85">
                            Quote: &ldquo;{item.quote}&rdquo;
                          </span>
                        ) : (
                          item.note && (
                            <span className="mt-0.5 block text-[12px] leading-snug text-[#8697C4]">
                              {item.note}
                            </span>
                          )
                        )}
                      </div>
                    </label>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setDraftTitle(item.title);
                        }}
                        aria-label={`Edit deliverable ${item.title}`}
                        className="rounded-md p-1.5 text-[#8697C4] hover:bg-[#EDE8F5] hover:text-[#162044]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Delete deliverable ${item.title}`}
                        className="rounded-md p-1.5 text-[#8697C4] hover:bg-[#EDE8F5] hover:text-[#9A3412]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  return (
    <section
      aria-label="Deliverables checklist"
      className="rounded-xl border border-[#ADBBDA]/60 bg-white p-5 sm:p-6"
    >
      <SectionHeader
        index="04"
        title="Deliverables checklist"
        countText={`${checkedCount} / ${items.length} checked`}
        subtitle="Explicit deliverables come straight from the client's words. Suggested items help prevent launch gaps."
        isCopied={isCopied}
        onCopy={onCopy}
        extraAction={
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        }
      />

      {adding && (
        <form
          onSubmit={handleAdd}
          className="mt-4 flex flex-col gap-2.5 rounded-lg border border-[#ADBBDA]/60 bg-[#EDE8F5]/35 p-4 sm:flex-row"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Deliverable name"
            className="min-w-0 flex-1 rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044]"
            required
          />
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as 'explicit' | 'suggested')}
            className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044]"
          >
            <option value="explicit">Explicit</option>
            <option value="suggested">Suggested</option>
          </select>
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-[#3D52A0] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#162044]"
          >
            Add
          </button>
        </form>
      )}

      {renderGroup(
        `Explicit deliverables (${explicit.length})`,
        'Directly requested in client text',
        explicit,
        'No explicit deliverables matched. Add confirmed deliverables above.'
      )}
      {renderGroup(
        `Suggested deliverables (${suggested.length})`,
        'Recommended baseline — confirm before promising',
        suggested,
        'No suggested deliverables listed.'
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Clarification Questions                                                 */
/* -------------------------------------------------------------------------- */

export function ClarificationQuestionsSection({
  items,
  isCopied,
  onCopy,
  onToggle,
  onUpdate,
  onAdd,
  onDelete,
}: {
  items: ClarificationQuestion[];
  isCopied: boolean;
  onCopy: () => void;
  onToggle: (id: string) => void;
  onUpdate: (id: string, question: string) => void;
  onAdd: (question: string, category: BriefCategory) => void;
  onDelete: (id: string) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [adding, setAdding] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newCategory, setNewCategory] = useState<BriefCategory>('Scope');

  const selectedCount = items.filter((q) => q.selected).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;
    onAdd(newQuestion.trim(), newCategory);
    setNewQuestion('');
    setAdding(false);
  };

  return (
    <section
      aria-label="Clarification questions for the client"
      className="rounded-xl border border-[#ADBBDA]/60 bg-white p-5 sm:p-6"
    >
      <SectionHeader
        index="05"
        title="Clarification questions"
        countText={`${selectedCount} selected`}
        subtitle="Uncheck questions you don't need—Copy section copies only your selected questions."
        isCopied={isCopied}
        onCopy={onCopy}
        copyLabel="Copy selected"
        extraAction={
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        }
      />

      {adding && (
        <form
          onSubmit={handleAdd}
          className="mt-4 space-y-2.5 rounded-lg border border-[#ADBBDA]/60 bg-[#EDE8F5]/35 p-4"
        >
          <textarea
            value={newQuestion}
            onChange={(e) => setNewQuestion(e.target.value)}
            rows={2}
            placeholder="Write a polite, specific question for the client..."
            className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13.5px] text-[#162044]"
            required
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as BriefCategory)}
              className="rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13px] text-[#162044]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-[#253466] hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#3D52A0] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#162044]"
              >
                Save question
              </button>
            </div>
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <p className="mt-5 text-[13.5px] text-[#253466]/70">No clarification questions added yet.</p>
      ) : (
        <ul className="mt-4 divide-y divide-[#EDE8F5]">
          {items.map((q) => {
            const isEditing = editingId === q.id;
            return (
              <li key={q.id} className="py-3 first:pt-1 last:pb-1">
                {isEditing ? (
                  <div className="space-y-2 rounded-lg border border-[#ADBBDA]/70 bg-[#EDE8F5]/30 p-3">
                    <textarea
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      rows={2}
                      className="w-full rounded-lg border border-[#ADBBDA] bg-white px-3 py-1.5 text-[13.5px] text-[#162044]"
                      aria-label="Question text"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-2.5 py-1 text-[12px] text-[#253466] hover:bg-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (draftText.trim()) onUpdate(q.id, draftText.trim());
                          setEditingId(null);
                        }}
                        className="rounded-lg bg-[#3D52A0] px-3 py-1 text-[12px] font-medium text-white"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={q.selected}
                        onChange={() => onToggle(q.id)}
                        className="mt-1 h-4 w-4 shrink-0 rounded border-[#8697C4] accent-[#3D52A0]"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[14px] leading-relaxed ${
                            q.selected ? 'text-[#162044]' : 'text-[#8697C4]'
                          }`}
                        >
                          {q.question}
                        </p>
                        <p className="mt-0.5 text-[12px] text-[#8697C4]">
                          {q.category}
                          {q.basedOn ? ` · ${q.basedOn}` : q.isUserAdded ? ' · Added manually' : ''}
                        </p>
                      </div>
                    </label>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(q.id);
                          setDraftText(q.question);
                        }}
                        aria-label="Edit question"
                        className="rounded-md p-1.5 text-[#8697C4] hover:bg-[#EDE8F5] hover:text-[#162044]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(q.id)}
                        aria-label="Delete question"
                        className="rounded-md p-1.5 text-[#8697C4] hover:bg-[#EDE8F5] hover:text-[#9A3412]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Original Client Request (with exact substring highlighting)             */
/* -------------------------------------------------------------------------- */

export function OriginalRequestSection({
  originalRequest,
  vagueTerms,
  requirements,
  excludedItems = [],
  futureItems = [],
  isCopied,
  onCopy,
}: {
  originalRequest: string;
  vagueTerms: VagueTermItem[];
  requirements: ConfirmedRequirement[];
  excludedItems?: ScopeNoteItem[];
  futureItems?: ScopeNoteItem[];
  isCopied: boolean;
  onCopy: () => void;
}) {
  const [highlightMode, setHighlightMode] = useState(true);

  const segments = useMemo(() => {
    if (!highlightMode) {
      return [{ text: originalRequest, kind: 'plain' as const }];
    }

    type Kind = 'plain' | 'requirement' | 'future' | 'excluded' | 'vague';
    type Range = { start: number; end: number; kind: Exclude<Kind, 'plain'> };
    const ranges: Range[] = [];

    const pushExact = (
      text: string,
      kind: Exclude<Kind, 'plain'>,
      start?: number,
      end?: number
    ) => {
      if (!text) return;
      if (
        typeof start === 'number' &&
        typeof end === 'number' &&
        verifyQuoteSpan(originalRequest, text, start, end)
      ) {
        ranges.push({ start, end, kind });
        return;
      }
      if (!verifyExactQuote(originalRequest, text)) return;
      const idx = originalRequest.indexOf(text);
      if (idx !== -1) {
        ranges.push({ start: idx, end: idx + text.length, kind });
      }
    };

    requirements.forEach((req) => pushExact(req.quote, 'requirement', req.quoteStart, req.quoteEnd));
    futureItems.forEach((item) => pushExact(item.quote, 'future', item.quoteStart, item.quoteEnd));
    excludedItems.forEach((item) => pushExact(item.quote, 'excluded', item.quoteStart, item.quoteEnd));
    vagueTerms.forEach((vt) => pushExact(vt.term, 'vague', vt.termStart, vt.termEnd));

    if (ranges.length === 0) {
      return [{ text: originalRequest, kind: 'plain' as const }];
    }

    // Priority: plain(0) < requirement(1) < future(2) < excluded(3) < vague(4)
    const priorityMap: Record<Exclude<Kind, 'plain'>, number> = {
      requirement: 1,
      future: 2,
      excluded: 3,
      vague: 4,
    };
    const marks = new Uint8Array(originalRequest.length);
    ranges.forEach((r) => {
      const code = priorityMap[r.kind];
      for (let i = Math.max(0, r.start); i < Math.min(originalRequest.length, r.end); i++) {
        if (code > marks[i]) marks[i] = code;
      }
    });

    const decode = (code: number): Kind => {
      if (code === 4) return 'vague';
      if (code === 3) return 'excluded';
      if (code === 2) return 'future';
      if (code === 1) return 'requirement';
      return 'plain';
    };

    const out: Array<{ text: string; kind: Kind }> = [];
    let cursor = 0;
    while (cursor < originalRequest.length) {
      const curMark = marks[cursor];
      let next = cursor + 1;
      while (next < originalRequest.length && marks[next] === curMark) next++;
      out.push({
        text: originalRequest.slice(cursor, next),
        kind: decode(curMark),
      });
      cursor = next;
    }
    return out;
  }, [excludedItems, futureItems, highlightMode, originalRequest, requirements, vagueTerms]);

  const wordCount = originalRequest.split(/\s+/).filter(Boolean).length;

  return (
    <section
      aria-label="Original client request"
      className="rounded-xl border border-[#ADBBDA]/60 bg-white p-5 sm:p-6"
    >
      <SectionHeader
        index="06"
        title="Original client request"
        countText={`${wordCount} word${wordCount === 1 ? '' : 's'}`}
        subtitle="Unmodified source text kept for traceability against every extracted quote."
        isCopied={isCopied}
        onCopy={onCopy}
        copyLabel="Copy original"
        extraAction={
          <button
            type="button"
            onClick={() => setHighlightMode((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5]"
          >
            {highlightMode ? (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                Plain text
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                Highlight matches
              </>
            )}
          </button>
        }
      />

      {highlightMode && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[12px] text-[#253466]/80">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#7091E6]/25" aria-hidden="true" />
            Confirmed quote
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#F5C58A]/55" aria-hidden="true" />
            Vague term
          </span>
          {excludedItems.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#FECACA]/70" aria-hidden="true" />
              Excluded
            </span>
          )}
          {futureItems.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#EDE8F5]" aria-hidden="true" />
              Future phase
            </span>
          )}
        </div>
      )}

      <div className="mt-3 whitespace-pre-wrap rounded-lg border border-[#EDE8F5] bg-[#FAF9FC] p-4 text-[14px] leading-[1.7] text-[#162044]">
        {segments.map((seg, i) => {
          if (seg.kind === 'vague') {
            return (
              <mark
                key={i}
                className="rounded-sm bg-[#F5C58A]/50 px-0.5 text-[#162044]"
              >
                {seg.text}
              </mark>
            );
          }
          if (seg.kind === 'excluded') {
            return (
              <mark
                key={i}
                className="rounded-sm bg-[#FECACA]/60 px-0.5 text-[#7F1D1D]"
              >
                {seg.text}
              </mark>
            );
          }
          if (seg.kind === 'future') {
            return (
              <mark
                key={i}
                className="rounded-sm bg-[#EDE8F5] px-0.5 text-[#3D52A0]"
              >
                {seg.text}
              </mark>
            );
          }
          if (seg.kind === 'requirement') {
            return (
              <mark
                key={i}
                className="rounded-sm bg-[#7091E6]/18 px-0.5 text-[#162044]"
              >
                {seg.text}
              </mark>
            );
          }
          return <span key={i}>{seg.text}</span>;
        })}
      </div>
    </section>
  );
}
