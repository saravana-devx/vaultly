export const site = { context: "site" } as const;

export const safeNext = (p: URLSearchParams) => {
  const n = p.get("next");
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard";
};
