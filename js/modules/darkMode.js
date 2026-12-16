// Dark mode module
const DarkMode = {
    dark: 1,

    init() {
        const $dark = $("#dark");
        this.updateLabel();
        $dark.click((event) => {
            if (event.detail > 0) $dark.attr("data-hover-locked", "true");
            this.toggle();
        });
        $dark.on("mouseleave", () => {
            $dark.removeAttr("data-hover-locked");
        });
    },

    updateLabel() {
        const isDark = this.dark === -1;
        const label = isDark ? "Switch to light mode" : "Switch to dark mode";
        $("#dark").attr({
            "title": label,
            "aria-pressed": String(isDark)
        });
    },

    toggle() {
        this.dark = -this.dark;
        $("html").toggleClass("invert");
        $("img").toggleClass("invert");
        $(".img").toggleClass("invert");
        $("iframe").toggleClass("invert");
        $(".image-hover").toggleClass("invert");
        $(".f-item").toggleClass("invert");
        $("#dark").toggleClass("darkicon");
        $(".inter-d").toggleClass("invert");
        this.updateLabel();
        $(".follower").css({
            "width": "100px",
            "height": "100px",
        });
    }
};
