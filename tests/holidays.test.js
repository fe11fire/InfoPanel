const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function setup(extra = {}) {
    const reports = [];
    const context = vm.createContext({ Date, setTimeout, clearTimeout, Math,
        Default: { backend_url: '/' }, PanelErrors: { report: (...args) => reports.push(args) },
        config: { getByName: name => ({ content_holidays_before_days: 0, content_holidays_after_days: 0, path_holidays: '../content/holidays' })[name] },
        Request: { getData: async (_url, _params, result) => ({ result }) }, ...extra });
    vm.runInContext(['assets/js/content/holidayRules.js', 'assets/js/content/modules/holidays.js']
        .map(f => fs.readFileSync(f, 'utf8')).join('\n') + '\nglobalThis.api = { HolidayRules, Holidays };', context);
    const R = context.api.HolidayRules;
    const resolve = (date, rule, options = {}, before = 0, after = 0) => R.resolve(JSON.stringify({ date: rule, ...options }), before, after, R.parse(date), m => reports.push(m));
    return { ...context.api, resolve, reports };
}
test('ordinal day tracks leap years, validates range and preserves windows', () => {
    const x = setup(), rule = { type: 'day_of_year', day: 256 };
    assert.ok(x.resolve('2027-09-13', rule));
    assert.equal(x.resolve('2027-09-12', rule), null);
    assert.ok(x.resolve('2028-09-12', rule));
    assert.equal(x.resolve('2028-09-13', rule), null);
    assert.equal(x.resolve('2028-09-10', rule, {}, 2, 0).occurrence, '2028-09-12');
    assert.equal(x.resolve('2027-12-31', { ...rule, day: 366 }), null);
    assert.ok(x.resolve('2028-12-31', { ...rule, day: 366 }));
    for (const day of [0, 367, 1.5, '256']) assert.throws(() => x.resolve('2027-09-13', { ...rule, day }));
});

