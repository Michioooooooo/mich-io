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
  // Dropbox share links can be turned into direct download links (?dl=1)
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
