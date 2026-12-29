// Friendlies sit under two competitions: the archive's and API-Football's pre-season
// "משחקי הכנה". Neither counts as an official game.
export const ARCHIVE_FRIENDLIES_ID = 'comp_friendlies';
export const CLUB_FRIENDLIES_API_ID = 667;

export function isFriendlyCompetition(competition: { id: string; apiFootballId: number | null } | null | undefined) {
  return Boolean(competition) && (competition!.id === ARCHIVE_FRIENDLIES_ID || competition!.apiFootballId === CLUB_FRIENDLIES_API_ID);
}
