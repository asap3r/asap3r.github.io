// Results transcribed from the paper: tables/tab_main_1_ours_cmp_sparse_pose.tex (sparse views),
// tables/tab_main_2_ours_cmp_sparse_pcd.tex (accuracy / completeness) and tables/tab_main_3_ours_cmp_dense.tex (ScanNet-50, 500 views).
// Row kinds: "dense" (full attention, excluded from ranking), "base" (prior sparse method), "ours".
// Each metric: values per column; null = not reported; "OOM" = out of memory.

const POSE_DS = ["Co3D-v2", "7-Scenes", "ETH3D", "ScanNet++", "HiRoom", "DTU"];
// [name, kind, [AUC@30, AUC@3] x 6 datasets]
const pose = {
  DA3: [
    ["DA3", "dense", [90.58,53.28, 86.71,28.59, 91.40,48.37, 98.17,84.85, 95.92,80.20, 99.38,93.99]],
    ["FastDA3", "base", [87.31,43.42, 85.90,28.53, 88.53,37.89, 94.58,76.36, 92.93,63.23, 98.82,88.69]],
    ["ADA3", "base", [84.44,39.72, 85.15,25.05, 64.13,16.60, 71.26,30.84, 85.36,49.32, 97.36,77.91]],
    ["SAF3R-DA3", "base", [89.73,50.42, 86.80,28.84, 87.85,35.39, 92.84,62.79, 94.68,79.15, 98.99,90.39]],
    ["HeSS-DA3", "base", [90.28,47.98, 86.90,28.72, 90.64,44.61, 97.71,81.07, 94.46,68.32, 97.91,80.70]],
    ["ASAP-3R-DA3 (25%)", "ours", [91.20,53.06, 86.81,29.17, 91.32,48.87, 98.14,84.51, 95.79,79.91, 99.39,94.12]],
    ["ASAP-3R-DA3 (10%)", "ours", [91.03,52.67, 86.77,28.96, 90.22,44.11, 98.08,83.97, 95.59,79.56, 99.31,93.23]],
    ["ASAP-3R-DA3 (5%)", "ours", [90.97,52.47, 86.73,28.59, 89.20,39.54, 98.04,83.38, 95.21,78.13, 99.15,91.73]],
  ],
  "VGGT-Ω": [
    ["VGGT-Ω", "dense", [90.83,55.15, 94.40,59.93, 91.34,39.96, 97.36,76.71, 98.24,84.63, 85.78,60.73]],
    ["Fast-Ω", "base", [87.99,40.68, 93.91,56.63, 90.29,34.98, 96.40,69.39, 95.64,67.49, 83.71,64.42]],
    ["A-Ω", "base", [87.09,35.30, 93.74,55.25, 89.42,34.41, 96.15,67.52, 94.91,64.14, 83.56,63.04]],
    ["SAF3R-Ω", "base", [87.91,38.15, 93.80,54.83, 89.67,33.99, 96.59,70.72, 95.99,69.90, 84.28,63.09]],
    ["Sparse-Ω", "base", [87.34,36.65, 92.81,49.48, 88.27,25.04, 96.16,66.86, 95.25,63.79, 84.26,59.23]],
    ["ASAP-3R-Ω (25%)", "ours", [90.57,53.60, 93.85,54.86, 91.02,39.41, 97.25,75.68, 98.24,84.75, 86.08,59.14]],
    ["ASAP-3R-Ω (10%)", "ours", [90.09,51.44, 93.80,54.43, 90.64,39.07, 96.94,72.90, 97.92,81.59, 85.87,59.51]],
    ["ASAP-3R-Ω (5%)", "ours", [89.51,47.13, 93.86,54.94, 90.14,39.37, 96.50,69.04, 97.17,75.95, 85.28,59.35]],
  ],
};

