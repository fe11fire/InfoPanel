// Calendar arithmetic uses civil dates encoded as UTC days, independent of DST.
class HolidayRules {
    static day = 86400000;
    static integer(n, min, max) { return Number.isInteger(n) && n >= min && n <= max; }
    static parse(value) {
        if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('ожидалась дата ГГГГ-ММ-ДД');
        const [y, m, d] = value.split('-').map(Number);
        const stamp = Date.UTC(y, m - 1, d);
        const date = new Date(stamp);
        if (y < 100 || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) throw new Error('некорректная дата ' + value);
        return stamp / this.day;
    }
    static today(now = new Date()) { return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / this.day; }
    static window(value) {
        if (!this.integer(value, 0, 366)) throw new Error('before_days и after_days должны быть целыми числами от 0 до 366');
        return value;
    }
    static validate(rule, founded) {
        if (!rule || typeof rule !== 'object' || Array.isArray(rule)) throw new Error('отсутствует правило date');
        const day = () => { if (!this.integer(rule.day, 1, 31)) throw new Error('некорректный day'); };
        switch (rule.type) {
            case 'day_of_year':
                if (!this.integer(rule.day, 1, 366)) throw new Error('номер дня года должен быть от 1 до 366');
                break;
            case 'annual':
                day();
                if (!this.integer(rule.month, 1, 12) || rule.day > new Date(Date.UTC(2000, rule.month, 0)).getUTCDate()) throw new Error('некорректный месяц или день');
                break;
            case 'anniversary':
                if (founded === undefined) throw new Error('для anniversary требуется корректная founded');
                break;
            case 'monthly': day(); break;
            case 'weekday':
                if (!this.integer(rule.weekday, 1, 7) || !(rule.occurrence === -1 || this.integer(rule.occurrence, 1, 5)) ||
                    (rule.month !== undefined && !this.integer(rule.month, 1, 12))) throw new Error('некорректное правило weekday');
                break;
            case 'weekly':
                if (!Array.isArray(rule.weekdays) || !rule.weekdays.length || !rule.weekdays.every(n => this.integer(n, 1, 7))) throw new Error('некорректные weekdays');
                break;
            case 'interval':
                this.parse(rule.start);
                if (!this.integer(rule.days, 1, 1000000)) throw new Error('некорректный интервал days');
                break;
            case 'once': this.parse(rule.date); break;
            default: throw new Error('неизвестный тип date');
        }
        if (rule.leap_day !== undefined && !['skip', 'feb28', 'mar1'].includes(rule.leap_day)) throw new Error('некорректный leap_day');
    }
    static matches(rule, stamp, founded) {
        const date = new Date(stamp * this.day), y = date.getUTCFullYear(), m = date.getUTCMonth() + 1, d = date.getUTCDate();
        const weekday = date.getUTCDay() || 7;
        switch (rule.type) {
            case 'day_of_year': return stamp - Date.UTC(y, 0, 1) / this.day + 1 === rule.day;
            case 'annual':
            case 'anniversary': {
                const origin = new Date(founded * this.day);
                let month = rule.type === 'annual' ? rule.month : origin.getUTCMonth() + 1;
                let day = rule.type === 'annual' ? rule.day : origin.getUTCDate();
                if (rule.type === 'anniversary' && stamp < founded) return false;
                if (month === 2 && day === 29 && new Date(Date.UTC(y, 1, 29)).getUTCMonth() !== 1) {
                    if (rule.leap_day === 'feb28') day = 28;
                    else if (rule.leap_day === 'mar1') { month = 3; day = 1; }
                    else return false;
                }
                return m === month && d === day;
            }
            case 'monthly': return d === rule.day;
            case 'weekly': return rule.weekdays.includes(weekday);
            case 'weekday': return (rule.month === undefined || rule.month === m) && weekday === rule.weekday &&
                (rule.occurrence === -1 ? new Date((stamp + 7) * this.day).getUTCMonth() !== m - 1 : Math.ceil(d / 7) === rule.occurrence);
            case 'interval': { const start = this.parse(rule.start); return stamp >= start && (stamp - start) % rule.days === 0; }
            case 'once': return stamp === this.parse(rule.date);
        }
        return false;
    }
    static readDescription(description, report = () => {}) {
        const data = JSON.parse(description.replace(/^\uFEFF/, ''));
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('опись должна быть объектом');
        let founded;
        if (data.founded !== undefined) {
            try { founded = this.parse(data.founded); } catch (error) { report(error.message); }
        }
        this.validate(data.date, founded);
        return { data, founded };
    }
    static calendarNames(catalog, today = this.today()) {
        const names = [];
        for (const item of catalog) {
            if (item.error) continue;
            try {
                const { data, founded } = this.readDescription(item.description);
                if (!this.matches(data.date, today, founded)) continue;
                names.push((typeof data.name === 'string' && data.name.trim()) || item.folder);
            } catch {
                // A broken description must not hide the rest of the calendar.
            }
        }
        return names;
    }
    static resolve(description, beforeDefault, afterDefault, today = this.today(), report = () => {}) {
        const { data, founded } = this.readDescription(description, report);
        if (data.title !== undefined && typeof data.title !== 'string') throw new Error('title должна быть строкой');
        const before = this.window(data.before_days ?? beforeDefault), after = this.window(data.after_days ?? afterDefault);
        // A single card even when windows of recurring events overlap.
        // Nearest occurrence wins; on a tie prefer the forthcoming one.
        let occurrence;
        for (let distance = 0; distance <= Math.max(before, after); distance++) {
            if (distance <= before && this.matches(data.date, today + distance, founded)) { occurrence = today + distance; break; }
            if (distance <= after && this.matches(data.date, today - distance, founded)) { occurrence = today - distance; break; }
        }
        if (occurrence === undefined) return null;
        let title = data.title ?? '';
        if (title.includes('<years>')) {
            let replacement = '';
            if (founded === undefined || founded > occurrence) report('для <years> требуется дата founded не позже даты события');
            else {
                const event = new Date(occurrence * this.day), start = new Date(founded * this.day);
                const leapAnniversary = data.date.type === 'anniversary';
                const years = event.getUTCFullYear() - start.getUTCFullYear() - (!leapAnniversary &&
                    (event.getUTCMonth() < start.getUTCMonth() || (event.getUTCMonth() === start.getUTCMonth() && event.getUTCDate() < start.getUTCDate())) ? 1 : 0);
                const word = years % 100 >= 11 && years % 100 <= 14 ? 'лет' : years % 10 === 1 ? 'год' : years % 10 >= 2 && years % 10 <= 4 ? 'года' : 'лет';
                replacement = years + ' ' + word;
            }
            title = title.split('<years>').join(replacement).trim();
        }
        return { occurrence: new Date(occurrence * this.day).toISOString().slice(0, 10), title };
    }
}
