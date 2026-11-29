/**
 * Tournament deadline and countdown utility.
 * Uses process.env.TOURNAMENT_ENDS_AT (default: '2026-12-05T00:00:00Z').
 */
export interface TournamentInfo {
  date: Date;
  dateStr: string;
  formattedDate: string;
  daysRemaining: number;
  hoursRemaining: number;
  hasEnded: boolean;
  displayText: string;
}

export function getTournamentInfo(
  overrideDateStr?: string
): TournamentInfo {
  const dateStr =
    overrideDateStr ||
    process.env.TOURNAMENT_ENDS_AT ||
    '2026-12-05T00:00:00Z';

  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();

  const formattedDate = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const hasEnded = diffMs <= 0;
  const totalHours = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60)));
  const daysRemaining = Math.floor(totalHours / 24);
  const hoursRemaining = totalHours % 24;

  const countdownText = hasEnded
    ? 'ended'
    : `${daysRemaining}d ${hoursRemaining}h remaining`;

  const displayText = `Collecting data until ${formattedDate} (${countdownText}) or until both arms reach 75 identities`;

  return {
    date,
    dateStr,
    formattedDate,
    daysRemaining,
    hoursRemaining,
    hasEnded,
    displayText,
  };
}
