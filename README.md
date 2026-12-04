# ASAP-3R project page

Source of https://asap3r.github.io. Static HTML, CSS and JS with no build step; three.js 0.160.0 loads from jsDelivr only for the 3D viewer.

Preview locally with `python -m http.server 8000` and open http://localhost:8000.

- `assets/speed.csv`: latencies for the speed comparison.
- `assets/pc/`: point clouds for the 3D viewer (int16 xyz + uint8 rgb, see `js/pc3d.js`).
- `assets/topkeys/`: top keys of every query patch for the hover demo (DA3, ETH3D facade, global layer 10, head 12).
- `assets/frontier.json`: accuracy vs. speed chart (TUM-dynamics, VGGT-Ω).
- `js/results-data.js`: results tables.
- `img/`: figures exported from the paper.
