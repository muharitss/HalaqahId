export const PROFILE_QUERY_KEYS = {
  all: ["user-profile"] as const,
  current: (userId?: number | null) =>
    ["user-profile", "current", userId ?? null] as const,
};
