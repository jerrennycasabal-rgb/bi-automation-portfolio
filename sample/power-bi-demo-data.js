/* Fictional totals created for the public portfolio. */
const demoPeriods = {
  2022: {
    Clothing: { revenue: 184400, cost: 103800, units: 4610, sales: 244 },
    Electronics: { revenue: 357500, cost: 220000, units: 2860, sales: 208 },
    "Home Goods": { revenue: 249600, cost: 128700, units: 4160, sales: 265 },
  },
  2023: {
    Clothing: { revenue: 205800, cost: 115150, units: 4900, sales: 260 },
    Electronics: { revenue: 388480, cost: 241120, units: 3040, sales: 229 },
    "Home Goods": { revenue: 288960, cost: 147200, units: 4480, sales: 297 },
  },
  2024: {
    Clothing: { revenue: 223740, cost: 120945, units: 5140, sales: 274 },
    Electronics: { revenue: 417450, cost: 248400, units: 3220, sales: 254 },
    "Home Goods": { revenue: 331100, cost: 165550, units: 4730, sales: 318 },
  },
};

const cumulative = {};
for (const groups of Object.values(demoPeriods)) {
  for (const [category, values] of Object.entries(groups)) {
    const total = cumulative[category] ??= { revenue: 0, cost: 0, units: 0, sales: 0 };
    for (const key of Object.keys(total)) total[key] += values[key];
  }
}
const powerBiSample = { ...demoPeriods, all: cumulative };
