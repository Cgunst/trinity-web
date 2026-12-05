import { describe, expect, it } from 'vitest';
import { resolveEndpoint, FORM_IDS } from '../src/lib/forms';

describe('form endpoint resolution', () => {
  it('is live only with an https endpoint from site.json forms', () => {
    expect(resolveEndpoint('visit-form', { 'visit-form': 'https://formspree.io/f/abc123' })).toBe(
      'https://formspree.io/f/abc123',
    );
  });

  it('stays offline with no configuration', () => {
    expect(resolveEndpoint('visit-form', undefined)).toBeNull();
    expect(resolveEndpoint('visit-form', {})).toBeNull();
    expect(resolveEndpoint('visit-form', { 'visit-form': undefined })).toBeNull();
  });

  it('stays offline for non-https or placeholder endpoints', () => {
    expect(resolveEndpoint('rent-form', { 'rent-form': 'http://insecure.example/f' })).toBeNull();
    expect(resolveEndpoint('prayer-form', { 'prayer-form': '[[TODO: form endpoint]]' })).toBeNull();
    expect(resolveEndpoint('contact-form', { 'contact-form': 'mailto:office@example.com' })).toBeNull();
  });

  it('rejects a [[TODO]] placeholder passed directly as the action', () => {
    expect(resolveEndpoint('contact-form', {}, '[[TODO: form endpoint]]')).toBeNull();
  });

  it('covers every form id used on the site', () => {
    expect(FORM_IDS).toContain('prayer-form');
    expect(FORM_IDS).toContain('newsletter');
    expect(FORM_IDS).toHaveLength(5);
  });
});
