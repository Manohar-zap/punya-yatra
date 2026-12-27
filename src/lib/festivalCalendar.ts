import type {
  FestivalCalendarSystem,
  FestivalEvent,
} from "@/data/festivals";
import type { DeityCategory } from "@/types/pilgrimage";

export const MONTH_LABELS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export interface FestivalFilterParams {
  query?: string;
  deityCategory?: "all" | DeityCategory;
  groupId?: "all" | string;
  location?: "all" | string;
  month?: 0 | number; // 0 = all months, 1..12 = Jan..Dec
  calendarSystem?: "all" | FestivalCalendarSystem;
  tentativeOnly?: boolean;
}

export function getFestivalLocations(events: FestivalEvent[]): string[] {
  const set = new Set<string>();
  for (const e of events) {
    set.add(e.stateOrRegion);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

export function getCalendarSystemLabel(system: FestivalCalendarSystem): string {
  switch (system) {
    case "solar":
      return "Solar / Fixed Window";
    case "lunar_panchanga":
      return "Lunar Panchanga";
    case "multi_day_season":
      return "Seasonal Window";
    case "cyclical":
      return "Cyclical (12-yr)";
  }
}

export function filterFestivals(
  events: FestivalEvent[],
  params: FestivalFilterParams
): FestivalEvent[] {
  const q = (params.query ?? "").trim().toLowerCase();

  return events
    .filter((ev) => {
      if (
        params.deityCategory &&
        params.deityCategory !== "all" &&
        ev.deityCategory !== params.deityCategory
      ) {
        return false;
      }
      if (
        params.groupId &&
        params.groupId !== "all" &&
        !ev.groupIds.includes(params.groupId)
      ) {
        return false;
      }
      if (
        params.location &&
        params.location !== "all" &&
        ev.stateOrRegion !== params.location
      ) {
        return false;
      }
      if (
        params.month &&
        params.month >= 1 &&
        params.month <= 12 &&
        !ev.monthIndices.includes(params.month)
      ) {
        return false;
      }
      if (
        params.calendarSystem &&
        params.calendarSystem !== "all" &&
        ev.calendarSystem !== params.calendarSystem
      ) {
        return false;
      }
      if (params.tentativeOnly && !ev.isTentative) {
        return false;
      }
      if (!q) return true;
      return (
        ev.name.toLowerCase().includes(q) ||
        ev.sanskritName.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        ev.stateOrRegion.toLowerCase().includes(q) ||
        ev.typicalWindow.toLowerCase().includes(q) ||
        ev.siteNames.some((s) => s.toLowerCase().includes(q)) ||
        ev.groupIds.some((g) => g.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      const aFirst = a.monthIndices[0] ?? 13;
      const bFirst = b.monthIndices[0] ?? 13;
      if (aFirst !== bFirst) return aFirst - bFirst;
      return a.name.localeCompare(b.name);
    });
}
