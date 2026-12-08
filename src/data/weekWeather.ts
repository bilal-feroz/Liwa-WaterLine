import type { DailyWeather } from '../model/weeklyPlan';

/**
 * Seven days of reference evapotranspiration for the trial week in the brief
 * (14 to 20 December 2026). Synthetic values averaging 4 mm/day.
 *
 * For the pilot, replace these with dated ET0 for the farm's coordinates and
 * check them against a nearby station for the same dates.
 */
export const TRIAL_WEEK_WEATHER: readonly DailyWeather[] = [
  { date: '2026-12-14', et0Mm: 3.8 },
  { date: '2026-12-15', et0Mm: 4.1 },
  { date: '2026-12-16', et0Mm: 4.0 },
  { date: '2026-12-17', et0Mm: 3.9 },
  { date: '2026-12-18', et0Mm: 4.2 },
  { date: '2026-12-19', et0Mm: 4.0 },
  { date: '2026-12-20', et0Mm: 4.0 },
];

export const WEATHER_IS_SYNTHETIC = true;
