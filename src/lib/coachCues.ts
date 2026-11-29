export const slug = (name: string) =>
  name.toLowerCase().replace(/[^a-z]/g, "").replace(/s$/, "");