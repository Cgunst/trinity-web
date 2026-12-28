import { SITE } from './site';

/** Static prompts only. The caller supplies a public listing name, never query text. */
export function rentalDraft(roomName?: string): string {
  const subject = 'Community Center room rental inquiry';
  const body = [
    'Hello, could you tell me which spaces might work for this event?', '',
    ...(roomName ? [`Room in the preview (please confirm): ${roomName}`, ''] : []),
    'Event type:', 'Preferred date and time:', 'Number of guests:', 'Room or equipment needs:', '',
    'Could you also let me know the cost and the approval process?',
  ].join('\r\n');
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
