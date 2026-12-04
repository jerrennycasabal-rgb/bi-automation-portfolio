/* Serialized from the downloadable XLSX sample and its generated report. */
const workbookSample = {
  "original": {
    "Project Pipeline": [
      [
        "Project ID",
        "Project",
        "Region",
        "Status",
        "Owner"
      ],
      [
        "00412",
        "Acorn Studio",
        "North",
        "Planned",
        "Team A"
      ],
      [
        "00438",
        "Brickline",
        "West",
        "In review",
        "Team B"
      ],
      [
        "00519",
        "Juniper House",
        "North",
        "Approved",
        "Team A"
      ],
      [
        "00587",
        "Maple Court",
        "South",
        "Planned",
        "Team C"
      ]
    ],
    "Regional Targets": [
      [
        "Region",
        "Target",
        "Actual"
      ],
      [
        "North",
        12,
        9
      ],
      [
        "West",
        8,
        7
      ],
      [
        "South",
        10,
        8
      ]
    ]
  },
  "updated": {
    "Project Pipeline": [
      [
        "Project ID",
        "Project",
        "Region",
        "Status",
        "Owner"
      ],
      [
        "00519",
        "Juniper House",
        "North",
        "Approved",
        "Team A"
      ],
      [
        "00412",
        "Acorn Studio",
        "North",
        "In review",
        "Team A"
      ],
      [
        "00438",
        "Brickline",
        "West",
        "In review",
        "Team B"
      ],
      [
        "00603",
        "Willow Arcade",
        "South",
        "Planned",
        "Team C"
      ]
    ],
    "Regional Targets": [
      [
        "Region",
        "Target",
        "Actual"
      ],
      [
        "North",
        12,
        11
      ],
      [
        "West",
        8,
        7
      ],
      [
        "South",
        10,
        8
      ]
    ]
  },
  "details": [
    [
      "Worksheet",
      "Change Type",
      "Record Key",
      "Column Name",
      "Original Value",
      "Updated Value",
      "Original Row",
      "Updated Row",
      "Note"
    ],
    [
      "Project Pipeline",
      "Record Removed",
      "00587",
      null,
      null,
      null,
      5,
      null,
      "Project ID: 00587; Project: Maple Court; Region: South; Status: Planned; Owner: Team C"
    ],
    [
      "Project Pipeline",
      "Record Added",
      "00603",
      null,
      null,
      null,
      null,
      5,
      "Project ID: 00603; Project: Willow Arcade; Region: South; Status: Planned; Owner: Team C"
    ],
    [
      "Project Pipeline",
      "Value Changed",
      "00412",
      "Status",
      "Planned",
      "In review",
      2,
      3,
      "Record moved from row 2 to row 3."
    ],
    [
      "Regional Targets",
      "Value Changed",
      "North",
      "Actual",
      9,
      11,
      2,
      2,
      null
    ]
  ],
  "sheets": [
    "Project Pipeline",
    "Regional Targets"
  ]
};
