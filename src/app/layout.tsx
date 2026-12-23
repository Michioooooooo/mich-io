import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import TrophyToast from '@/components/TrophyToast';
import MaintenanceGate from '@/components/MaintenanceGate';
import ChristmasAtmosphere from '@/components/ChristmasAtmosphere';
import AutoModerationMonitor from '@/components/AutoModerationMonitor';
import SmoothScrollProvider from '@/components/SmoothScrollProvider';
import OneTimeNewsRedirect from '@/components/OneTimeNewsRedirect';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'mich.io — Play, Create & Share Indie Games',
  description: 'A customizable indie game platform and marketplace built with Next.js and Supabase.',
};

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="de"
      translate="no"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark notranslate`}
    >
      <head>
        <meta name="google" content="notranslate" />
        <link rel="manifest" href={`${BASE_PATH}/manifest.json`} />
        <meta name="theme-color" content="#fa5c5c" />
        <link rel="apple-touch-icon" href={`${BASE_PATH}/icon-192.png`} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bungee&family=Cinzel:wght@700;900&family=Creepster&family=Fredoka:wght@600;700&family=Orbitron:wght@700;900&family=Press+Start+2P&family=VT323&display=swap"
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#090910] text-zinc-100 selection:bg-[#fa5c5c] selection:text-white">
        <OneTimeNewsRedirect />
        <SmoothScrollProvider />
        <ChristmasAtmosphere />
        <MaintenanceGate />
        <AutoModerationMonitor />
        <Navbar />
        <TrophyToast />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
