(function () {
  try {
    var s = localStorage.getItem("theme");
    var dark = s === "dark" || (!s && window.matchMedia("(prefers-color-scheme: dark)").matches);
    if (s === "dark" || s === "light") {
      document.documentElement.setAttribute("data-theme", s);
      var mc = document.querySelector('meta[name="color-scheme"]');
      if (mc) mc.content = s;
    }
    var mt = document.querySelector('meta[name="theme-color"]');
    if (mt) mt.content = dark ? "#0b1120" : "#f8fafc";
  } catch (e) {}
})();
