import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import JSZip from 'jszip';
import fs from 'fs';
import pathModule from 'path';

// Cache loaded zip in memory by fileId
const zipCache = new Map<string, { zip: JSZip; fetchedAt: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

const LOCAL_MINEBLOCK_DIRS = [
  'c:\\Users\\timlu\\Desktop\\game (1)',
  'C:\\Users\\timlu\\Desktop\\game (1)',
  pathModule.resolve(process.cwd(), '../game (1)'),
];

const MIME_TYPES: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  htm: 'text/html; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  webp: 'image/webp',
  wasm: 'application/wasm',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  pck: 'application/octet-stream',
  data: 'application/octet-stream',
  mem: 'application/octet-stream',
  ico: 'image/x-icon',
};

async function resolveDirectDownloadUrl(url: string): Promise<string> {
  // 1. MediaFire landing page resolver
  if (url.includes('mediafire.com/file/') || url.includes('mediafire.com/?')) {
    try {
      const pageRes = await fetch(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });
      const html = await pageRes.text();
      // First try to match the exact direct download CDN URL
      const directCdnMatch = html.match(/https?:\/\/download[0-9]*\.mediafire\.com\/[^\s'"<>]+/i);
      if (directCdnMatch) {
        return directCdnMatch[0];
      }
      const buttonMatch =
        html.match(/id="downloadButton"[^>]*href="([^"]+)"/i) ||
        html.match(/href="([^"]*download[^"]*)"/i);
      if (buttonMatch && buttonMatch[1]) {
        return buttonMatch[1];
      }
    } catch (e) {
      console.warn('Failed to resolve MediaFire link:', e);
    }
  }

  // 2. Google Drive sharing link resolver
  if (url.includes('drive.google.com/file/d/')) {
    const fileId = url.split('/file/d/')[1]?.split('/')[0];
    if (fileId) {
      return `https://drive.usercontent.google.com/download?id=${fileId}&export=download`;
    }
  }

  // 3. Dropbox direct link
  if (url.includes('dropbox.com') && url.includes('dl=0')) {
    return url.replace('dl=0', 'dl=1');
  }

  return url;
}

