const previous = new Map([
  ["00412", "Planned"], ["00438", "In review"], ["00519", "Approved"], ["00587", "Planned"],
]);
const current = new Map([
  ["00412", "In review"], ["00438", "In review"], ["00519", "Approved"], ["00603", "Planned"],
]);
const labels = { changed: "Changed", added: "Added", removed: "Removed", unchanged: "Unchanged" };
const comparison = Array.from(new Set([...previous.keys(), ...current.keys()]), id => {
  const before = previous.get(id);
  const after = current.get(id);
  let status = "unchanged";
  if (!previous.has(id)) status = "added";
  else if (!current.has(id)) status = "removed";
  else if (before !== after) status = "changed";
  return { id, before, after, status };
});

const results = document.querySelector("#results");
const summary = document.querySelector("#summary");

function render(filter) {
  const visible = comparison.filter(row => filter === "all" || row.status === filter);
  const rows = visible.map(({ id, before, after, status }) => {
    const row = document.createElement("tr");
    for (const value of [id, before ?? "—", after ?? "—", labels[status]]) {
      row.insertCell().textContent = value;
    }
    return row;
  });
  results.replaceChildren(...rows);
  summary.textContent = `Showing ${visible.length} of ${comparison.length} records`;
}

document.querySelectorAll('input[name="filter"]').forEach(input => {
  input.addEventListener("change", () => render(input.value));
});
render(document.querySelector('input[name="filter"]:checked').value);