const PCD_DS = ["7-Scenes", "ETH3D", "ScanNet++", "HiRoom"];
// [name, kind, [Acc, Comp, CD, F1] x 4]
const pcd = {
  DA3: [
    ["DA3", "dense", [0.119,0.128,0.124,0.524, 0.237,0.667,0.452,0.793, 0.035,0.080,0.057,0.796, 0.048,0.044,0.046,0.859]],
    ["FastDA3", "base", [0.123,0.145,0.134,0.529, 0.290,0.711,0.501,0.734, 0.034,0.082,0.058,0.782, 0.060,0.060,0.060,0.762]],
    ["ADA3", "base", [0.120,0.144,0.132,0.533, 0.792,1.727,1.260,0.420, 0.172,0.193,0.182,0.467, 0.163,0.097,0.130,0.631]],
    ["SAF3R-DA3", "base", [0.120,0.150,0.134,0.514, 0.281,0.666,0.474,0.710, 0.057,0.090,0.074,0.673, 0.053,0.048,0.051,0.842]],
    ["HeSS-DA3", "base", [0.135,0.130,0.132,0.522, 0.248,0.759,0.504,0.717, 0.041,0.082,0.061,0.768, 0.060,0.057,0.058,0.743]],
    ["ASAP-3R-DA3 (25%)", "ours", [0.133,0.128,0.131,0.509, 0.199,0.746,0.472,0.749, 0.037,0.081,0.059,0.783, 0.052,0.045,0.049,0.855]],
    ["ASAP-3R-DA3 (10%)", "ours", [0.138,0.128,0.133,0.517, 0.212,0.720,0.466,0.744, 0.038,0.081,0.059,0.783, 0.053,0.045,0.049,0.860]],
    ["ASAP-3R-DA3 (5%)", "ours", [0.138,0.132,0.135,0.500, 0.202,0.722,0.462,0.755, 0.037,0.081,0.059,0.781, 0.053,0.046,0.050,0.854]],
  ],
  "VGGT-Ω": [
    ["VGGT-Ω", "dense", [0.108,0.086,0.097,0.594, 0.186,0.743,0.464,0.751, 0.083,0.089,0.086,0.659, 0.023,0.020,0.021,0.924]],
    ["Fast-Ω", "base", [0.097,0.090,0.094,0.596, 0.199,0.759,0.479,0.758, 0.070,0.089,0.080,0.666, 0.033,0.032,0.032,0.836]],
    ["A-Ω", "base", [0.108,0.088,0.098,0.581, 0.252,0.804,0.528,0.690, 0.085,0.089,0.087,0.660, 0.038,0.037,0.037,0.803]],
    ["SAF3R-Ω", "base", [0.095,0.086,0.090,0.591, 0.228,0.783,0.505,0.717, 0.074,0.089,0.081,0.666, 0.036,0.037,0.037,0.828]],
    ["Sparse-Ω", "base", [0.098,0.089,0.094,0.563, 0.223,0.777,0.500,0.700, 0.071,0.089,0.080,0.670, 0.055,0.057,0.056,0.620]],
    ["ASAP-3R-Ω (25%)", "ours", [0.096,0.084,0.090,0.586, 0.197,0.761,0.479,0.750, 0.063,0.086,0.075,0.698, 0.024,0.022,0.023,0.910]],
    ["ASAP-3R-Ω (10%)", "ours", [0.097,0.085,0.091,0.586, 0.193,0.752,0.473,0.740, 0.062,0.086,0.074,0.702, 0.030,0.028,0.029,0.872]],
    ["ASAP-3R-Ω (5%)", "ours", [0.100,0.083,0.091,0.592, 0.177,0.755,0.466,0.751, 0.059,0.087,0.073,0.695, 0.036,0.035,0.036,0.798]],
  ],
};

