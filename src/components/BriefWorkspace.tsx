import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FilePlus2,
  FileSearch,
  FileText,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  analyzeClientRequest,
  formatCompleteBriefForCopy,
  formatSectionForCopy,
  SAMPLE_REQUESTS,
} from '../lib/briefAnalyzer';
import {
  loadWorkspaceState,
  saveActiveDraftId,
  saveDrafts,
  upsertDraft,
} from '../lib/storage';
import type {
  BriefCategory,
  ConfirmedRequirement,
  MissingDecisionItem,
  SavedBriefDraft,
  StructuredBrief,
  VagueTermItem,
  WorkspaceSectionTab,
} from '../types/brief';
import {
  ClarificationQuestionsSection,
  ConfirmedRequirementsSection,
  DeliverablesChecklistSection,
  MissingDecisionsSection,
  OriginalRequestSection,
  VagueTermsSection,
} from './EditableListSections';

interface BriefWorkspaceProps {
  pendingSampleId?: string | null;
  onSampleConsumed?: () => void;
}

const SECTION_TABS: Array<{ id: WorkspaceSectionTab; label: string }> = [
  { id: 'all', label: 'All sections' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'vague', label: 'Vague terms' },
  { id: 'missing', label: 'Missing' },
  { id: 'deliverables', label: 'Deliverables' },
  { id: 'questions', label: 'Questions' },
  { id: 'original', label: 'Original' },
];

