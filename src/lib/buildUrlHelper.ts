export const SINGLE_UPLOAD_MAX_BYTES = 15 * 1024 * 1024; // 15 MB Direkt-Upload (schont Supabase Free Traffic)
export const CHUNK_SIZE_BYTES = 15 * 1024 * 1024;
export const MAX_BUILD_UPLOAD_BYTES = 15 * 1024 * 1024; // Große Builds (>15 MB) über GitHub Releases / externe URL verlinken

export interface ChunkedBuildManifest {
  type: 'mich_chunked_zip';
  version: 1;
  fileName: string;
  totalSize: number;
  parts: string[];
}

export function sanitizeStorageFileName(fileName: string): string {
  const trimmed = (fileName || 'build.zip').trim();
  const normalized = trimmed
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  return normalized || `build_${Date.now()}.zip`;
}

export function normalizeExternalBuildUrl(rawUrl: string): string {
  let url = (rawUrl || '').trim();
  if (!url) return '';
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('dropbox.com') && parsed.searchParams.get('dl') === '0') {
      parsed.searchParams.set('dl', '1');
      url = parsed.toString();
    }
  } catch {}
  return url;
}

const NON_CORS_HOSTER_PATTERNS = [
  /mediafire\.com/i,
  /drive\.google\.com/i,
  /docs\.google\.com/i,
  /mega\.nz/i,
  /mega\.co\.nz/i,
  /1drv\.ms/i,
  /onedrive\.live\.com/i,
  /dropbox\.com/i,
  /anonfiles\./i,
  /gofile\.io/i,
  /pixeldrain\.com/i,
];

export function detectExternalFileHoster(url: string | null | undefined): string | null {
  if (!url) return null;
  const lower = url.toLowerCase();
  if (/mediafire\.com/i.test(lower)) return 'MediaFire';
  if (/drive\.google\.com|docs\.google\.com/i.test(lower)) return 'Google Drive';
  if (/mega\.nz|mega\.co\.nz/i.test(lower)) return 'MEGA';
  if (/dropbox\.com/i.test(lower)) return 'Dropbox';
  if (/1drv\.ms|onedrive\.live\.com/i.test(lower)) return 'OneDrive';
  if (/gofile\.io/i.test(lower)) return 'Gofile';
  if (/pixeldrain\.com/i.test(lower)) return 'Pixeldrain';
  for (const pat of NON_CORS_HOSTER_PATTERNS) {
    if (pat.test(lower)) return 'Externer File-Hoster';
  }
  return null;
}

export function isChunkedBuildUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.split('?')[0].toLowerCase().endsWith('.mich-chunks.json');
}