// ScanNet-50 dense-view setting, 500 views: [ATE, ARE, RPE-T, RPE-R, CD, Spd.]
const SN_COLS = ["ATE ↓", "ARE ↓", "RPE-T ↓", "RPE-R ↓", "CD ↓", "Speedup ↑"];
const sn = {
  DA3: [
    ["DA3", "dense", [0.13, 3.73, 0.02, 0.77, 0.40, 1.0]],
    ["FastDA3", "base", [0.13, 3.94, 0.02, 1.00, 0.40, 3.1]],
    ["ADA3", "base", [0.43, 13.42, 0.10, 7.67, 0.45, 3.8]],
    ["SAF3R-DA3", "base", [0.16, 5.71, 0.04, 1.89, 0.43, 3.8]],
    ["HeSS-DA3", "base", ["OOM", "OOM", "OOM", "OOM", "OOM", "OOM"]],
    ["ASAP-3R-DA3 (25%)", "ours", [0.13, 3.76, 0.02, 0.83, 0.41, 3.0]],
    ["ASAP-3R-DA3 (10%)", "ours", [0.13, 3.79, 0.02, 0.95, 0.41, 5.0]],
    ["ASAP-3R-DA3 (5%)", "ours", [0.13, 3.75, 0.02, 0.82, 0.41, 6.3]],
  ],
  "VGGT-Ω": [
    ["VGGT-Ω", "dense", [0.13, 3.69, 0.02, 0.53, 0.56, 1.0]],
    ["Fast-Ω", "base", [0.13, 3.62, 0.02, 0.53, 0.56, 3.3]],
    ["A-Ω", "base", [0.16, 4.43, 0.04, 0.85, 0.54, 4.1]],
    ["SAF3R-Ω", "base", [0.13, 3.70, 0.02, 0.55, 0.54, 3.8]],
    ["Sparse-Ω", "base", [0.15, 4.00, 0.02, 0.59, 0.55, 2.6]],
    ["ASAP-3R-Ω (25%)", "ours", [0.13, 3.70, 0.02, 0.53, 0.55, 3.7]],
    ["ASAP-3R-Ω (10%)", "ours", [0.13, 3.70, 0.02, 0.53, 0.55, 5.6]],
    ["ASAP-3R-Ω (5%)", "ours", [0.14, 3.69, 0.03, 0.57, 0.56, 6.8]],
  ],
};

// Each table: backbones, a "view" selector that picks a slice of columns, header and direction per column.
// rank: true -> first / second / third best prior-or-ours sparse method get cell colors, as in the paper.
export const TABLES = [
  {
    id: "pose", label: "Camera pose · 10–128 views", rank: true,
    note: "Pose AUC (%) on the DA3 benchmark, 10 to 128 input views per scene. Shaded cells: first, second and third best sparse method (dense excluded).",
    data: pose,
    views: [
      { label: "AUC@3 ↑", stride: 2, offset: 1, cols: POSE_DS, dir: 1, fmt: 2 },
      { label: "AUC@30 ↑", stride: 2, offset: 0, cols: POSE_DS, dir: 1, fmt: 2 },
    ],
  },
  {
    id: "pcd", label: "Point cloud · 10–128 views", rank: true,
    note: "Reconstruction with 10 to 128 input views per scene. Chamfer distance is the mean of accuracy and completeness; all three are distances (lower is better). Shaded cells: first, second and third best sparse method.",
    data: pcd,
    views: [
      { label: "F1 ↑", stride: 4, offset: 3, cols: PCD_DS, dir: 1, fmt: 3 },
      { label: "Chamfer ↓", stride: 4, offset: 2, cols: PCD_DS, dir: -1, fmt: 3 },
      { label: "Accuracy ↓", stride: 4, offset: 0, cols: PCD_DS, dir: -1, fmt: 3 },
      { label: "Completeness ↓", stride: 4, offset: 1, cols: PCD_DS, dir: -1, fmt: 3 },
    ],
  },
  {
    id: "dense", label: "ScanNet-50 · 500 views", rank: false,
    note: "Pose and reconstruction on ScanNet-50 at 500 views on one H100 GPU. ATE and RPE-T in meters, ARE and RPE-R in degrees; speedup of the full forward pass over the dense model.",
    data: sn,
    views: [
      { label: "all", all: true, cols: SN_COLS, dirs: [-1, -1, -1, -1, -1, 1], fmts: [2, 2, 2, 2, 2, "x"] },
    ],
  },
];
