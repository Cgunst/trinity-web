/**
 * Form endpoint resolution. A form renders "live" (a real POST form) only when
 * an https endpoint is configured — either passed directly or found in
 * site.json `forms: { "<form-id>": "https://formspree.io/f/xxxx" }`.
 * Anything else ([[TODO]] placeholders, missing entries, non-https values)
 * resolves to null and the UI shows the "coming soon" notice instead.
 */

/** The form ids used across the site. */
export const FORM_IDS = ['visit-form', 'rent-form', 'prayer-form', 'contact-form', 'newsletter'] as const;

export interface FormEndpoints {
  [id: string]: string | undefined;
}

export function resolveEndpoint(
  formId: string,
  configured: FormEndpoints | undefined,
  directAction?: string,
): string | null {
  const candidate =
    directAction && !directAction.includes('TODO')
      ? directAction
      : configured?.[formId];
  return typeof candidate === 'string' && candidate.startsWith('https://') ? candidate : null;
}
