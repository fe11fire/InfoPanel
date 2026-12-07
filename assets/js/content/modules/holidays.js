class Holidays {
    static name = 'holidays';
    static url = Default.backend_url + 'holidays';
    constructor(data) { this.data = data; }
    static async getData(testData) {
        const response = await Request.getData(this.url, {}, testData);
        const result = [];
        const today = HolidayRules.today();
        for (const item of response.result || []) {
            const report = message => PanelErrors.report('holidays:' + item.folder, 'Праздник «' + item.folder + '»: ' + message);
            try {
                if (item.error) throw new Error(item.error);
                const resolved = HolidayRules.resolve(item.description,
                    config.getByName('content_holidays_before_days'), config.getByName('content_holidays_after_days'), today, report);
                if (!resolved) continue;
                if (!item.images.length) throw new Error('в каталоге нет изображений');
                result.push({ folder: item.folder, images: item.images, ...resolved });
            } catch (error) { report(error.message); }
        }
        return { result };
    }
    static makeJob(data) {
        return { h: JSON.stringify(['holidays', data, config.getByName('path_holidays')]), cl: new Holidays(data) };
    }
    static initContent() {
        $('#div_content_area').append($('<div></div>').attr('id', 'div_holidays')
            .addClass('w-100 h-100 d-none')
            .append($('<div></div>').attr('id', 'div_holidays_image'))
            .append($('<div></div>').attr('id', 'div_holidays_title').addClass('content-title w-100 d-none')
                .append($('<div></div>').attr('id', 'div_holidays_title_text').addClass('content-title-text text-center'))));
        ContentTitle.observe(document.querySelector('#div_holidays'), document.querySelector('#div_holidays_title'));
    }
    static refitVisibleTitle() {
        const caption = document.querySelector('#div_holidays_title:not(.d-none)');
        if (caption) ContentTitle.fit(caption);
    }
    static async loadImage(url) {
        const image = new Image();
        let timer;
        try {
            await new Promise((resolve, reject) => {
                image.onload = resolve;
                image.onerror = () => reject(new Error('не удалось загрузить изображение'));
                timer = setTimeout(() => reject(new Error('тайм-аут загрузки изображения')), config.getByName('request_timeout'));
                image.src = url;
            });
            return image;
        } finally {
            clearTimeout(timer);
            image.onload = image.onerror = null;
        }
    }
    async show() {
        const data = this.data;
        try {
            const images = data.images.slice();
            let image;
            const folder = Library.contentPath(config.getByName('path_holidays')) + Library.encodePath(data.folder) + '/';
            while (images.length) {
                const name = images.splice(Math.floor(Math.random() * images.length), 1)[0];
                try { image = await Holidays.loadImage(folder + Library.encodePath(name)); break; }
                catch (error) { PanelErrors.report('holidays:image:' + data.folder + '/' + name, error.message + ': ' + data.folder + '/' + name); }
            }
            if (!image) throw new Error('Праздник «' + data.folder + '»: ни одно изображение не загрузилось');
            image.alt = '';
            $('#div_holidays_image').empty().append(image);
            if (data.title) {
                Library.setLines('#div_holidays_title_text', data.title.split(/\r?\n/));
                $('#div_holidays_title').removeClass('d-none');
            }
            $('#div_holidays').removeClass('d-none');
            const caption = document.querySelector('#div_holidays_title');
            await Library.waitForSize(document.querySelector('#div_holidays_image'));
            if (data.title) ContentTitle.fit(caption);
            await Library.delay(config.getByName('content_holidays_interval'));
        } finally {
            $('#div_holidays').addClass('d-none');
            $('#div_holidays_title').addClass('d-none');
            $('#div_holidays_title_text, #div_holidays_image').empty();
        }
    }
}
