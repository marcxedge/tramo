// Client-side helpers for the Shiny app (see app.R).
(function () {
  function markMode() {
    var mode = document.documentElement.getAttribute("data-bs-theme") === "light" ? "light" : "dark";
    ["dark", "light"].forEach(function (m) {
      var btn = document.getElementById("mode_" + m);
      if (!btn) return;
      btn.classList.toggle("active", m === mode);
      btn.setAttribute("aria-checked", String(m === mode));
    });
  }

  // Keep the Oscuro | Claro switch in step with the page theme.
  new MutationObserver(markMode).observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-bs-theme"]
  });
  document.addEventListener("DOMContentLoaded", markMode);

  $(document).on("shiny:connected", function () {
    markMode();

    Shiny.addCustomMessageHandler("tramo-reset-enabled", function (enabled) {
      var btn = document.getElementById("reset");
      if (btn) btn.disabled = !enabled;
    });

    // Empty the file inputs so their name, progress bar and value are cleared
    // and choosing the same file again triggers a new upload.
    Shiny.addCustomMessageHandler("tramo-clear-files", function (ids) {
      ids.forEach(function (id) {
        var input = document.getElementById(id);
        if (!input) return;
        input.value = "";
        var group = input.closest(".shiny-input-container");
        if (!group) return;
        var text = group.querySelector("input[type=text]");
        if (text) text.value = "";
        var progress = group.querySelector(".progress");
        if (progress) progress.style.visibility = "hidden";
      });
      window.scrollTo(0, 0);
    });
  });
})();
