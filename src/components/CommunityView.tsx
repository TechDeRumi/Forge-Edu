import React, { useMemo, useState } from 'react';
import { Heart, MessageSquare, Plus, Send, X } from 'lucide-react';
import { CommunityPost, PostComment, PostTopic } from '../types/campus';

interface CommunityViewProps {
  posts: CommunityPost[];
  likedPostIds: Record<string, boolean>;
  isCloudActive: boolean;
  onSignIn: () => void;
  onCreatePost: (topic: PostTopic, title: string, body: string) => Promise<boolean | void>;
  onToggleLike: (post: CommunityPost) => void;
  onLoadComments: (postId: string) => Promise<PostComment[]>;
  onAddComment: (post: CommunityPost, body: string) => Promise<boolean | void>;
}

const TOPICS: ('All' | PostTopic)[] = [
  'All',
  'Workflows',
  'Prompt Engineering',
  'AI Strategy',
  'Showcase',
  'Q&A',
];

function relativeTime(ms: number): string {
  const diffMin = Math.max(1, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export const CommunityView: React.FC<CommunityViewProps> = ({
  posts,
  likedPostIds,
  isCloudActive,
  onSignIn,
  onCreatePost,
  onToggleLike,
  onLoadComments,
  onAddComment,
}) => {
  const [topicFilter, setTopicFilter] = useState<'All' | PostTopic>('All');
  const [composerOpen, setComposerOpen] = useState(false);
  const [newTopic, setNewTopic] = useState<PostTopic>('Workflows');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, PostComment[]>>({});
  const [commentDraft, setCommentDraft] = useState('');

  const visiblePosts = useMemo(() => {
    if (topicFilter === 'All') return posts;
    return posts.filter((p) => p.topic === topicFilter);
  }, [posts, topicFilter]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const ok = await onCreatePost(newTopic, newTitle, newBody);
      if (ok) {
        setNewTitle('');
        setNewBody('');
        setComposerOpen(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleComments = async (post: CommunityPost) => {
    if (expandedPostId === post.id) {
      setExpandedPostId(null);
      return;
    }
    setExpandedPostId(post.id);
    if (!post.isFeatured && !commentsByPost[post.id]) {
      const list = await onLoadComments(post.id);
      setCommentsByPost((prev) => ({ ...prev, [post.id]: list }));
    }
  };

  const handleReply = async (post: CommunityPost) => {
    if (!commentDraft.trim()) return;
    const ok = await onAddComment(post, commentDraft);
    if (ok) {
      setCommentDraft('');
      const refreshed = await onLoadComments(post.id);
      setCommentsByPost((prev) => ({ ...prev, [post.id]: refreshed }));
    }
  };

  return (
    <div className="space-y-8 pb-12 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F111A] dark:text-white">
            Community
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Share workflows, prompt teardowns, and implementation lessons with fellow cohort learners.
          </p>
        </div>

        <button
          onClick={() => {
            if (!isCloudActive) {
              onSignIn();
              return;
            }
            setComposerOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{isCloudActive ? 'New discussion' : 'Sign in to post'}</span>
        </button>
      </div>

      {/* Topic Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {TOPICS.map((topic) => (
          <button
            key={topic}
            onClick={() => setTopicFilter(topic)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              topicFilter === topic
                ? 'bg-[#5045C8] text-white'
                : 'bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] text-slate-600 dark:text-slate-300 hover:text-[#0F111A] dark:hover:text-white'
            }`}
          >
            {topic}
          </button>
        ))}
      </div>

      {/* Composer Panel */}
      {composerOpen && (
        <form
          onSubmit={handlePublish}
          className="rounded-xl bg-white dark:bg-[#141622] border border-[#5045C8]/40 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#0F111A] dark:text-white">
              Start a discussion
            </h2>
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              aria-label="Close composer"
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Headline
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Summarize your insight or question..."
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
                Topic
              </label>
              <select
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value as PostTopic)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
              >
                {TOPICS.filter((t) => t !== 'All').map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1.5">
              Details
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={4}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Share the workflow, outcome, prompt pattern, or blocker..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#191C2B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-60 text-white text-xs font-semibold"
            >
              {submitting ? 'Publishing...' : 'Publish thread'}
            </button>
          </div>
        </form>
      )}

      {/* Feed */}
      <div className="space-y-4">
        {visiblePosts.length === 0 ? (
          <div className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-12 text-center">
            <p className="font-display text-base font-semibold text-[#0F111A] dark:text-white mb-1.5">
              No discussions yet
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {isCloudActive
                ? 'Start the first real-time conversation with your cohort above.'
                : 'Sign in to publish the first live workflow, insight, or question.'}
            </p>
          </div>
        ) : null}
        {visiblePosts.map((post) => {
          const liked = Boolean(likedPostIds[post.id]);
          const displayLikes = post.likesCount + (post.isFeatured && liked ? 1 : 0);
          const isExpanded = expandedPostId === post.id;
          const comments = commentsByPost[post.id] || [];

          return (
            <article
              key={post.id}
              className="rounded-xl bg-white dark:bg-[#141622] border border-slate-200 dark:border-[#222536] p-6"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-full bg-[#5045C8]/15 dark:bg-[#5045C8]/25 text-[#4338CA] dark:text-[#C7D2FE] flex items-center justify-center text-xs font-semibold shrink-0">
                  {post.authorInitials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#0F111A] dark:text-white truncate">
                    {post.authorName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {post.authorRole || 'Campus Member'} · {post.topic} · {relativeTime(post.createdAtMs)}
                  </p>
                </div>
              </div>

              <h2 className="font-display text-lg font-semibold text-[#0F111A] dark:text-white leading-snug mb-2">
                {post.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {post.body}
              </p>

              <div className="flex items-center gap-5 mt-5 pt-4 border-t border-slate-100 dark:border-[#222536]">
                <button
                  onClick={() => onToggleLike(post)}
                  className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors tabular-nums ${
                    liked
                      ? 'text-[#5045C8] dark:text-[#BDC845]'
                      : 'text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                  <span>{displayLikes}</span>
                </button>

                <button
                  onClick={() => handleToggleComments(post)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-[#0F111A] dark:hover:text-white transition-colors tabular-nums"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{post.commentsCount} replies</span>
                </button>
              </div>

              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-[#222536] space-y-4">
                  {post.isFeatured ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Faculty highlight thread. Start a new discussion above to collaborate live with signed-in cohort members.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-3">
                        {comments.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            No replies yet. Add the first response below.
                          </p>
                        ) : (
                          comments.map((c) => (
                            <div
                              key={c.id}
                              className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#222536]"
                            >
                              <p className="text-xs font-medium text-[#0F111A] dark:text-white">
                                {c.authorName} ·{' '}
                                <span className="font-normal text-slate-500 dark:text-slate-400">
                                  {relativeTime(c.createdAtMs)}
                                </span>
                              </p>
                              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                                {c.body}
                              </p>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          maxLength={800}
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder={
                            isCloudActive ? 'Write a reply...' : 'Sign in with Google to reply...'
                          }
                          className="flex-1 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#0D0E14] border border-slate-200 dark:border-[#2A2E42] text-sm text-[#0F111A] dark:text-white focus:outline-none focus:border-[#5045C8]"
                        />
                        <button
                          onClick={() => handleReply(post)}
                          disabled={!commentDraft.trim()}
                          aria-label="Send reply"
                          className="px-3.5 py-2 rounded-lg bg-[#5045C8] hover:bg-[#4338B8] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
};
