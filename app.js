(() => {
  "use strict";
  const storageKey = "preax.training.application.v1";
  const form = document.querySelector("#lead-form");
  const details = document.querySelector("#task-details");
  const trackSelect = form.elements.track;
  const levelSelect = form.elements.level;
  const confirmation = document.querySelector("#confirmation");
  const title = document.querySelector("#confirmation-title");
  const error = document.querySelector("#form-error");
  const detailsLabel = details.querySelector("summary span");
  let started = false;
  let submitted = false;

  const hasOption = (select, value) => Boolean(value) && [...select.options].some(option => option.value === value);
  const optionText = (select, value) => [...select.options].find(option => option.value === value)?.textContent;
  const track = event => window.preaxAnalytics?.track(event);

  function showSuccess(application, focus) {
    submitted = true;
    form.hidden = true;
    confirmation.hidden = false;
    document.querySelector("#confirmation-text").textContent =
      "Направление: " + optionText(trackSelect, application.track) +
      ". Уровень: " + optionText(levelSelect, application.level) + ".";
    if (focus) title.focus();
  }

  details.addEventListener("toggle", () => {
    detailsLabel.textContent = details.open ? "Свернуть условия задачи" : "Открыть условия задачи";
    if (details.open) track("example_task_view");
  });

  form.addEventListener("change", event => {
    if (submitted || !(event.target === trackSelect || event.target === levelSelect)) return;
    error.hidden = true;
    if (!started && event.target.value) {
      started = true;
      track("form_start");
    }
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (submitted || !form.reportValidity()) return;
    const application = { track: trackSelect.value, level: levelSelect.value };
    if (!hasOption(trackSelect, application.track) || !hasOption(levelSelect, application.level)) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(application));
    } catch {
      error.textContent = "Браузер не разрешил сохранить заявку. Проверь настройки хранилища и попробуй снова.";
      error.hidden = false;
      return;
    }
    showSuccess(application, true);
    track("generate_lead");
  });

  document.querySelector("#restart").addEventListener("click", () => {
    try { localStorage.removeItem(storageKey); }
    catch {
      document.querySelector("#confirmation-text").textContent = "Не удалось очистить заявку: браузер ограничивает доступ к хранилищу.";
      return;
    }
    form.reset();
    error.hidden = true;
    started = false;
    submitted = false;
    details.open = false;
    confirmation.hidden = true;
    form.hidden = false;
    trackSelect.focus();
  });

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && hasOption(trackSelect, saved.track) && hasOption(levelSelect, saved.level)) {
      showSuccess(saved, false);
    }
  } catch {
    // The form remains available; failures on save are shown explicitly.
  }
})();
