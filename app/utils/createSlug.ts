export const createSlug = (name: string, objNames: string[], prefix: string) => {
  const base =
    name
      .trim()
      .toLocaleLowerCase('en')
      .normalize('NFKC')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-|-$/g, '') || prefix;

  let slug = base;
  let suffix = 2;
  while (objNames.some((objName) => objName === slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }

  return slug;
};
