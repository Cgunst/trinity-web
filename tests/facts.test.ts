import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
let root: string;
const gate = resolve('scripts/check-facts.mjs');
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'trinity-facts-'));
  for (const dir of ['events','rooms']) mkdirSync(join(root, 'src/content', dir), { recursive: true });
  mkdirSync(join(root, 'src/assets'), { recursive: true });
  mkdirSync(join(root, 'src/data'), { recursive: true });
  writeFileSync(join(root, 'src/data/site.json'), JSON.stringify({
    seasonalBanner: { text: 'Community Room Dedication — date to be announced' },
    calendar: { locationAliases: { 'County Rd P': { display: 'Trinity Community Center', confirmed: false } } },
  }));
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

const site = () => JSON.parse(readFileSync(join(root, 'src/data/site.json'), 'utf8'));
const saveSite = (data: unknown) => writeFileSync(join(root, 'src/data/site.json'), JSON.stringify(data));
it('rejects a raw [[TODO marker in the seasonal banner text', () => {
  const data = site();
  data.seasonalBanner.text = 'Dedication — [[TODO: confirm dates]]';
  saveSite(data);
  expect(run).toThrow();
});
it('rejects a raw [[TODO marker in event titles or summaries (titles, meta, ICS)', () => {
  writeFileSync(join(root, 'src/content/events/service.md'), '---\ntitle: "Worship [[TODO: confirm name]]"\npublic: false\ndateConfirmed: false\n---\n');
  expect(run).toThrow();
  writeFileSync(join(root, 'src/content/events/service.md'), '---\ntitle: Worship\nsummary: "See [[TODO: office]]"\npublic: false\ndateConfirmed: false\n---\n');
  expect(run).toThrow();
});
it('requires { display, confirmed } aliases and rejects street detail on unconfirmed venues', () => {
  const data = site();
  data.calendar.locationAliases['County Rd P'] = 'Trinity Community Center, 6409 County Rd P, Mayville';
  saveSite(data);
  expect(run).toThrow();
  data.calendar.locationAliases['County Rd P'] = { display: 'Trinity Community Center, 6409 County Rd P', confirmed: false };
  saveSite(data);
  expect(run).toThrow();
  data.calendar.locationAliases['County Rd P'] = { display: 'Trinity Community Center', confirmed: false };
  saveSite(data);
  expect(run).not.toThrow();
  data.calendar.locationAliases['County Rd P'] = { display: 'Trinity Community Center, 6409 County Rd P, Mayville', confirmed: true };
  saveSite(data);
  expect(run).not.toThrow();
});

it('requires explicit verification for both positive and negative room accessibility claims', () => {
  const setAccess = (fields: string) => writeFileSync(join(root, 'src/content/rooms/hall.md'),
    `---\nname: Hall\nnameConfirmed: true\nmapId: hall\n${fields}\n---\n`);
  for (const value of ['true', 'false']) {
    setAccess(`accessible: ${value}`);
    expect(run).toThrow(/accessibleConfirmed/);
    setAccess(`accessible: ${value}\naccessibleConfirmed: false`);
    expect(run).toThrow(/accessibleConfirmed/);
    setAccess(`accessible: ${value}\naccessibleConfirmed: true`);
    expect(run).not.toThrow();
  }
  setAccess('accessibleConfirmed: true');
  expect(run).toThrow(/accessibleConfirmed/);
  setAccess('accessibleConfirmed: false');
  expect(run).not.toThrow();
});

it('restricts samplePageOnly to an unlinked, undated sample', () => {
  const event = join(root, 'src/content/events/reference.md');
  function check(fields: string) {
    writeFileSync(event, `---\ncategory: groups\ntitle: Example\nsummary: Example\nsamplePageOnly: true\n${fields}\n---\n`);
    return run;
  }
  expect(check('sample: true\ndateConfirmed: false')).not.toThrow();
  expect(check('sample: false\ndateConfirmed: false')).toThrow();
  expect(check('dateConfirmed: true\nallDay: true\nstart: "2090-01-01"')).toThrow();
  expect(check('sample: true\ndateConfirmed: false\ngoogleUid: "sample-link@example.invalid"')).toThrow();
});
