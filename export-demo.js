(() => {
  const tabs = [...document.querySelectorAll(".demo-tabs [role=tab]")];
  function selectTab(active, focus = false) {
    for (const tab of tabs) {
      const selected = tab === active;
      tab.setAttribute("aria-selected", selected);
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
    }
    if (focus) active.focus();
  }
  function activate(tab, focus) {
    selectTab(tab, focus);
    history.replaceState(null, "", tab === tabs[1] ? "#export-demo" : "#demo");
  }
  for (const tab of tabs) {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", event => {
      const index = { ArrowLeft: tabs.indexOf(tab) - 1, ArrowRight: tabs.indexOf(tab) + 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (index === undefined) return;
      event.preventDefault();
      activate(tabs[(index + tabs.length) % tabs.length], true);
    });
  }
  function selectFromHash() {
    if (location.hash === "#export-demo") {
      selectTab(tabs[1]);
      document.querySelector("#demo").scrollIntoView();
    } else if (location.hash === "#demo") {
      selectTab(tabs[0]);
    }
  }
  window.addEventListener("hashchange", selectFromHash);
  tabs[0].parentElement.hidden = false;
  selectFromHash();
  document.querySelector('.project-copy a[href="#export-demo"]').addEventListener("click", () => {
    selectTab(tabs[1]);
    document.querySelector("#demo").scrollIntoView();
  });

  const form = document.querySelector("#export-form");
  const source = document.querySelector("#export-source");
  const filename = document.querySelector("#export-filename");
  const sheetPicker = document.querySelector("#export-sheet");
  const sourceColumns = document.querySelector("#export-columns");
  const order = document.querySelector("#export-order");
  const filterColumn = document.querySelector("#export-filter-column");
  const filterValue = document.querySelector("#export-filter-value");
  const previewButton = document.querySelector("#preview-export-run");
  const reset = document.querySelector("#reset-export");
  const status = document.querySelector("#export-status");
  const output = document.querySelector("#export-output");
  const previewSummary = document.querySelector("#export-summary");
  const previewTable = output.querySelector("table");
  const sampleSheets = new Map([["Regional Sales", [
    ["Store ID", "Region", "Channel", "Product", "Units", "Net Sales", "Currency", "Report Month"],
    ["00107", "North", "Retail", "Desk Lamp", 32, 960, "USD", "2026-10"],
    ["00213", "West", "Online", "Monitor Stand", 19, 665, "USD", "2026-10"],
    ["00144", "South", "Retail", "Task Chair", 12, 1680, "USD", "2026-10"],
    ["00258", "North", "Online", "Desk Lamp", 11, 330, "USD", "2026-10"],
  ]]]);
  let sheets;
  let data;
  let selected = [];
  let matchedValues = [];
  let exportRows = [];
  let loadVersion = 0;

  function invalidate(message = "Configuration updated. Preview to review the output.") {
    output.hidden = true;
    exportRows = [];
    status.textContent = message;
  }

  function showOrder() {
    order.replaceChildren(...selected.map((column, index) => {
      const item = document.createElement("li");
      const label = document.createElement("label");
      label.textContent = data.headers[column.index];
      const name = document.createElement("input");
      name.type = "text";
      name.value = column.name;
      name.setAttribute("aria-label", `Output name for ${data.headers[column.index]}`);
      name.addEventListener("input", () => {
        column.name = name.value;
        invalidate();
      });
      label.append(name);
      item.append(label);
      for (const [text, offset] of [["Up", -1], ["Down", 1]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "quiet-button";
        button.textContent = text;
        button.dataset.direction = offset;
        button.setAttribute("aria-label", `Move ${data.headers[column.index]} ${text.toLowerCase()}`);
        const target = index + offset;
        button.disabled = target < 0 || target >= selected.length;
        button.addEventListener("click", () => {
          [selected[index], selected[target]] = [selected[target], selected[index]];
          showOrder();
          const row = order.children[target];
          const sameDirection = row.querySelector(`[data-direction="${offset}"]`);
          (sameDirection.disabled ? row.querySelector("input") : sameDirection).focus();
          invalidate();
        });
        item.append(button);
      }
      return item;
    }));
    if (!selected.length) order.textContent = "Choose source columns to add them here.";
  }

  function updateFilter() {
    const index = filterColumn.value;
    matchedValues = index === "" ? [] : [...new Set(data.rows.map(row => String(row[index] ?? "")))].sort();
    filterValue.replaceChildren(...matchedValues.map((value, i) => new Option(value || "(Blank)", i)));
    filterValue.disabled = !matchedValues.length;
  }

  function configureSheet(sample = false) {
    const [headerRow, ...rows] = sheets.get(sheetPicker.value);
    const headers = Array.from({ length: headerRow.length }, (_, index) => String(headerRow[index] ?? "").trim() || `Column ${index + 1}`);
    data = { headers, rows };
    const defaults = sample ? [0, 1, 4, 5] : headers.map((_, index) => index);
    selected = defaults.map(index => ({ index, name: headers[index] }));
    sourceColumns.replaceChildren(...headers.map((name, index) => {
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = defaults.includes(index);
      box.addEventListener("change", () => {
        if (box.checked) selected.push({ index, name });
        else selected = selected.filter(column => column.index !== index);
        showOrder();
        invalidate();
      });
      label.append(box, name);
      return label;
    }));
    filterColumn.replaceChildren(new Option("All rows", ""), ...headers.map((name, index) => new Option(name, index)));
    filterColumn.disabled = false;
    updateFilter();
    showOrder();
    previewButton.disabled = false;
    invalidate("Source ready. Preview the export when your columns are in order.");
  }

  function useSheets(next, name, sample = false) {
    sheets = next;
    filename.textContent = name;
    sheetPicker.replaceChildren(...[...sheets.keys()].map(sheet => new Option(sheet, sheet)));
    sheetPicker.disabled = sheets.size < 2;
    configureSheet(sample);
  }

  function useSample() {
    ++loadVersion;
    source.value = "";
    useSheets(sampleSheets, "Regional Sales.csv · sample", true);
  }

  async function loadFile() {
    const version = ++loadVersion;
    const file = source.files[0];
    if (!file) return useSample();
    filename.textContent = file.name;
    sheetPicker.replaceChildren();
    sheetPicker.disabled = filterColumn.disabled = filterValue.disabled = previewButton.disabled = true;
    sourceColumns.replaceChildren();
    order.replaceChildren();
    invalidate("Reading the source file…");
    try {
      if (!/\.(xlsx|csv)$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
        throw new Error("Choose an XLSX or CSV file no larger than 5 MB.");
      }
      if (typeof XLSX === "undefined") throw new Error("The spreadsheet reader did not load. Reload the page to try again.");
      const bytes = await file.arrayBuffer();
      if (version !== loadVersion) return;
      const book = XLSX.read(bytes, { raw: true, cellText: true });
      const next = new Map();
      for (const name of book.SheetNames) {
        const sheet = book.Sheets[name];
        if (!sheet["!ref"]) continue;
        const range = XLSX.utils.decode_range(sheet["!ref"]);
        if (range.e.r - range.s.r >= 5000 || range.e.c - range.s.c >= 80) {
          throw new Error("The browser demo supports up to 5,000 rows and 80 columns per worksheet.");
        }
        const options = { header: 1, defval: "", blankrows: false };
        const raw = XLSX.utils.sheet_to_json(sheet, { ...options, raw: true });
        const display = XLSX.utils.sheet_to_json(sheet, { ...options, raw: false });
        const rows = raw.map((row, r) => row.map((value, c) =>
          typeof value === "number" && /^0\d/.test(display[r]?.[c]) ? display[r][c] : value
        ));
        const start = rows.findIndex(row => row.some(value => String(value ?? "").trim()));
        if (start >= 0) next.set(name, rows.slice(start));
      }
      if (!next.size) throw new Error("Choose a file with at least one populated sheet.");
      useSheets(next, file.name);
    } catch (error) {
      if (version === loadVersion) status.textContent = error.message || "Could not open this spreadsheet.";
    }
  }

  function preview(event) {
    event.preventDefault();
    const names = selected.map(column => column.name.trim());
    if (!names.length || names.some(name => !name) || new Set(names.map(name => name.toLowerCase())).size !== names.length) {
      invalidate("Select at least one column and give each output column a unique name.");
      return;
    }
    const match = matchedValues[filterValue.value];
    const rows = data.rows.filter(row => filterColumn.value === "" || String(row[filterColumn.value] ?? "") === match);
    exportRows = [names, ...rows.map(row => selected.map(column => row[column.index] ?? ""))];
    const headings = document.createElement("tr");
    for (const title of names) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = title;
      headings.append(cell);
    }
    previewTable.tHead.replaceChildren(headings);
    previewTable.tBodies[0].replaceChildren(...exportRows.slice(1, 21).map(values => {
      const row = document.createElement("tr");
      for (const value of values) row.insertCell().textContent = value;
      return row;
    }));
    previewSummary.textContent = rows.length
      ? `Showing ${Math.min(20, rows.length)} of ${rows.length} matching rows · ${names.length} output columns`
      : "No rows match the filter. The export contains column headers.";
    status.textContent = "Preview ready. Download creates a new file with this layout.";
    output.hidden = false;
  }

  function downloadXlsx() {
    if (typeof XLSX === "undefined") {
      status.textContent = "The Excel writer did not load. Try CSV or reload the page.";
      return;
    }
    const book = XLSX.utils.book_new();
    const sheet = XLSX.utils.aoa_to_sheet(exportRows);
    sheet["!autofilter"] = { ref: sheet["!ref"] };
    XLSX.utils.book_append_sheet(book, sheet, "Export");
    XLSX.writeFile(book, "Selected-Columns.xlsx", { compression: true });
  }

  function escapeCsv(value) {
    let text = String(value);
    if (typeof value === "string" && /^(?:\s*[=+@-]|[\r\n\t])/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }

  function downloadCsv() {
    const contents = exportRows.map(row => row.map(escapeCsv).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", contents], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "Selected-Columns.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  source.addEventListener("change", loadFile);
  sheetPicker.addEventListener("change", () => configureSheet());
  reset.addEventListener("click", useSample);
  filterColumn.addEventListener("change", () => { updateFilter(); invalidate(); });
  filterValue.addEventListener("change", () => invalidate());
  form.addEventListener("submit", preview);
  document.querySelector("#export-xlsx").addEventListener("click", downloadXlsx);
  document.querySelector("#export-csv").addEventListener("click", downloadCsv);
  source.disabled = reset.disabled = false;
  useSample();
})();
