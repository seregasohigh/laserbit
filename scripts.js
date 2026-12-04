(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  $$("[data-current-year]").forEach((element) => { element.textContent = String(new Date().getFullYear()); });

  const menu = $("#primary-nav");
  const toggle = $(".menu-toggle");
  if (menu && toggle) {
    toggle.hidden = false;
    const closeMenu = () => {
      menu.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Открыть меню");
    };
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      menu.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    });
    $$("a", menu).forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        closeMenu();
        toggle.focus();
      }
    });
    document.addEventListener("click", (event) => {
      if (!menu.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    });
    window.matchMedia("(min-width: 821px)").addEventListener("change", closeMenu);
  }

  const cards = $$(".work-card");
  const filterGroup = $(".portfolio-filters");
  if (filterGroup && cards.length) {
    const total = filterGroup.querySelector("[data-filter=all] span");
    if (total) total.textContent = String(cards.length).padStart(2, "0");
    filterGroup.hidden = false;
    $$("[data-filter]", filterGroup).forEach((button) => {
      button.addEventListener("click", () => {
        const category = button.dataset.filter;
        $$("[data-filter]", filterGroup).forEach((item) => {
          item.setAttribute("aria-pressed", String(item === button));
        });
        let count = 0;
        cards.forEach((card) => {
          card.hidden = category !== "all" && card.dataset.category !== category;
          if (!card.hidden) count += 1;
        });
        const status = $("#filter-status");
        if (status) status.textContent = "Показано работ: " + count + " из " + cards.length + ".";
      });
    });
  }

  const project = $("#project");
  $$("[data-order]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const order = $("#order");
      if (!order || !project) return;
      event.preventDefault();
      project.value = link.dataset.order || "";
      project.dispatchEvent(new Event("input", { bubbles: true }));
      order.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      project.focus({ preventScroll: true });
    });
  });

  const dialog = $("#galleryDialog");
  const imageLinks = $$("[data-gallery]");
  if (dialog && imageLinks.length && typeof dialog.showModal === "function") {
    const photo = $("#galleryImage", dialog);
    const title = $("#galleryTitle", dialog);
    const counter = $("#galleryCounter", dialog);
    const status = $("#galleryStatus", dialog);
    const original = $("#originalImage", dialog);
    const stage = $("#galleryStage", dialog);
    let visibleLinks = imageLinks.slice();
    let index = 0;
    let opener = null;
    let requestId = 0;

    function displayImage(next) {
      index = (next + visibleLinks.length) % visibleLinks.length;
      const item = visibleLinks[index];
      const thumbnail = $("img", item);
      const token = ++requestId;
      title.textContent = item.dataset.title || "Работа LaserBit";
      counter.textContent = String(index + 1).padStart(2, "0") + " / " + String(visibleLinks.length).padStart(2, "0");
      original.href = item.href;
      stage.setAttribute("aria-busy", "true");
      status.textContent = "Загрузка фотографии…";
      const loader = new Image();
      loader.onload = () => {
        if (token !== requestId || !dialog.open) return;
        photo.src = loader.src;
        photo.alt = thumbnail ? thumbnail.alt : title.textContent;
        stage.setAttribute("aria-busy", "false");
        status.textContent = "Стрелки ← → — листать, Esc — закрыть.";
      };
      loader.onerror = () => {
        if (token !== requestId || !dialog.open) return;
        photo.removeAttribute("src");
        photo.alt = "Не удалось загрузить фотографию";
        stage.setAttribute("aria-busy", "false");
        status.textContent = "Фото не загрузилось. Попробуйте открыть оригинал или выбрать другую работу.";
      };
      loader.src = item.href;
    }
    imageLinks.forEach((link) => {
      link.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        opener = link;
        visibleLinks = imageLinks.filter((item) => !item.closest(".work-card").hidden);
        dialog.showModal();
        document.body.classList.add("modal-open");
        photo.removeAttribute("src");
        displayImage(visibleLinks.indexOf(link));
      });
    });
    $("#closeGallery", dialog).addEventListener("click", () => dialog.close());
    $("#prevImage", dialog).addEventListener("click", () => displayImage(index - 1));
    $("#nextImage", dialog).addEventListener("click", () => displayImage(index + 1));
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        displayImage(index + (event.key === "ArrowLeft" ? -1 : 1));
      }
    });
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
    dialog.addEventListener("close", () => {
      requestId += 1;
      document.body.classList.remove("modal-open");
      photo.removeAttribute("src");
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    });
    let touchStart = null;
    stage.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch" && event.isPrimary) touchStart = { x: event.clientX, y: event.clientY };
    });
    stage.addEventListener("pointerup", (event) => {
      if (!touchStart || event.pointerType !== "touch") return;
      const dx = event.clientX - touchStart.x;
      const dy = event.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) displayImage(index + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener("pointercancel", () => { touchStart = null; });
  }

  const form = $("#orderForm");
  if (!form) return;
  form.addEventListener("invalid", (event) => {
    const details = event.target.closest("details");
    if (details) details.open = true;
  }, true);
  const method = $("#contactMethod", form);
  const contact = $("#contact", form);
  const replyEmail = $("#replyEmail", form);
  const date = $("#desiredDate", form);
  const formStatus = $("#formStatus", form);
  const submit = $("button[type=submit]", form);
  const submitLabel = $("[data-submit-label]", form);
  const contactLabel = $("#contactLabel", form);
  const contactHint = $("#contactHint", form);
  if (date) {
    const today = new Date();
    date.min = String(today.getFullYear()) + "-" + String(today.getMonth() + 1).padStart(2, "0") + "-" + String(today.getDate()).padStart(2, "0");
  }
  function updateContact() {
    const chosen = method.value;
    contact.type = chosen === "Email" ? "email" : (chosen === "Телефон" || chosen === "WhatsApp" || chosen === "MAX") ? "tel" : "text";
    contact.inputMode = contact.type === "tel" ? "tel" : chosen === "Email" ? "email" : "text";
    contact.autocomplete = chosen === "Email" ? "email" : contact.type === "tel" ? "tel" : "off";
    const labels = {
      "Любой": ["Телефон, Telegram или email", "+7…, @username или email", "Укажите контакт, по которому с вами можно связаться."],
      "Telegram": ["Ваш Telegram", "@username или ссылка на профиль", "Убедитесь, что вам можно написать по указанному контакту."],
      "WhatsApp": ["Номер WhatsApp", "+7…", "Укажите номер с кодом страны."],
      "MAX": ["Номер телефона в MAX", "+7…", "Укажите номер, привязанный к MAX."],
      "Телефон": ["Номер телефона", "+7…", "Укажите номер с кодом страны."],
      "Email": ["Ваш email", "name@example.com", "На этот адрес можно ответить по вашему заказу."]
    };
    const config = labels[chosen] || labels["Любой"];
    contactLabel.textContent = config[0] + " *";
    contact.placeholder = config[1];
    contactHint.textContent = config[2];
    syncEmail();
  }
  function syncEmail() {
    const value = contact.value.trim();
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    replyEmail.disabled = !looksLikeEmail;
    replyEmail.value = looksLikeEmail ? value : "";
  }
  method.addEventListener("change", updateContact);
  contact.addEventListener("input", syncEmail);
  updateContact();
  // Standard POST remains available when JavaScript or fetch is unavailable.
  if (!window.fetch || !window.FormData || !window.AbortController) return;
  let pending = false;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (pending || !form.reportValidity()) return;
    syncEmail();
    pending = true;
    submit.disabled = true;
    submitLabel.textContent = "Отправляем…";
    form.setAttribute("aria-busy", "true");
    formStatus.dataset.state = "pending";
    formStatus.textContent = "Отправляем заявку. Пожалуйста, дождитесь подтверждения.";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
        signal: controller.signal
      });
      if (!response.ok) throw new Error("HTTP_" + response.status);
      formStatus.dataset.state = "success";
      formStatus.textContent = "Заявка принята. Открываем страницу подтверждения…";
      window.location.assign(new URL("thank-you.html", window.location.href).href);
    } catch (error) {
      formStatus.dataset.state = "error";
      formStatus.textContent = error.name === "AbortError"
        ? "Не удалось дождаться подтверждения отправки. Перед повторной заявкой можно уточнить её получение в Telegram или WhatsApp."
        : "Отправку не удалось подтвердить. Ваш текст сохранён в форме: попробуйте позже или напишите нам в Telegram / WhatsApp.";
      formStatus.focus({ preventScroll: true });
      submit.disabled = false;
      submitLabel.textContent = "Повторить отправку";
    } finally {
      window.clearTimeout(timeout);
      form.removeAttribute("aria-busy");
      pending = false;
    }
  });
})();
