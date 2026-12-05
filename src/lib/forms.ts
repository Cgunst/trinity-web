export const FORM_IDS = ['visit-form', 'rental-form', 'prayer-form', 'contact-form', 'mailing-list-form', 'vendor-form'] as const;
export type FormId = (typeof FORM_IDS)[number];
export type FormEndpoints = Partial<Record<FormId, string>>;

/** The general form host is tightly scoped. Prayer routing requires separate approval. */
export function resolveEndpoint(formId: FormId, configured?: FormEndpoints, directAction?: string): string | null {
  if (formId === 'prayer-form') return null;
  const candidate = directAction ?? configured?.[formId];
  if (!candidate) return null;
  try {
    const url = new URL(candidate);
    return url.origin === 'https://formspree.io' && !url.username && !url.password &&
      !url.search && !url.hash && /^\/f\/[a-zA-Z0-9]+$/.test(url.pathname) && candidate === url.href
      ? url.href : null;
  } catch {
    return null;
  }
}
