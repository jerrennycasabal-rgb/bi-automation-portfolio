(() => {
  const form = document.querySelector("#comparison-form");
  const fileInputs = [document.querySelector("#original-file"), document.querySelector("#updated-file")];
  const fileNames = [document.querySelector("#original-name"), document.querySelector("#updated-name")];
  const keySettings = document.querySelector("#key-settings");
  const run = document.querySelector("#run-comparison");
  const reset = document.querySelector("#load-comparison-sample");
  const featuredSample = document.querySelector("#run-featured-sample");
  const message = document.querySelector("#comparison-status");
  const output = document.querySelector("#comparison-output");
  const counts = document.querySelector("#comparison-counts");
  const views = document.querySelector("#views");
  const worksheet = document.querySelector("#worksheet");
  const changeType = document.querySelector("#change-type");
  const typeControl = document.querySelector("#type-control");
  const summary = document.querySelector("#summary");
  const results = document.querySelector("#results");
  const detailHeaders = [
    "Worksheet", "Change Type", "Record Key", "Column Name", "Original Value",
    "Updated Value", "Original Row", "Updated Row",
  ];
  const normalize = value => String(value ?? "").trim();
  let workbooks;
  let keyChoices = [];
  let details = [];
  let loadId = 0;

  function makeSheet(rows, rowOffset = 0) {
    const headerIndex = rows.findIndex(row => row.some(value => normalize(value)));
    if (headerIndex < 0) return null;
    const columns = rows[headerIndex].map(normalize);
    const headers = columns.filter(Boolean);
    if (headers.length !== new Set(headers).size) {
      throw new Error("Use unique column names in the first populated row of each worksheet.");
    }
    const records = [];
    rows.slice(headerIndex + 1).forEach((row, index) => {
      const values = new Map(headers.map(header => [header, normalize(row[columns.indexOf(header)])]));
      if ([...values.values()].some(Boolean)) {
        records.push({ number: rowOffset + headerIndex + index + 2, values });
      }
    });
    return { headers, records };
  }

  function exampleWorkbook(name, sheets) {
    return { name, sheets: new Map(Object.entries(sheets).map(([sheet, rows]) => [sheet, makeSheet(rows)])) };
  }

  async function readFile(file) {
    if (!/\.xlsx$/i.test(file.name) || file.size > 5 * 1024 * 1024) {
      throw new Error("Choose an .xlsx file no larger than 5 MB.");
    }
    if (typeof XLSX === "undefined") throw new Error("The Excel reader did not load. Try reloading the page.");
    const book = XLSX.read(await file.arrayBuffer(), { cellText: true });
    const sheets = new Map();
    for (const name of book.SheetNames) {
      const sheet = book.Sheets[name];
      if (!sheet["!ref"]) continue;
      const range = XLSX.utils.decode_range(sheet["!ref"]);
      if (range.e.r - range.s.r >= 5000 || range.e.c - range.s.c >= 80) {
        throw new Error("The browser demo supports up to 5,000 rows and 80 columns per worksheet.");
      }
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: "", blankrows: true });
      const data = makeSheet(rows, range.s.r);
      if (data) sheets.set(name, data);
    }
    if (!sheets.size) throw new Error("Choose a workbook with at least one populated worksheet.");
    return { name: file.name, sheets };
  }

  function groupRecords(sheet, keys) {
    const groups = new Map();
    const blanks = [];
    for (const record of sheet.records) {
      const parts = keys.map(key => record.values.get(key));
      if (parts.some(part => !part)) {
        blanks.push(record);
        continue;
      }
      const id = JSON.stringify(parts);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(record);
    }
    return { groups, blanks };
  }

  function keyFieldset(sheetName, keys) {
    const fields = document.createElement("fieldset");
    const legend = document.createElement("legend");
    legend.textContent = sheetName;
    fields.append(legend);
    const suggested = keys.find(key => /(^id$| id$| code$|^region$)/i.test(key)) ?? keys[0];
    const inputs = keys.map(key => {
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.value = key;
      box.checked = key === suggested;
      label.append(box, key);
      fields.append(label);
      return box;
    });
    keySettings.append(fields);
    return { sheetName, inputs };
  }

  function configureKeys() {
    keySettings.replaceChildren();
    const [original, updated] = workbooks;
    keyChoices = [];
    for (const [name, sheet] of original.sheets) {
      const next = updated.sheets.get(name);
      if (!next) continue;
      const shared = sheet.headers.filter(header => next.headers.includes(header));
      if (!shared.length) throw new Error(`${name} has no shared column names to use as a key.`);
      keyChoices.push(keyFieldset(name, shared));
    }
    if (!keyChoices.length) keySettings.textContent = "No matching worksheet names. The report will list added and removed worksheets.";
    run.disabled = false;
    message.textContent = "Workbooks ready. Review the suggested keys, then run the comparison.";
  }

  function loadSample() {
    ++loadId;
    output.hidden = true;
    workbooks = [
      exampleWorkbook("Week-01.xlsx", workbookSample.original),
      exampleWorkbook("Week-02.xlsx", workbookSample.updated),
    ];
    fileInputs.forEach((input, index) => {
      input.value = "";
      fileNames[index].textContent = `${workbooks[index].name} · sample`;
    });
    configureKeys();
  }

  async function loadLocalFiles() {
    const request = ++loadId;
    const selected = fileInputs.map(input => input.files[0]);
    output.hidden = true;
    run.disabled = true;
    keySettings.replaceChildren();
    selected.forEach((file, index) => { fileNames[index].textContent = file?.name ?? "No local file selected"; });
    if (!selected.some(Boolean)) return loadSample();
    if (!selected.every(Boolean)) {
      message.textContent = "Choose both local workbooks or use the sample files.";
      return;
    }
    message.textContent = "Reading workbooks…";
    try {
      const loaded = await Promise.all(selected.map(readFile));
      if (request !== loadId) return;
      workbooks = loaded;
      configureKeys();
    } catch (error) {
      if (request !== loadId) return;
      keySettings.replaceChildren();
      message.textContent = error.message || "Could not open these workbooks.";
    }
  }

  function compareSheet(name, before, after, keys) {
    const changes = [];
    const add = (type, id = "", column = "", old = "", next = "", src = "", dst = "") => {
      changes.push([name, type, id, column, old, next, src, dst]);
    };
    const shared = before.headers.filter(header => after.headers.includes(header));
    before.headers.filter(header => !after.headers.includes(header)).forEach(header => add("Column Removed", "", header));
    after.headers.filter(header => !before.headers.includes(header)).forEach(header => add("Column Added", "", header));
    const left = groupRecords(before, keys);
    const right = groupRecords(after, keys);
    for (const record of left.blanks) add("Blank Key", "", "", "", "", record.number);
    for (const record of right.blanks) add("Blank Key", "", "", "", "", "", record.number);
    for (const encoded of new Set([...left.groups.keys(), ...right.groups.keys()])) {
      const id = JSON.parse(encoded).join(" | ");
      const oldGroup = left.groups.get(encoded) ?? [];
      const newGroup = right.groups.get(encoded) ?? [];
      const [old] = oldGroup;
      const [next] = newGroup;
      if (oldGroup.length > 1 || newGroup.length > 1) {
        for (const record of oldGroup) add("Duplicate Key", id, "", "", "", record.number);
        for (const record of newGroup) add("Duplicate Key", id, "", "", "", "", record.number);
      } else if (!old) {
        add("Record Added", id, "", "", "", "", next.number);
      } else if (!next) {
        add("Record Removed", id, "", "", "", old.number);
      } else {
        for (const header of shared) {
          const from = old.values.get(header);
          const to = next.values.get(header);
          if (from !== to) add("Value Changed", id, header, from, to, old.number, next.number);
        }
      }
    }
    return changes;
  }

  function makeOptions(choices, allLabel) {
    const options = choices.map(choice => new Option(choice, choice));
    return allLabel ? [new Option(allLabel, ""), ...options] : options;
  }

  function renderTable(headers, rows) {
    const head = document.createElement("tr");
    for (const header of headers) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = header;
      head.append(cell);
    }
    results.parentElement.tHead.replaceChildren(head);
    results.replaceChildren(...rows.slice(0, 250).map(values => {
      const row = document.createElement("tr");
      for (const value of values) row.insertCell().textContent = value === "" ? "—" : value;
      return row;
    }));
  }

  function render() {
    const view = views.querySelector("input:checked").value;
    const sheet = worksheet.value;
    if (view === "details") {
      const filtered = details.filter(row => (!sheet || row[0] === sheet) && (!changeType.value || row[1] === changeType.value));
      renderTable(detailHeaders, filtered);
      summary.textContent = filtered.length
        ? `Showing ${Math.min(filtered.length, 250)} of ${filtered.length} matching entries`
        : "No changes match these filters.";
      return;
    }
    const book = workbooks[view === "original" ? 0 : 1];
    const { headers, records } = book.sheets.get(sheet);
    renderTable(["Excel row", ...headers], records.slice(0, 250).map(record => [
      record.number, ...headers.map(header => record.values.get(header)),
    ]));
    summary.textContent = `${book.name} · ${sheet} · Showing ${Math.min(records.length, 250)} of ${records.length} records`;
  }

  function switchView() {
    const view = views.querySelector("input:checked").value;
    const showDetails = view === "details";
    const prior = worksheet.value;
    const names = showDetails
      ? [...new Set(workbooks.flatMap(book => [...book.sheets.keys()]))]
      : [...workbooks[view === "original" ? 0 : 1].sheets.keys()];
    worksheet.replaceChildren(...makeOptions(names, showDetails ? "All worksheets" : ""));
    if (names.includes(prior)) worksheet.value = prior;
    changeType.disabled = !showDetails;
    typeControl.hidden = !showDetails;
    render();
  }

  function totals() {
    const count = type => details.filter(row => row[1] === type).length;
    return [
      ["Records added", count("Record Added")],
      ["Records removed", count("Record Removed")],
      ["Values changed", count("Value Changed")],
      ["Key issues", count("Blank Key") + count("Duplicate Key")],
    ];
  }

  function compare(event) {
    event.preventDefault();
    const keys = keyChoices.map(choice => [choice.sheetName, choice.inputs.filter(input => input.checked).map(input => input.value)]);
    const missing = keys.find(([, fields]) => !fields.length);
    if (missing) {
      message.textContent = `Choose at least one key for ${missing[0]}.`;
      keyChoices.find(choice => choice.sheetName === missing[0]).inputs[0].focus();
      return;
    }
    const [before, after] = workbooks.map(book => book.sheets);
    details = keys.flatMap(([name, fields]) => compareSheet(name, before.get(name), after.get(name), fields));
    for (const name of before.keys()) if (!after.has(name)) details.push([name, "Worksheet Removed", "", "", "", "", "", ""]);
    for (const name of after.keys()) if (!before.has(name)) details.push([name, "Worksheet Added", "", "", "", "", "", ""]);
    counts.replaceChildren(...totals().map(([name, count]) => {
      const item = document.createElement("div");
      const term = document.createElement("dt");
      const value = document.createElement("dd");
      term.textContent = name;
      value.textContent = count;
      item.append(term, value);
      return item;
    }));
    changeType.replaceChildren(...makeOptions([...new Set(details.map(row => row[1]))].sort(), "All change types"));
    views.querySelector("input[value=details]").checked = true;
    views.disabled = false;
    worksheet.disabled = false;
    output.hidden = false;
    worksheet.value = "";
    switchView();
    message.textContent = `Comparison complete · ${details.length} report entries across ${keys.length} matched worksheets.`;
  }

  document.querySelector("#download-comparison").addEventListener("click", () => {
    const book = XLSX.utils.book_new();
    const info = [["Original workbook", workbooks[0].name], ["Updated workbook", workbooks[1].name],
      ["Report entries", details.length], ...totals(), [], ["Worksheet", "Record key"]];
    for (const choice of keyChoices) info.push([choice.sheetName, choice.inputs.filter(input => input.checked).map(input => input.value).join(" + ")]);
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(info), "Summary");
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([detailHeaders, ...details]), "Change Details");
    XLSX.writeFile(book, "Workbook-Reconciliation.xlsx", { compression: true });
  });
  form.addEventListener("submit", compare);
  keySettings.addEventListener("change", () => {
    output.hidden = true;
    message.textContent = "Record keys updated. Run the comparison to see the result.";
  });
  fileInputs.forEach(input => {
    input.disabled = false;
    input.addEventListener("change", loadLocalFiles);
  });
  reset.disabled = false;
  reset.addEventListener("click", loadSample);
  featuredSample.disabled = false;
  featuredSample.addEventListener("click", () => {
    document.querySelector("#comparison-tab").click();
    loadSample();
    form.requestSubmit();
    document.querySelector("#comparison-results-title").focus({ preventScroll: true });
    output.scrollIntoView({ block: "start" });
  });
  views.addEventListener("change", switchView);
  worksheet.addEventListener("change", render);
  changeType.addEventListener("change", render);
  loadSample();
})();