test('annual windows include boundaries across year; per-file zero overrides defaults', () => {
    const x = setup(), rule = { type: 'annual', month: 1, day: 1 };
    assert.equal(x.resolve('2026-12-29', rule, {}, 3, 2).occurrence, '2027-01-01');
    assert.equal(x.resolve('2027-01-03', rule, {}, 3, 2).occurrence, '2027-01-01');
    assert.equal(x.resolve('2026-12-28', rule, {}, 3, 2), null);
    assert.equal(x.resolve('2027-01-04', rule, {}, 3, 2), null);
    assert.equal(x.resolve('2026-12-31', rule, { before_days: 0 }, 3, 2), null);
    assert.equal(x.resolve('2027-01-02', rule, { after_days: 0 }, 3, 2), null);
});
test('calendar lists exact-day names independently of card titles, images and display windows', () => {
    const { HolidayRules: rules } = setup();
    const entry = (folder, data) => ({ folder, description: JSON.stringify(data), images: [] });
    const catalog = [
        entry('Heroes', { name: 'День Героев Отечества', title: 'Праздничная подпись', date: { type: 'annual', month: 12, day: 9 } }),
        { folder: 'Broken', description: '{', images: [] },
        entry('День основания', { date: { type: 'anniversary' }, founded: '2019-12-09' }),
        entry('Завтра', { date: { type: 'annual', month: 12, day: 10 }, before_days: 1 }),
        entry('Вчера', { date: { type: 'annual', month: 12, day: 8 }, after_days: 1 }),
    ];
    const namesOn = date => Array.from(rules.calendarNames(catalog, rules.parse(date)));
    assert.deepEqual(namesOn('2026-12-09'), ['День Героев Отечества', 'День основания']);
    assert.deepEqual(namesOn('2026-12-10'), ['Завтра']);
    assert.deepEqual(namesOn('2026-12-11'), []);
});
test('last and nth weekdays, monthly and weekly rules; missing fifth weekday skips', () => {
    const x = setup();
    assert.ok(x.resolve('2026-11-29', { type: 'weekday', month: 11, weekday: 7, occurrence: -1 }));
    assert.equal(x.resolve('2026-11-22', { type: 'weekday', month: 11, weekday: 7, occurrence: -1 }), null);
    assert.ok(x.resolve('2026-09-13', { type: 'weekday', month: 9, weekday: 7, occurrence: 2 }));
    assert.equal(x.resolve('2026-02-22', { type: 'weekday', weekday: 7, occurrence: 5 }), null);
    assert.ok(x.resolve('2026-12-31', { type: 'monthly', day: 31 }));
    assert.ok(x.resolve('2026-12-04', { type: 'weekly', weekdays: [5] }));
});
test('interval is anchored, one-off includes year, closest overlapping occurrence wins', () => {
    const x = setup(), rule = { type: 'interval', start: '2026-03-01', days: 14 };
    assert.ok(x.resolve('2026-03-15', rule));
    assert.equal(x.resolve('2026-02-15', rule), null);
    assert.equal(x.resolve('2027-12-07', { type: 'once', date: '2026-12-07' }), null);
    assert.equal(x.resolve('2026-12-07', { type: 'weekly', weekdays: [2, 7] }, {}, 3, 3).occurrence, '2026-12-08');
});
test('leap policies, invalid dates and validation failures', () => {
    const x = setup(), rule = { type: 'annual', month: 2, day: 29 };
    assert.equal(x.resolve('2026-02-28', rule), null);
    assert.ok(x.resolve('2028-02-29', rule));
    assert.ok(x.resolve('2026-02-28', { ...rule, leap_day: 'feb28' }));
    assert.ok(x.resolve('2026-03-01', { ...rule, leap_day: 'mar1' }));
    assert.throws(() => x.HolidayRules.parse('2026-02-30'));
    assert.throws(() => x.resolve('2026-01-01', { type: 'annual', month: 2, day: 30 }));
    assert.throws(() => x.resolve('2026-01-01', rule, { before_days: -1 }));
    assert.throws(() => x.resolve('2026-01-01', { type: 'interval', start: '2026-01-01', days: 0 }));
});
test('anniversary age is for occurrence before and after the date, with Russian plurals', () => {
    const x = setup(), rule = { type: 'anniversary' };
    const options = { founded: '2019-06-15', title: '<years> отделу маркетинга; <years>' };
    for (const date of ['2026-06-13', '2026-06-17']) assert.equal(x.resolve(date, rule, options, 2, 2).title, '7 лет отделу маркетинга; 7 лет');
    for (const [year, text] of [[2020, '1 год'], [2021, '2 года'], [2030, '11 лет'], [2040, '21 год'], [2041, '22 года']]) {
        assert.equal(x.resolve(year + '-06-15', rule, { ...options, title: '<years>' }).title, text);
    }
    assert.equal(x.resolve('2018-06-15', rule, options), null);
    assert.equal(x.resolve('2026-02-28', rule, { founded: '2020-02-29', title: '<years>', date: { ...rule, leap_day: 'feb28' } }).title, '6 лет');
});
test('missing foundation reports and removes marker; invalid anniversary skips via module', async () => {
    const x = setup();
    assert.equal(x.resolve('2026-01-01', { type: 'annual', month: 1, day: 1 }, { title: '<years> отделу' }).title, 'отделу');
    assert.ok(x.reports.length);
    assert.throws(() => x.resolve('2026-01-01', { type: 'anniversary' }));
    const day = new Date(), date = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
    const rows = [ { folder: 'broken', description: '{', images: ['a.jpg'] },
        { folder: 'good', description: JSON.stringify({ date: { type: 'once', date }, name: 'unused' }), images: ['a.jpg','b.png'] } ];
    const data = await x.Holidays.getData(rows);
    assert.equal(data.result.length, 1);
    const job = x.Holidays.makeJob(data.result[0]);
    assert.equal(job.h, x.Holidays.makeJob(data.result[0]).h);
    assert.notEqual(job.h, x.Holidays.makeJob({ ...data.result[0], title: 'edited' }).h);
});
test('show displays only one random image, retries failure, then cleans up after duration', async () => {
    const nodes = {}, calls = [], loaded = [];
    let release;
    const $ = selector => nodes[selector] ||= { empty() { calls.push(['empty', selector]); return this; },
        append(image) { loaded.push(image); return this; }, addClass() { calls.push(['hide', selector]); return this; }, removeClass() { return this; } };
    const x = setup({ $, document: { querySelector: () => ({}) }, ContentTitle: { fit() {} },
        Library: { contentPath: () => 'content/holidays/', encodePath: encodeURIComponent, waitForSize: async () => {},
            setLines: (...args) => calls.push(args), delay: () => new Promise(r => release = r) } });
    let attempts = 0;
    x.Holidays.loadImage = async url => { attempts++; if (attempts === 1) throw Error('bad image'); return { url }; };
    let finished = false;
    const show = new x.Holidays({ folder: 'Any name', images: ['a.jpg','b.jpg','c.jpg'], title: 'Title' }).show().then(() => finished = true);
    await new Promise(setImmediate);
    assert.equal(loaded.length, 1); assert.equal(attempts, 2); assert.equal(finished, false);
    release(); await show;
    assert.equal(finished, true);
    assert.ok(calls.some(c => c[0] === 'empty' && c[1] === '#div_holidays_title_text, #div_holidays_image'));
    x.Holidays.loadImage = async () => { throw Error('bad'); };
    await assert.rejects(new x.Holidays({ folder: 'bad', images: ['a'], title: '' }).show());
});
