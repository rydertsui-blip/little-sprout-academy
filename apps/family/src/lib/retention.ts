import type { HouseholdState } from "./types";

/**
 * 历史记录上限：先把每个孩子裁到上限，再按家庭总量兜底。
 * 按 8 题一轮算，9000 条约等于 3 年日常练习；加密后体积约 3MB，
 * 离 localStorage 5MB 配额还有余量。只丢最旧的作答/会话，
 * 掌握度、错因、写字与口说记录都不受影响。
 */
export const MAX_ATTEMPTS_PER_CHILD = 6000;
export const MAX_SESSIONS_PER_CHILD = 2000;
export const MAX_ATTEMPTS_PER_HOUSEHOLD = 9000;
export const MAX_SESSIONS_PER_HOUSEHOLD = 1500;

function keepNewest<T>(items: T[], limit: number, timestamp: (item: T) => string): T[] {
  if (items.length <= limit) return items;
  return [...items]
    .sort((a, b) => timestamp(a).localeCompare(timestamp(b)))
    .slice(items.length - limit);
}

function trimTotal<T>(lists: T[][], limit: number): T[][] {
  const total = lists.reduce((sum, list) => sum + list.length, 0);
  if (total <= limit) return lists;
  const copies = lists.map((list) => [...list]);
  let excess = total - limit;
  while (excess > 0) {
    let largest = 0;
    for (let index = 1; index < copies.length; index += 1) {
      if (copies[index].length > copies[largest].length) largest = index;
    }
    copies[largest].shift();
    excess -= 1;
  }
  return copies;
}

export function pruneHouseholdHistory(household: HouseholdState): HouseholdState {
  const perChild = household.children.map((child) => ({
    ...child,
    attempts: keepNewest(child.attempts, MAX_ATTEMPTS_PER_CHILD, (attempt) => attempt.createdAt),
    sessions: keepNewest(child.sessions, MAX_SESSIONS_PER_CHILD, (session) => session.startedAt)
  }));
  const attempts = trimTotal(perChild.map((child) => child.attempts), MAX_ATTEMPTS_PER_HOUSEHOLD);
  const sessions = trimTotal(perChild.map((child) => child.sessions), MAX_SESSIONS_PER_HOUSEHOLD);
  let changed = false;
  const children = perChild.map((child, index) => {
    if (child.attempts === household.children[index].attempts && child.sessions === household.children[index].sessions && attempts[index] === child.attempts && sessions[index] === child.sessions) {
      return child;
    }
    changed = true;
    return { ...child, attempts: attempts[index], sessions: sessions[index] };
  });
  return changed ? { ...household, children } : household;
}