export async function uploadBuildFileSmart(
  supabase: any,
  bucket: string,
  pathPrefix: string,
  file: File,
  onProgress?: (message: string) => void
): Promise<string> {
  if (file.size > MAX_BUILD_UPLOAD_BYTES) {
    throw new Error(
      `Die Datei ist mit ${(file.size / (1024 * 1024)).toFixed(1)} MB größer als das Direkt-Upload-Limit von 15 MB (Supabase Traffic-Schutz). Lade große Builds bitte kostenlos auf GitHub Releases hoch und trage hier die Direkt-URL ein.`
    );
  }

  const safeName = sanitizeStorageFileName(file.name);
  const stamp = Date.now();

  if (file.size <= SINGLE_UPLOAD_MAX_BYTES) {
    const singlePath = `${pathPrefix}/${stamp}-${safeName}`;
    onProgress?.(`Lade ${file.name} hoch...`);
    const { error: uploadErr } = await supabase.storage
      .from(bucket)
      .upload(singlePath, file, { upsert: false });
    if (uploadErr) throw uploadErr;
    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(singlePath);
    return urlData.publicUrl;
  }

  // Datei > 45 MB automatisch in 35 MB Teile aufspalten für Supabase Free Storage
  const totalParts = Math.ceil(file.size / CHUNK_SIZE_BYTES);
  const partUrls: string[] = [];

  for (let i = 0; i < totalParts; i++) {
    onProgress?.(`Lade großen Build hoch: Teil ${i + 1} / ${totalParts}...`);
    const start = i * CHUNK_SIZE_BYTES;
    const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
    const sliceBlob = file.slice(start, end, 'application/octet-stream');
    const partPath = `${pathPrefix}/${stamp}-${safeName}.part-${i}.bin`;

    const { error: partErr } = await supabase.storage
      .from(bucket)
      .upload(partPath, sliceBlob, {
        upsert: false,
        contentType: 'application/octet-stream',
      });
    if (partErr) throw partErr;

    const { data: partUrlData } = supabase.storage.from(bucket).getPublicUrl(partPath);
    partUrls.push(partUrlData.publicUrl);
  }

  onProgress?.('Erstelle Build-Manifest...');
  const manifest: ChunkedBuildManifest = {
    type: 'mich_chunked_zip',
    version: 1,
    fileName: file.name,
    totalSize: file.size,
    parts: partUrls,
  };
  const manifestBlob = new Blob([JSON.stringify(manifest)], {
    type: 'application/json; charset=utf-8',
  });
  const manifestPath = `${pathPrefix}/${stamp}-${safeName}.mich-chunks.json`;
  const { error: manifestErr } = await supabase.storage
    .from(bucket)
    .upload(manifestPath, manifestBlob, {
      upsert: false,
      contentType: 'application/json',
    });
  if (manifestErr) throw manifestErr;

  const { data: manifestUrlData } = supabase.storage.from(bucket).getPublicUrl(manifestPath);
  return manifestUrlData.publicUrl;
}

export async function fetchZipBufferSmart(
  fileUrl: string,
  onProgress?: (message: string) => void
): Promise<{ buffer: ArrayBuffer; fileName?: string }> {
  if (!isChunkedBuildUrl(fileUrl)) {
    onProgress?.('Lade Game-Archiv...');
    const res = await fetch(fileUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) {
      throw new Error(
        'Die verlinkte URL liefert eine HTML-Webseite statt einer ZIP-Datei. Bitte direkt eine .zip hochladen oder den Download-Button nutzen.'
      );
    }
    return { buffer: await res.arrayBuffer() };
  }

  onProgress?.('Lade Build-Manifest...');
  const manRes = await fetch(fileUrl);
  if (!manRes.ok) throw new Error(`Manifest HTTP ${manRes.status}`);
  const manifest = (await manRes.json()) as ChunkedBuildManifest;

  if (manifest?.type !== 'mich_chunked_zip' || !Array.isArray(manifest.parts) || manifest.parts.length === 0) {
    throw new Error('Ungültiges Chunked-Build-Manifest.');
  }

  const buffers: Uint8Array[] = [];
  let totalBytes = 0;

  for (let i = 0; i < manifest.parts.length; i++) {
    onProgress?.(`Lade Spiel-Paket (Teil ${i + 1} / ${manifest.parts.length})...`);
    const partRes = await fetch(manifest.parts[i]);
    if (!partRes.ok) throw new Error(`Teil ${i + 1} konnte nicht geladen werden (HTTP ${partRes.status})`);
    const partArr = new Uint8Array(await partRes.arrayBuffer());
    buffers.push(partArr);
    totalBytes += partArr.byteLength;
  }

  onProgress?.('Füge Spiel-Paket zusammen...');
  const merged = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of buffers) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return { buffer: merged.buffer, fileName: manifest.fileName };
}

export async function triggerSmartBuildDownload(
  fileUrl: string,
  fallbackName = 'game.zip',
  onProgress?: (message: string) => void
): Promise<void> {
  if (!isChunkedBuildUrl(fileUrl)) {
    window.open(fileUrl, '_blank', 'noopener,noreferrer');
    return;
  }
  const { buffer, fileName } = await fetchZipBufferSmart(fileUrl, onProgress);
  const blobUrl = URL.createObjectURL(new Blob([buffer], { type: 'application/zip' }));
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = fileName || fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
}
