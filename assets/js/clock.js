const deg = 6; //360deg / 60(min||sec) => 6
const hr = document.querySelector("#hr");
const mn = document.querySelector("#mn");
const sc = document.querySelector("#sc");
const calendarHolidayList = document.querySelector('#calendar_holidays');
let calendarHolidayCatalog = [];
let calendarHolidayDay;
let calendarHolidayRequest;
moment.locale('ru');

function renderCalendarHolidays(today) {
    const names = HolidayRules.calendarNames(calendarHolidayCatalog, today);
    calendarHolidayList.replaceChildren(...names.map(name => {
        const item = document.createElement('li');
        item.textContent = name;
        return item;
    }));
    calendarHolidayList.hidden = names.length === 0;
    calendarHolidayDay = today;
}

async function updateCalendarHolidays() {
    if (calendarHolidayRequest) return;
    calendarHolidayRequest = Request.getData(Holidays.url);
    try {
        const response = await calendarHolidayRequest;
        if (response.failed) return;
        calendarHolidayCatalog = response.result;
        renderCalendarHolidays(HolidayRules.today());
    } finally {
        calendarHolidayRequest = undefined;
    }
}

function updateClock() {
    let day = new Date();
    let hh = day.getHours() * 30; //360deg / 12 hour => 30
    let mm = day.getMinutes() * deg;
    let ss = day.getSeconds() * deg;

    hr.style.transform = `rotateZ(${hh + mm / 12}deg)`;
    mn.style.transform = `rotateZ(${mm}deg)`;
    sc.style.transform = `rotateZ(${ss}deg)`;

    const today = HolidayRules.today(day);
    if (today !== calendarHolidayDay) renderCalendarHolidays(today);

    let d = moment().format('d');
    $('.p_calendar_day').html(moment().format('D'));
    $('.p_calendar_month').html(moment().format('D MMMM').split(' ')[1]);
    $('.p_calendar_weekday').html(moment().format('dddd'));
    if ((d == 0) || (d == 6)) {
        $('.div_calendar_day').addClass('text-danger');
    } else {
        $('.div_calendar_day').removeClass('text-danger');
    }

    if (day.getSeconds() % 2 == 0) {
        $('.digitclock p').html(moment().format('kk') + '<span class="digitclock_colon text-center">:</span>' + moment().format('mm'));
    } else {
        $('.digitclock p').html(moment().format('kk') + '<span class="digitclock_colon"></span>' + moment().format('mm'));
    }


    // $('#dayDate').html('<b>' + moment().format('D  YYYY г.') + '<br>' + moment().format('HH:mm:ss') + '</b>');
}

updateClock();
setInterval(updateClock, 1000);
