import { getCompetitionById } from '@/lib/competitions';

const ROUND_TRANSLATIONS: Record<string, string> = {
  'Quarter-finals': 'רבע גמר',
  'Semi-finals': 'חצי גמר',
  Final: 'גמר',
  'Round of 16': 'שמינית גמר',
  'Round of 32': 'סיבוב 32 האחרונות',
  'Round of 64': 'סיבוב 64 האחרונות',
  'Round of 128': 'סיבוב 128 האחרונות',
  '5th Place Final': 'משחק על מקום 5',
  '7th Place Final': 'משחק על מקום 7',
  '9th Place Final': 'משחק על מקום 9',
  '11th Place Final': 'משחק על מקום 11',
  '13th Place Final': 'משחק על מקום 13',
  'Regular Season': 'מחזור',
};

const COMPETITION_TRANSLATIONS: Record<string, string> = {
  "Ligat Ha'al": 'ליגת העל',
  "Lןigat Ha'al": 'ליגת העל',
  'State Cup': 'גביע המדינה',
  'Super Cup': 'אלוף האלופים',
  'Toto Cup Ligat Al': 'גביע הטוטו',
};

export function getCompetitionDisplayName(competition?: {
  apiFootballId?: number | null;
  nameHe?: string | null;
  nameEn?: string | null;
}) {
  if (!competition) return 'ללא מסגרת';

  const mapped = competition.apiFootballId ? getCompetitionById(String(competition.apiFootballId)) : null;
  if (mapped) return mapped.nameHe;

  if (competition.nameHe && !competition.nameHe.includes('?')) {
    return competition.nameHe;
  }

  const fallbackName = competition.nameEn || competition.nameHe || '';
  return COMPETITION_TRANSLATIONS[fallbackName] || fallbackName || 'ללא מסגרת';
}

export function getGameScoreDisplay(game: {
  homeScore: number | null;
  awayScore: number | null;
  homeScoreRegular?: number | null;
  awayScoreRegular?: number | null;
  homePenalty?: number | null;
  awayPenalty?: number | null;
  statusShort?: string | null;
  status: 'SCHEDULED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
}) {
  if (game.status === 'COMPLETED' || game.status === 'ONGOING') {
    const score = `${game.homeScore ?? 0} - ${game.awayScore ?? 0}`;
    // Extra time only when 90-min score differs from final score, OR explicit AET status.
    const regularDiffers =
      game.homeScoreRegular != null && game.awayScoreRegular != null &&
      (game.homeScoreRegular !== game.homeScore || game.awayScoreRegular !== game.awayScore);
    const hasExtraTime = game.statusShort === 'AET' || regularDiffers;
    const hasPenalties = game.homePenalty != null && game.awayPenalty != null;
    const regularScore = hasExtraTime ? `${game.homeScoreRegular ?? 0} - ${game.awayScoreRegular ?? 0}` : null;

    if (hasPenalties) {
      return `${score} (פנ׳ ${game.homePenalty}-${game.awayPenalty})${regularScore ? ` | ${regularScore} בתום 90׳` : ''}`;
    }
    if (hasExtraTime) {
      return `${score} הארכה${regularScore ? ` (${regularScore} בתום 90׳)` : ''}`;
    }
    return score;
  }

  if (game.status === 'CANCELLED') {
    return 'בוטל';
  }

  return 'טרם שוחק';
}

export function getRoundDisplayName(roundHe?: string | null, roundEn?: string | null) {
  const rawRound = (roundHe || roundEn || '').trim();
  if (!rawRound) return 'ללא מחזור';

  const regularSeasonMatch = rawRound.match(/^Regular Season\s*-\s*(\d+)$/i);
  if (regularSeasonMatch) {
    return `מחזור ${regularSeasonMatch[1]}`;
  }

  // RSSSF history rows: "Round 12"
  const plainRoundMatch = rawRound.match(/^Round\s+(\d+)$/i);
  if (plainRoundMatch) {
    return `מחזור ${plainRoundMatch[1]}`;
  }

  const championshipRoundMatch = rawRound.match(/^Championship (?:Round|Group)\s*-\s*(\d+)$/i);
  if (championshipRoundMatch) {
    return `פליאוף עליון - מחזור ${championshipRoundMatch[1]}`;
  }

  const relegationRoundMatch = rawRound.match(/^Relegation (?:Round|Group)\s*-\s*(\d+)$/i);
  if (relegationRoundMatch) {
    return `פליאוף תחתון - מחזור ${relegationRoundMatch[1]}`;
  }

  return ROUND_TRANSLATIONS[rawRound] || rawRound;
}
