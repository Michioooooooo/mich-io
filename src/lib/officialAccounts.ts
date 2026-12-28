export const OFFICIAL_TEAM_USERNAMES = ['michiooffizial'];

export function isOfficialMichTeam(username?: string | null): boolean {
  if (!username) return false;
  return OFFICIAL_TEAM_USERNAMES.includes(username.trim().toLowerCase());
}
