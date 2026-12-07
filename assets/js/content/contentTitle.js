class ContentTitle {
    static overflows(caption) {
        return caption.scrollHeight > caption.clientHeight || caption.scrollWidth > caption.clientWidth;
    }
    static fit(caption) {
        if (!caption.clientWidth) return;
        for (let size = 48; size >= 12; size--) {
            caption.style.fontSize = size + 'px';
            if (!this.overflows(caption)) break;
        }
    }
    static observe(panel, caption) {
        Library.observeFit(panel, () => this.fit(caption));
        Library.keepFit(caption, () => {
            if (caption.style.fontSize !== '12px' && this.overflows(caption)) this.fit(caption);
        });
    }
}
