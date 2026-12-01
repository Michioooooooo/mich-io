'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Devlog } from '@/types/database';
import {
  FileText,
  Plus,
  Calendar,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Tag,
  Wrench,
  Megaphone,
} from 'lucide-react';

interface DevlogSectionProps {
  gameId: string;
  creatorId: string;
  initialDevlogs: Devlog[];
  accentColor?: string;
}

export default function DevlogSection({
  gameId,
  creatorId,
  initialDevlogs,
  accentColor = '#fa5c5c',
}: DevlogSectionProps) {
  const supabase = createClient();
  const [devlogs, setDevlogs] = useState<Devlog[]>(initialDevlogs);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [version, setVersion] = useState('');
  const [category, setCategory] = useState<'update' | 'patch' | 'announcement' | 'major'>('update');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUser(data.user);
    });
  }, [supabase]);

  const isOwner = currentUser?.id === creatorId;

  const handleCreateDevlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !isOwner) return;
    if (!title || !content) {
      setError('Title and content are required.');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const { data, error: insertErr } = await supabase
        .from('devlogs')
        .insert({
          game_id: gameId,
          creator_id: currentUser.id,
          title,
          version: version || null,
          category,
          content,
        })
        .select()
        .single();

      if (insertErr) throw insertErr;

      if (data) {
        setDevlogs([data as Devlog, ...devlogs]);
      }

      // Reset form & close
      setTitle('');
      setVersion('');
      setContent('');
      setIsModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to save devlog.');
    } finally {
      setSaving(false);
    }
  };

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'major':
        return (
          <span className="bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Major Update
          </span>
        );
      case 'patch':
        return (
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1">
            <Wrench className="w-3 h-3" /> Patch / Fix
          </span>
        );
      case 'announcement':
        return (
          <span className="bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1">
            <Megaphone className="w-3 h-3" /> Announcement
          </span>
        );
      default:
        return (
          <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded flex items-center gap-1">
            <FileText className="w-3 h-3" /> Update
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5" style={{ color: accentColor }} />
          <h3 className="text-xl font-bold text-white">Devlogs & Patch Notes</h3>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/10 text-zinc-300">
            {devlogs.length}
          </span>
        </div>

        {isOwner && (
          <button
            onClick={() => setIsModalOpen(true)}
            style={{ backgroundColor: accentColor }}
            className="flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl text-white shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Post Devlog</span>
          </button>
        )}
      </div>

      {/* Devlogs List */}
      {devlogs.length === 0 ? (
        <div className="text-center py-10 bg-black/20 rounded-2xl border border-white/10 p-6">
          <FileText className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-white">No patch notes posted yet</h4>
          <p className="text-xs text-zinc-400 mt-1">
            {isOwner
              ? 'Keep your players informed! Click "Post Devlog" above to publish your first update notes.'
              : 'The developer has not published any update notes yet.'}
          </p>
          {isOwner && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-4 text-xs font-bold px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              + Create First Update
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {devlogs.map((log) => (
            <article
              key={log.id}
              className="bg-black/30 backdrop-blur-md border border-white/10 rounded-2xl p-6 shadow-xl transition-all hover:border-white/20"
            >
              {/* Devlog Meta */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  {getCategoryBadge(log.category)}
                  {log.version && (
                    <span
                      style={{ color: accentColor, borderColor: `${accentColor}40` }}
                      className="text-xs font-bold font-mono px-2 py-0.5 rounded border bg-white/5"
                    >
                      v{log.version}
                    </span>
                  )}
                  <h4 className="text-base font-bold text-white">{log.title}</h4>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{new Date(log.created_at).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Devlog Content */}
              <div className="mt-4 text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                {log.content}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* MODAL: Post New Devlog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-xl bg-[#181826] border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl animate-in fade-in">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#fa5c5c]" />
                <h3 className="text-lg font-bold text-white">Publish Devlog & Patch Notes</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateDevlog} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Update Title *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Winter Update: New Biomes, Bosses & Controls Fix"
                  className="w-full bg-[#11111a] border border-[#2c2c3e] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Version (Optional)
                  </label>
                  <input
                    type="text"
                    value={version}
                    onChange={(e) => setVersion(e.target.value)}
                    placeholder="1.1.0"
                    className="w-full bg-[#11111a] border border-[#2c2c3e] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full bg-[#11111a] border border-[#2c2c3e] rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#fa5c5c]"
                  >
                    <option value="update">Regular Update</option>
                    <option value="major">Major Update</option>
                    <option value="patch">Patch / Bugfix</option>
                    <option value="announcement">Announcement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                  Changelog & Details *
                </label>
                <textarea
                  rows={6}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Explain what changed in this version:&#10;- Added new diamond pickaxe&#10;- Fixed collision bug in Level 2&#10;- Improved frame rate by 20%"
                  className="w-full bg-[#11111a] border border-[#2c2c3e] rounded-xl p-4 text-sm text-white focus:outline-none focus:border-[#fa5c5c] leading-relaxed"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ backgroundColor: accentColor }}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg transition-all hover:scale-[1.02] disabled:opacity-50"
                >
                  {saving ? 'Publishing...' : 'Publish Devlog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
