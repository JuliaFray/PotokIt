import slug from 'slug';

export const createSlug = (name: string, objNames: string[]) => {
  const base = slug(name);

  let slugStr = base;
  let suffix = 2;
  while (objNames.some((objName) => objName === slugStr)) {
    slugStr = `${base}-${suffix}`;
    suffix += 1;
  }

  return slugStr;
};
