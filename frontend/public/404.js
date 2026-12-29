(function () {
  var KEY = "arthic.theme.v1";
  var root = document.documentElement;
  var theme = "light";
  try {
    theme = localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch (error) {
    theme = "light";
  }
  root.dataset.theme = theme;
  var themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute("content", theme === "dark" ? "#0a0a0c" : "#fbfaf8");
})();
