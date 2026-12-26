// Aides communes aux six interfaces.

// Valeur utilisable dans un attribut onclick="f(…)". Échapper seulement le HTML ne suffit pas :
// le navigateur décode l'attribut avant d'exécuter le JavaScript.
function jsArg(value) {
  return JSON.stringify(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
// Lien venu d'un flux externe : refuse javascript: et data:.
function safeUrl(url) {
  return /^https?:\/\//i.test(url || "") ? String(url).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`) : "#";
}

// Les pages génèrent leur HTML à la volée : l'accessibilité est complétée à chaque changement.
(() => {
  const CLICKABLE = "tr.click, .stat.click, .entrow, .search-results .it, .chip, [onclick]";
  const NATIVE = "a[href], button, input, select, textarea, label";
  let nextId = 0;

  function complete() {
    for (const label of document.querySelectorAll("label:not([for])")) {
      if (label.querySelector("input, select, textarea")) continue;
      const next = label.nextElementSibling;
      const field = next?.matches("input, select, textarea") ? next : null;
      if (field) label.htmlFor = field.id ||= `champ-${++nextId}`;
    }
    for (const field of document.querySelectorAll("input:not([aria-label]), select:not([aria-label]), textarea:not([aria-label])"))
      if (!field.labels?.length && (field.placeholder || field.title)) field.setAttribute("aria-label", field.placeholder || field.title);
    for (const el of document.querySelectorAll(CLICKABLE)) {
      if (el.matches(NATIVE) || el.hasAttribute("tabindex")) continue;
      el.tabIndex = 0;
      if (el.tagName !== "TR") el.setAttribute("role", "button");
    }
    for (const el of document.querySelectorAll(".del:not([aria-label], [title])")) el.setAttribute("aria-label", "Supprimer");
    for (const el of document.querySelectorAll(".msg:not([role])")) el.setAttribute("role", "status");
    for (const el of document.querySelectorAll(".nav [aria-current]:not(.on)")) el.removeAttribute("aria-current");
    for (const el of document.querySelectorAll(".nav .on")) el.setAttribute("aria-current", "page");
    for (const el of document.querySelectorAll(".seg button, .tabs button")) el.setAttribute("aria-pressed", el.classList.contains("on"));
    for (const el of document.querySelectorAll(".modal:not([role]), .drawer:not([role])")) {
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      const title = el.querySelector("h2, h3");
      if (title) el.setAttribute("aria-labelledby", title.id ||= `titre-${++nextId}`);
      if (!el.contains(document.activeElement)) { el.tabIndex = -1; el.focus(); }
    }
  }

  // Tableaux : tri par clic sur l'en-tête, filtre et export CSV à partir de 10 lignes. Les pages redessinent
  // leurs tableaux : l'état est gardé par tableau, puis réappliqué.
  const tables = new Map();
  const cellText = (row, i) => { const c = row.cells[i]; return (c?.querySelector("select")?.selectedOptions[0]?.text ?? c?.innerText ?? "").trim(); };
  function sortValue(text) {
    const d = text.match(/^(\d{2})\/(\d{2})\/(\d{4})(.*)/);
    if (d) return `${d[3]}${d[2]}${d[1]}${d[4]}`;
    const size = text.match(/^(-?[\d\s]+(?:[.,]\d+)?)\s*(o|Ko|Mo|Go|To)$/);
    return size ? String(parseFloat(size[1].replace(/\s/g, "").replace(",", ".")) * 1024 ** ["o", "Ko", "Mo", "Go", "To"].indexOf(size[2])) : text;
  }
  const order = new Intl.Collator("fr", { numeric: true, sensitivity: "base" }).compare;
  // Une valeur qui commence par = + - @ serait exécutée comme une formule par un tableur.
  const csvCell = (text) => `"${text.replace(/^([=+\-@])/, "'$1").replace(/\s*\n\s*/g, " ").replace(/"/g, '""')}"`;
  function saveCsv(rows) {
    const columns = [...rows[0].cells].map((th, i) => th.textContent.trim() && i).filter((i) => i !== "");
    const text = rows.map((row) => columns.map((i) => csvCell(cellText(row, i))).join(";")).join("\r\n");
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv" })), download: `${document.documentElement.dataset.app || "liste"}-${new Date().toISOString().slice(0, 10)}.csv` });
    link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  function enhanceTables() {
    for (const table of document.querySelectorAll("table:not(.matrix)")) {
      const head = table.tHead?.rows[0], body = table.tBodies[0];
      if (!head || !body || head.querySelector("[onclick], input")) continue;
      const rows = [...body.rows];
      if (rows.some((row) => row.cells.length !== head.cells.length || row.querySelector("td[colspan]"))) continue;
      const key = `${table.closest("[id]")?.id}|${head.textContent}`;
      if (!tables.has(key)) tables.set(key, { column: -1, down: false, text: "" });
      const state = tables.get(key);
      const apply = () => {
        for (const row of body.rows) row.hidden = !!state.text && !row.textContent.toLowerCase().includes(state.text);
        for (const [i, th] of [...head.cells].entries()) if (th.querySelector(".sort")) th.setAttribute("aria-sort", i !== state.column ? "none" : state.down ? "descending" : "ascending");
        if (state.column < 0) return;
        const now = [...body.rows], next = now.map((row) => [sortValue(cellText(row, state.column)), row]).sort((a, b) => order(a[0], b[0]) * (state.down ? -1 : 1)).map((x) => x[1]);
        if (next.some((row, i) => row !== now[i])) body.append(...next);
      };
      if (!head.dataset.sortable) {
        head.dataset.sortable = "1";
        [...head.cells].forEach((th, i) => {
          if (!th.textContent.trim()) return;
          const button = document.createElement("button");
          button.type = "button"; button.className = "sort"; button.append(...th.childNodes); th.append(button);
          button.onclick = () => { state.down = state.column === i && !state.down; state.column = i; apply(); };
        });
      }
      const holder = table.closest(".table-wrap, .tablewrap") || table;
      let tools = holder.previousElementSibling?.matches(".table-tools") ? holder.previousElementSibling : null;
      // Une liste qui a déjà sa recherche n'en reçoit pas une deuxième.
      if (!tools && rows.length >= 10 && !table.closest(".card")?.querySelector(".toolbar input")) {
        tools = Object.assign(document.createElement("div"), { className: "table-tools" });
        tools.append(
          Object.assign(document.createElement("input"), { type: "search", placeholder: "Filtrer cette liste", value: state.text }),
          Object.assign(document.createElement("button"), { type: "button", className: "ghost sm2 sm", textContent: "Exporter en CSV" }));
        holder.before(tools);
      }
      if (tools) {
        const [filter, save] = tools.children;
        tools.hidden = rows.length < 10 && !state.text;
        filter.oninput = () => { state.text = filter.value.trim().toLowerCase(); apply(); };
        save.onclick = () => saveCsv([head, ...[...body.rows].filter((row) => !row.hidden)]);
      }
      apply();
    }
  }

  let queued = false;
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; complete(); enhanceTables(); }); } };
  document.addEventListener("DOMContentLoaded", () => {
    complete();
    enhanceTables();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  });
  // Sur mobile le menu défile : l'entrée choisie doit rester visible.
  document.addEventListener("click", (e) => {
    if (!e.target.closest?.(".nav, .tabs")) return;
    // Certaines pages redessinent le menu au clic : on cherche l'entrée active après coup.
    requestAnimationFrame(() => document.querySelectorAll(".nav .on, .tabs .on").forEach((el) => el.scrollIntoView({ inline: "center", block: "nearest" })));
  });
  // Liste à choix multiple : un clic ajoute ou retire, sans la touche Ctrl.
  document.addEventListener("mousedown", (e) => {
    const list = e.target.tagName === "OPTION" && e.target.parentElement;
    if (!list?.multiple || list.disabled || e.target.disabled || e.button) return;
    e.preventDefault();
    const top = list.scrollTop;
    e.target.selected = !e.target.selected;
    list.focus(); list.scrollTop = top;
    list.dispatchEvent(new Event("change", { bubbles: true }));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.querySelector(".modal, .drawer")) window.closeModal?.();
    if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(CLICKABLE) && !e.target.matches(NATIVE)) { e.preventDefault(); e.target.click(); }
  });
})();
