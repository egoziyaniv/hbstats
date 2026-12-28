'use strict';

/**
 * Lower-division clubs reach our DB only through the cups, so a season usually has no Team row
 * for them until their first tie. These are the Hebrew names of the ones API-Football lists in
 * English and earlier seasons stored half-transliterated ("הפועל Azor") or not at all.
 * Keyed by API-Football team id.
 */
const CUP_TEAM_NAMES_HE = {
  6134: 'בית"ר נהריה',
  6142: 'דימונה',
  6146: 'הפועל אזור',
  6149: 'הפועל בני מוסמוס',
  6195: 'מכבי קריית מלאכי',
  6196: 'מכבי מעלות תרשיחא',
  7602: 'ערד',
  25320: 'הפועל דלית אל-כרמל',
  26754: 'קריית חיים',
  28431: 'מ.כ. שפרעם',
  28432: 'הפועל טייבה',
  28433: 'הפועל רהט',
  28434: "הפועל בני ג'סר א-זרקא",
  28435: 'מכבי עירוני כפר יונה',
  28436: 'גיסין פתח תקווה',
  28524: 'בית"ר מבשרת ציון',
  28615: 'בני יהוד',
};

/** Team row for a club we hold no row for this season. `previous`: its newest earlier-season row, if any. */
function planCupTeam(apiTeam, previous) {
  return {
    apiFootballId: apiTeam.id,
    nameEn: previous?.nameEn || apiTeam.name,
    nameHe: CUP_TEAM_NAMES_HE[apiTeam.id] || previous?.nameHe || apiTeam.name,
    logoUrl: previous?.logoUrl || apiTeam.logo || null,
    cityEn: previous?.cityEn || null,
    cityHe: previous?.cityHe || null,
    countryEn: previous?.countryEn || 'Israel',
  };
}

module.exports = { CUP_TEAM_NAMES_HE, planCupTeam };