async function getOrFetchZip(fileId: string, rawFileUrl: string, forceFresh = false): Promise<JSZip> {
  const cached = zipCache.get(fileId);
  const now = Date.now();
  if (!forceFresh && cached && now - cached.fetchedAt < CACHE_TTL) {
    return cached.zip;
  }

  const fileUrl = await resolveDirectDownloadUrl(rawFileUrl);
  const res = await fetch(fileUrl, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    },
  });
  if (!res.ok) {
    throw new Error(`Failed to download build ZIP from storage (${res.status})`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error(
      `Der Download-Link lieferte eine HTML-Webseite statt einer ZIP-Datei. Bitte stelle sicher, dass ein direkter Download-Link hinterlegt ist.`
    );
  }

  const arrayBuffer = await res.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);
  zipCache.set(fileId, { zip, fetchedAt: now });
  return zip;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string; path?: string[] }> }
) {
  const { fileId, path } = await params;

  try {
    const supabase = await createClient();
    const { data: fileRecord, error } = await supabase
      .from('game_files')
      .select('*, games(*)')
      .eq('id', fileId)
      .single();

    if (error || !fileRecord) {
      return new NextResponse('Game file not found', { status: 404 });
    }

    if ((fileRecord.games as any)?.is_banned) {
      return new NextResponse('Dieses Spiel wurde von mich.io gesperrt (Banned).', { status: 403 });
    }

    // Resolve requested subpath within the package
    let subPath = (path && path.length > 0) ? path.join('/') : 'index.html';

    // Strip any search query params attached to subpath
    if (subPath.includes('?')) {
      subPath = subPath.split('?')[0];
    }

    // If root or empty, serve index.html
    if (!subPath || subPath === '/' || subPath === '') {
      subPath = 'index.html';
    }

    const cleanSub = subPath.replace(/^\.\//, '').replace(/\\/g, '/');

    // High performance local fallback for developer environment
    const isMineblock =
      fileId === 'd927f58a-1259-48a4-8170-38b7531dc2d7' ||
      fileRecord.display_name?.toLowerCase().includes('mineblock');

    if (isMineblock) {
      for (const localDir of LOCAL_MINEBLOCK_DIRS) {
        if (fs.existsSync(localDir)) {
          const directFile = pathModule.join(localDir, cleanSub);
          if (fs.existsSync(directFile) && !fs.statSync(directFile).isDirectory()) {
            const ext = cleanSub.split('.').pop()?.toLowerCase() || '';
            const contentType = MIME_TYPES[ext] || 'application/octet-stream';
            const isText =
              ext === 'html' ||
              ext === 'htm' ||
              ext === 'js' ||
              ext === 'mjs' ||
              ext === 'css' ||
              ext === 'json' ||
              ext === 'svg';
            if (isText) {
              const textContent = fs.readFileSync(directFile, 'utf8');
              return new NextResponse(textContent, {
                headers: {
                  'Content-Type': contentType,
                  'Cache-Control': 'no-cache, no-store, must-revalidate',
                },
              });
            } else {
              const buffer = fs.readFileSync(directFile);
              return new Response(buffer, {
                headers: {
                  'Content-Type': contentType,
                  'Cache-Control': 'public, max-age=3600',
                },
              });
            }
          }
        }
      }
    }

    const searchParams = request.nextUrl.searchParams;
    const forceFresh = searchParams.has('bust') || searchParams.has('nocache') || request.headers.get('cache-control')?.includes('no-cache');
    const zip = await getOrFetchZip(fileId, fileRecord.file_url, !!forceFresh);

    // Helper to find file inside a JSZip instance
    const findInZip = (z: JSZip) => {
      let entry = z.file(subPath) || z.file(cleanSub);
      if (!entry) {
        const allFiles = Object.keys(z.files).filter((k) => !z.files[k].dir);
        const matching = allFiles.find((f) => {
          const cleanF = f.replace(/^\.\//, '').replace(/\\/g, '/');
          return cleanF === cleanSub || cleanF.endsWith('/' + cleanSub) || f === subPath;
        });
        if (matching) {
          entry = z.file(matching);
        } else if (cleanSub === 'index.html' || cleanSub.endsWith('/index.html')) {
          const fallbackHtml = allFiles.find((f) => {
            const cleanF = f.replace(/^\.\//, '').replace(/\\/g, '/').toLowerCase();
            return cleanF === 'index.html' || cleanF.endsWith('/index.html') || cleanF.endsWith('.html');
          });
          if (fallbackHtml) {
            entry = z.file(fallbackHtml);
          }
        }
      }
      return entry;
    };

    let zipEntry = findInZip(zip);

    // If not found and not already forced fresh, re-fetch once to bust stale cache
    if (!zipEntry && !forceFresh) {
      zipCache.delete(fileId);
      try {
        const freshZip = await getOrFetchZip(fileId, fileRecord.file_url, true);
        zipEntry = findInZip(freshZip);
      } catch (e) {
        console.warn('Re-fetch on missing file failed:', e);
      }
    }

    if (!zipEntry) {
      zipCache.delete(fileId);
      return new NextResponse(`File "${subPath}" not found inside game package`, { status: 404 });
    }

    const ext = subPath.split('.').pop()?.toLowerCase() || '';
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // Read content: text or binary
    const isText = ext === 'html' || ext === 'htm' || ext === 'js' || ext === 'mjs' || ext === 'css' || ext === 'json' || ext === 'svg';
    
    if (isText) {
      const textContent = await zipEntry.async('string');
      return new NextResponse(textContent, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=3600',
        },
      });
    } else {
      const uint8 = await zipEntry.async('uint8array');
      return new Response(uint8 as unknown as BodyInit, {
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }
  } catch (err: any) {
    console.error('Error serving game file:', err);
    return new NextResponse('Internal server error loading game: ' + err.message, { status: 500 });
  }
}
