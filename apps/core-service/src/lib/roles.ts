const ROLE_RANK: Record<string, number> = {
  VIEWER: 0,
  MEMBER: 1,
  ADMIN: 2,
  OWNER: 3,
};

export function hasMinRole(actual: string, minimum: string): boolean {
  return (ROLE_RANK[actual] ?? -1) >= (ROLE_RANK[minimum] ?? 99);
}
