/* ================= MAP SETUP ================= */

const bounds = [[0, 0], [1000, 2000]];

const map = L.map("map", {
  crs: L.CRS.Simple,
  minZoom: -2,
  maxZoom: 3
});

L.imageOverlay("aub_map.jpg", bounds).addTo(map);
map.fitBounds(bounds);

/* ================= DATA ================= */

const nodes = {};            // loaded from aub_nodes_backup.json
const graph = {};            // loaded from aub_graph_backup.json
let buildingsLinked = {};    // loaded from aub_buildings_backup.json

let pathLine = null;
let startMarker = null;
let endMarker = null;

/* ================= HELPERS ================= */

function showError(msg) {
  const el = document.getElementById("error");
  if (el) el.textContent = msg || "";
}

function dijkstra(start, end) {
  const dist = {};
  const prev = {};
  const pq = [];

  for (const n in graph) {
    dist[n] = Infinity;
    prev[n] = null;
  }
  dist[start] = 0;
  pq.push(start);

  while (pq.length) {
    pq.sort((a, b) => dist[a] - dist[b]);
    const u = pq.shift();
    if (u === end) break;

    if (!graph[u]) continue;

    for (const v in graph[u]) {
      const alt = dist[u] + graph[u][v];
      if (alt < dist[v]) {
        dist[v] = alt;
        prev[v] = u;
        pq.push(v);
      }
    }
  }

  const path = [];
  let cur = end;
  while (cur) {
    path.push(cur);
    cur = prev[cur];
  }
  path.reverse();

  if (!path.length || path[0] !== start) return [];
  return path;
}

/* ================= DRAW PATH + MARKERS ================= */

function findPath() {
  showError("");

  const sName = document.getElementById("start").value.toLowerCase().trim();
  const eName = document.getElementById("end").value.toLowerCase().trim();

  if (!sName || !eName) {
    showError("Type both start and end building names.");
    return;
  }

  if (!(sName in buildingsLinked) || !(eName in buildingsLinked)) {
    showError("Unknown building name.");
    return;
  }

  const startNode = buildingsLinked[sName];
  const endNode = buildingsLinked[eName];

  const nodePath = dijkstra(startNode, endNode);
  if (!nodePath.length) {
    showError("No path found.");
    return;
  }

  const coords = nodePath.map(id => nodes[id]);

  // clear previous
  if (pathLine) map.removeLayer(pathLine);
  if (startMarker) map.removeLayer(startMarker);
  if (endMarker) map.removeLayer(endMarker);

  // draw path
  pathLine = L.polyline(coords, {
    color: "red",
    weight: 6
  }).addTo(map);

  // start marker (RED)
  startMarker = L.circleMarker(nodes[startNode], {
    radius: 7,
    color: "red",
    fillColor: "red",
    fillOpacity: 1
  }).addTo(map);

  // end marker (RED)
  endMarker = L.circleMarker(nodes[endNode], {
    radius: 7,
    color: "red",
    fillColor: "red",
    fillOpacity: 1
  }).addTo(map);

  map.fitBounds(pathLine.getBounds(), { padding: [20, 20] });
}

/* ================= LOAD DATA ================= */

async function loadAll() {
  try {
    const [nodesRes, graphRes, bRes] = await Promise.all([
      fetch("aub_nodes_backup.json"),
      fetch("aub_graph_backup.json"),
      fetch("aub_buildings_backup.json")
    ]);

    const savedNodes = await nodesRes.json();
    const savedGraph = await graphRes.json();
    const savedBuildings = await bRes.json();

    for (const id in savedNodes) nodes[id] = savedNodes[id];
    for (const a in savedGraph) graph[a] = savedGraph[a];
    buildingsLinked = savedBuildings || {};

    console.log("Map data loaded successfully.");
  } catch (err) {
    console.error(err);
    showError("Failed to load data. Use Live Server.");
  }
}

loadAll();