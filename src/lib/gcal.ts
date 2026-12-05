// The Google Calendar loader lives inline in src/content.config.ts (the content
// config runs in an isolated Vite context where sibling imports fail to resolve).
// This file keeps the ICS parser for the /events.ics endpoint + tests.
export { parseICS } from '../content-parse';
