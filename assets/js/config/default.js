class Default {
    static backend = {
        server_ip: globalThis.InfoPanelClient?.server_ip ?? "127.0.0.1",
        server_port: globalThis.InfoPanelClient?.server_port ?? 8084,
    }

    static paths = {
        path_video: "content/video",
        path_present: "content/present",
        path_pdf: "content/pdf",
        path_holidays: "content/holidays",
        path_birthday: "content/birthday",
        file_birthday: "birthday.txt",
        path_holiday: "content/holiday",
        file_holiday: "holiday.txt",
        path_text: "content/text",
        path_images: "content/imgs",
    }

    static backend_url = 'http://' + Default.backend.server_ip + ':' + Default.backend.server_port + '/';

    //Все таймеры в милисекундах 3600000 - час, 72000000 - полдня
    static system = {
        theme: 'classic',
        request_timeout: 5000, // Максимальное ожидание API, мс
        error_ttl: 300000, // Время жизни ошибки после последнего повтора, мс
        show_errors: true, // Иконка ошибок
        matrix_enable: false, // Включение заставки Матрицы при смене экрана
        matrix_duration: 2000, // Длительность заставки Матрицы при переходе
        start_timeOut: 3000, //пауза перед показом контента, лучше чтобы была, так как идет асинхронная подгрузка очереди в процедурном стиле кода
        side_changing: false,
        side_changing_interval: 15000, // интервал смены сторон
        config_update_interval: 20000,
        jobs_restart_timeOut: 10000,
        header_text: '',
        hide_header: false,
        video_stall_timeout: 15000, // Пропуск видео без прогресса, мс
        content_video_volume: 0.5, //content video volume form 0 to 1
        content_present_interval: 10000,
        content_present_title_below: false,
        content_title_max_height_percent: 30,
        content_present_sort: "default",
        content_img_interval: 10000,
        content_pdf_interval: 10000,
        content_holidays_interval: 10000,
        content_holidays_before_days: 0,
        content_holidays_after_days: 0,
        content_text_interval: 10000,
        content_birthdays_interval: 10000,
        birthday_leap_day: "less", // 29 февраля: less — 28 февраля, more — 1 марта
        content_birthdays_next_count: 5,
        content_birthdays_prev_count: 2,
        content_birthdays_max_font_size: 24, // пиксели
        line_next_birthdays_count: 5, // сколько ближайших ДР показывать строкой внизу
        // Включение модулей. Имя настройки - with_ плюс статическое name модуля.
        // Выключенный модуль не опрашивает backend и убирается из очереди.
        with_present: true,
        with_holidays: true,
        with_imgs: true,
        with_pdf: true,
        with_text: true,
        with_birthdays: true,
        with_video: true,
        with_birthday: true, // строка с поздравлением
        with_next_birthdays: true, // строка с ближайшими ДР
        // Ключи, кроме common, должны совпадать со статическим name модуля контента
        content_extensions_ignore: {
            "common": ["db", "ini", "ds_store", "tmp", "temp", "bak", "swp", "lnk", "url", "part", "crdownload"],
            "imgs": ["txt"],
            "present": ["txt"],
            "video": [],
            "text": []
        },
        info_line_changing_interval: 15000,
    };

    static css = {
        cursor: 'default',
        background_color: '#08184f',
        padding_top: '20px',
        padding_bottom: '20px',
        padding_left: '50px',
        padding_right: '50px',
        content_title_padding_inline: '24px',
        content_title_padding_block: '8px',
        header_height: '80px',
        header_font_size: '26px',
        header_color: '#fff',
        info_line_background_color: 'linear-gradient(#08184f, #9198e5)',
        info_line_height: '76px',
        logo_width: '100px',
        calendar_color: '#fff',
        calendar_day_font_size: '75px',
        calendar_text_font_size: '20px',
        clock_color: '#fff',
        clock_size: '50px',
        birthday_name_font_size: "30px",
        birthday_text_font_size: "24px",
        birthday_color: "#fff",
    }
}
