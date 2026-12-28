import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Copy, Download, Search } from 'lucide-react';
import { TOOLKIT_ITEMS } from '../data/curriculum';
import { BookmarkRecord, ToolkitItem } from '../types/campus';

interface ToolkitViewProps {
  bookmarks: Record<string, BookmarkRecord>;
  onToggleBookmark: (itemType: 'lesson' | 'toolkit' | 'program', itemId: string, title: string) => void;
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
  bookmarks,
  onToggleBookmark,
  showToast,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLKIT_ITEMS.filter((item) => {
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
  }, [selectedCategory, searchQuery, bookmarks]);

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

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
            Executive AI toolkit
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Ready-to-use prompt blueprints, automation specifications, and governance checklists.
          </p>
        </div>

        <div className="relative w-full md:w-72 shrink-0">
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
      </div>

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

      {visible.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-[#222536] bg-white dark:bg-[#141622] p-12 text-center">
          <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-2">
            No templates found
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bookmark templates or clear your active filter to view the full library.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {visible.map((item) => {
            const saved = Boolean(bookmarks[item.id]);
            const copied = copiedId === item.id;
            return (
              <article
                key={item.id}
                className="flex flex-col rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.category} · {item.roleFit} · Saves {item.estimatedSaved}
                  </p>
                  <button
                    onClick={() => onToggleBookmark('toolkit', item.id, item.title)}
                    aria-label={saved ? 'Remove saved template' : 'Save template'}
                    className={`p-1 rounded transition-colors shrink-0 ${
                      saved
                        ? 'text-[#5045C8] dark:text-[#BDC845]'
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                  </button>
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
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
