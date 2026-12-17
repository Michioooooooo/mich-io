'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  ADVENT_DOORS,
  CLASSIC_MIXED_ORDER,
  AdventDoor,
  canOpenAdventDay,
  closeAdventFlap,
  getFlappedAdventDays,
  getOpenedAdventDays,
  markAdventFlapOpened,
  openAdventDoor,
  playCardboardPopSound,
  playLockedTapSound,
  setAllFlappedDays,
} from '@/lib/adventStore';
import {
  Gift,
  Sparkles,
  ArrowLeft,
  ShoppingBag,
  Shuffle,
  ListOrdered,
  Users,
  Volume2,
  VolumeX,
  FolderClosed,
  FolderOpen,
  Maximize2,
  Minimize2,
} from 'lucide-react';

export default function AdventCalendarPage() {
  const calendarRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [openedDays, setOpenedDays] = useState<number[]>([]);
  const [flappedDays, setFlappedDays] = useState<number[]>([]);
  const [mixedOrder, setMixedOrder] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [shakingDay, setShakingDay] = useState<number | null>(null);
  const [justEatenDay, setJustEatenDay] = useState<number | null>(null);
  const [nowDate, setNowDate] = useState<Date>(() => new Date());
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(
    null
  );
  const [lastOpenedDoor, setLastOpenedDoor] = useState<AdventDoor | null>(null);

  const refresh = () => {
    setOpenedDays(getOpenedAdventDays());
    setFlappedDays(getFlappedAdventDays());
  };

  useEffect(() => {
    refresh();
    window.addEventListener('mich-coins-updated', refresh);
    // Aktualisiert Datum automatisch (damit um 00:00 Uhr das neue Türchen freigeschaltet wird)
    const clockId = setInterval(() => setNowDate(new Date()), 30_000);
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('mich-coins-updated', refresh);
      document.removeEventListener('fullscreenchange', onFsChange);
      clearInterval(clockId);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && calendarRef.current) {
        await calendarRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {}
  };

  const today = nowDate.getMonth() + 1 === 12 ? nowDate.getDate() : 24;
  const todayDoor = ADVENT_DOORS.find((d) => d.day === today) || null;
  const isTodayPending = Boolean(todayDoor && canOpenAdventDay(today) && !openedDays.includes(today));

  const availableCount = useMemo(
    () => ADVENT_DOORS.filter((d) => !openedDays.includes(d.day) && canOpenAdventDay(d.day)).length,
    [openedDays, nowDate]
  );

  const orderedDoors = useMemo(() => {
    if (!mixedOrder) return ADVENT_DOORS;
    const map = new Map(ADVENT_DOORS.map((d) => [d.day, d]));
    return CLASSIC_MIXED_ORDER.map((day) => map.get(day)!).filter(Boolean);
  }, [mixedOrder]);

  const handleCloseFlap = (day: number) => {
    if (soundEnabled) playCardboardPopSound();
    const next = closeAdventFlap(day);
    setFlappedDays(next);
  };

  const handleOpenFlapOnly = (door: AdventDoor) => {
    if (!canOpenAdventDay(door.day)) {
      if (soundEnabled) playLockedTapSound();
      setShakingDay(door.day);
      setTimeout(() => setShakingDay(null), 500);
      setFeedback({
        type: 'error',
        text: `🔒 Türchen ${door.day} ist noch fest zugeklebt — öffnet erst am ${door.day}. Dezember!`,
      });
      return;
    }

    if (soundEnabled) playCardboardPopSound();
    const nextFlapped = markAdventFlapOpened(door.day);
    setFlappedDays(nextFlapped);

    if (!openedDays.includes(door.day)) {
      setFeedback({
        type: 'info',
        text: `🍫 Papp-Türchen ${door.day} aufgeklappt! Klicke auf die ${door.chocoName}, um sie zu naschen & dein Geschenk einzusammeln.`,
      });
    }
  };

  const handleEatChoco = (door: AdventDoor) => {
    if (openedDays.includes(door.day)) return;
    const res = openAdventDoor(door.day);
    if (res.success && res.door) {
      setLastOpenedDoor(res.door);
      setJustEatenDay(door.day);
      setTimeout(() => setJustEatenDay(null), 1600);
      setFeedback({
        type: 'success',
        text: `🎄 Lecker! ${res.door.chocoName} genascht & ${res.door.rewardText} erhalten!`,
      });
      refresh();
    }
  };

  return (
    <div
      ref={calendarRef}
      className={`w-full min-h-screen px-3 sm:px-5 lg:px-8 py-5 pb-16 space-y-5 ${
        isFullscreen ? 'bg-[#090910] overflow-y-auto' : ''
      }`}
    >
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-200 hover:text-white bg-white/[0.06] hover:bg-white/10 border border-white/10 px-3.5 py-2 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Startseite</span>
          </Link>
          <Link
            href="/friends"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 px-3.5 py-2 rounded-xl transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Freunde &amp; Geschenke</span>
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-200 bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/30 px-3.5 py-2 rounded-xl transition-colors"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Shop</span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {flappedDays.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (soundEnabled) playCardboardPopSound();
                setFlappedDays(setAllFlappedDays([]));
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/15 text-zinc-200 cursor-pointer"
            >
              <FolderClosed className="w-3.5 h-3.5 text-amber-300" />
              <span>Alle zuklappen</span>
            </button>
          )}
          {openedDays.length > 0 && flappedDays.length < openedDays.length && (
            <button
              type="button"
              onClick={() => {
                if (soundEnabled) playCardboardPopSound();
                setFlappedDays(setAllFlappedDays(openedDays));
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/15 text-zinc-200 cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-emerald-300" />
              <span>Geöffnete aufklappen</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMixedOrder((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-[#161626] border border-amber-400/30 text-amber-200 hover:bg-amber-400/15 cursor-pointer transition-colors"
          >
            {mixedOrder ? <ListOrdered className="w-3.5 h-3.5" /> : <Shuffle className="w-3.5 h-3.5" />}
            <span>{mixedOrder ? '1–24 sortieren' : 'Klassisch gemischt (wie früher)'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-zinc-200 hover:text-white cursor-pointer"
            title="Papp- & Knack-Sounds an/aus"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-300" /> : <VolumeX className="w-3.5 h-3.5 text-zinc-500" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Ton an' : 'Ton aus'}</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 text-xs font-black px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black cursor-pointer shadow"
            title="Kalender im echten Vollbild anzeigen"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isFullscreen ? 'Vollbild beenden' : 'Vollbild'}</span>
          </button>
        </div>
      </div>

      {/* Heute-Neu Banner */}
      {isTodayPending && todayDoor && (
        <div className="rounded-2xl bg-gradient-to-r from-red-600/25 via-amber-500/20 to-emerald-600/20 border border-amber-300/50 p-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{todayDoor.icon}</span>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                ✨ Heute neu freigeschaltet ({today}. Dezember)
              </div>
              <div className="text-sm font-bold text-white">
                Türchen {today} („{todayDoor.title}“) wartet mit einer {todayDoor.chocoName} auf dich!
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleOpenFlapOnly(todayDoor)}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs cursor-pointer shadow"
          >
            🎁 Heutiges Türchen ({today}) aufklappen
          </button>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-3 shadow-xl ${
            feedback.type === 'success'
              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-100'
              : feedback.type === 'info'
              ? 'bg-amber-500/20 border-amber-400/50 text-amber-100'
              : 'bg-red-500/20 border-red-400/45 text-red-100'
          }`}
        >
          <span>{feedback.text}</span>
          <div className="flex items-center gap-3">
            {lastOpenedDoor?.itemId && (
              <Link href="/shop" className="text-xs font-black underline text-white whitespace-nowrap">
                Im Shop ausrüsten →
              </Link>
            )}
            <Link href="/gift" className="text-xs font-black underline text-pink-200 whitespace-nowrap">
              <Gift className="w-3.5 h-3.5 inline mr-1" />
              Freund beschenken →
            </Link>
          </div>
        </div>
      )}

      {/* ECHTER KINDHEITS-PAPP-ADVENTSKALENDER */}
      <div className="relative pt-10">
        {/* Aufhänge-Kordel & Reißzwecke oben */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center z-20 pointer-events-none">
          <div className="w-4 h-4 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 border-2 border-amber-900 shadow-lg" />
          <div className="w-28 h-10 -mt-1 border-t-2 border-l-2 border-r-2 border-amber-300/75 rounded-t-full" />
        </div>

        {/* Großer Karton-Rahmen */}
        <div
          className="relative overflow-hidden rounded-[2rem] border-[6px] border-[#b98344] shadow-[0_30px_90px_rgba(0,0,0,0.75)]"
          style={{
            background:
              'linear-gradient(180deg, #122143 0%, #1c315e 38%, #223b68 62%, #1a352a 63%, #11241c 100%)',
          }}
        >
          {/* Papp-Karton Textur Overlay */}
          <div
            className="absolute inset-0 pointer-events-none opacity-25 mix-blend-overlay"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 1px, transparent 1px, transparent 4px)',
            }}
          />

          <div className="pointer-events-none absolute inset-2.5 rounded-[1.4rem] border-2 border-amber-300/45" />

          {/* Aufgedruckte Weihnachts-Landschaft im Hintergrund */}
          <svg
            viewBox="0 0 1200 760"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
            aria-hidden="true"
          >
            <circle cx="1030" cy="110" r="46" fill="#fef08a" opacity="0.85" />
            <circle cx="1048" cy="100" r="40" fill="#122143" />
            {[
              [120, 80], [230, 55], [380, 95], [520, 45], [690, 85], [840, 50],
              [180, 155], [440, 140], [760, 150], [930, 140], [1120, 160],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 2 === 0 ? 3 : 2} fill="#fde68a" opacity="0.85" />
            ))}
            <path d="M0,510 Q280,430 600,490 T1200,470 L1200,760 L0,760 Z" fill="#e2e8f0" opacity="0.22" />
            <path d="M0,570 Q350,510 720,565 T1200,540 L1200,760 L0,760 Z" fill="#f8fafc" opacity="0.28" />
            {[80, 150, 290, 910, 1020, 1110].map((tx, idx) => (
              <g key={idx} transform={`translate(${tx}, ${430 + (idx % 2) * 35})`}>
                <polygon points="0,0 -34,65 34,65" fill="#14532d" />
                <polygon points="0,28 -44,105 44,105" fill="#166534" />
                <polygon points="0,0 -15,28 15,28" fill="#f8fafc" opacity="0.8" />
              </g>
            ))}
            <g transform="translate(550, 450)">
              <rect x="0" y="35" width="110" height="75" fill="#7c2d12" rx="4" />
              <polygon points="-12,38 55,-14 122,38" fill="#991b1b" />
              <polygon points="-12,38 55,-14 122,38 112,44 55,-2 -2,44" fill="#f8fafc" opacity="0.85" />
              <rect x="20" y="55" width="24" height="24" fill="#fde047" />
              <rect x="66" y="55" width="24" height="24" fill="#fde047" />
              <rect x="46" y="75" width="18" height="35" fill="#451a03" />
            </g>
          </svg>

          {/* Lichterkette oben */}
          <div className="relative z-10 flex items-center justify-around px-6 pt-3 pointer-events-none">
            {Array.from({ length: 16 }).map((_, idx) => {
              const colors = ['bg-red-400', 'bg-amber-300', 'bg-emerald-400', 'bg-sky-300'];
              return (
                <div key={idx} className="flex flex-col items-center">
                  <div className="w-1 h-2 bg-zinc-900" />
                  <div
                    className={`w-2.5 h-3.5 rounded-full ${colors[idx % colors.length]} shadow-[0_0_12px_currentColor] animate-pulse`}
                    style={{ animationDelay: `${(idx % 4) * 280}ms` }}
                  />
                </div>
              );
            })}
          </div>

          {/* Kalender-Kopf auf dem Karton */}
          <div className="relative z-10 px-5 sm:px-10 pt-4 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#7f1d1d] border border-amber-300/60 text-amber-200 text-[11px] font-black uppercase tracking-widest shadow">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Original Papp-Adventskalender · Jeden Tag ein neues Türchen</span>
              </div>
              <h1
                className="text-3xl sm:text-5xl font-black text-amber-100 tracking-tight drop-shadow-[0_3px_10px_rgba(0,0,0,0.65)]"
                style={{ fontFamily: 'Cinzel, Georgia, serif' }}
              >
                Frohe Weihnachten!
              </h1>
              <p className="text-xs sm:text-sm text-amber-50/90 max-w-2xl leading-relaxed drop-shadow">
                Heute ist der <strong className="text-amber-300">{today}. Dezember</strong>: Klappe geöffnete Türchen jederzeit wieder zu oder auf – und jeden Tag schaltet sich um Mitternacht automatisch das nächste Türchen frei!
              </p>
            </div>

            {/* Fortschritt als gestempeltes Gold-Schild */}
            <div className="rounded-2xl bg-[#3b1016] border-2 border-amber-300/55 px-5 py-3.5 shadow-xl min-w-[235px]">
              <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-amber-200">
                <span>Genaschte Fächer</span>
                <span className="text-emerald-300">{availableCount} bereit</span>
              </div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-3xl font-black text-amber-300">{openedDays.length}</span>
                <span className="text-xs font-bold text-amber-100/80">/ 24 Schokoladen</span>
              </div>
              <div className="w-full h-2 bg-black/45 rounded-full overflow-hidden mt-2 border border-amber-300/25">
                <div
                  className="h-full bg-gradient-to-r from-red-500 via-amber-300 to-emerald-400 transition-all duration-500"
                  style={{ width: `${(openedDays.length / 24) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {/* 24 GESTANZTE 3D PAPP-TÜRCHEN (exakt 6x4 = 24 ohne Überhang) */}
          <div className="relative z-10 px-4 sm:px-8 pb-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
              {orderedDoors.map((door) => {
                const isUnlocked = canOpenAdventDay(door.day);
                const isFlapped = isUnlocked && flappedDays.includes(door.day);
                const isEaten = openedDays.includes(door.day);
                const isShaking = shakingDay === door.day;
                const isToday = door.day === today;

                return (
                  <div
                    key={door.day}
                    className={`relative h-[178px] sm:h-[195px] select-none ${
                      isFlapped ? 'z-30' : 'z-10'
                    } ${isShaking ? 'animate-bounce' : ''}`}
                    style={{ perspective: '1000px' }}
                  >
                    {/* TIEFGEZOGENE MULDE: Inhalt erst sichtbar, wenn Türchen aufgeklappt ist! */}
                    <div
                      className={`w-full h-full rounded-xl relative overflow-hidden border-2 transition-all ${
                        isFlapped
                          ? isEaten
                            ? 'bg-gradient-to-b from-[#2b1d17] via-[#1c1310] to-[#241813] border-amber-900/70 shadow-[inset_0_10px_24px_rgba(0,0,0,0.9)]'
                            : 'bg-gradient-to-b from-[#3d2318] via-[#2b1710] to-[#1e100b] border-amber-400/75 shadow-[inset_0_10px_24px_rgba(0,0,0,0.85)]'
                          : 'bg-[#120b08] border-[#2e1b12]'
                      }`}
                    >
                      {isFlapped && (
                        <>
                          {/* Kunststoff-Blister Rillen-Optik */}
                          <div
                            className="absolute inset-1.5 rounded-lg border border-white/10 shadow-[inset_0_4px_14px_rgba(0,0,0,0.75)] pointer-events-none"
                            style={{
                              background: isEaten
                                ? 'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.06), rgba(0,0,0,0.55) 75%)'
                                : 'radial-gradient(circle at 50% 40%, rgba(251,191,36,0.14), rgba(0,0,0,0.55) 80%)',
                            }}
                          />

                          {/* Zuklappen-Button rechts oben im Fach */}
                          <button
                            type="button"
                            onClick={() => handleCloseFlap(door.day)}
                            title="Türchen wieder zuklappen"
                            className="absolute top-1.5 right-1.5 z-20 px-2 py-0.5 rounded-md bg-black/65 hover:bg-black/90 border border-amber-200/30 text-[10px] font-black text-amber-200 cursor-pointer transition-colors"
                          >
                            ↩ Zu
                          </button>

                          <div className="relative z-10 h-full p-3 flex flex-col items-center justify-between text-center">
                            <span className="text-[10px] font-black uppercase tracking-wider text-amber-200/80 pr-8 truncate max-w-full">
                              {isEaten ? `✓ Tag ${door.day}` : door.chocoName}
                            </span>

                            {!isEaten ? (
                              <button
                                type="button"
                                onClick={() => handleEatChoco(door)}
                                className="group flex flex-col items-center gap-1 cursor-pointer"
                              >
                                <div
                                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-4xl shadow-[0_6px_14px_rgba(0,0,0,0.75),inset_0_2px_4px_rgba(255,215,170,0.28)] border border-[#7c4a2d] transition-transform group-hover:scale-110 group-active:scale-95"
                                  style={{
                                    background:
                                      'linear-gradient(145deg, #6b3b22 0%, #4a2614 55%, #33180b 100%)',
                                  }}
                                >
                                  <span className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)]">
                                    {door.chocoEmoji}
                                  </span>
                                </div>
                                <span className="text-[10px] font-black text-amber-300 animate-pulse">
                                  Naschen!
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleCloseFlap(door.day)}
                                className="flex flex-col items-center gap-1 cursor-pointer group"
                                title="Klicken zum Zuklappen"
                              >
                                <div className="w-14 h-12 rounded-xl bg-black/45 border border-white/5 shadow-[inset_0_4px_10px_rgba(0,0,0,0.9)] flex items-center justify-center text-xl opacity-35 group-hover:opacity-60 transition-opacity">
                                  {door.chocoEmoji}
                                </div>
                                <span className="text-[11px] font-black text-emerald-300 leading-tight">
                                  {door.rewardText}
                                </span>
                              </button>
                            )}

                            <span className="text-[10px] font-bold text-zinc-400 truncate max-w-full">
                              {door.title}
                            </span>
                          </div>

                          {justEatenDay === door.day && (
                            <div className="absolute inset-0 bg-amber-300/25 flex items-center justify-center text-2xl font-black text-white animate-ping pointer-events-none">
                              ✨
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {/* 3D AUFKLAPPBARE PAPP-TÜR (VORDER- & RÜCKSEITE, 100% BLICKDICHT) */}
                    <div
                      onClick={() => {
                        if (isFlapped) {
                          handleCloseFlap(door.day);
                        } else {
                          handleOpenFlapOnly(door);
                        }
                      }}
                      title={
                        isFlapped
                          ? 'Klicken zum Zuklappen'
                          : isUnlocked
                          ? 'Klicken zum Aufklappen'
                          : `Öffnet ab ${door.day}. Dezember`
                      }
                      className="absolute inset-0 z-20 transition-transform duration-700 ease-out origin-left cursor-pointer"
                      style={{
                        transformStyle: 'preserve-3d',
                        transform: isFlapped
                          ? 'translateZ(4px) rotateY(-98deg)'
                          : 'translateZ(4px) rotateY(0deg)',
                      }}
                    >
                      {/* VORDERSEITE DER PAPP-TÜR (100% deckend!) */}
                      <div
                        className={`absolute inset-0 rounded-xl border-2 border-dashed p-3 flex flex-col justify-between shadow-lg transition-all ${
                          door.day === 24
                            ? 'bg-gradient-to-br from-[#881337] via-[#9f1239] to-[#4c0519] border-amber-300'
                            : door.day === 6
                            ? 'bg-gradient-to-br from-[#991b1b] via-[#7f1d1d] to-[#450a0a] border-amber-300/90'
                            : isEaten
                            ? 'bg-gradient-to-br from-[#16362d] via-[#122b24] to-[#0d1f1a] border-emerald-400/60 hover:border-emerald-300'
                            : isUnlocked
                            ? 'bg-gradient-to-br from-[#1f3b6e] via-[#172c54] to-[#122242] border-amber-200/80 hover:border-amber-300 hover:brightness-110'
                            : 'bg-gradient-to-br from-[#1b2c4e] via-[#14223d] to-[#0f192e] border-amber-200/45'
                        }`}
                        style={{ backfaceVisibility: 'hidden' }}
                      >
                        {/* Gestanzte Fingernagel-Kerbe rechts */}
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2.5 h-8 rounded-l-full bg-black/40 border-l border-t border-b border-amber-200/40 pointer-events-none" />

                        <div className="flex items-start justify-between gap-1">
                          <span
                            className={`text-2xl sm:text-3xl font-black leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] ${
                              door.day === 24 || door.day === 6 || isToday
                                ? 'text-amber-300'
                                : 'text-amber-100'
                            }`}
                            style={{ fontFamily: 'Cinzel, Georgia, serif' }}
                          >
                            {door.day}
                          </span>

                          {isEaten ? (
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-400 text-black shadow">
                              ✓ Genascht
                            </span>
                          ) : isToday ? (
                            <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-300 text-black shadow animate-pulse">
                              Heute neu!
                            </span>
                          ) : null}
                        </div>

                        <div className="text-center my-auto">
                          <div className="text-3xl opacity-90 drop-shadow">
                            {door.day === 24 ? '🎄' : door.day === 6 ? '🎅' : door.icon}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] font-bold">
                          <span
                            className={
                              isEaten
                                ? 'text-emerald-200'
                                : isUnlocked
                                ? 'text-amber-200'
                                : 'text-zinc-300/75'
                            }
                          >
                            {isEaten
                              ? '👉 Aufklappen'
                              : isUnlocked
                              ? '👉 Aufklappen'
                              : `🔒 Ab ${door.day}. Dez`}
                          </span>
                          {door.isSpecial && (
                            <span className="text-amber-300 font-black">★ Spezial</span>
                          )}
                        </div>
                      </div>

                      {/* RÜCKSEITE DER PAPP-TÜR (schmaler Karton-Flügel beim Aufklappen, klickbar zum Zuklappen) */}
                      <div
                        className="absolute inset-0 rounded-xl border border-[#8c7355] p-2.5 flex flex-col items-center justify-center text-center shadow-inner"
                        style={{
                          backfaceVisibility: 'hidden',
                          transform: 'rotateY(180deg)',
                          background:
                            'repeating-linear-gradient(45deg, #cbb392 0px, #cbb392 4px, #c2a784 4px, #c2a784 8px)',
                        }}
                      >
                        <div className="text-xl mb-1">{door.icon}</div>
                        <p className="text-[10px] font-black text-[#452715] leading-snug">
                          {door.insideQuote}
                        </p>
                        <span className="mt-2 text-[9px] font-black uppercase px-2 py-0.5 rounded bg-[#452715]/15 text-[#452715]">
                          ↩ Zuklappen
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
