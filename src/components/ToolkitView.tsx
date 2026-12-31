import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Copy, Download, Plus, Search, Trash2, X } from 'lucide-react';
import { BookmarkRecord, ToolkitItem } from '../types/campus';
import { CreateToolkitInput } from '../hooks/useLiveEvents';

interface ToolkitViewProps {
  items: ToolkitItem[];
  loading: boolean;
  canPublish: boolean;
  currentUid?: string;
  isAdmin?: boolean;
  authorName: string;
  bookmarks: Record<string, BookmarkRecord>;
  onToggleBookmark: (itemType: 'lesson' | 'toolkit' | 'program', itemId: string, title: string) => void;
  onCreateItem: (input: CreateToolkitInput, authorName: string) => Promise<boolean>;
  onDeleteItem: (itemId: string) => Promise<boolean>;
  showToast: (msg: string) => void;
}

const CATEGORIES: ('All' | 'Saved' | ToolkitItem['category'])[] = [
  'All',
  'Saved',
  'Prompt Framework',
  'Workflow Automation',
  'Governance Checklist',
  'Strategy Template',
];

function downloadMarkdown(item: ToolkitItem) {
  const md = `# ${item.title}\n\nCategory: ${item.category}\nBest for: ${item.roleFit}\nEstimated time saved: ${item.estimatedSaved}\n\n${item.summary}\n\n---\n\n${item.content}\n`;
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${item.id}.md`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const ToolkitView: React.FC<ToolkitViewProps> = ({
  items,
  loading,
  canPublish,
  currentUid,
  isAdmin,
  authorName,
  bookmarks,
  onToggleBookmark,
  onCreateItem,
  onDeleteItem,
  showToast,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ToolkitItem['category']>('Prompt Framework');
  const [roleFit, setRoleFit] = useState('');
  const [estimatedSaved, setEstimatedSaved] = useState('2 hrs/wk');
  const [summary, setSummary] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory === 'Saved' && !bookmarks[item.id]) return false;
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Saved' &&
        item.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.roleFit.toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategory, searchQuery, bookmarks]);

  const handleCopy = async (item: ToolkitItem) => {
    try {
      await navigator.clipboard.writeText(item.content);
      setCopiedId(item.id);
      showToast('Prompt template copied');
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      showToast('Copy unavailable in this browser');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await onCreateItem(
        { title, category, roleFit, estimatedSaved, summary, content },
        authorName
      );
      if (ok) {
        setTitle('');
        setRoleFit('');
        setSummary('');
        setContent('');
        setShowCreate(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
            Executive AI toolkit
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Real-time prompt blueprints, automation specs, and checklists published by verified faculty.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter prompts or roles..."
              aria-label="Filter toolkit"
              className="w-full pl-9 pr-4 py-2 rounded-lg bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] text-sm text-[#0F111A] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5045C8]"
            />
          </div>
          {canPublish && (
            <button
              onClick={() => setShowCreate((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Publish template</span>
            </button>
          )}
        </div>
      </div>

      {showCreate && canPublish && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl bg-white dark:bg-[#141622] border border-[#5045C8]/40 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
              Publish real-time template
            </h2>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="p-1 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Template title"
              className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ToolkitItem['category'])}
              className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white"
            >
              {CATEGORIES.filter((c) => c !== 'All' && c !== 'Saved').map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={roleFit}
              onChange={(e) => setRoleFit(e.target.value)}
              placeholder="Best for (e.g. Ops Leads, Founders)"
              className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white"
            />
            <input
              type="text"
              required
              minLength={2}
              maxLength={40}
              value={estimatedSaved}
              onChange={(e) => setEstimatedSaved(e.target.value)}
              placeholder="Estimated saved (e.g. 3 hrs/wk)"
              className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white"
            />
          </div>
          <input
            type="text"
            required
            minLength={5}
            maxLength={400}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="One-line summary"
            className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white"
          />
          <textarea
            required
            minLength={10}
            maxLength={6000}
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Full prompt or checklist content..."
            className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] font-mono text-xs text-[#0F111A] dark:text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-lg text-xs text-slate-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#5045C8] text-white text-xs font-semibold disabled:opacity-60"
            >
              {submitting ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === cat
                ? 'bg-[#5045C8] text-white'
                : 'bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] text-slate-600 dark:text-slate-300 hover:text-[#0F111A] dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">Syncing toolkit library...</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
          <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-2">
            No live toolkit templates yet
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {canPublish
              ? 'Click “Publish template” above to share your first prompt framework or checklist live with all learners.'
              : 'Verified trainers, schools, and companies publish real-time templates here as cohorts launch.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {visible.map((item) => {
            const saved = Boolean(bookmarks[item.id]);
            const copied = copiedId === item.id;
            const canDelete = Boolean(isAdmin || (currentUid && item.authorUid === currentUid));
            return (
              <article
                key={item.id}
                className="flex flex-col rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.category} · {item.roleFit} · Saves {item.estimatedSaved}
                  </p>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => onToggleBookmark('toolkit', item.id, item.title)}
                      aria-label={saved ? 'Remove saved template' : 'Save template'}
                      className={`p-1 rounded transition-colors ${
                        saved
                          ? 'text-[#5045C8] dark:text-[#BDC845]'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                    </button>
                    {canDelete && (
                      <button
                        onClick={() => void onDeleteItem(item.id)}
                        aria-label="Delete template"
                        className="p-1 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white mb-2">
                  {item.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
                  {item.summary}
                </p>

                <pre className="font-mono text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536] rounded-lg p-4 whitespace-pre-wrap leading-relaxed mb-5 flex-1">
                  {item.content}
                </pre>

                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleCopy(item)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy template'}</span>
                    </button>
                    <button
                      onClick={() => {
                        downloadMarkdown(item);
                        showToast('Playbook downloaded (.md)');
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A2E42] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B] text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export .md</span>
                    </button>
                  </div>
                  {item.authorName && (
                    <span className="text-[11px] text-slate-400">By {item.authorName}</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
