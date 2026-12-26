'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { getCoinsBalance } from '@/lib/coinsStore';
import {
  BOOK_CATEGORY_META,
  BookCategory,
  BookChapter,
  BookItem,
  deleteBook,
  fetchAllBooks,
  getOwnedBookIds,
  publishBook,
  unlockBookWithCoins,
} from '@/lib/booksStore';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lock,
  Plus,
  Search,
  Trash2,
  X,
  Gamepad2,
} from 'lucide-react';

export default function BooksPage() {
  const supabase = createClient();
  const [books, setBooks] = useState<BookItem[]>([]);
  const [ownedIds, setOwnedIds] = useState<string[]>([]);
  const [coins, setCoins] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);
  const [userName, setUserName] = useState('');
  const [loading, setLoading] = useState(true);

  // Filters
  const [category, setCategory] = useState<'all' | BookCategory>('all');
  const [search, setSearch] = useState('');

  // Reader modal
  const [activeBook, setActiveBook] = useState<BookItem | null>(null);
  const [chapterIdx, setChapterIdx] = useState(0);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Publish modal
  const [showPublish, setShowPublish] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<BookCategory>('guide');
  const [formDesc, setFormDesc] = useState('');
  const [formCover, setFormCover] = useState('');
  const [formPrice, setFormPrice] = useState(0);
  const [formGameSlug, setFormGameSlug] = useState('');
  const [formChapters, setFormChapters] = useState<BookChapter[]>([
    { id: 'c1', title: 'Kapitel 1', content: '', imageUrl: '' },
  ]);
  const [publishing, setPublishing] = useState(false);

  const notify = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const syncLocal = () => {
      setOwnedIds(getOwnedBookIds());
      setCoins(getCoinsBalance());
    };
    syncLocal();
    window.addEventListener('mich-coins-updated', syncLocal);
    window.addEventListener('mich-books-updated', syncLocal);

    async function load() {
      setLoading(true);
      try {
        const [{ data: authData }, list] = await Promise.all([
          supabase.auth.getUser(),
          fetchAllBooks(supabase),
        ]);
        setBooks(list);
        if (authData?.user) {
          setUserId(authData.user.id);
          setUserName(
            authData.user.user_metadata?.display_name ||
              authData.user.email?.split('@')[0] ||
              'Creator'
          );
        }
      } finally {
        setLoading(false);
      }
    }
    load();

    return () => {
      window.removeEventListener('mich-coins-updated', syncLocal);
      window.removeEventListener('mich-books-updated', syncLocal);
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((b) => {
      if (category !== 'all' && b.category !== category) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q)
      );
    });
  }, [books, category, search]);

  const isUnlocked = (b: BookItem) =>
    b.priceCoins <= 0 || ownedIds.includes(b.id) || (userId && b.authorId === userId);

  const openBook = (b: BookItem) => {
    setActiveBook(b);
    setChapterIdx(0);
  };

  const handleUnlock = (b: BookItem) => {
    const res = unlockBookWithCoins(b);
    if (!res.ok) {
      notify('err', res.error || 'Freischalten fehlgeschlagen.');
      return;
    }
    setOwnedIds(getOwnedBookIds());
    setCoins(getCoinsBalance());
    notify('ok', `✅ „${b.title}“ freigeschaltet!`);
  };

  const handlePublish = async () => {
    if (!formTitle.trim() || !formDesc.trim()) {
      notify('err', 'Bitte Titel und Beschreibung eingeben.');
      return;
    }
    const validChapters = formChapters.filter(
      (c) => c.title.trim() && (c.content.trim() || (c.imageUrl || '').trim())
    );
    if (validChapters.length === 0) {
      notify('err', 'Mindestens 1 Kapitel mit Text oder Bild-URL ausfüllen.');
      return;
    }
    setPublishing(true);
    try {
      const { book, savedToSupabase } = await publishBook(supabase, {
        title: formTitle.trim(),
        author: userName || 'mich.io Creator',
        authorId: userId || undefined,
        category: formCategory,
        description: formDesc.trim(),
        coverUrl: formCover.trim() || undefined,
        priceCoins: Math.max(0, Number(formPrice) || 0),
        linkedGameSlug: formGameSlug.trim() || undefined,
        chapters: validChapters,
      });
      setBooks((prev) => [book, ...prev]);
      setShowPublish(false);
      setFormTitle('');
      setFormDesc('');
      setFormCover('');
      setFormPrice(0);
      setFormGameSlug('');
      setFormChapters([{ id: 'c1', title: 'Kapitel 1', content: '', imageUrl: '' }]);
      notify(
        'ok',
        savedToSupabase
          ? '📘 Erfolgreich veröffentlicht!'
          : '⚠️ Lokal gespeichert (Supabase nicht erreichbar).'
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleDelete = async (id: string) => {
    const next = await deleteBook(supabase, id);
    setBooks(next);
    if (activeBook?.id === id) setActiveBook(null);
    notify('ok', 'Eintrag gelöscht.');
  };

  const currentChapter = activeBook?.chapters[chapterIdx];
  const progressPct =
    activeBook && activeBook.chapters.length > 0
      ? Math.round(((chapterIdx + 1) / activeBook.chapters.length) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#1b2838] text-[#c7d5e0] py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Toast */}
        {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-4 py-3 border text-sm font-bold shadow-2xl ${
              toast.type === 'ok'
                ? 'bg-[#16202d] text-[#a4d007] border-[#a4d007]'
                : 'bg-[#16202d] text-rose-300 border-rose-400'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Steam Header */}
        <header className="bg-gradient-to-r from-[#16202d] to-[#2a475e] border border-[#2a475e] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xl">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-[#66c0f4]">
              <BookOpen className="w-4 h-4" />
              <span>mich.io Bibliothek &amp; Reader</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white">
              Game-Guides, Comics &amp; Dev-Bücher
            </h1>
            <p className="text-sm text-[#c7d5e0]/80 max-w-2xl">
              Nicht nur Spiele veröffentlichen: Teile komplette Guides, Indie-Comics, Artbooks und
              Entwickler-Handbücher – gratis oder für MichCoins mit eingebautem Kapitel-Reader.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-[#0f1722] border border-[#2a475e] px-3.5 py-2 text-xs font-bold text-[#facc15]">
              🪙 {coins.toLocaleString('de-DE')}
            </div>
            <button
              type="button"
              onClick={() => setShowPublish(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs sm:text-sm font-black uppercase tracking-wider cursor-pointer shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Veröffentlichen</span>
            </button>
          </div>
        </header>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#16202d] border border-[#2a475e] p-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Alle'],
                ['guide', '🧭 Guides'],
                ['comic', '💬 Comics'],
                ['devbook', '📘 Dev-Bücher'],
                ['artbook', '🎨 Artbooks'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategory(key)}
                className={`px-3 py-1.5 text-xs font-bold border cursor-pointer transition-colors ${
                  category === key
                    ? 'bg-[#66c0f4] text-[#0f1722] border-[#66c0f4]'
                    : 'bg-[#0f1722] text-[#c7d5e0] border-[#2a475e] hover:border-[#66c0f4]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#8f98a0] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Titel oder Autor suchen..."
              className="w-full pl-9 pr-3 py-1.5 bg-[#0f1722] border border-[#2a475e] text-xs text-white outline-none focus:border-[#66c0f4]"
            />
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="text-center py-16 text-sm text-[#8f98a0]">Lade Bibliothek...</div>
        ) : filtered.length === 0 ? (
          <div className="bg-[#16202d] border border-[#2a475e] p-12 text-center space-y-2">
            <BookOpen className="w-10 h-10 text-[#66c0f4] mx-auto" />
            <div className="text-white font-bold">Keine Einträge gefunden</div>
            <p className="text-xs text-[#8f98a0]">
              Veröffentliche den ersten Guide, Comic oder dein eigenes Dev-Buch!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map((b) => {
              const meta = BOOK_CATEGORY_META[b.category] || BOOK_CATEGORY_META.guide;
              const unlocked = isUnlocked(b);
              return (
                <article
                  key={b.id}
                  className="bg-[#16202d] border border-[#2a475e] hover:border-[#66c0f4] transition-all flex flex-col overflow-hidden shadow-lg"
                >
                  <div className="relative h-44 bg-[#0f1722] overflow-hidden flex items-center justify-center">
                    {b.coverUrl ? (
                      <img src={b.coverUrl} alt={b.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-5xl opacity-90">{meta.icon}</div>
                    )}
                    <span
                      className={`absolute top-2.5 left-2.5 text-[10px] font-black px-2 py-0.5 border ${meta.badgeClass}`}
                    >
                      {meta.icon} {meta.label}
                    </span>
                    <span
                      className={`absolute top-2.5 right-2.5 text-[10px] font-black px-2 py-0.5 ${
                        unlocked
                          ? 'bg-[#5c7e10] text-white'
                          : 'bg-[#0f1722]/90 text-[#facc15] border border-[#facc15]/50'
                      }`}
                    >
                      {b.priceCoins <= 0 ? 'GRATIS' : unlocked ? 'BESESSEN' : `🪙 ${b.priceCoins}`}
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col gap-2">
                    <h2 className="text-base font-bold text-white leading-snug">{b.title}</h2>
                    <div className="text-[11px] text-[#66c0f4] font-semibold">
                      von {b.author} · {b.chapters.length}{' '}
                      {b.chapters.length === 1 ? 'Kapitel' : 'Kapitel'}
                    </div>
                    <p className="text-xs text-[#8f98a0] line-clamp-3 flex-1">{b.description}</p>

                    <div className="flex items-center gap-2 pt-3 border-t border-[#2a475e]">
                      <button
                        type="button"
                        onClick={() => openBook(b)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-[#2a475e] hover:bg-[#66c0f4] hover:text-[#0f1722] text-white text-xs font-black uppercase cursor-pointer transition-colors"
                      >
                        {unlocked ? (
                          <>
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Lesen</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>Vorschau / Kaufen</span>
                          </>
                        )}
                      </button>
                      {b.linkedGameSlug && (
                        <Link
                          href={`/games/${b.linkedGameSlug}`}
                          className="p-2 bg-[#0f1722] border border-[#2a475e] hover:border-[#66c0f4] text-[#66c0f4]"
                          title="Zum verknüpften Spiel"
                        >
                          <Gamepad2 className="w-4 h-4" />
                        </Link>
                      )}
                      {userId && b.authorId === userId && !b.id.startsWith('seed-') && (
                        <button
                          type="button"
                          onClick={() => handleDelete(b.id)}
                          className="p-2 bg-[#0f1722] border border-[#2a475e] hover:border-rose-400 text-[#8f98a0] hover:text-rose-400 cursor-pointer"
                          title="Löschen"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* READER MODAL */}
      {activeBook && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-[#16202d] border border-[#66c0f4]/50 w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#0f1722] border-b border-[#2a475e]">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-[#66c0f4]">
                  {BOOK_CATEGORY_META[activeBook.category].icon}{' '}
                  {BOOK_CATEGORY_META[activeBook.category].label} · von {activeBook.author}
                </div>
                <h2 className="text-base sm:text-lg font-black text-white truncate">
                  {activeBook.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveBook(null)}
                className="p-1.5 text-[#8f98a0] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Progress bar */}
            <div className="h-1 bg-[#0f1722] w-full">
              <div
                className="h-full bg-[#a4d007] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
              {/* Chapter sidebar */}
              <aside className="md:w-64 bg-[#0f1722]/70 border-b md:border-b-0 md:border-r border-[#2a475e] p-3 overflow-y-auto space-y-1 shrink-0">
                <div className="text-[10px] font-black uppercase text-[#8f98a0] px-2 pb-1">
                  Kapitel ({activeBook.chapters.length})
                </div>
                {activeBook.chapters.map((ch, i) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setChapterIdx(i)}
                    className={`w-full text-left px-2.5 py-2 text-xs font-semibold cursor-pointer border ${
                      chapterIdx === i
                        ? 'bg-[#2a475e] text-white border-[#66c0f4]'
                        : 'text-[#c7d5e0] border-transparent hover:bg-white/5'
                    }`}
                  >
                    {ch.title}
                  </button>
                ))}
              </aside>

              {/* Reader Canvas */}
              <div className="flex-1 p-5 sm:p-8 overflow-y-auto space-y-5">
                {!isUnlocked(activeBook) && chapterIdx > 0 ? (
                  <div className="bg-[#0f1722] border border-[#facc15]/40 p-8 text-center space-y-3 my-8">
                    <Lock className="w-10 h-10 text-[#facc15] mx-auto" />
                    <h3 className="text-lg font-black text-white">Kapitel gesperrt</h3>
                    <p className="text-xs text-[#8f98a0] max-w-md mx-auto">
                      Kapitel 1 ist als Vorschau frei. Schalte alle{' '}
                      {activeBook.chapters.length} Kapitel dauerhaft für{' '}
                      <strong className="text-[#facc15]">🪙 {activeBook.priceCoins}</strong> frei!
                    </p>
                    <button
                      type="button"
                      onClick={() => handleUnlock(activeBook)}
                      className="px-6 py-2.5 bg-[#5c7e10] hover:bg-[#75a114] text-white text-xs font-black uppercase cursor-pointer"
                    >
                      Jetzt freischalten (🪙 {activeBook.priceCoins})
                    </button>
                  </div>
                ) : (
                  currentChapter && (
                    <>
                      <h3 className="text-xl sm:text-2xl font-black text-white">
                        {currentChapter.title}
                      </h3>
                      {currentChapter.imageUrl && (
                        <img
                          src={currentChapter.imageUrl}
                          alt={currentChapter.title}
                          className="w-full max-h-[420px] object-contain bg-[#0f1722] border border-[#2a475e]"
                        />
                      )}
                      <div className="text-sm sm:text-base leading-relaxed text-[#dbe4ed] whitespace-pre-wrap max-w-3xl">
                        {currentChapter.content}
                      </div>
                    </>
                  )
                )}
              </div>
            </div>

            {/* Footer nav */}
            <div className="flex items-center justify-between px-5 py-3 bg-[#0f1722] border-t border-[#2a475e]">
              <button
                type="button"
                disabled={chapterIdx <= 0}
                onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#16202d] border border-[#2a475e] disabled:opacity-40 text-xs font-bold text-white cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Zurück</span>
              </button>
              <span className="text-xs text-[#8f98a0]">
                {chapterIdx + 1} / {activeBook.chapters.length} ({progressPct}%)
              </span>
              <button
                type="button"
                disabled={chapterIdx >= activeBook.chapters.length - 1}
                onClick={() =>
                  setChapterIdx((i) => Math.min(activeBook.chapters.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2a475e] border border-[#66c0f4]/50 disabled:opacity-40 text-xs font-bold text-white cursor-pointer"
              >
                <span>Weiter</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PUBLISH MODAL */}
      {showPublish && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-[#16202d] border border-[#66c0f4]/50 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2a475e] pb-3">
              <h2 className="text-lg font-black text-white">
                📘 Guide, Comic oder Dev-Buch veröffentlichen
              </h2>
              <button
                type="button"
                onClick={() => setShowPublish(false)}
                className="text-[#8f98a0] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Titel
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="z. B. Boss-Guide: Alle Geheimnisse in Kapitel 3"
                  className="w-full px-3 py-2 bg-[#0f1722] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Kategorie
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as BookCategory)}
                  className="w-full px-3 py-2 bg-[#0f1722] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
                >
                  <option value="guide">🧭 Game-Guide</option>
                  <option value="comic">💬 Comic</option>
                  <option value="devbook">📘 Dev-Buch</option>
                  <option value="artbook">🎨 Artbook</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Preis in MichCoins (0 = Gratis)
                </label>
                <input
                  type="number"
                  min={0}
                  value={formPrice}
                  onChange={(e) => setFormPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[#0f1722] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Cover-Bild URL (optional)
                </label>
                <input
                  type="text"
                  value={formCover}
                  onChange={(e) => setFormCover(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 bg-[#0f1722] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Verknüpftes Spiel-Slug (optional)
                </label>
                <input
                  type="text"
                  value={formGameSlug}
                  onChange={(e) => setFormGameSlug(e.target.value)}
                  placeholder="z. B. mineblock"
                  className="w-full px-3 py-2 bg-[#0f1722] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[10px] font-bold uppercase text-[#8f98a0] mb-1">
                  Kurzbeschreibung
                </label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Worum geht es in deinem Guide, Comic oder Buch?"
                  className="w-full px-3 py-2 bg-[#0f1722] border border-[#2a475e] text-sm text-white outline-none focus:border-[#66c0f4]"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#2a475e]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-[#66c0f4]">Kapitel</span>
                <button
                  type="button"
                  onClick={() =>
                    setFormChapters((prev) => [
                      ...prev,
                      {
                        id: `c${Date.now()}`,
                        title: `Kapitel ${prev.length + 1}`,
                        content: '',
                        imageUrl: '',
                      },
                    ])
                  }
                  className="text-xs font-bold text-[#a4d007] hover:underline cursor-pointer"
                >
                  + Kapitel hinzufügen
                </button>
              </div>
              {formChapters.map((ch, idx) => (
                <div
                  key={ch.id}
                  className="bg-[#0f1722] border border-[#2a475e] p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) => {
                        const copy = [...formChapters];
                        copy[idx] = { ...copy[idx], title: e.target.value };
                        setFormChapters(copy);
                      }}
                      placeholder="Kapitel-Titel"
                      className="flex-1 px-2.5 py-1.5 bg-[#16202d] border border-[#2a475e] text-xs text-white outline-none"
                    />
                    {formChapters.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormChapters((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-rose-400 hover:text-rose-300 cursor-pointer p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    value={ch.imageUrl || ''}
                    onChange={(e) => {
                      const copy = [...formChapters];
                      copy[idx] = { ...copy[idx], imageUrl: e.target.value };
                      setFormChapters(copy);
                    }}
                    placeholder="Comic-/Artbook-Bild URL (optional)"
                    className="w-full px-2.5 py-1.5 bg-[#16202d] border border-[#2a475e] text-xs text-white outline-none"
                  />
                  <textarea
                    rows={3}
                    value={ch.content}
                    onChange={(e) => {
                      const copy = [...formChapters];
                      copy[idx] = { ...copy[idx], content: e.target.value };
                      setFormChapters(copy);
                    }}
                    placeholder="Kapitel-Text / Comic-Dialoge..."
                    className="w-full px-2.5 py-1.5 bg-[#16202d] border border-[#2a475e] text-xs text-white outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#2a475e]">
              <button
                type="button"
                onClick={() => setShowPublish(false)}
                className="px-4 py-2 bg-[#0f1722] border border-[#2a475e] text-xs font-bold text-[#c7d5e0] cursor-pointer"
              >
                Abbrechen
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublish}
                className="px-5 py-2 bg-[#5c7e10] hover:bg-[#75a114] disabled:opacity-50 text-white text-xs font-black uppercase cursor-pointer"
              >
                {publishing ? 'Veröffentliche...' : 'Jetzt veröffentlichen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
