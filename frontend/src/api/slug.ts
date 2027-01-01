/**
 * Mirrors `slugify` in backend/app/services/slugs.py.
 *
 * The admin needs it to know an item's media folder before the item has been
 * saved, so photos uploaded while creating a tour already land in that tour's
 * own folder.
 */
export function slugify(value: string, fallback = ''): string {
  const ascii = (value ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
  const cleaned = ascii
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}
