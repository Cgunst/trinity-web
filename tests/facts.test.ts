import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
let root: string;
const gate = resolve('scripts/check-facts.mjs');
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'trinity-facts-'));
  for (const dir of ['events','rooms']) mkdirSync(join(root, 'src/content', dir), { recursive: true });
  mkdirSync(join(root, 'src/assets'), { recursive: true });
  writeFileSync(join(root, 'src/content/rooms/hall.md'), '---\nname: Hall\nnameConfirmed: true\nmapId: hall\n---\n');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));
const run = () => execFileSync(process.execPath, [gate], { cwd: root, stdio: 'pipe' });
const trace = (body: string) => writeFileSync(join(root, 'src/assets/floorplan.svg'), `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`);
it('accepts a trace with one correctly-namespaced group per mapped room', () => { trace("<g id='room-hall'><path d='M0 1Z'/></g>"); expect(run).not.toThrow(); });
it('rejects duplicate room IDs and lookalike markup outside actual groups', () => {
  trace('<g id="room-hall"/><g id="room-hall"/>'); expect(run).toThrow();
  trace('<!-- <g id="room-hall"/> -->'); expect(run).toThrow();
  trace('<path id="room-hall" d="M0 1Z"/>'); expect(run).toThrow();
});
it('rejects interactive content and unmapped room IDs in a public trace', () => {
  trace('<g id="room-hall"/><g id="room-unlisted"/>'); expect(run).toThrow();
  trace('<g id="room-hall"><image href="external.png" /></g>'); expect(run).toThrow();
});