function createDraftId(): string {
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to textarea copy below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function BriefWorkspace({
  pendingSampleId,
  onSampleConsumed,
}: BriefWorkspaceProps) {
  const [drafts, setDrafts] = useState<SavedBriefDraft[]>(() => {
    return loadWorkspaceState().drafts;
  });

  const [activeDraftId, setActiveDraftId] = useState<string>(() => {
    const loaded = loadWorkspaceState();
    return loaded.activeDraftId ?? createDraftId();
  });

  const [projectTitle, setProjectTitle] = useState<string>(() => {
    const loaded = loadWorkspaceState();
    const active = loaded.drafts.find((d) => d.id === loaded.activeDraftId);
    return active?.projectTitle ?? '';
  });

  const [rawInput, setRawInput] = useState<string>(() => {
    const loaded = loadWorkspaceState();
    const active = loaded.drafts.find((d) => d.id === loaded.activeDraftId);
    return active?.rawInput ?? '';
  });

  const [brief, setBrief] = useState<StructuredBrief | null>(() => {
    const loaded = loadWorkspaceState();
    const active = loaded.drafts.find((d) => d.id === loaded.activeDraftId);
    return active?.brief ?? null;
  });

  const [activeTab, setActiveTab] = useState<WorkspaceSectionTab>('all');
  const [inputError, setInputError] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [lastSavedLabel, setLastSavedLabel] = useState<string>('');

  // Persist changes to localStorage whenever state updates
  useEffect(() => {
    const hasContent = rawInput.trim().length > 0 || projectTitle.trim().length > 0 || brief !== null;
    if (!hasContent) return;

    const nextDrafts = upsertDraft(drafts, {
      id: activeDraftId,
      projectTitle: projectTitle || brief?.projectTitle || 'Untitled draft',
      rawInput,
      brief,
    });
    const ok = saveDrafts(nextDrafts);
    saveActiveDraftId(activeDraftId);
    setDrafts((prev) => {
      const sameLength = prev.length === nextDrafts.length;
      if (
        sameLength &&
        prev[0]?.id === nextDrafts[0]?.id &&
        prev[0]?.updatedAt === nextDrafts[0]?.updatedAt
      ) {
        return prev;
      }
      return nextDrafts;
    });
    if (ok) {
      setLastSavedLabel('Saved locally');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDraftId, projectTitle, rawInput, brief]);

  // Handle "Try a sample request" triggered from the Hero
  useEffect(() => {
    if (!pendingSampleId) return;
    const sample = SAMPLE_REQUESTS.find((s) => s.id === pendingSampleId);
    if (sample) {
      loadSample(sample.id);
    }
    onSampleConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSampleId]);

  const markCopied = (key: string) => {
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((current) => (current === key ? null : current));
    }, 1800);
  };

  const handleAnalyze = () => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setInputError('Paste a client project request above before running the brief review.');
      return;
    }
    setInputError('');
    const result = analyzeClientRequest(trimmed, projectTitle);
    if (!result) {
      setInputError('Please enter meaningful project text to analyze.');
      return;
    }
    setBrief(result);
    if (!projectTitle.trim()) {
      setProjectTitle(result.projectTitle);
    }
    setActiveTab('all');
    setConfirmClear(false);
    setConfirmReset(false);
  };

  const loadSample = (sampleId: string) => {
    const sample = SAMPLE_REQUESTS.find((s) => s.id === sampleId);
    if (!sample) return;
    const newId = createDraftId();
    const generated = analyzeClientRequest(sample.text, sample.suggestedTitle);
    setActiveDraftId(newId);
    setProjectTitle(sample.suggestedTitle);
    setRawInput(sample.text);
    setBrief(generated);
    setInputError('');
    setActiveTab('all');
    setConfirmClear(false);
    setConfirmReset(false);
  };

  const startNewDraft = () => {
    const newId = createDraftId();
    setActiveDraftId(newId);
    setProjectTitle('');
    setRawInput('');
    setBrief(null);
    setInputError('');
    setActiveTab('all');
    setConfirmClear(false);
    setConfirmReset(false);
    saveActiveDraftId(newId);
  };

  const selectDraft = (id: string) => {
    const found = drafts.find((d) => d.id === id);
    if (!found) return;
    setActiveDraftId(found.id);
    setProjectTitle(found.projectTitle);
    setRawInput(found.rawInput);
    setBrief(found.brief);
    setInputError('');
    setActiveTab('all');
    setConfirmClear(false);
    setConfirmReset(false);
    saveActiveDraftId(found.id);
  };

  const deleteCurrentDraft = () => {
    const remaining = drafts.filter((d) => d.id !== activeDraftId);
    saveDrafts(remaining);
    setDrafts(remaining);
    if (remaining.length > 0) {
      const next = remaining[0];
      setActiveDraftId(next.id);
      setProjectTitle(next.projectTitle);
      setRawInput(next.rawInput);
      setBrief(next.brief);
      saveActiveDraftId(next.id);
    } else {
      startNewDraft();
    }
    setConfirmClear(false);
    setLastSavedLabel('');
  };

  const handleClearWorkspace = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setConfirmReset(false);
      return;
    }
    deleteCurrentDraft();
  };

  const handleResetEdits = () => {
    if (!rawInput.trim()) return;
    if (!confirmReset) {
      setConfirmReset(true);
      setConfirmClear(false);
      return;
    }
    const fresh = analyzeClientRequest(rawInput, projectTitle);
    setBrief(fresh);
    setConfirmReset(false);
  };

  const updateBrief = (updater: (current: StructuredBrief) => StructuredBrief) => {
    setBrief((prev) => {
      if (!prev) return prev;
      return {
        ...updater(prev),
        projectTitle: projectTitle.trim() || prev.projectTitle,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const handleCopyFullBrief = async () => {
    if (!brief) return;
    const synced: StructuredBrief = {
      ...brief,
      projectTitle: projectTitle.trim() || brief.projectTitle,
    };
    const ok = await copyTextToClipboard(formatCompleteBriefForCopy(synced));
    if (ok) markCopied('full');
  };

  const handleCopySection = async (
    section: 'confirmed' | 'vague' | 'missing' | 'deliverables' | 'questions' | 'original'
  ) => {
    if (!brief) return;
    const ok = await copyTextToClipboard(formatSectionForCopy(brief, section));
    if (ok) markCopied(section);
  };

  const handleDownloadMarkdown = () => {
    if (!brief) return;
    const synced: StructuredBrief = {
      ...brief,
      projectTitle: projectTitle.trim() || brief.projectTitle,
    };
    const content = formatCompleteBriefForCopy(synced);
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeName = synced.projectTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'project-brief';
    link.href = url;
    link.download = `${safeName}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const wordCount = rawInput.trim() ? rawInput.trim().split(/\s+/).length : 0;
  const charCount = rawInput.length;

  const openMissingCount = brief
    ? brief.missingDecisions.filter((m) => m.status !== 'Resolved').length
    : 0;
  const checkedDeliverables = brief
    ? brief.deliverables.filter((d) => d.checked).length
    : 0;

  return (
    <section
      id="workspace"
      className="scroll-mt-16 border-b border-[#ADBBDA]/40 bg-white py-14 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        {/* Section header + draft management bar */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#ADBBDA]/55 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-[13px] font-medium text-[#3D52A0]">Brief-review workspace</p>
            <h2 className="font-editorial mt-1.5 text-[clamp(2rem,3.2vw,2.65rem)] leading-[1.1] text-[#162044]">
              Review a client request now.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {drafts.length > 0 && (
              <label className="inline-flex items-center gap-2 text-[12.5px] text-[#3D52A0]">
                <span className="hidden sm:inline">Saved:</span>
                <select
                  value={drafts.some((d) => d.id === activeDraftId) ? activeDraftId : ''}
                  onChange={(e) => {
                    if (e.target.value) selectDraft(e.target.value);
                  }}
                  aria-label="Switch saved brief"
                  className="max-w-[200px] truncate rounded-lg border border-[#ADBBDA]/75 bg-white px-2.5 py-1.5 text-[13px] text-[#162044]"
                >
                  {!drafts.some((d) => d.id === activeDraftId) && (
                    <option value="">Current unsaved draft</option>
                  )}
                  {drafts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.projectTitle || 'Untitled draft'}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={startNewDraft}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#ADBBDA]/75 bg-white px-3 py-1.5 text-[13px] font-medium text-[#3D52A0] transition-colors hover:bg-[#EDE8F5] hover:text-[#162044]"
            >
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              New brief
            </button>
          </div>
        </div>

        {/* Main 2-column studio grid */}
        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* LEFT: Client Request Input Pane (sticky on desktop) */}
          <div className="lg:sticky lg:top-24 lg:col-span-5">
            <div className="rounded-xl border border-[#ADBBDA]/65 bg-[#F6F4FA]/70 p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="project-title-input"
                  className="text-[12.5px] font-medium text-[#3D52A0]"
                >
                  Project title
                </label>
                {lastSavedLabel && (
                  <span className="text-[12px] text-[#8697C4]">{lastSavedLabel}</span>
                )}
              </div>

              <input
                id="project-title-input"
                type="text"
                value={projectTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  setProjectTitle(val);
                  if (brief) {
                    setBrief({ ...brief, projectTitle: val || brief.projectTitle });
                  }
                }}
                placeholder="e.g. Harborview Bakery Website"
                className="mt-1.5 w-full rounded-lg border border-[#ADBBDA] bg-white px-3.5 py-2 text-[14px] text-[#162044] placeholder:text-[#8697C4]"
              />

              <div className="mt-4 flex items-center justify-between gap-2">
                <label
                  htmlFor="client-request-input"
                  className="text-[12.5px] font-medium text-[#3D52A0]"
                >
                  Client request text
                </label>
                <span className="tabular-nums text-[12px] text-[#8697C4]">
                  {wordCount} words · {charCount} chars
                </span>
              </div>

              <textarea
                id="client-request-input"
                value={rawInput}
                onChange={(e) => {
                  setRawInput(e.target.value);
                  if (inputError) setInputError('');
                  setConfirmClear(false);
                }}
                rows={10}
                placeholder="Paste the client's email, message, or rough project notes here..."
                className="mt-1.5 w-full resize-y rounded-lg border border-[#ADBBDA] bg-white px-3.5 py-3 text-[14px] leading-[1.6] text-[#162044] placeholder:text-[#8697C4]"
              />

              {inputError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-lg border border-[#F2C6B8] bg-[#FFF4F0] px-3.5 py-2.5 text-[13px] text-[#9A3412]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{inputError}</span>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  className="inline-flex flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#3D52A0] px-4 py-2.5 text-[14px] font-medium text-white transition-colors hover:bg-[#162044]"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  {brief ? 'Re-analyze request' : 'Generate project brief'}
                </button>

                {(rawInput || brief) && (
                  <button
                    type="button"
                    onClick={handleClearWorkspace}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2.5 text-[13.5px] font-medium transition-colors ${
                      confirmClear
                        ? 'border-[#9A3412] bg-[#9A3412] text-white'
                        : 'border-[#ADBBDA] bg-white text-[#253466] hover:border-[#9A3412] hover:text-[#9A3412]'
                    }`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    {confirmClear ? 'Confirm clear' : 'Clear'}
                  </button>
                )}
              </div>

              {confirmClear && (
                <p className="mt-2 text-[12px] text-[#9A3412]">
                  Click &ldquo;Confirm clear&rdquo; to remove this draft from local storage.{' '}
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="underline"
                  >
                    Cancel
                  </button>
                </p>
              )}

              {/* Honest rule-based transparency note */}
              <p className="mt-4 border-t border-[#ADBBDA]/45 pt-3.5 text-[12px] leading-relaxed text-[#253466]/75">
                Analysis uses deterministic, rule-based JavaScript matching right in your browser—no
                AI model is called, and no quote is ever fabricated.
              </p>

              {/* Sample requests for quick testing */}
              <div className="mt-5">
                <p className="text-[12px] font-medium text-[#3D52A0]">
                  Load a sample client request
                </p>
                <div className="mt-2 space-y-2">
                  {SAMPLE_REQUESTS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => loadSample(sample.id)}
                      className="block w-full rounded-lg border border-[#ADBBDA]/55 bg-white px-3.5 py-2.5 text-left transition-colors hover:border-[#3D52A0] hover:bg-[#EDE8F5]/45"
                    >
                      <span className="block text-[13px] font-medium text-[#162044]">
                        {sample.label}
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-snug text-[#253466]/70">
                        {sample.summary}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Structured Project Brief Output */}
          <div className="lg:col-span-7">
            {!brief ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-[#ADBBDA] bg-[#EDE8F5]/25 px-6 py-12 text-center">
                <FileSearch className="h-6 w-6 text-[#7091E6]" aria-hidden="true" />
                <h3 className="font-editorial mt-4 text-[1.75rem] leading-tight text-[#162044]">
                  Your structured brief will appear here
                </h3>
                <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#253466]/80">
                  Paste any vague client message on the left and click{' '}
                  <strong className="font-medium text-[#162044]">Generate project brief</strong>, or
                  choose a sample request to inspect how BriefReady verifies quotes and surfaces
                  missing decisions.
                </p>
                <button
                  type="button"
                  onClick={() => loadSample(SAMPLE_REQUESTS[0].id)}
                  className="mt-6 rounded-lg border border-[#3D52A0] bg-white px-4 py-2 text-[13.5px] font-medium text-[#3D52A0] transition-colors hover:bg-[#3D52A0] hover:text-white"
                >
                  Try &ldquo;{SAMPLE_REQUESTS[0].label}&rdquo;
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Summary header + actions */}
                <div className="rounded-xl border border-[#ADBBDA]/65 bg-[#EDE8F5]/45 p-5">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0">
                      <h3 className="font-editorial truncate text-[1.85rem] leading-tight text-[#162044]">
                        {projectTitle || brief.projectTitle}
                      </h3>
                      <p className="mt-1 tabular-nums text-[12.5px] text-[#3D52A0]">
                        {brief.confirmedRequirements.length} confirmed
                        {(brief.excludedRequirements?.length ?? 0) > 0 && (
                          <>
                            <span className="mx-2 text-[#ADBBDA]" aria-hidden="true">
                              ·
                            </span>
                            {brief.excludedRequirements?.length} excluded
                          </>
                        )}
                        {(brief.futureRequirements?.length ?? 0) > 0 && (
                          <>
                            <span className="mx-2 text-[#ADBBDA]" aria-hidden="true">
                              ·
                            </span>
                            {brief.futureRequirements?.length} future
                          </>
                        )}
                        <span className="mx-2 text-[#ADBBDA]" aria-hidden="true">
                          ·
                        </span>
                        {brief.vagueTerms.length} vague
                        <span className="mx-2 text-[#ADBBDA]" aria-hidden="true">
                          ·
                        </span>
                        {openMissingCount} missing
                        <span className="mx-2 text-[#ADBBDA]" aria-hidden="true">
                          ·
                        </span>
                        {checkedDeliverables}/{brief.deliverables.length} deliverables
                        <span className="mx-2 text-[#ADBBDA]" aria-hidden="true">
                          ·
                        </span>
                        {brief.clarificationQuestions.length} questions
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCopyFullBrief}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#3D52A0] px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-[#162044]"
                      >
                        {copiedKey === 'full' ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            Copied full brief
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy complete brief
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadMarkdown}
                        aria-label="Download brief as Markdown"
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#ADBBDA] bg-white px-3 py-2 text-[13px] font-medium text-[#3D52A0] transition-colors hover:border-[#3D52A0] hover:text-[#162044]"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        .md
                      </button>

                      <button
                        type="button"
                        onClick={handleResetEdits}
                        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors ${
                          confirmReset
                            ? 'border-[#3D52A0] bg-[#162044] text-white'
                            : 'border-[#ADBBDA] bg-white text-[#253466] hover:border-[#3D52A0]'
                        }`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        {confirmReset ? 'Confirm reset' : 'Reset'}
                      </button>
                    </div>
                  </div>

                  {confirmReset && (
                    <p className="mt-2.5 text-[12px] text-[#253466]">
                      Click &ldquo;Confirm reset&rdquo; to discard manual edits and re-run rules on
                      the input text.{' '}
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="underline"
                      >
                        Cancel
                      </button>
                    </p>
                  )}

                  {/* Section filter tabs */}
                  <div
                    role="tablist"
                    aria-label="Filter brief sections"
                    className="mt-4 flex flex-wrap gap-1 rounded-lg bg-white/80 p-1"
                  >
                    {SECTION_TABS.map((tab) => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          role="tab"
                          type="button"
                          aria-selected={active}
                          onClick={() => setActiveTab(tab.id)}
                          className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                            active
                              ? 'bg-[#3D52A0] text-white'
                              : 'text-[#253466]/80 hover:bg-[#EDE8F5] hover:text-[#162044]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 1. Confirmed Requirements */}
                {(activeTab === 'all' || activeTab === 'confirmed') && (
                  <ConfirmedRequirementsSection
                    items={brief.confirmedRequirements}
                    excludedItems={brief.excludedRequirements ?? []}
                    futureItems={brief.futureRequirements ?? []}
                    originalRequest={brief.originalRequest}
                    isCopied={copiedKey === 'confirmed'}
                    onCopy={() => handleCopySection('confirmed')}
                    onUpdate={(id, next: Partial<ConfirmedRequirement>) =>
                      updateBrief((b) => ({
                        ...b,
                        confirmedRequirements: b.confirmedRequirements.map((item) =>
                          item.id === id ? { ...item, ...next } : item
                        ),
                      }))
                    }
                    onAdd={(item) =>
                      updateBrief((b) => ({
                        ...b,
                        confirmedRequirements: [
                          ...b.confirmedRequirements,
                          { ...item, id: `req-custom-${Date.now()}` },
                        ],
                      }))
                    }
                    onDelete={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        confirmedRequirements: b.confirmedRequirements.filter((i) => i.id !== id),
                      }))
                    }
                    onDeleteExcluded={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        excludedRequirements: (b.excludedRequirements ?? []).filter((i) => i.id !== id),
                      }))
                    }
                    onDeleteFuture={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        futureRequirements: (b.futureRequirements ?? []).filter((i) => i.id !== id),
                      }))
                    }
                  />
                )}

                {/* 2. Unclear / Vague Terms */}
                {(activeTab === 'all' || activeTab === 'vague') && (
                  <VagueTermsSection
                    items={brief.vagueTerms}
                    originalRequest={brief.originalRequest}
                    isCopied={copiedKey === 'vague'}
                    onCopy={() => handleCopySection('vague')}
                    onUpdate={(id, next: Partial<VagueTermItem>) =>
                      updateBrief((b) => ({
                        ...b,
                        vagueTerms: b.vagueTerms.map((item) =>
                          item.id === id ? { ...item, ...next } : item
                        ),
                      }))
                    }
                    onAdd={(item) =>
                      updateBrief((b) => ({
                        ...b,
                        vagueTerms: [
                          ...b.vagueTerms,
                          { ...item, id: `vague-custom-${Date.now()}` },
                        ],
                      }))
                    }
                    onDelete={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        vagueTerms: b.vagueTerms.filter((i) => i.id !== id),
                      }))
                    }
                  />
                )}

                {/* 3. Missing Decisions */}
                {(activeTab === 'all' || activeTab === 'missing') && (
                  <MissingDecisionsSection
                    items={brief.missingDecisions}
                    isCopied={copiedKey === 'missing'}
                    onCopy={() => handleCopySection('missing')}
                    onUpdate={(id, next: Partial<MissingDecisionItem>) =>
                      updateBrief((b) => ({
                        ...b,
                        missingDecisions: b.missingDecisions.map((item) =>
                          item.id === id ? { ...item, ...next } : item
                        ),
                      }))
                    }
                    onAdd={(item) =>
                      updateBrief((b) => ({
                        ...b,
                        missingDecisions: [
                          ...b.missingDecisions,
                          { ...item, id: `miss-custom-${Date.now()}` },
                        ],
                      }))
                    }
                    onDelete={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        missingDecisions: b.missingDecisions.filter((i) => i.id !== id),
                      }))
                    }
                  />
                )}

                {/* 4. Deliverables Checklist */}
                {(activeTab === 'all' || activeTab === 'deliverables') && (
                  <DeliverablesChecklistSection
                    items={brief.deliverables}
                    isCopied={copiedKey === 'deliverables'}
                    onCopy={() => handleCopySection('deliverables')}
                    onToggle={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        deliverables: b.deliverables.map((d) =>
                          d.id === id ? { ...d, checked: !d.checked } : d
                        ),
                      }))
                    }
                    onUpdate={(id, title) =>
                      updateBrief((b) => ({
                        ...b,
                        deliverables: b.deliverables.map((d) =>
                          d.id === id ? { ...d, title } : d
                        ),
                      }))
                    }
                    onAdd={(title, type) =>
                      updateBrief((b) => ({
                        ...b,
                        deliverables: [
                          ...b.deliverables,
                          {
                            id: `del-custom-${Date.now()}`,
                            title,
                            type,
                            checked: false,
                            note:
                              type === 'explicit'
                                ? 'Added manually as explicit deliverable.'
                                : 'Added manually as suggested deliverable.',
                            isUserAdded: true,
                          },
                        ],
                      }))
                    }
                    onDelete={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        deliverables: b.deliverables.filter((d) => d.id !== id),
                      }))
                    }
                  />
                )}

                {/* 5. Clarification Questions */}
                {(activeTab === 'all' || activeTab === 'questions') && (
                  <ClarificationQuestionsSection
                    items={brief.clarificationQuestions}
                    isCopied={copiedKey === 'questions'}
                    onCopy={() => handleCopySection('questions')}
                    onToggle={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        clarificationQuestions: b.clarificationQuestions.map((q) =>
                          q.id === id ? { ...q, selected: !q.selected } : q
                        ),
                      }))
                    }
                    onUpdate={(id, question) =>
                      updateBrief((b) => ({
                        ...b,
                        clarificationQuestions: b.clarificationQuestions.map((q) =>
                          q.id === id ? { ...q, question } : q
                        ),
                      }))
                    }
                    onAdd={(question, category: BriefCategory) =>
                      updateBrief((b) => ({
                        ...b,
                        clarificationQuestions: [
                          ...b.clarificationQuestions,
                          {
                            id: `q-custom-${Date.now()}`,
                            question,
                            category,
                            selected: true,
                            isUserAdded: true,
                          },
                        ],
                      }))
                    }
                    onDelete={(id) =>
                      updateBrief((b) => ({
                        ...b,
                        clarificationQuestions: b.clarificationQuestions.filter((q) => q.id !== id),
                      }))
                    }
                  />
                )}

                {/* 6. Original Client Request */}
                {(activeTab === 'all' || activeTab === 'original') && (
                  <OriginalRequestSection
                    originalRequest={brief.originalRequest}
                    vagueTerms={brief.vagueTerms}
                    requirements={brief.confirmedRequirements}
                    excludedItems={brief.excludedRequirements ?? []}
                    futureItems={brief.futureRequirements ?? []}
                    isCopied={copiedKey === 'original'}
                    onCopy={() => handleCopySection('original')}
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
