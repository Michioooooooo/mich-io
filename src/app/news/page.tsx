'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import ScrambleText from '@/components/ScrambleText';
import { createClient } from '@/lib/supabase/client';
import { fetchSiteConfigClient } from '@/lib/siteConfigClient';
import ProfileParticlesOverlay from '@/components/ProfileParticlesOverlay';
import {
  NEWS_REACTION_META,
  NewsReactionCounts,
  NewsReactionKey,
  MyNewsReactions,
  fetchNewsReactionCounts,
  getMyNewsReactions,
  toggleNewsReaction,
} from '@/lib/newsReactionsStore';
import type { AdminNewsItem } from '@/lib/siteConfigStore';
import {
  Newspaper,
  Crown,
  ShoppingBag,
  UploadCloud,
  Sparkles,
  Coins,
  CreditCard,
  ArrowRight,
  Lock,
  Tv,
  CalendarClock,
  PackagePlus,
} from 'lucide-react';

interface NewsPost {
  id: string;
  date: string;
  badge: string;
  badgeColor: string;
  title: string;
  summary: string;
  highlights: string[];
  ctaLabel: string;
  ctaHref: string;
  icon: 'slots' | 'shop' | 'redesign';
  bannerImageUrl?: string;
  embedUrl?: string;
  embedLabel?: string;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

const NEWS_POSTS: NewsPost[] = [
  {
    id: 'playtest-zip-channel-live-2026-12-30',
    date: '30. Dezember 2026 · NEU FÜR ENTWICKLER',
    badge: '🧪 PLAYTEST-ZIP · LIVE',
    badgeColor: 'bg-gradient-to-r from-teal-400 to-cyan-300 text-black border-teal-200',
    title:
      'NEU im Dev Studio 3.0: Playtest-ZIP (3. Build-Kanal) neben Public & Dev-ZIP!',
    summary:
      'Entwickler auf mich.io können ab sofort neben der öffentlichen ZIP und der internen Dev-ZIP eine eigene 🧪 Playtest-ZIP hochladen — perfekt für Vorab-Updates, Community-Tests und schnelles Feedback vor dem Release!',
    highlights: [
      '🧪 3 Build-Kanäle auf jeder Spieleseite: Spieler wechseln direkt über dem Player zwischen 🌍 Öffentliche ZIP, 🧪 Playtest-ZIP und 🔒 Dev-ZIP.',
      '📝 Test-Fokus & Feedback-Link: Beschreibe genau, was getestet werden soll (z. B. neues Kampfsystem, FPS, Bugs), und verlinke optional direkt dein Discord oder Feedback-Formular.',
      '🔐 Offen oder geschützt: Wähle frei zwischen offenem Community-Playtest oder optionalem Passwortschutz für geschlossene Tester-Gruppen.',
      '📦 Bis zu 500 MB: Unterstützt direkte .zip-Uploads über Dev Studio 3.0 → „Builds & SDK“ oder externe Download-URLs.',
    ],
    ctaLabel: '🛠️ Jetzt im Dev Studio testen',
    ctaHref: '/dashboard',
    icon: 'redesign',
  },
  {
    id: 'mineblock-x-michio-wave-3-announcement',
    date: '28. Dezember 2026 · OFFIZIELL ANGEKÜNDIGT',
    badge: '⛏️ MINEBLOCK × MICH.IO · WELLE 3',
    badgeColor: 'bg-gradient-to-r from-emerald-400 via-[#55ff55] to-cyan-300 text-black border-emerald-200',
    title:
      'ANKÜNDIGUNG: MineBlock × mich.io — Welle 3 der großen Kooperation ist offiziell bestätigt!',
    summary:
      'Es geht in die nächste Runde! Nach den ersten beiden Wellen startet die offizielle Kooperation zwischen MineBlock und mich.io jetzt in Welle 3. Freut euch auf frische Ingame-Highlights, Community-Aktionen und exklusive Überraschungen direkt auf mich.io.',
    highlights: [
      '🚀 Offiziell vom mich.io Team (@Michiooffizial) bestätigt: MineBlock × mich.io — Welle 3 ist offiziell angekündigt!',
      '🎮 MineBlock bleibt direkt im Browser & über den neuen 500-MB Webgame-Support auf mich.io am Start.',
      '📰 Alle weiteren Details, Drops & Event-Startzeiten folgen hier auf /news und im offiziellen Team-Profil.',
    ],
    ctaLabel: '🎮 Zu MineBlock & allen Spielen',
    ctaHref: '/',
    icon: 'redesign',
  },
  {
    id: 'silvester-2027-live-event-announcement',
    date: '31. Dez 2026 · 15:00 Uhr',
    badge: '🎆 SILVESTER 2027 LIVE-EVENT',
    badgeColor: 'bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 text-black border-amber-200',
    title:
      'SILVESTER LIVE-EVENT (31.12. 15:00 – 01.01.2027 16:00): +2.027 % Zinsen & 5 exklusive 2027-Items!',
    summary:
      'Kein Test, keine Vorschau — am 31.12.2026 um genau 15:00 Uhr startet das echte mich.io Silvester-Live-Event! Bis zum 01.01.2027 um 16:00 Uhr schießen die Zinsen in der MichCoins-Bank auf irre +2.027 % pro Woche und im Shop erscheinen 5 limitierte 2027-Items.',
    highlights: [
      '🏦 +2.027 % BANK-ZINSEN / WOCHE: AB SOFORT aktiv bis 01.01.2027, 16:00 Uhr auf /bank!',
      '🎆 5 limitierte 2027-Items AB SOFORT im /shop (bis 01.01.2027, 16:00 Uhr): Feuerwerk-Gold Rahmen, Silvester-Raketen Partikel, Midnight-2027 Name-Glow, Neujahrs-Legende 2027 Titel & Silvester-Skyline Spiel-Theme.',
      '⏳ Live-Event-Start: Das Event und die +2.027 % Zinsen starten exakt am 31.12.2026 um 15:00 Uhr und laufen bis 01.01.2027, 16:00 Uhr (gekaufte Items bleiben dauerhaft!).',
    ],
    ctaLabel: '🎆 Countdown im Shop ansehen',
    ctaHref: '/shop',
    icon: 'redesign',
  },
  {
    id: 'minecraft-de-live-2026-12-27',
    date: '27. Dezember 2026 · 120-MIN-BOOST LIVE!',
    badge: '⛏️ MINECRAFT DE × MICH.IO · 3.000 % BOOST',
    badgeColor: 'bg-gradient-to-r from-[#55ff55] to-emerald-500 text-black border-lime-200',
    title:
      'MINECRAFT DE × MICH.IO IST LIVE! 3.000 % Creator-Anteil (120 Min.), 5 MC-Items & +500 XP!',
    summary:
      'Die Blöcke fallen auf mich.io! Zur Minecraft DE × mich.io Kooperation schießt der Creator-Code-Anteil für genau 120 Minuten auf unfassbare 3.000 %! Dazu warten 5 exklusive MC-Shop-Items und eine neue +500 XP Event-Quest im Season 1 Pass.',
    highlights: [
      '🔥 3.000 % CREATOR-ANTEIL (120 MINUTEN · bis 01:26 Uhr): Jeder Kauf mit deinem Creator-Code schüttet jetzt absurde 3.000 % aus!',
      '⛏️ 5 exklusive MC-Items im /shop: Emerald-Block Avatar-Rahmen, XP-Orb & Block-Partikel, Redstone Name-Glow, Block-Meister Titel & das Overworld-Craft Spiel-Theme!',
      '🏅 +500 XP Spezial-Quest im /pass: „Craft-Protocol aktivieren (MC)“ bringt dir sofort +500 Season-XP!',
      '🎮 Perfekt kombinierbar mit MineBlock, /workshop Mods & dem neuen 500-MB Webgame-Upload!',
    ],
    ctaLabel: '⛏️ Jetzt MC Event-Shop öffnen',
    ctaHref: '/shop',
    icon: 'redesign',
  },
  {
    id: 'michcoins-bank-zinsen-2026-12-27',
    date: '27. Dezember 2026 · FLASH LIVE!',
    badge: '⚡ MICHCOINS-BANK · +300 % FLASH (60 MIN)',
    badgeColor: 'bg-[#5c7e10] text-[#beee11] border-[#a4d007]',
    title:
      '60-MINUTEN-FLASH: +300 % Zinsen pro Woche in der MichCoins-Bank (nur bis 20:04 Uhr)!',
    summary:
      'Zum Launch der MichCoins-Bank gibt es für genau 60 Minuten irre +300 % Zinsen pro Woche! Danach fällt der Satz automatisch zurück auf +3 % (+5 % mit PRO).',
    highlights: [
      '⚡ +300 % FLASH-ZINSEN / WOCHE (19:04 – 20:04 Uhr): Sofort einzahlen und den 60-Minuten-Boost mitnehmen!',
      '🏦 Eigener MichCoins-Tresor (/bank): Mit 1 Klick beliebig viele Coins einzahlen oder jederzeit zurück ins Wallet auszahlen.',
      '💳 3D-VIP-Bankkarten: Bronze → Silber → Gold → Platin → Black Card (Obsidian Elite) je nach Tresor-Guthaben.',
      '✨ Echter Zinseszins & Kontoauszug: Abgeholte Zinsen landen direkt im Tresor und verzinsen sich sofort weiter.',
    ],
    ctaLabel: '⚡ Jetzt +300 % Flash sichern',
    ctaHref: '/bank',
    icon: 'redesign',
  },
  {
    id: 'iron-man-stark-live-2026-12-27',
    date: '27. Dezember 2026 · LIVE!',
    badge: '🦾 IRON MAN × MICH.IO · LIVE EVENT',
    badgeColor: 'bg-gradient-to-r from-red-600 to-amber-400 text-black border-amber-200',
    title:
      'IRON MAN × MICH.IO IST LIVE! DOOM + STARK = 600 % Creator-Anteil, 5 IRON-Items & +500 XP!',
    summary:
      'Stark Labs hat angedockt! Weil das Doomsday-Event noch läuft, explodiert der Creator-Code-Anteil ab sofort auf irre 600 %! Dazu warten 5 exklusive IRON-Shop-Items mit rot-goldenen Arc-Reactor-Effekten und eine neue +500 XP Spezial-Quest im Season 1 Pass.',
    highlights: [
      '🔥 600 % CREATOR-ANTEIL (27.12. – 31.12.2026): Doomsday + Iron Man Doppel-Boost — jeder Kauf mit deinem Creator-Code schüttet jetzt satte 600 % aus!',
      '🛒 5 exklusive IRON-Items im /shop: Arc-Reactor Avatar-Rahmen, J.A.R.V.I.S. HUD-Partikel, Repulsor Name-Glow, Stark Certified (Mark 85) Titel & das Stark Labs Spiel-Theme!',
      '⚡ +500 XP Spezial-Quest im /pass: „Stark-Protocol aktivieren (IRON)“ bringt dir sofort +500 Season-XP!',
      '💚 Alle Doomsday-Items mit grünem DOOM-Tag bleiben parallel weiter im Shop verfügbar!',
    ],
    ctaLabel: '🦾 Jetzt IRON Event-Shop öffnen',
    ctaHref: '/shop',
    icon: 'redesign',
  },
  {
    id: 'avengers-doomsday-live-2026-12-25',
    date: '25. Dezember 2026 · LIVE!',
    badge: '💚 DOOMSDAY × MICH.IO · LIVE EVENT',
    badgeColor: 'bg-emerald-500 text-black border-[#facc15]',
    title:
      'DOOMSDAY × MICH.IO IST JETZT LIVE! 300 % Creator-Anteil, 5 exklusive Event-Items & +500 Season-XP!',
    summary:
      'Das Portal ist offen! Das größte Kooperationsevent des Jahres auf mich.io ist ab sofort live — mit smaragdgrünen Multiverse-Effekten, einem absurden 300-%-Creator-Boost bis 28.12., exklusiven Shop-Items und einer fetten +500 XP Spezial-Quest im Season 1 Pass!',
    highlights: [
      '🔥 300 % CREATOR-ANTEIL (25.12. – 28.12.2026): Jeder Kauf mit deinem Creator-Code schüttet jetzt satte 300 % statt 75 % aus!',
      '🛒 5 exklusive Doomsday Shop-Items (/shop): Emerald Doom-Aura Rahmen, Multiverse-Rift Partikel, Doom-Synth Sound-Pack, Multiverse-Champion Titel & das neue Doomsday Spiel-Theme!',
      '🏅 +500 XP Spezial-Quest (/pass): Hol dir sofort deinen Doomsday Event-Bonus und springe mehrere Stufen im Season 1 Pass nach oben!',
      '💎 Ebenfalls neu: In-Game-Währung für MichCoins verkaufen & der komplette Spieleseiten-Baukasten (Reihenfolge + Custom-Widgets) in /dashboard/edit!',
    ],
    ctaLabel: '💚 Jetzt Doomsday Event-Shop öffnen',
    ctaHref: '/shop',
    icon: 'redesign',
  },
  {
    id: 'avengers-doomsday-collab-teaser-2026-12-25',
    date: '25. Dezember 2026',
    badge: '💚 EILMELDUNG · KOOPERATION IN KÜRZE',
    badgeColor: 'bg-emerald-500 text-black border-[#facc15]',
    title:
      'ES IST SO WEIT: Avengers: Doomsday × mich.io — Die größte Kooperation des Jahres startet in wenigen Stunden!',
    summary:
      'Haltet euch fest: In nur wenigen Stunden droppt die offizielle Event-Kooperation auf mich.io! Euch erwarten brandneue Entwickler-Tools, exklusive Event-Items, ein komplett überarbeitetes Special-Erlebnis und fette Überraschungen für alle Spieler & Creator!',
    highlights: [
      '⏰ Countdown läuft: In wenigen Stunden geht alles live — schaut regelmäßig auf /news & /shop vorbei, damit ihr nichts verpasst!',
      '🛠️ Brandneue Entwickler-Tools: Spezielle Event-Features, neue UI-Möglichkeiten & starke Upgrades direkt fürs Creator-Studio (/dashboard).',
      '💎 Limitierte Rewards & In-Game-Währung: Holt euch exklusive Event-Badges, Cosmetics & nutzt das brandneue In-Game-Währungssystem für MichCoins!',
      '🔥 Reagiert jetzt schon unten mit 🔥 — je mehr Hype, desto größer der Launch-Drop!',
    ],
    ctaLabel: '🛒 Schon mal in den Shop schauen',
    ctaHref: '/shop',
    icon: 'redesign',
  },
  {
    id: 'post-xmas-steam-era-2026-12-25',
    date: '25. Dezember 2026',
    badge: '🚀 SAISON-WECHSEL · STEAM-STYLE ERA',
    badgeColor: 'bg-[#38bdf8] text-black border-white',
    title:
      'Danke für Weihnachten 2026! Winter-Look beendet — Steam-Style Shop, Bibliothek, Replay 2026 & neue Navigation sind LIVE!',
    summary:
      'Die Weihnachtszeit auf mich.io ist offiziell vorbei: Schnee-, Eis- & Xmas-Overlays sowie die limitierten Feiertags-Drops sind abgeschaltet. Gleichzeitig starten wir direkt in die nächste Ära mit massiven neuen Steam-Style Features!',
    highlights: [
      '🧹 Winter- & Xmas-Cleanup: Schneefall, Eis-Schalter, Adventskalender-Links & 24h-Weihnachts-Items wurden entfernt — ab sofort gilt wieder der reguläre 75 % Creator-Anteil.',
      '🛒 Neuer Steam-Style Shop (/shop): Authentisches Store-Design mit „Ausgewählt & empfohlen“-Karussell, Sidebar-Filtern, 14 neuen Items & Warenkorb (-15 % ab 3 Items)!',
      '📚 Spiele-Bibliothek (/library) & DLC-System 2.0: Favoriten, eigene Ordner, Spielzeit, DLC-Banner, Status-Badges & Steam-Checkboxen inkl. live MichSDK-Sync.',
      '📊 mich.io Replay 2026 (/replay) & neue Navbar: Dein persönlicher Jahresrückblick mit Top-3-Spielen, Gamer-Typ & aufgeräumter Command-Navigation!',
    ],
    ctaLabel: '📊 Jetzt Replay 2026 ansehen',
    ctaHref: '/replay',
    icon: 'redesign',
  },
  {
    id: 'creative-ai-mega-upgrade-2026-12-24',
    date: '24. Dezember 2026',
    badge: '🤖 CREATIVE KI · MEGA-UPGRADE',
    badgeColor: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/60',
    title:
      'Creative KI 2.0 ist LIVE: 4 neue Spiel-Genres (Breakout, Flappy, Racer, Memory) & 5 Live-Remix-Buttons!',
    summary:
      'Unser Creative KI Studio (/ai-studio) hat ein riesiges Update bekommen! Ab sofort könnt ihr neben Shooter, Platformer, Snake & Clicker 4 brandneue spielbare Genres generieren und jedes Spiel direkt unter der Live-Vorschau mit 1 Klick umbauen!',
    highlights: [
      '🧱 4 neue HTML5-Templates: Breakout / Brick-Breaker, Flappy-Arcade, Top-Down Neon-Racer & Emoji Memory-Match — inklusive Quick-Prompts & Auto-Erkennung!',
      '✨ 5 Live-1-Klick-Remix-Buttons: + Mehr Gegner (1,45× Tempo), + Doppel-Punkte (2× Score-Badge), + Nachtmodus, + Partikel-Explosionen & + Touch-Steuerung fürs Handy — beliebig kombinierbar!',
      '💳 Ebenfalls neu heute: Dev Studio 2.0 (/dashboard/edit) im Tab-Design, der Creator Bundle-Builder (/dashboard?tab=bundles) & das neue /news-Design mit Live-Reaktionen (🔥 🎉 ❤️ 👀)!',
    ],
    ctaLabel: '🤖 Jetzt in Creative KI testen',
    ctaHref: '/ai-studio',
    icon: 'redesign',
  },
  {
    id: 'merry-christmas-2026-12-24',
    date: '24. Dezember 2026',
    badge: '🎄 FROHE WEIHNACHTEN · 24H SPECIAL',
    badgeColor: 'bg-red-600 text-amber-100 border-[#facc15]',
    title:
      'Frohe Weihnachten, mich.io Community! Santa\'s Secret Drop (24h), 50 % Shop-Rabatt & letzte Stunden 100 % Creator-Anteil!',
    summary:
      'Wir wünschen allen Spielern, Entwicklern und Creatorn auf mich.io von Herzen Frohe Weihnachten und entspannte Feiertage! Danke für ein absolut verrücktes Jahr 2026 voller Games, Updates, Events und Support. Als Weihnachtsgeschenk warten heute fette 24h-Aktionen auf euch!',
    highlights: [
      '🎅 Santa\'s Secret Drop im Shop (nur heute bis 23:59 Uhr!): 3 exklusive Heiligabend-Items — Goldener Rentier-Rahmen (150 🪙), Heiligabend-Partikel (140 🪙) & Glöckchen-Sound-Pack (100 🪙)!',
      '🔥 50 % Rabatt auf ALLES im Shop: Alle Avatar-Rahmen, Leucht-Namen, Titel, Profil-Effekte, Sound-Packs, Themes, Game-Boosts & sogar die Glücks-Truhe (nur 50 🪙 statt 100 🪙) kosten heute nur die Hälfte!',
      '🎄 Adventskalender-Finale: Vergesst nicht, heute Türchen 24 auf /advent zu öffnen und euch euer Heiligabend-Geschenk abzuholen!',
      '⏰ Letzte Stunden 100 % Creator-Anteil: Bis heute Abend um 23:59 Uhr geht noch der volle 100-%-Anteil direkt an eure Lieblings-Creator!',
    ],
    ctaLabel: '🎅 Jetzt zu Santa\'s Secret Drop (-50 %)',
    ctaHref: '/shop',
    icon: 'shop',
  },
  {
    id: 'mega-custom-ui-update-2026-12-23',
    date: '23. Dezember 2026',
    badge: '🎨 MEGA-UPDATE · CUSTOM UI & DESIGN',
    badgeColor: 'bg-[#facc15] text-black border-white',
    title:
      'FETTES UPDATE: 15 neue Custom-UI-Vorlagen für Entwickler, Neo-Brutalist Arcade Look & GSAP Smooth Scroll!',
    summary:
      'mich.io hat gerade das größte Design- & Entwickler-Update rausgehauen! Spiele-Entwickler können ab sofort Buttons, Player-Rahmen und Badges ihrer eigenen Spieleseite komplett mit 15 fertigen Vorlagen anpassen — plus brandneues Smooth-Scrolling auf der gesamten Plattform!',
    highlights: [
      '🧱 5 Button- & UI-Vorlagen im Editor: Arcade Brutal, Neon Cyber Pill, Frosted Glass, 8-Bit Retro & Comic / Skew Gold — mit sofortiger Live-Vorschau.',
      '🕹️ 5 Player-Rahmen rund um „Run Game“: Clean Modern, Arcade-Automat, GameBoy-Gehäuse, Sci-Fi Cockpit-HUD & VHS / TV-Monitor.',
      '🏷️ 5 Badge- & Preis-Sticker-Styles: Arcade-Stamp, Comic-Sticker, Holo-Chip, Gold-Plakette & Clean Tag.',
      '⚡ Ebenfalls neu: Neo-Brutalist Arcade Redesign (Entdecken, News, Shop, Creator-Code, Spieleseite), GSAP + Lenis Smooth Scroll, Arcade-Text-Scramble & der Free-Weekend-Modus!',
    ],
    ctaLabel: 'Jetzt im Creator-Dashboard ausprobieren',
    ctaHref: '/dashboard',
    icon: 'redesign',
  },
  {
    id: 'christmas-creator-share-100-2026',
    date: '21. Dezember 2026',
    badge: '🎄 WEIHNACHTS-SPECIAL · 100 % ANTEIL',
    badgeColor: 'bg-red-500/25 text-emerald-200 border-emerald-400/50',
    title: 'Weihnachts-Geschenk für alle Creator: 100 % Creator-Anteil bis Heiligabend (24.12., 23:59 Uhr)!',
    summary:
      'Frohe Weihnachtszeit auf mich.io! Als Dankeschön für unsere Entwickler und Creator erhöhen wir den Support-a-Creator Anteil vom 21.12. bis einschließlich 24.12.2026 um 23:59 Uhr automatisch von 75 % auf volle 100 %!',
    highlights: [
      '🎄 Volle 100 % Creator-Anteil: Bei jedem Kauf mit deinem Creator-Code landen 100 % des Coin-Gegenwerts direkt auf deinem Creator-Code-Konto.',
      '🛍️ Gilt überall: Ob MichCoins Shop, PRO / TEAM VIP Mitgliedschaft oder der neue Asset- & Template-Marktplatz (/assets inkl. PNG-Sprites).',
      '⏰ Aktionszeitraum: Aktiv ab sofort (21.12.2026) bis genau 24.12.2026 um 23:59 Uhr – danach greifen automatisch wieder die regulären 75 %.',
    ],
    ctaLabel: 'Zum Creator-Code Dashboard',
    ctaHref: '/creator-code',
    icon: 'shop',
  },
  {
    id: 'creator-share-75-2026',
    date: '15. Dezember 2026',
    badge: '🚀 CREATOR-BOOST · 75 % ANTEIL',
    badgeColor: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    title: 'MASSIVES UPGRADE: Creator-Anteil ab sofort von 15 % auf 75 % verfünffacht!',
    summary:
      'Gute Nachrichten für alle Entwickler und Creator auf mich.io: Wir erhöhen die Support-a-Creator Beteiligung pro unterstütztem Kauf ab sofort von 15 % auf satte 75 %! Wer dich mit deinem Creator-Code im Shop oder bei PRO unterstützt, beschert dir jetzt 5× so viele MichCoins.',
    highlights: [
      '💸 75 % statt 15 % Creator-Anteil: Bei jedem Shop-Bundle, Item oder PRO-Abschluss mit deinem Code fließen ab sofort 75 % des Coin-Gegenwerts in deinen Creator-Topf (mindestens +5 🪙).',
      '🔗 Sofort aktiv: Alle bestehenden Einladungs-Links (/shop/?creator=... und /premium/?creator=...) sowie 14-Tage-Supports profitieren automatisch vom neuen 75-%-Satz.',
      '🛡️ Ebenfalls neu auf mich.io: Das offizielle Regelwerk (/rules) inklusive automatischer 30-Sekunden-Sicherheitskontrolle für Spiele, Profile und Reviews.',
    ],
    ctaLabel: 'Zum Creator-Code Dashboard',
    ctaHref: '/creator-code',
    icon: 'shop',
  },
  {
    id: 'creative-ai-studio-update-2026',
    date: '8. Dezember 2026',
    badge: '🤖 MEGA-UPDATE · CREATIVE KI & REDESIGN',
    badgeColor: 'bg-indigo-500/25 text-indigo-200 border-indigo-400/50',
    title: 'NEU: Creative KI Game-Studio, Follow-System, Creator-Code Dashboard & Komplett-Redesign!',
    summary:
      'mich.io bekommt eines der größten Plattform-Updates bisher: Programmiere eigene Spiele mit der neuen Creative KI, folge Creatorn auf ihren Profilen, verwalte deinen Creator-Code im eigenen Dashboard und entdecke den komplett neu gebauten Games-Marktplatz & Shop!',
    highlights: [
      '🤖 Creative KI Studio (/ai-studio): Spiele per Text-Prompt erstellen, sofort live spielen & als .html exportieren — Free: 500 Codes · PRO: 3.000 Codes · TEAM VIP: ∞ Unendlich!',
      '👥 Follow-Button & Follower-Zähler: Folge deinen Lieblings-Creatorn direkt auf deren Profilseite.',
      '❤️ Creator-Code Dashboard (/creator-code): Eigene Unterstützer, Käufe, abholbare MichCoins (15 %), Promo-Vorlagen & Live-Rangliste an einem Ort.',
      '✨ Komplett-Redesign: Neu gebaute Games-Startseite (/), moderner Shop (/shop) & einheitlicher Next-Gen Dark-Glass-Look auf allen Seiten.',
    ],
    ctaLabel: 'Creative KI Studio öffnen',
    ctaHref: '/ai-studio',
    icon: 'redesign',
  },
  {
    id: 'mineblock-infinite-s1-2026',
    date: '6. Dezember 2026',
    badge: '∞ NEUE ÄRA · MINEBLOCK INFINITE S1',
    badgeColor: 'bg-purple-500/25 text-purple-200 border-purple-400/50',
    title: 'Keine Chapters mehr: Mineblock startet in INFINITE SEASON 1 (∞ | S1)!',
    summary:
      'Schluss mit klassischen Chapters! Mineblock startet in eine komplett neue Ära: Ab sofort erwartet dich „MINEBLOCK INFINITE · SEASON 1“ mit neuem Look, frischen Inhalten und Cloud-Fortschritt auf mich.io!',
    highlights: [
      '∞ Keine Chapters mehr: Ab sofort gibt es nur noch INFINITE SEASON 1 – größer, moderner und grenzenlos.',
      '✨ Brandneues ∞ | S1 Branding: Frisches Infinite-Logo und neuer Saison-Start.',
      '🚀 Direkt loslegen: Jetzt kostenlos auf mich.io entdecken und weiterspielen!',
    ],
    ctaLabel: 'Mineblock Infinite S1 spielen',
    ctaHref: '/games/mineblock',
    icon: 'redesign',
    bannerImageUrl: `${BASE_PATH}/mineblock-infinite-s1.jpg`,
  },
  {
    id: 'advent-2-2026',
    date: '6. Dezember 2026',
    badge: '🕯️🕯️ 2. ADVENT & NIKOLAUS',
    badgeColor: 'bg-red-500/25 text-red-200 border-red-400/50',
    title: 'Frohen 2. Advent & Nikolaus! Türchen 6, Colony 9 & TEAM VIP News',
    summary:
      'Heute brennt die zweite Kerze – und passend zum Nikolaus-Tag gibt es im Adventskalender ein besonderes Geschenk sowie viele neue Highlights auf mich.io!',
    highlights: [
      '🎅 Nikolaus-Special (/advent): Öffne heute Türchen 6 und sichere dir den exklusiven Nikolaus-Rahmen + 75 🪙 MichCoins!',
      '🏭 Neues Sci-Fi Highlight: ORBITAL TYCOON: COLONY 9 (Fabrik- & Aufbau-Simulation mit Drohnen, Tech-Tree & Alien-Wellen) ist jetzt für 9,99 € verfügbar.',
      '💎 TEAM VIP & Creator-Tools: 6 exklusive VIP-Theme-Presets im Editor, Dev-Coupons & Rabattcodes sowie das neue JavaScript-SDK für DLCs!',
      '🎁 Shop-Aktion läuft weiter: Alle 5 Echtgeld-Coin-Bundles kannst du weiterhin 1× mit 100 % Rabatt gratis im Shop abholen!',
    ],
    ctaLabel: 'Nikolaus-Türchen öffnen',
    ctaHref: '/advent',
    icon: 'redesign',
  },
  {
    id: 'mineblock-time-fracture-2026',
    date: '3. Dezember 2026',
    badge: '🎬 GROSSE ANKÜNDIGUNG · MINEBLOCK',
    badgeColor: 'bg-sky-500/25 text-sky-200 border-sky-400/50',
    title: 'Mineblock 1 – Chapter 7 Saison 4: TIME FRACTURE! (Video-Präsentation)',
    summary:
      'Großes Update für Mineblock 1 auf mich.io: Neue Saison-4-Lobby mit Cloud-Accounts, der TIME FRACTURE Item-Shop, 4 neue Spielmodi und flüssiges 60-FPS-Gameplay – schau dir jetzt die komplette Video-Präsentation direkt hier an!',
    highlights: [
      '🌌 Neue Saison-4-Lobby & Mine Launcher mit automatischer Cloud-Anmeldung (Supabase).',
      '💎 TIME FRACTURE Item-Shop & Saison-4 Battle Pass mit 100 Stufen.',
      '🌀 4 Spielmodi: Zero-Point Nexus, Chaos Rotation, Glitch Infection & Rumble-Parkour.',
      '⚔️ Über 60 FPS Live-Gameplay, Biome-Portale [E] & Kopfgeld-Jagd [B].',
    ],
    ctaLabel: 'Mineblock jetzt spielen',
    ctaHref: '/games/mineblock',
    icon: 'redesign',
    embedUrl: `${BASE_PATH}/mineblock-praesentation.html`,
    embedLabel: 'Mineblock 1 • Chapter 7 Saison 4: TIME FRACTURE',
  },
  {
    id: 'winter-fracture-freeze-2026',
    date: '2. Dezember 2026',
    badge: '☀️ EIS GESCHMOLZEN · SHOP OFFEN',
    badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    title: '100 % kein Eis mehr! Shop wieder offen, Coins zurück & 100 % Rabatt auf Bundles!',
    summary:
      'Das Eis von „THE WINTER FRACTURE“ ist komplett geschmolzen! Der Shop ist ab sofort wieder normal geöffnet, Coins sind zurück und alle 5 Echtgeld-Bundles gibt es 1× gratis.',
    highlights: [
      '☀️ 100 % aufgetaut: Alle Eis-Effekte und Sperren sind vorbei – mich.io strahlt wieder normal.',
      '🎁 100 % Rabatt auf alle Echtgeld-Bundles: Hole dir jedes der 5 Coin-Pakete im Shop jetzt 1× für 0,00 €!',
      '💎 Neu auf /premium: Das „Studio VIP / Ultra“-Abo für Power-Creator & Fans (19,99 € / Woche) ist ab sofort verfügbar!',
    ],
    ctaLabel: 'Jetzt im Shop abholen',
    ctaHref: '/shop',
    icon: 'shop',
  },
  {
    id: 'advent-2026',
    date: '30. November 2026',
    badge: '🕯️ 1. ADVENT SPECIAL',
    badgeColor: 'bg-red-500/20 text-red-200 border-red-400/40',
    title: 'Frohen 1. Advent! Der mich.io Adventskalender & Winter-Zauber sind live',
    summary:
      'mich.io erstrahlt ab sofort im festlichen Winter-Look mit sanftem Schneefall, neuem Adventskalender und exklusiven Weihnachts-Cosmetics!',
    highlights: [
      '🎄 24-Türchen Adventskalender (/advent): Jeden Tag Gratis-MichCoins, 2x XP-Booster & Weihnachts-Items – Türchen 1 ist zum 1. Advent sofort offen!',
      '❄️ Winter-Atmosphäre: Sanfter Schneefall auf der gesamten Website (unten links jederzeit an-/ausschaltbar).',
      '🎅 Neue Weihnachts-Items im Shop: Nikolaus-Rahmen, Eis-Kristall-Rahmen, Weihnachts-Stern Leucht-Name & „1. Advent Pionier“ Titel.',
    ],
    ctaLabel: 'Jetzt Türchen 1 öffnen',
    ctaHref: '/advent',
    icon: 'redesign',
  },
  {
    id: 'game-slots-2026',
    date: '29. November 2026',
    badge: 'ENTWICKLER-UPDATE',
    badgeColor: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    title: 'Neu: Entwickler Game-Slots & Upload-Limits',
    summary:
      'Um Spam-Uploads zu verhindern und mich.io nachhaltig zu finanzieren, führen wir ab sofort Game-Slots für Entwickler ein.',
    highlights: [
      'Jeder Account erhält weiterhin 2 kostenlose Game-Slots für den Start.',
      'Weitere Slots lassen sich jederzeit einmalig für 2,99 € per Stripe dazukaufen (+1 Game-Slot).',
      'Mit mich.io PRO lädst du dauerhaft unbegrenzt viele Spiele ohne Slot-Limit hoch.',
    ],
    ctaLabel: 'Zum Entwickler-Studio',
    ctaHref: '/dashboard/upload',
    icon: 'slots',
  },
  {
    id: 'real-money-shop-2026',
    date: '29. November 2026',
    badge: 'SHOP & WIRTSCHAFT',
    badgeColor: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
    title: 'Exklusive Echtgeld-Items im Shop & neue Gratis-Coin-Raten',
    summary:
      'Der MichCoins-Shop bekommt exklusive Echtgeld-Highlights via Stripe – gleichzeitig werden die kostenlosen Coin-Quellen angepasst.',
    highlights: [
      'Täglicher Gratis-Bonus für Free-Accounts angepasst auf +10 🪙/Tag (mich.io PRO-Mitglieder erhalten weiterhin +50 🪙/Tag).',
      'Trophäen-Belohnungen für Free-User auf 10 / 25 / 50 / 125 🪙 angepasst (2x für PRO).',
      'Neue Echtgeld-Items im Shop: 👑 VIP-Glücks-Truhe (2,99 €), 💎 Diamant-Mythic-Rahmen (3,99 €), 🎮 +1 Game-Slot (2,99 €) & 🚀 Startseiten-Spotlight (4,99 €).',
    ],
    ctaLabel: 'Zum MichCoins-Shop',
    ctaHref: '/shop',
    icon: 'shop',
  },
  {
    id: 'redesign-2026',
    date: '25. November 2026',
    badge: 'PLATTFORM-UPDATE',
    badgeColor: 'bg-[#fa5c5c]/15 text-[#fa5c5c] border-[#fa5c5c]/30',
    title: 'Neues Dark-Glass-Design, Glücks-Truhe & Retro CRT-Filter',
    summary:
      'mich.io hat ein komplettes Redesign erhalten – mit Featured Spotlight auf der Startseite, funktionierender Live-Suche und neuen Player-Gadgets.',
    highlights: [
      'Neuer Featured Game Spotlight Hero + Quick-Filter für Browser-Spiele & Spiele in Entwicklung.',
      'Leuchtende Usernamen in der Navbar und auf Creator-Profilen.',
      'Retro CRT-Filter für den HTML5-Web-Player & 2x XP-Booster im Shop.',
    ],
    ctaLabel: 'Startseite entdecken',
    ctaHref: '/',
    icon: 'redesign',
  },
];

export default function NewsPage() {
  const [filter, setFilter] = useState<'all' | 'events' | 'updates' | 'roadmap'>('all');
  const [adminNews, setAdminNews] = useState<AdminNewsItem[]>([]);
  const [reactionCounts, setReactionCounts] = useState<NewsReactionCounts>({});
  const [myReactions, setMyReactions] = useState<MyNewsReactions>({});

  useEffect(() => {
    const supabase = createClient();
    setMyReactions(getMyNewsReactions());
    fetchSiteConfigClient(supabase).then((cfg) => {
      if (Array.isArray(cfg?.customNews)) setAdminNews(cfg.customNews);
    });
    fetchNewsReactionCounts(supabase).then((counts) => {
      setReactionCounts(counts);
    });
  }, []);

  const handleReact = async (postId: string, key: NewsReactionKey) => {
    const supabase = createClient();
    const res = await toggleNewsReaction(supabase, postId, key);
    setReactionCounts(res.counts);
    setMyReactions(res.mine);
  };

  const renderReactions = (postId: string) => {
    const postCounts = reactionCounts[postId] || {};
    const mine = myReactions[postId] || [];
    return (
      <div className="flex flex-wrap items-center gap-2">
        {NEWS_REACTION_META.map((r) => {
          const active = mine.includes(r.key);
          const count = Math.max(0, Number(postCounts[r.key]) || 0);
          return (
            <button
              key={r.key}
              type="button"
              onClick={() => handleReact(postId, r.key)}
              title={r.label}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-black border-2 transition-all cursor-pointer active:translate-y-0.5 ${
                active
                  ? 'bg-[#facc15] text-black border-black shadow-[2px_2px_0_0_#fff]'
                  : 'bg-black/60 text-zinc-200 border-white/20 hover:border-white hover:bg-white/10'
              }`}
            >
              <span className="text-sm leading-none">{r.emoji}</span>
              <span className="font-mono tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const mappedAdminPosts: NewsPost[] = adminNews.map((item) => ({
    id: item.id,
    date: item.date,
    badge: item.badge || 'ADMIN NEWS',
    badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
    title: item.title,
    summary: item.summary,
    highlights: Array.isArray(item.highlights) ? item.highlights : [],
    ctaLabel: item.ctaLabel || 'Entdecken',
    ctaHref: item.ctaHref || '/',
    icon: 'redesign',
  }));

  const combinedPosts = [...mappedAdminPosts, ...NEWS_POSTS];
  const allPosts = combinedPosts.filter((p) => {
    if (filter === 'events') return p.id.includes('advent') || p.id.includes('winter-fracture') || p.id.includes('christmas');
    if (filter === 'updates') return !p.id.includes('advent') && !p.id.includes('winter-fracture');
    return true;
  });

  const heroPost = filter !== 'roadmap' && allPosts.length > 0 ? allPosts[0] : null;
  const gridPosts = heroPost ? allPosts.slice(1) : [];
  const totalReactions = Object.values(reactionCounts).reduce(
    (sum, obj) => sum + Object.values(obj || {}).reduce((s, n) => s + (Number(n) || 0), 0),
    0
  );

  return (
    <div className="mich-arcade-news min-h-screen bg-[#07070c] bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:36px_36px]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 space-y-8">
        {/* Editorial Masthead Header */}
        <header className="relative overflow-hidden bg-[#0e0e18] border-[3px] border-white shadow-[10px_10px_0_0_#fa5c5c]">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2 bg-[#facc15] text-black border-b-[3px] border-white font-mono text-[11px] font-black uppercase tracking-widest">
            <span className="inline-flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
              <span>MICH.IO DISPATCH · LIVE FEED</span>
            </span>
            <span>{combinedPosts.length} BEITRÄGE · {totalReactions} REAKTIONEN</span>
          </div>

          <div className="p-6 sm:p-9 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <h1 className="text-5xl sm:text-7xl font-black uppercase tracking-tighter text-white leading-[0.9]">
                <ScrambleText text="NEWS" /> <span className="text-[#facc15]">&amp;</span>{' '}
                <span className="text-[#fa5c5c]"><ScrambleText text="LIVE" speedMs={38} /></span>
              </h1>
              <p className="font-mono text-xs sm:text-sm text-zinc-300 border-l-4 border-[#facc15] pl-3.5 leading-relaxed">
                Updates, Events, Sales &amp; Entwickler-News — reagiere jetzt live mit 🔥 🎉 ❤️ 👀 unter jedem Post!
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono">
              {[
                { id: 'all' as const, label: 'ALLE' },
                { id: 'events' as const, label: 'EVENTS' },
                { id: 'updates' as const, label: 'UPDATES' },
                { id: 'roadmap' as const, label: 'ROADMAP' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-4 py-2.5 text-xs font-black uppercase border-2 transition-all cursor-pointer ${
                    filter === tab.id
                      ? 'bg-white text-black border-black shadow-[4px_4px_0_0_#fa5c5c] -translate-y-0.5'
                      : 'bg-black text-zinc-300 border-white/30 hover:border-white hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* PINNED HERO FEATURE POST (with intense Minecraft / Iron Man / Doomsday FX!) */}
        {heroPost && (() => {
          const isMc = heroPost.id.includes('minecraft');
          const isIron = heroPost.id.includes('iron-man');
          const isDoom = heroPost.id.includes('doomsday');
          return (
          <article
            className={`relative overflow-hidden ${
              isMc
                ? 'bg-gradient-to-br from-[#06240a] via-[#0d1f16] to-[#1a2208] border border-[#55ff55] shadow-[0_0_55px_rgba(85,255,85,0.5),0_0_24px_rgba(190,238,17,0.3)]'
                : isIron
                ? 'bg-gradient-to-br from-[#2b0808] via-[#171219] to-[#081d26] border border-red-500 shadow-[0_0_55px_rgba(239,68,68,0.55),0_0_24px_rgba(251,191,36,0.35)]'
                : isDoom
                ? 'bg-gradient-to-br from-[#041f14] via-[#091918] to-[#1a1705] border-[3px] border-emerald-400 shadow-[0_0_55px_rgba(16,185,129,0.55),0_0_24px_rgba(250,204,21,0.35)]'
                : 'bg-gradient-to-br from-[#191229] via-[#10101c] to-[#0a1820] border-[3px] border-[#facc15] shadow-[10px_10px_0_0_#facc15]'
            }`}
          >
            {isMc && (
              <>
                <ProfileParticlesOverlay effectKind="mc_blocks" />
                <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#55ff55]/25 blur-3xl animate-pulse" />
                <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/25 blur-3xl animate-pulse" />
                <div className="relative z-10 h-1.5 w-full bg-gradient-to-r from-[#55ff55] via-[#beee11] to-emerald-400 animate-pulse" />
              </>
            )}
            {isIron && !isMc && (
              <>
                <ProfileParticlesOverlay effectKind="iron_man_arc" />
                <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-red-600/30 blur-3xl animate-pulse" />
                <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-cyan-400/25 blur-3xl animate-pulse" />
                <div className="relative z-10 h-1.5 w-full bg-gradient-to-r from-red-500 via-amber-400 to-cyan-300 animate-pulse" />
              </>
            )}
            {isDoom && !isIron && (
              <>
                <ProfileParticlesOverlay effectKind="doomsday_rift" />
                <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-500/30 blur-3xl animate-pulse" />
                <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-amber-400/25 blur-3xl animate-pulse" />
                <div className="relative z-10 h-1.5 w-full bg-gradient-to-r from-emerald-400 via-[#facc15] to-emerald-400 animate-pulse" />
              </>
            )}
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-8 p-6 sm:p-9 space-y-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 border text-[10px] font-black uppercase tracking-widest ${
                        isIron
                          ? 'bg-gradient-to-r from-red-600 to-amber-400 text-black border-amber-200 animate-pulse'
                          : isDoom
                          ? 'bg-emerald-500 text-black border-[#facc15] animate-pulse'
                          : 'bg-red-600 text-white border-[#facc15]'
                      }`}
                    >
                      {isIron
                        ? '⬡ STARK LABS LIVE · 600%'
                        : isDoom
                        ? '⚡ DOOMSDAY PORTAL LIVE'
                        : '● TOP-STORY'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider px-3 py-1 border ${heroPost.badgeColor}`}
                    >
                      {heroPost.badge}
                    </span>
                    <span className="font-mono text-xs font-bold text-zinc-400 ml-auto">
                      {heroPost.date}
                    </span>
                  </div>

                  <h2
                    className={`text-2xl sm:text-4xl font-black leading-tight tracking-tight ${
                      isIron
                        ? 'text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-amber-200 to-cyan-300'
                        : isDoom
                        ? 'text-transparent bg-clip-text bg-gradient-to-r from-emerald-200 via-white to-amber-300 drop-shadow-[0_0_18px_rgba(16,185,129,0.5)]'
                        : 'text-white'
                    }`}
                  >
                    {heroPost.title}
                  </h2>
                  <p className="text-sm sm:text-base text-zinc-200 leading-relaxed max-w-3xl">
                    {heroPost.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t-2 border-white/15">
                  <Link
                    href={heroPost.ctaHref}
                    className={`inline-flex items-center gap-2 px-6 py-3 border-2 font-black uppercase tracking-wider text-xs transition-all hover:-translate-y-0.5 ${
                      isDoom
                        ? 'bg-emerald-400 hover:bg-amber-300 text-black border-black shadow-[0_0_24px_rgba(16,185,129,0.65)]'
                        : 'bg-[#facc15] hover:bg-amber-300 text-black border-black shadow-[4px_4px_0_0_#fff]'
                    }`}
                  >
                    <span>{heroPost.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  {renderReactions(heroPost.id)}
                </div>
              </div>

              <div className="lg:col-span-4 bg-black/50 border-t-[3px] lg:border-t-0 lg:border-l-[3px] border-emerald-400/25 p-6 sm:p-7 flex flex-col justify-center space-y-3">
                <div className={`font-mono text-[10px] font-black uppercase tracking-[0.2em] ${isDoom ? 'text-emerald-300' : 'text-[#facc15]'}`}>
                  // {isDoom ? 'DOOMSDAY HIGHLIGHTS' : 'HIGHLIGHTS'}
                </div>
                <ul className="space-y-2.5">
                  {heroPost.highlights.map((point, idx) => (
                    <li
                      key={idx}
                      className={`text-xs sm:text-sm text-zinc-100 leading-snug p-3 border ${
                        isDoom
                          ? 'bg-emerald-950/35 border-emerald-400/35'
                          : 'bg-white/[0.04] border-white/10'
                      }`}
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
          );
        })()}

        {/* Geplante Features / Roadmap */}
        {(filter === 'all' || filter === 'roadmap') && (
          <section className="bg-[#0e0e18] border-[3px] border-white shadow-[8px_8px_0_0_#22d3ee] p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#22d3ee] text-black border-2 border-black text-[10px] font-black uppercase tracking-widest">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>ROADMAP</span>
                </span>
                <h2 className="text-lg sm:text-xl font-black uppercase text-white tracking-tight">
                  Bald &amp; Live auf mich.io
                </h2>
              </div>
              <span className="font-mono text-xs text-zinc-400">STATUS: AKTIV</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-black/50 border-2 border-white/15 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-white">
                    <CalendarClock className="w-4 h-4 text-sky-400" />
                    <span>Free-Weekend</span>
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                    ✓ Live
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Paid-Games automatisch von Fr–So gratis freischalten.
                </p>
              </div>

              <div className="bg-black/50 border-2 border-white/15 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-white">
                    <PackagePlus className="w-4 h-4 text-emerald-400" />
                    <span>DLCs &amp; Bundles</span>
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                    ✓ Live
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  DLCs, Season-Pässe &amp; Spiele-Bundles direkt mit MichCoins.
                </p>
              </div>

              <div className="bg-black/50 border-2 border-white/15 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-white">
                    <Tv className="w-4 h-4 text-amber-300" />
                    <span>Dev Studio 2.0</span>
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                    ✓ Live
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  6 Tabs, 15 Custom-UI-Vorlagen &amp; Sticky Save-Bar im Editor.
                </p>
              </div>

              <div className="bg-black/50 border-2 border-white/15 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-white">
                    <span>🏅</span>
                    <span>Season 1 Pass &amp; Korb</span>
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                    ✓ Live
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  30-Stufen Battlepass (950 🪙) &amp; Shop-Warenkorb mit -15 % ab 3 Items.
                </p>
              </div>

              <div className="bg-gradient-to-br from-rose-950/50 to-black/60 border-2 border-rose-400/50 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-white">
                    <span>⚔️</span>
                    <span>48h Game Jams (/jams)</span>
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-[#facc15] text-black border border-black">
                    Q1 2027
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Offizielle Wochenend-Contests mit Thema, Countdown, Community-Voting &amp; Pokal-Badges + MichCoins-Preispool.
                </p>
              </div>

              <div className="bg-gradient-to-br from-sky-950/50 to-black/60 border-2 border-sky-400/50 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-black text-white">
                    <span>📱</span>
                    <span>Native App &amp; Push-Updates</span>
                  </span>
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-sky-400 text-black border border-black">
                    Q2 2027
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Installierbar aufs Handy (PWA) mit Push-Benachrichtigungen für neue Builds, Rabatte &amp; Free-Weekends.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* 2-COLUMN EDITORIAL BENTO GRID */}
        {filter !== 'roadmap' && gridPosts.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {gridPosts.map((post) => (
              <article
                key={post.id}
                className="bg-[#0e0e18] border-[3px] border-white/25 hover:border-white hover:shadow-[8px_8px_0_0_#fa5c5c] p-6 flex flex-col justify-between gap-5 transition-all"
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 border ${post.badgeColor}`}
                    >
                      {post.icon === 'slots' && <Lock className="w-3 h-3" />}
                      {post.icon === 'shop' && <Coins className="w-3 h-3" />}
                      {post.icon === 'redesign' && <Sparkles className="w-3 h-3" />}
                      <span>{post.badge}</span>
                    </span>
                    <span className="font-mono text-[11px] font-bold text-zinc-400">
                      {post.date}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-white leading-snug">{post.title}</h3>
                    <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{post.summary}</p>
                  </div>

                  {post.bannerImageUrl && (
                    <div className="overflow-hidden border-2 border-purple-400/40 bg-black/50 p-2">
                      <img
                        src={post.bannerImageUrl}
                        alt={post.title}
                        className="w-full max-h-52 object-contain mx-auto"
                      />
                    </div>
                  )}

                  {post.embedUrl && (
                    <div className="overflow-hidden border-2 border-sky-400/40 bg-[#050814]">
                      <div className="px-3 py-2 bg-sky-950/60 border-b border-sky-400/20 flex items-center justify-between gap-2 text-[11px] font-bold text-sky-200">
                        <span className="truncate">🎬 {post.embedLabel || post.title}</span>
                        <a
                          href={post.embedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sky-300 hover:text-white underline shrink-0"
                        >
                          ↗ Vollbild
                        </a>
                      </div>
                      <iframe
                        src={post.embedUrl}
                        title={post.embedLabel || post.title}
                        className="w-full aspect-video border-0 bg-[#050814]"
                        allowFullScreen
                      />
                    </div>
                  )}

                  <ul className="space-y-1.5 bg-black/45 border border-white/10 p-3.5">
                    {post.highlights.map((point, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-zinc-200 leading-relaxed">
                        <span className="text-[#facc15] font-black mt-0.5">▸</span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-3 pt-4 border-t-2 border-white/10">
                  {renderReactions(post.id)}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={post.ctaHref}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#fa5c5c] hover:bg-white hover:text-black text-white border-2 border-white font-black uppercase tracking-wider text-[11px] transition-all"
                    >
                      <span>{post.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {post.icon === 'slots' && (
                      <Link
                        href="/premium"
                        className="inline-flex items-center gap-1 px-3 py-2 text-[11px] font-black text-amber-300 hover:text-white"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        <span>PRO →</span>
                      </Link>
                    )}
                    {post.icon === 'shop' && (
                      <Link
                        href="/shop"
                        className="inline-flex items-center gap-1 px-3 py-2 text-[11px] font-black text-cyan-300 hover:text-white"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Zum Shop →</span>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Bottom Quick Links */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <Link
            href="/shop"
            className="bg-[#0e0e18] border-[3px] border-white/25 hover:border-[#facc15] hover:shadow-[6px_6px_0_0_#facc15] p-5 flex items-center gap-3.5 transition-all"
          >
            <ShoppingBag className="w-6 h-6 text-[#facc15] shrink-0" />
            <div>
              <div className="text-sm font-black uppercase text-white">MichCoins &amp; Creator-Bundles</div>
              <div className="text-xs text-emerald-300 font-bold">🎅 Santa&apos;s Secret Drop &amp; -50 % XMAS Sale!</div>
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="bg-[#0e0e18] border-[3px] border-white/25 hover:border-[#22d3ee] hover:shadow-[6px_6px_0_0_#22d3ee] p-5 flex items-center gap-3.5 transition-all"
          >
            <UploadCloud className="w-6 h-6 text-[#22d3ee] shrink-0" />
            <div>
              <div className="text-sm font-black uppercase text-white">Dev Studio 2.0 &amp; Bundles</div>
              <div className="text-xs text-zinc-400">6 Tabs, 15 UI-Vorlagen &amp; Bundle-Builder</div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
