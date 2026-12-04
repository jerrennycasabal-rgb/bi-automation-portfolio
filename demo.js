const views = document.querySelector("#views");
const worksheet = document.querySelector("#worksheet");
const changeType = document.querySelector("#change-type");
const typeControl = document.querySelector("#type-control");
const summary = document.querySelector("#summary");
const results = document.querySelector("#results");
const heading = results.parentElement.tHead;
const [detailHeaders, ...details] = workbookSample.details;
const types = [...new Set(details.map(row => row[1]))].sort();

function makeOptions(choices, allLabel) {
  const options = choices.map(choice => new Option(choice, choice));
  return allLabel ? [new Option(allLabel, ""), ...options] : options;
}

function renderTable(headers, rows) {
  const header = document.createElement("tr");
  for (const title of headers) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = title;
    header.append(cell);
  }
  heading.replaceChildren(header);

  const body = rows.map(values => {
    const row = document.createElement("tr");
    for (const value of values) row.insertCell().textContent = value ?? "—";
    return row;
  });
  results.replaceChildren(...body);
}

function render() {
  const view = views.querySelector("input:checked").value;
  const sheet = worksheet.value;
  if (view === "details") {
    const rows = details.filter(row =>
      (!sheet || row[0] === sheet) && (!changeType.value || row[1] === changeType.value)
    );
    renderTable(detailHeaders.slice(0, -1), rows.map(row => row.slice(0, -1)));
    summary.textContent = rows.length
      ? `Showing ${rows.length} of ${details.length} changes`
      : "No changes match these filters.";
    return;
  }

  const [headers, ...rows] = workbookSample[view][sheet];
  renderTable(["Excel row", ...headers], rows.map((row, index) => [index + 2, ...row]));
  const file = view === "original" ? "Week-01.xlsx" : "Week-02.xlsx";
  summary.textContent = `${file} · ${sheet} · ${rows.length} records`;
}

function switchView() {
  const showDetails = views.querySelector("input:checked").value === "details";
  const selectedSheet = worksheet.value;
  worksheet.replaceChildren(...makeOptions(workbookSample.sheets, showDetails ? "All worksheets" : ""));
  if (selectedSheet) worksheet.value = selectedSheet;
  changeType.disabled = !showDetails;
  typeControl.hidden = !showDetails;
  render();
}

changeType.replaceChildren(...makeOptions(types, "All change types"));
views.disabled = false;
worksheet.disabled = false;
views.addEventListener("change", switchView);
worksheet.addEventListener("change", render);
changeType.addEventListener("change", render);
switchView();
