import initFao, { fao56_execute } from "./fao/fao56_wasm.js";
import initPetal, { render_binding, render_binding_webgl, render_binding_to_modality } from "./petal/petal_tongue_wasm.js";

const contract = await (await fetch("./contract.json")).json();
await initFao();
await initPetal();

const fields = document.getElementById("fields");
for (const field of contract.fields) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = "number";
  input.id = "f-" + field.name;
  input.step = "any";
  input.min = String(field.min);
  input.max = String(field.max);
  input.dataset.unit = field.unit;
  label.append(field.name + " (" + field.unit + ") ");
  label.append(input);
  fields.append(label);
}

function readRequest(site) {
  const req = { site };
  for (const field of contract.fields) {
    const raw = document.getElementById("f-" + field.name).value;
    if (raw === "") continue;
    req[field.name] = field.name === "day_of_year" ? Number.parseInt(raw, 10) : Number(raw);
  }
  return req;
}

function writeRequest(preset) {
  for (const field of contract.fields) {
    const input = document.getElementById("f-" + field.name);
    const value = preset[field.name];
    input.value = value === undefined || value === null ? "" : String(value);
  }
}

function execute(request) {
  const text = fao56_execute(JSON.stringify(request));
  const parsed = JSON.parse(text);
  if (parsed.error) throw new Error(parsed.error);
  return parsed;
}

let lastReceipt = null;

function bindingFor(rows) {
  return JSON.stringify({
    channel_type: "bar",
    id: "fao56-et0-live",
    label: "FAO-56 ET0 computed",
    unit: "mm/day",
    categories: rows.map((row) => row.site),
    values: rows.map((row) => row.et0_mm_day),
  });
}

function drawWebgl(sceneText) {
  const scene = JSON.parse(sceneText);
  const canvas = document.getElementById("gl");
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) throw new Error("webgl unavailable");
  const vs = gl.createShader(gl.VERTEX_SHADER);
  gl.shaderSource(vs, `attribute vec3 a_pos; attribute vec4 a_color; varying vec4 v_color; uniform vec2 u_view;
    void main() { vec2 clip = vec2(a_pos.x / u_view.x * 2.0 - 1.0, 1.0 - (a_pos.y / u_view.y) * 2.0);
      gl_Position = vec4(clip, 0.0, 1.0); gl_PointSize = 3.0; v_color = a_color; }`);
  gl.compileShader(vs);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  gl.shaderSource(fs, `precision mediump float; varying vec4 v_color; void main() { gl_FragColor = v_color; }`);
  gl.compileShader(fs);
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(scene.vertices), gl.STATIC_DRAW);
  const stride = 28;
  const pos = gl.getAttribLocation(prog, "a_pos");
  const col = gl.getAttribLocation(prog, "a_color");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(col);
  gl.vertexAttribPointer(col, 4, gl.FLOAT, false, stride, 12);
  gl.uniform2f(gl.getUniformLocation(prog, "u_view"), scene.viewport[0], scene.viewport[1]);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  if (!gl.getExtension("OES_element_index_uint")) throw new Error("uint indices unavailable");
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(scene.indices), gl.STATIC_DRAW);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  const mode = { Triangles: gl.TRIANGLES, Lines: gl.LINES, Points: gl.POINTS };
  for (const call of scene.draw_calls) {
    const topology = mode[call.topology];
    if (!topology) continue;
    gl.drawElements(topology, call.index_count, gl.UNSIGNED_INT, call.index_offset * 4);
  }
  const pixels = new Uint8Array(canvas.width * canvas.height * 4);
  gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  let lit = 0;
  for (let i = 0; i < pixels.length; i += 16) {
    if (pixels[i] + pixels[i + 1] + pixels[i + 2] > 40) lit += 1;
  }
  return { drawCalls: scene.draw_calls.length, vertices: scene.vertices.length / 7, litSamples: lit };
}

function renderRows(rows) {
  const binding = bindingFor(rows);
  document.getElementById("chart").innerHTML = render_binding(binding, "agriculture");
  document.getElementById("chart-dark").innerHTML = render_binding(binding, "physics");
  document.getElementById("description").textContent = render_binding_to_modality(binding, "agriculture", "description");
  const proof = drawWebgl(render_binding_webgl(binding, "agriculture"));
  document.getElementById("webgl-proof").textContent =
    "WebGL draw calls " + proof.drawCalls + ", vertices " + proof.vertices + ", lit samples " + proof.litSamples;
  return binding;
}

const presets = ["Bangkok", "Uccle", "Lyon"].map((name) => execute(contract.presets[name]));
const perturbed = execute({ ...contract.presets.Bangkok, site: "Bangkok n=4 u2=1", sunshine_hours: 4, u2_m_s: 1 });
const rows = [...presets, perturbed];
const binding = renderRows(rows);
writeRequest(contract.presets.Bangkok);

const native = contract.companions.native_mm_day;
const python = contract.companions.python_mm_day;
const lines = presets.map((row) => {
  const n = native[row.site];
  const p = python[row.site];
  return row.site + " wasm " + row.et0_mm_day.toFixed(4)
    + " native " + n.toFixed(4)
    + " python " + p.toFixed(4)
    + " |wasm-native| " + Math.abs(row.et0_mm_day - n).toExponential(2)
    + " |wasm-python| " + Math.abs(row.et0_mm_day - p).toExponential(2);
});
lines.push("Perturbed Bangkok wasm " + perturbed.et0_mm_day.toFixed(4)
  + " (baseline " + presets[0].et0_mm_day.toFixed(4) + ", soil heat " + perturbed.soil_heat
  + ", G " + perturbed.G_mj_m2_day.toFixed(3) + ")");
document.getElementById("comparison").textContent = lines.join("\n");
document.getElementById("status").textContent = "Computed in the browser. Arithmetic " + presets[0].arithmetic + ". Bangkok soil heat " + presets[0].soil_heat + ".";

lastReceipt = {
  method: contract.method,
  arithmetic: "f64",
  contract: contract.fields,
  browser: rows,
  native_mm_day: native,
  python_mm_day: python,
  paper_mm_day: contract.companions.paper_mm_day,
  tolerance_mm_day: contract.companions.tolerance_mm_day,
  binding,
};

document.getElementById("compute").addEventListener("click", () => {
  const req = readRequest("form");
  const row = execute(req);
  document.getElementById("form-result").textContent =
    "Form ET0 " + row.et0_mm_day + " mm/day, G " + row.G_mj_m2_day + ", " + row.soil_heat;
  const next = [...presets, row];
  next[3] = { ...row, site: "Form" };
  const nextBinding = renderRows([presets[0], presets[1], presets[2], { ...row, site: "Form" }]);
  lastReceipt.form = row;
  lastReceipt.binding = nextBinding;
});

for (const name of ["bangkok", "uccle", "lyon"]) {
  document.getElementById(name).addEventListener("click", () => {
    const key = name[0].toUpperCase() + name.slice(1);
    writeRequest(contract.presets[key]);
  });
}

document.getElementById("save").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(lastReceipt, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "fao56-receipt.json";
  a.click();
  URL.revokeObjectURL(url);
});
