const year = document.querySelector("#bi-year");
const salesStatus = document.querySelector("#bi-status");
const bars = document.querySelector("#bi-bars");
const metrics = {
  revenue: document.querySelector("#bi-revenue"),
  profit: document.querySelector("#bi-profit"),
  margin: document.querySelector("#bi-margin"),
  units: document.querySelector("#bi-units"),
};
const amountFormat = new Intl.NumberFormat("en-PH", { maximumFractionDigits: 0 });
const marginFormat = new Intl.NumberFormat("en-PH", { style: "percent", maximumFractionDigits: 1 });

function categoryBar(category, revenue, maximum) {
  const item = document.createElement("li");
  const name = document.createElement("span");
  name.textContent = category;
  const amount = document.createElement("span");
  amount.className = "bi-bar-value";
  amount.textContent = amountFormat.format(revenue);
  const track = document.createElement("span");
  track.className = "bi-bar-track";
  track.setAttribute("aria-hidden", "true");
  const fill = document.createElement("span");
  fill.style.width = `${maximum ? revenue / maximum * 100 : 0}%`;
  track.append(fill);
  item.append(name, amount, track);
  return item;
}

function renderSalesOverview() {
  const groups = Object.entries(powerBiSample[year.value]).sort((a, b) => b[1].revenue - a[1].revenue);
  const totals = { revenue: 0, cost: 0, units: 0, sales: 0 };
  for (const [, values] of groups) {
    for (const measure of Object.keys(totals)) totals[measure] += values[measure];
  }
  const profit = totals.revenue - totals.cost;
  metrics.revenue.textContent = amountFormat.format(totals.revenue);
  metrics.profit.textContent = amountFormat.format(profit);
  metrics.margin.textContent = totals.revenue ? marginFormat.format(profit / totals.revenue) : "—";
  metrics.units.textContent = amountFormat.format(totals.units);
  bars.replaceChildren(...groups.map(([category, values]) => categoryBar(category, values.revenue, groups[0][1].revenue)));
  salesStatus.textContent = `${year.selectedOptions[0].textContent} · ${amountFormat.format(totals.sales)} sales records`;
}

year.disabled = false;
year.addEventListener("change", renderSalesOverview);
renderSalesOverview();
