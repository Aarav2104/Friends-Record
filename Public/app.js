// Friends Record front end. Plain JavaScript, no build step.
// Record text is always set with textContent, never innerHTML, so a name can't run code on the page.

(function () {
    "use strict";

    const API = "/api/students";
    const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
    const SEMESTERS = ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5", "Sem 6", "Sem 7", "Sem 8"];
    const PAGE_SIZE = 10;
    const UNDO_MS = 6000;

    const state = {
        records: [],
        loading: true,
        loadError: null,
        search: "",
        year: "",
        semester: "",
        sortKey: "name",
        sortDir: "asc",
        page: 1,
        editingId: null,
        pendingDeletes: new Map() // id -> { record, timer }
    };

    const $ = (id) => document.getElementById(id);
    const els = {
        body: $("tableBody"), card: $("tableCard"), stateBox: $("stateBox"),
        countLine: $("countLine"), statTotal: $("statTotal"), statAvg: $("statAvg"),
        yearBar: $("yearBar"), yearLegend: $("yearLegend"),
        search: $("search"), filterYear: $("filterYear"), filterSem: $("filterSem"),
        clearFilters: $("clearFilters"), pager: $("pager"), pagerInfo: $("pagerInfo"),
        prev: $("prevPage"), next: $("nextPage"),
        drawer: $("drawer"), scrim: $("scrim"), form: $("recordForm"),
        drawerTitle: $("drawerTitle"), saveBtn: $("saveBtn"), formError: $("formError"),
        toasts: $("toasts"), themeToggle: $("themeToggle")
    };

    // ---------- small helpers ----------

    function el(tag, props, children) {
        const node = document.createElement(tag);
        if (props) {
            for (const [k, v] of Object.entries(props)) {
                if (v == null || v === false) continue;
                if (k === "text") node.textContent = v;
                else if (k === "class") node.className = v;
                else if (k === "dataset") Object.assign(node.dataset, v);
                else if (k === "style") node.style.cssText = v;
                else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
                else node.setAttribute(k, v === true ? "" : v);
            }
        }
        for (const c of [].concat(children || [])) if (c != null) node.append(c);
        return node;
    }

    function svgIcon(path) {
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("class", "icon");
        svg.setAttribute("aria-hidden", "true");
        const p = document.createElementNS(ns, "path");
        p.setAttribute("d", path);
        svg.append(p);
        return svg;
    }

    function initials(name) {
        const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return "?";
        const first = parts[0][0] || "";
        const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
        return (first + last).toUpperCase();
    }

    function yearIndex(year) {
        const i = YEARS.indexOf(year);
        return i === -1 ? 0 : i + 1;
    }

    function formatDate(iso) {
        if (!iso) return "";
        const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
        if (!y || !m || !d) return "";
        return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
            day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
        });
    }

    function cgpaNumber(v) {
        if (v === null || v === undefined || v === "") return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
    }

    async function api(path, options) {
        let res;
        try {
            res = await fetch(API + path, {
                headers: { "Content-Type": "application/json" },
                ...options
            });
        } catch (e) {
            const err = new Error("Couldn't reach the server. Check that it's running and try again.");
            err.network = true;
            throw err;
        }
        if (res.status === 204) return null;
        let body = null;
        try { body = await res.json(); } catch (e) { /* not JSON */ }
        if (!res.ok) {
            const err = new Error((body && body.message) || `The server answered with an error (${res.status}).`);
            err.status = res.status;
            err.fields = body && body.errors;
            throw err;
        }
        return body;
    }

    // ---------- data ----------

    async function load() {
        state.loading = true;
        state.loadError = null;
        render();
        try {
            state.records = await api("");
        } catch (e) {
            state.loadError = e.message;
        }
        state.loading = false;
        render();
    }

    function visibleRecords() {
        return state.records.filter((r) => !state.pendingDeletes.has(r.id));
    }

    function filteredRecords() {
        const q = state.search.trim().toLowerCase();
        const list = visibleRecords().filter((r) => {
            if (state.year && r.year !== state.year) return false;
            if (state.semester && r.semester !== state.semester) return false;
            if (!q) return true;
            return [r.name, r.regNo, r.email, r.phone].some((v) => String(v || "").toLowerCase().includes(q));
        });

        const dir = state.sortDir === "asc" ? 1 : -1;
        const key = state.sortKey;
        list.sort((a, b) => {
            let av, bv;
            if (key === "cgpa") { av = cgpaNumber(a.cgpa); bv = cgpaNumber(b.cgpa); }
            else if (key === "year") {
                av = a.year ? yearIndex(a.year) * 10 + (SEMESTERS.indexOf(a.semester) + 1) : null;
                bv = b.year ? yearIndex(b.year) * 10 + (SEMESTERS.indexOf(b.semester) + 1) : null;
            } else { av = a[key] || null; bv = b[key] || null; }
            // Empty values always sit at the bottom.
            if (av === null && bv === null) return 0;
            if (av === null) return 1;
            if (bv === null) return -1;
            if (typeof av === "number") return (av - bv) * dir;
            return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: "base" }) * dir;
        });
        return list;
    }

    // ---------- rendering ----------

    function render() {
        renderStats();
        renderTable();
        els.clearFilters.hidden = !(state.search || state.year || state.semester);
        els.card.setAttribute("aria-busy", String(state.loading));
    }

    function renderStats() {
        const list = visibleRecords();
        els.statTotal.textContent = String(list.length);

        const scores = list.map((r) => cgpaNumber(r.cgpa)).filter((n) => n !== null);
        els.statAvg.textContent = scores.length
            ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(2)
            : "–";

        const counts = [0, 0, 0, 0, 0]; // index 0 = year not set
        list.forEach((r) => { counts[yearIndex(r.year)] += 1; });
        const labels = ["Not set", ...YEARS];
        els.yearBar.replaceChildren();
        els.yearLegend.replaceChildren();
        const described = [];
        [1, 2, 3, 4, 0].forEach((i) => {
            if (!counts[i]) return;
            const color = `var(--y${i}-ink)`;
            els.yearBar.append(el("span", { style: `width:${(counts[i] / list.length) * 100}%;background:${color}` }));
            els.yearLegend.append(el("li", null, [
                el("span", { class: "swatch", style: `background:${color}` }),
                `${labels[i]}: ${counts[i]}`
            ]));
            described.push(`${labels[i]} ${counts[i]}`);
        });
        els.yearBar.setAttribute("aria-label", described.length ? described.join(", ") : "No records yet");

        const n = list.length;
        els.countLine.textContent = state.loading ? "Loading records"
            : state.loadError ? "Records couldn't load"
            : n === 0 ? "No records yet"
            : `${n} ${n === 1 ? "person" : "people"} on your list`;
    }

    function renderTable() {
        els.body.replaceChildren();
        els.stateBox.hidden = true;
        els.stateBox.replaceChildren();
        els.pager.hidden = true;

        document.querySelectorAll(".records th[data-sort]").forEach((th) => {
            if (th.dataset.sort === state.sortKey) th.setAttribute("aria-sort", state.sortDir === "asc" ? "ascending" : "descending");
            else th.removeAttribute("aria-sort");
        });

        if (state.loading) {
            for (let i = 0; i < 5; i++) {
                els.body.append(el("tr", { class: "skeleton" },
                    [60, 30, 30, 30, 20, 30, 10].map((w) => el("td", null, el("span", { style: `width:${w + (i % 3) * 8}%` })))));
            }
            return;
        }

        if (state.loadError) {
            showState("Records couldn't load", state.loadError, el("button", { class: "btn", type: "button", text: "Try again", onclick: load }));
            return;
        }

        const all = visibleRecords();
        if (!all.length) {
            showState("No records yet", "Add your first friend to start the list. Only the name, registration number and email are required.",
                el("button", { class: "btn btn-primary", type: "button", text: "Add record", onclick: () => openDrawer(null) }));
            return;
        }

        const list = filteredRecords();
        if (!list.length) {
            showState("No records match", "Try a different search, or clear the filters to see everyone.",
                el("button", { class: "btn", type: "button", text: "Clear filters", onclick: clearFilters }));
            return;
        }

        const pages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
        state.page = Math.min(state.page, pages);
        const start = (state.page - 1) * PAGE_SIZE;
        list.slice(start, start + PAGE_SIZE).forEach((r) => els.body.append(row(r)));

        if (list.length > PAGE_SIZE) {
            els.pager.hidden = false;
            els.pagerInfo.textContent = `Showing ${start + 1} to ${Math.min(start + PAGE_SIZE, list.length)} of ${list.length}`;
            els.prev.disabled = state.page === 1;
            els.next.disabled = state.page === pages;
        }
    }

    function showState(title, text, action) {
        els.stateBox.hidden = false;
        els.stateBox.append(el("h2", { text: title }), el("p", { text }), action);
    }

    function row(r) {
        const score = cgpaNumber(r.cgpa);
        const term = [r.year, r.semester].filter(Boolean).join(", ");

        return el("tr", { dataset: { id: r.id } }, [
            el("td", { class: "cell-person" }, el("div", { class: "person" }, [
                el("span", { class: "avatar", "aria-hidden": "true", dataset: { y: yearIndex(r.year) }, text: initials(r.name) }),
                el("div", null, [
                    el("div", { class: "person-name", text: r.name }),
                    el("div", { class: "person-email", text: r.email })
                ])
            ])),
            el("td", { "data-label": "Reg no" }, el("span", { class: "reg", text: r.regNo })),
            el("td", { "data-label": "Phone" }, r.phone ? r.phone : el("span", { class: "muted", text: "Not added" })),
            el("td", { "data-label": "Date of birth" }, r.dob ? formatDate(r.dob) : el("span", { class: "muted", text: "Not added" })),
            el("td", { "data-label": "CGPA" }, score === null ? el("span", { class: "muted", text: "Not added" })
                : el("span", {
                    class: "cgpa",
                    style: `--fill:${Math.max(8, score * 10)}%`,
                    dataset: { band: score >= 8.5 ? "high" : "normal" },
                    title: `${score.toFixed(2)} out of 10`,
                    text: score.toFixed(2)
                })),
            el("td", { "data-label": "Year and semester", class: "term" }, term || el("span", { class: "muted", text: "Not set" })),
            el("td", { class: "actions" }, [
                el("button", { class: "icon-btn", type: "button", "aria-label": `Edit ${r.name}`, title: "Edit", onclick: () => openDrawer(r) },
                    svgIcon("M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4")),
                el("button", { class: "icon-btn danger", type: "button", "aria-label": `Delete ${r.name}`, title: "Delete", onclick: () => removeRecord(r) },
                    svgIcon("M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"))
            ])
        ]);
    }

    // ---------- toasts ----------

    function toast(message, opts = {}) {
        const node = el("div", { class: "toast" + (opts.error ? " error" : ""), role: opts.error ? "alert" : "status" }, [el("span", { text: message })]);
        let timer;
        const close = () => { clearTimeout(timer); node.remove(); };
        if (opts.action) {
            node.append(el("button", { type: "button", text: opts.action.label, onclick: () => { opts.action.run(); close(); } }));
        }
        els.toasts.append(node);
        timer = setTimeout(close, opts.duration || 3500);
        return close;
    }

    // ---------- delete with undo ----------

    function removeRecord(r) {
        const timer = setTimeout(() => commitDelete(r.id), UNDO_MS);
        state.pendingDeletes.set(r.id, { record: r, timer });
        render();
        toast(`Deleted ${r.name}`, {
            duration: UNDO_MS,
            action: {
                label: "Undo",
                run: () => {
                    const pending = state.pendingDeletes.get(r.id);
                    if (!pending) return;
                    clearTimeout(pending.timer);
                    state.pendingDeletes.delete(r.id);
                    render();
                    toast(`Restored ${r.name}`);
                }
            }
        });
    }

    async function commitDelete(id) {
        const pending = state.pendingDeletes.get(id);
        if (!pending) return;
        try {
            await api("/" + id, { method: "DELETE" });
            state.records = state.records.filter((r) => r.id !== id);
        } catch (e) {
            if (e.status !== 404) toast(`Couldn't delete ${pending.record.name}. ${e.message}`, { error: true, duration: 6000 });
            else state.records = state.records.filter((r) => r.id !== id);
        }
        state.pendingDeletes.delete(id);
        render();
    }

    // If the tab closes during the undo window, finish the deletes anyway.
    window.addEventListener("pagehide", () => {
        for (const id of state.pendingDeletes.keys()) {
            fetch(API + "/" + id, { method: "DELETE", keepalive: true });
        }
    });

    // ---------- drawer form ----------

    let lastFocus = null;

    function fillOptions(select, values) {
        values.forEach((v) => select.append(el("option", { value: v, text: v })));
    }

    function openDrawer(record) {
        lastFocus = document.activeElement;
        state.editingId = record ? record.id : null;
        els.drawerTitle.textContent = record ? `Edit ${record.name}` : "Add record";
        els.saveBtn.textContent = record ? "Save changes" : "Save record";
        clearErrors();
        const f = els.form.elements;
        ["name", "regNo", "email", "phone", "dob", "cgpa", "year", "semester"].forEach((k) => {
            let v = record ? record[k] : "";
            if (k === "dob" && v) v = String(v).slice(0, 10);
            if (k === "cgpa" && v !== null && v !== "" && v !== undefined) v = Number(v).toFixed(2);
            f[k].value = v == null ? "" : v;
        });
        els.scrim.hidden = false;
        els.drawer.hidden = false;
        document.body.style.overflow = "hidden";
        f.name.focus();
    }

    function closeDrawer() {
        els.drawer.hidden = true;
        els.scrim.hidden = true;
        document.body.style.overflow = "";
        state.editingId = null;
        if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    }

    function clearErrors() {
        els.formError.hidden = true;
        els.form.querySelectorAll(".field").forEach((f) => f.classList.remove("invalid"));
        els.form.querySelectorAll(".field-error").forEach((p) => { p.textContent = ""; });
        els.form.querySelectorAll("[aria-invalid]").forEach((i) => i.removeAttribute("aria-invalid"));
    }

    function showFieldErrors(errors) {
        let first = null;
        for (const [name, message] of Object.entries(errors)) {
            const input = els.form.elements[name];
            const msg = $("e-" + name);
            if (!input || !msg) continue;
            msg.textContent = message;
            input.closest(".field").classList.add("invalid");
            input.setAttribute("aria-invalid", "true");
            input.setAttribute("aria-describedby", "e-" + name);
            if (!first) first = input;
        }
        if (first) first.focus();
    }

    // Mirrors the server checks so most mistakes show before saving.
    function checkForm(data) {
        const errors = {};
        if (!data.name.trim()) errors.name = "Enter a name.";
        if (!data.email.trim()) errors.email = "Enter an email address.";
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) errors.email = "Enter an email like name@example.com.";
        if (data.phone && !/^\+?[0-9 ()-]{7,20}$/.test(data.phone.trim())) errors.phone = "Use digits, spaces, +, - or brackets (7 to 20 characters).";
        if (data.dob && new Date(data.dob + "T00:00:00") > new Date()) errors.dob = "Date of birth can't be in the future.";
        if (!data.regNo.trim()) errors.regNo = "Enter a registration number.";
        if (data.cgpa !== "") {
            const n = Number(data.cgpa);
            if (!Number.isFinite(n) || n < 0 || n > 10) errors.cgpa = "CGPA must be between 0 and 10.";
        }
        return errors;
    }

    els.form.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearErrors();
        const data = Object.fromEntries(new FormData(els.form).entries());
        const errors = checkForm(data);
        if (Object.keys(errors).length) { showFieldErrors(errors); return; }

        const editing = state.editingId;
        els.saveBtn.disabled = true;
        try {
            const saved = await api(editing ? "/" + editing : "", {
                method: editing ? "PUT" : "POST",
                body: JSON.stringify(data)
            });
            if (editing) state.records = state.records.map((r) => (r.id === editing ? saved : r));
            else state.records.push(saved);
            closeDrawer();
            render();
            toast(editing ? `Saved changes to ${saved.name}` : `Saved ${saved.name}`);
        } catch (err) {
            if (err.fields) showFieldErrors(err.fields);
            els.formError.textContent = err.message;
            els.formError.hidden = false;
        } finally {
            els.saveBtn.disabled = false;
        }
    });

    els.form.querySelectorAll("[data-close]").forEach((b) => b.addEventListener("click", closeDrawer));
    els.scrim.addEventListener("click", closeDrawer);

    // Keep keyboard focus inside the drawer while it's open.
    els.drawer.addEventListener("keydown", (e) => {
        if (e.key !== "Tab") return;
        const items = [...els.drawer.querySelectorAll("button, input, select")].filter((n) => !n.disabled);
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    // ---------- CSV export ----------

    function csvCell(v) {
        let s = v == null ? "" : String(v);
        // Stop spreadsheet apps from treating a cell as a formula.
        if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
        return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }

    function exportCsv() {
        const list = filteredRecords();
        if (!list.length) { toast("There's nothing to export yet."); return; }
        const head = ["Name", "Registration number", "Email", "Phone", "Date of birth", "CGPA", "Year", "Semester"];
        const lines = [head.join(",")].concat(list.map((r) =>
            [r.name, r.regNo, r.email, r.phone, r.dob ? String(r.dob).slice(0, 10) : "", r.cgpa, r.year, r.semester].map(csvCell).join(",")));
        const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = el("a", { href: url, download: `friends-record-${new Date().toISOString().slice(0, 10)}.csv` });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast(`Exported ${list.length} ${list.length === 1 ? "record" : "records"}`);
    }

    // ---------- filters, sorting, paging ----------

    function clearFilters() {
        state.search = ""; state.year = ""; state.semester = ""; state.page = 1;
        els.search.value = ""; els.filterYear.value = ""; els.filterSem.value = "";
        render();
    }

    let searchTimer;
    els.search.addEventListener("input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => { state.search = els.search.value; state.page = 1; render(); }, 120);
    });
    els.filterYear.addEventListener("change", () => { state.year = els.filterYear.value; state.page = 1; render(); });
    els.filterSem.addEventListener("change", () => { state.semester = els.filterSem.value; state.page = 1; render(); });
    els.clearFilters.addEventListener("click", clearFilters);
    els.prev.addEventListener("click", () => { state.page -= 1; render(); });
    els.next.addEventListener("click", () => { state.page += 1; render(); });

    document.querySelectorAll(".records th[data-sort] button").forEach((btn) => {
        btn.addEventListener("click", () => {
            const key = btn.parentElement.dataset.sort;
            if (state.sortKey === key) state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
            else { state.sortKey = key; state.sortDir = key === "cgpa" ? "desc" : "asc"; }
            state.page = 1;
            render();
        });
    });

    // ---------- theme and shortcuts ----------

    function syncThemeLabel() {
        const dark = document.documentElement.dataset.theme === "dark";
        els.themeToggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    }
    els.themeToggle.addEventListener("click", () => {
        const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        localStorage.setItem("fr-theme", next);
        syncThemeLabel();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !els.drawer.hidden) { closeDrawer(); return; }
        const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName);
        if (e.key === "/" && !typing && els.drawer.hidden) { e.preventDefault(); els.search.focus(); }
    });

    $("addBtn").addEventListener("click", () => openDrawer(null));
    $("exportBtn").addEventListener("click", exportCsv);

    // ---------- start ----------

    fillOptions(els.filterYear, YEARS);
    fillOptions(els.filterSem, SEMESTERS);
    fillOptions(els.form.elements.year, YEARS);
    fillOptions(els.form.elements.semester, SEMESTERS);
    syncThemeLabel();
    load();
})();
