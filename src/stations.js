import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import {
  box,
  cyl,
  hose,
  tube,
  easeInOut,
  clamp01,
} from "./utils.js";
import { makePlateMaterial } from "./materials.js";
import { createPuck, createSortPuck, createTray } from "./parts.js";
import { createHmi } from "./hmi.js";

export const TOP_Y = 0.945;
export const STATION_MODULE = 1.08;

/* ------------------------------------------------------------------ */
/* shared pieces                                                       */
/* ------------------------------------------------------------------ */

function pneumaticCylinder(mats, { len = 0.14, r = 0.026, stroke = 0.06, compactRod = false } = {}) {
  const g = new THREE.Group();
  const body = cyl(r, r, len, mats.alu, 18, 0, len / 2, 0);
  const capA = cyl(r * 1.06, r * 1.06, 0.01, mats.graphite, 18, 0, 0.005, 0);
  const capB = cyl(r * 1.06, r * 1.06, 0.01, mats.graphite, 18, 0, len - 0.005, 0);

  const moving = new THREE.Group();
  const rodLen = stroke + 0.04;
  const rod = compactRod
    ? cyl(r * 0.33, r * 0.33, 1, mats.chrome, 12, 0, 0, 0)
    : cyl(r * 0.33, r * 0.33, rodLen, mats.chrome, 12, 0, len - rodLen / 2 + 0.01, 0);
  const pad = cyl(r * 0.92, r * 0.92, 0.011, mats.aluDark, 16, 0, len + 0.006, 0);
  if (compactRod) {
    rod.scale.y = 0.012;
    rod.position.y = len;
    g.add(rod);
  } else {
    moving.add(rod);
  }
  moving.add(pad);

  g.add(body, capA, capB, moving);

  // air ports
  const portA = cyl(0.007, 0.007, 0.022, mats.blueTube, 8, r * 0.95, len * 0.22, 0, {
    rotZ: Math.PI / 2,
  });
  const portB = cyl(0.007, 0.007, 0.022, mats.blueTube, 8, r * 0.95, len * 0.78, 0, {
    rotZ: Math.PI / 2,
  });
  g.add(portA, portB);

  g.userData.extension = 0;
  g.setExtension = (v) => {
    const ext = clamp01(v);
    moving.position.y = ext * stroke;
    if (compactRod) {
      const exposed = 0.012 + ext * stroke;
      rod.scale.y = exposed;
      rod.position.y = len - 0.006 + exposed / 2;
    }
  };
  return g;
}

function valveBlock(mats) {
  const g = new THREE.Group();
  g.add(box(0.13, 0.055, 0.085, mats.graphite, 0, 0.028, 0));
  for (let i = 0; i < 3; i++) {
    const x = -0.043 + i * 0.043;
    g.add(box(0.033, 0.05, 0.075, mats.darkGrey, x, 0.08, 0));
    g.add(cyl(0.0045, 0.0045, 0.006, mats.ledGreen, 6, x, 0.085, 0.042, { rotX: Math.PI / 2 }));
  }
  g.add(box(0.13, 0.014, 0.09, mats.blackPlastic, 0, 0.008, 0));
  return g;
}

function stackLight(mats) {
  const g = new THREE.Group();
  g.add(cyl(0.019, 0.024, 0.02, mats.graphite, 12, 0, 0.01, 0));
  g.add(cyl(0.007, 0.007, 0.2, mats.aluDark, 8, 0, 0.12, 0));
  const red = cyl(0.026, 0.026, 0.042, mats.ledRed, 14, 0, 0.235, 0);
  const amber = cyl(0.026, 0.026, 0.042, mats.ledAmber, 14, 0, 0.279, 0);
  const green = cyl(0.026, 0.026, 0.042, mats.ledGreen, 14, 0, 0.323, 0);
  g.add(red, amber, green);
  g.add(cyl(0.028, 0.028, 0.008, mats.blackPlastic, 14, 0, 0.348, 0));
  return { group: g, amber, green, red };
}

function tslotBase(mats, w = 0.82, d = 0.56) {
  const g = new THREE.Group();
  const h = 0.032;
  g.add(box(w, 0.016, d, mats.graphite, 0, 0.008, 0));
  g.add(box(w - 0.075, 0.02, d - 0.075, mats.benchTop, 0, 0.026, 0));
  g.add(box(w, h, 0.034, mats.alu, 0, 0.008 + h / 2, -d / 2 + 0.017));
  g.add(box(w, h, 0.034, mats.alu, 0, 0.008 + h / 2, d / 2 - 0.017));
  g.add(box(0.034, h, d, mats.alu, -w / 2 + 0.017, 0.008 + h / 2, 0));
  g.add(box(0.034, h, d, mats.alu, w / 2 - 0.017, 0.008 + h / 2, 0));
  return g;
}

function sensorBeam(mats, x, y, z, rot = 0) {
  const g = new THREE.Group();
  g.add(box(0.026, 0.05, 0.026, mats.graphite, 0, 0, 0, { rotY: rot }));
  g.add(cyl(0.0042, 0.0042, 0.008, mats.ledRed, 6, 0.014, 0, 0, { rotZ: Math.PI / 2 }));
  g.position.set(x, y, z);
  return g;
}

function nameplate(mats, renderer, code, type, x = -0.413, y = 0.052, z = 0.16) {
  const mat = makePlateMaterial(renderer, code, type);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), mat);
  m.position.set(x, y, z);
  m.rotation.y = -Math.PI / 2;
  return m;
}

/* ------------------------------------------------------------------ */
/* station types                                                       */
/* ------------------------------------------------------------------ */

function buildDistribution(mats, renderer, code) {
  const g = new THREE.Group();
  g.add(tslotBase(mats));
  const B = 0.036;

  const mx = -0.06;
  const PUCK_R = 0.036;
  const PUCK_H = 0.026;
  const STACK_PITCH = 0.029;
  const BASE_Y = B + 0.043;
  const TRAVEL = 0.11;
  const COUNT = 8;
  const detailed = code === "MPS-07" || code === "MPS-01";
  const details = new THREE.Group();
  details.name = `${code}-distribution-details`;
  if (detailed) g.add(details);
  const routedTube = (points, radius, mat) => {
    const curve = new THREE.CatmullRomCurve3(
      points.map((point) => new THREE.Vector3(...point)),
      false,
      "centripetal"
    );
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, radius, 8, false), mat);
    mesh.castShadow = false;
    return mesh;
  };

  // transparent stack tube, open just above the ejector pocket
  const magazine = new THREE.Group();
  const acrylic = new THREE.MeshPhysicalMaterial({
    color: 0xd7e6ea,
    metalness: 0,
    roughness: 0.08,
    transparent: true,
    opacity: 0.3,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  magazine.add(cyl(0.053, 0.053, 0.02, mats.graphite, 22, mx, B + 0.02, 0));
  const tubeBottom = BASE_Y + PUCK_H / 2 + 0.003;
  const tubeH = 0.237;
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, tubeH, 24, 1, true, Math.PI * 1.5 + 0.75, Math.PI * 2 - 1.5),
    acrylic
  );
  tube.position.set(mx, tubeBottom + tubeH / 2, 0);
  magazine.add(tube);
  magazine.add(cyl(0.056, 0.056, 0.014, mats.graphite, 22, mx, tubeBottom + tubeH, 0));

  const pucks = [];
  for (let i = 0; i < COUNT; i++) {
    const p = createPuck(mats, PUCK_R, PUCK_H);
    p.position.set(mx, BASE_Y + i * STACK_PITCH, 0);
    magazine.add(p);
    pucks.push(p);
  }
  g.add(magazine);

  if (detailed) {
    details.add(box(0.17, 0.012, 0.17, mats.aluDark, mx, B + 0.006, 0));
    details.add(box(0.09, 0.004, 0.008, mats.hazard, mx, B + 0.015, 0.087));
    const tieH = tubeH + 0.04;
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const x = mx + Math.cos(a) * 0.062;
      const z = Math.sin(a) * 0.062;
      details.add(cyl(0.0025, 0.0025, tieH, mats.chrome, 8, x, B + 0.026 + tieH / 2, z));
      details.add(cyl(0.005, 0.005, 0.006, mats.aluDark, 6, x, B + 0.026, z));
      details.add(cyl(0.005, 0.005, 0.006, mats.aluDark, 6, x, B + 0.026 + tieH, z));
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        details.add(cyl(0.004, 0.004, 0.005, mats.chrome, 6, mx + sx * 0.07, B + 0.014, sz * 0.07));
      }
    }
  }

  // ejector: pad touches the bottom puck and pushes it onto the outfeed ramp
  const ejector = pneumaticCylinder(mats, { len: 0.14, r: 0.02, stroke: TRAVEL, compactRod: detailed });
  ejector.rotation.z = Math.PI / 2;
  ejector.position.set(0.1275, BASE_Y, 0);
  g.add(ejector);
  g.add(box(0.06, 0.023, 0.05, mats.alu, 0.1, B + 0.0115, 0));
  g.add(cyl(0.024, 0.024, 0.024, mats.aluDark, 18, 0.075, BASE_Y, 0, { rotZ: Math.PI / 2 }));
  if (detailed) {
    details.add(box(0.25, 0.012, 0.15, mats.aluDark, 0.015, B + 0.006, 0));
    details.add(cyl(0.014, 0.014, 0.014, mats.graphite, 16, -0.013, BASE_Y, 0, { rotZ: Math.PI / 2 }));
    for (const x of [0.035, 0.115]) {
      details.add(box(0.026, 0.026, 0.075, mats.alu, x, BASE_Y - 0.025, 0));
      for (const sz of [-1, 1]) {
        details.add(cyl(0.0035, 0.0035, 0.006, mats.chrome, 6, x, BASE_Y - 0.01, sz * 0.027));
      }
    }
  }

  if (detailed) {
    details.add(box(0.065, 0.004, 0.09, mats.alu, -0.13, B + 0.028, 0));
    details.add(box(0.06, 0.002, 0.072, mats.rubber, -0.13, B + 0.031, 0));
    for (const sz of [-1, 1]) {
      details.add(box(0.055, 0.035, 0.008, mats.aluDark, -0.13, B + 0.0475, sz * 0.045));
      details.add(box(0.05, 0.022, 0.003, mats.rubber, -0.13, B + 0.0475, sz * 0.0405));
      details.add(cyl(0.0035, 0.0035, 0.005, mats.chrome, 6, -0.105, B + 0.034, sz * 0.045));
    }
  }

  // outfeed ramp: accumulates all 8 pieces in a single queue along +z
  const CHUTE_X = -0.17;
  const CHUTE_W = 0.11;
  const CHUTE_Z0 = -0.08;
  const CHUTE_LEN = 0.7;
  const CHUTE_ZC = CHUTE_Z0 + CHUTE_LEN / 2;
  const CHUTE_TILT = 0.022;
  const CHUTE_TOP0 = B + 0.03;
  const PITCH = 0.08;

  const chute = new THREE.Group();
  chute.position.set(CHUTE_X, CHUTE_TOP0, 0);
  chute.rotation.x = CHUTE_TILT;
  chute.add(box(CHUTE_W, 0.012, CHUTE_LEN, mats.alu, 0, -0.006, CHUTE_ZC));
  for (const sx of [-1, 1]) {
    chute.add(
      box(0.006, 0.02, CHUTE_LEN, mats.alu, sx * (CHUTE_W / 2 + 0.003), 0.004, CHUTE_ZC)
    );
  }
  if (detailed) {
    for (let z = CHUTE_Z0 + 0.045; z < CHUTE_Z0 + CHUTE_LEN - 0.03; z += 0.067) {
      chute.add(cyl(0.006, 0.006, CHUTE_W - 0.008, mats.aluDark, 12, 0, -0.004, z, { rotZ: Math.PI / 2 }));
    }
    for (const sx of [-1, 1]) {
      chute.add(box(0.003, 0.008, CHUTE_LEN - 0.02, mats.rubber, sx * (CHUTE_W / 2 - 0.001), 0.006, CHUTE_ZC));
    }
  }
  chute.add(box(CHUTE_W + 0.018, 0.032, 0.012, mats.aluDark, 0, 0.01, CHUTE_Z0 + CHUTE_LEN));
  if (detailed) {
    chute.add(box(CHUTE_W - 0.012, 0.018, 0.005, mats.rubber, 0, 0.009, CHUTE_Z0 + CHUTE_LEN - 0.01));
  }
  g.add(chute);
  for (const z of [0.02, 0.35]) {
    const h = CHUTE_TOP0 - 0.012 - z * Math.sin(CHUTE_TILT) - B;
    g.add(box(0.05, h, 0.05, mats.aluDark, CHUTE_X, B + h / 2, z));
    if (detailed) {
      details.add(box(0.085, 0.008, 0.075, mats.aluDark, CHUTE_X, B + 0.004, z));
      for (const sx of [-1, 1]) {
        details.add(cyl(0.0035, 0.0035, 0.005, mats.chrome, 6, CHUTE_X + sx * 0.03, B + 0.01, z));
      }
    }
  }

  // inductive sensor at the ejector exit + reflective sensor at the end of the ramp
  const beamMatA = new THREE.MeshBasicMaterial({
    color: 0x49f08a,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const beamMatB = new THREE.MeshBasicMaterial({
    color: 0xffb020,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  function outfeedSensor(z, y, faceMat, beamMat, onMat) {
    const head = new THREE.Group();
    head.add(box(0.028, 0.044, 0.028, mats.graphite, 0, 0, 0));
    head.add(cyl(0.009, 0.009, 0.004, faceMat, 12, 0.016, 0, 0, { rotZ: Math.PI / 2 }));
    const led = cyl(0.0045, 0.0045, 0.006, mats.ledOff, 8, 0, 0.026, 0);
    head.add(led);
    head.position.set(-0.255, y, z);
    g.add(head);
    const postH = y - 0.022 - B;
    g.add(box(0.012, postH, 0.012, mats.aluDark, -0.255, B + postH / 2, z));
    const beam = box(0.15, 0.0025, 0.0025, beamMat, -0.165, y, z, {
      cast: false,
      receive: false,
    });
    beam.visible = false;
    g.add(beam);
    return { led, beam, onMat };
  }
  const sensorOut = outfeedSensor(
    -0.02,
    BASE_Y + PUCK_H / 2,
    mats.bluePlastic,
    beamMatA,
    mats.ledBlue
  );
  const sensorEnd = outfeedSensor(
    (COUNT - 1) * PITCH,
    BASE_Y + PUCK_H / 2 - (COUNT - 1) * PITCH * Math.sin(CHUTE_TILT),
    mats.glassClear,
    beamMatB,
    mats.ledAmber
  );
  let lowLevelSensor = null;
  if (detailed) {
    const head = new THREE.Group();
    head.add(box(0.026, 0.038, 0.026, mats.graphite, 0, 0, 0));
    head.add(cyl(0.008, 0.008, 0.004, mats.bluePlastic, 12, -0.015, 0, 0, { rotZ: Math.PI / 2 }));
    const led = cyl(0.004, 0.004, 0.006, mats.ledOff, 8, 0, 0.022, 0);
    head.add(led);
    head.position.set(mx + 0.076, BASE_Y + 0.052, 0.018);
    details.add(head);
    details.add(box(0.012, 0.07, 0.012, mats.aluDark, mx + 0.076, B + 0.035, 0.018));
    lowLevelSensor = { led };
  }

  // pneumatics
  const valve = valveBlock(mats);
  valve.position.set(0.3, B, 0.18);
  g.add(valve);
  if (detailed) {
    details.add(box(0.22, 0.012, 0.28, mats.aluDark, 0.3, B + 0.006, 0.15));
    const frl = new THREE.Group();
    frl.position.set(0.3, B + 0.012, 0.055);
    frl.add(box(0.09, 0.018, 0.07, mats.aluDark, 0, 0.009, 0));
    frl.add(cyl(0.018, 0.018, 0.07, mats.offWhite, 16, 0, 0.053, 0));
    frl.add(cyl(0.015, 0.015, 0.04, mats.glassClear, 16, 0, 0.025, 0));
    frl.add(cyl(0.02, 0.02, 0.008, mats.bluePlastic, 16, 0, 0.09, 0));
    frl.add(cyl(0.014, 0.014, 0.03, mats.graphite, 16, 0, 0.107, 0));
    details.add(frl);
    details.add(routedTube([
      [0.3, B + 0.09, 0.16],
      [0.36, B + 0.105, 0.1],
      [0.34, B + 0.105, -0.025],
      [0.2, B + 0.09, -0.055],
      [0.088, B + 0.062, 0.004],
    ], 0.0042, mats.blueTube));
    details.add(routedTube([
      [0.3, B + 0.09, 0.2],
      [0.385, B + 0.11, 0.13],
      [0.365, B + 0.105, -0.04],
      [0.17, B + 0.09, -0.072],
      [0.01, B + 0.062, -0.004],
    ], 0.0042, mats.blueTube));
    details.add(box(0.03, 0.012, 0.43, mats.graphite, 0.34, B + 0.02, 0.325));
    details.add(box(0.62, 0.012, 0.03, mats.graphite, 0.035, B + 0.02, 0.54));
    details.add(box(0.025, 0.01, 0.57, mats.graphite, -0.275, B + 0.02, 0.27));
    details.add(routedTube([
      [0.3, B + 0.05, 0.2],
      [0.34, B + 0.035, 0.2],
      [0.34, B + 0.035, 0.54],
      [-0.275, B + 0.035, 0.54],
      [-0.275, B + 0.035, -0.015],
      [-0.255, B + 0.085, -0.015],
    ], 0.0035, mats.blackCable));
    for (const [x, z] of [[0.34, 0.1], [0.34, 0.42], [-0.275, 0.18], [-0.275, 0.45]]) {
      details.add(box(0.026, 0.012, 0.022, mats.aluDark, x, B + 0.03, z));
    }
  } else {
    g.add(hose([0.3, B + 0.09, 0.16], [0.088, B + 0.062, 0.004], 0.0042, mats.blueTube, 0.04));
    g.add(hose([0.3, B + 0.09, 0.2], [0.01, B + 0.062, -0.004], 0.0042, mats.blueTube, 0.05, -0.02));
    g.add(hose([0.3, B + 0.05, 0.2], [0.3, B + 0.05, 0.26], 0.0055, mats.blackCable, 0.02));
    g.add(hose([0.3, B + 0.1, 0.22], [-0.255, B + 0.095, 0.56], 0.0035, mats.blackCable, 0.05, 0));
    g.add(hose([-0.255, B + 0.085, 0.55], [-0.255, B + 0.085, -0.015], 0.003, mats.blackCable, 0.02));
  }

  const light = stackLight(mats);
  light.group.position.set(0.32, B, -0.2);
  g.add(light.group);
  g.add(nameplate(mats, renderer, code, "DISTRIBUIÇÃO"));

  let mag = pucks.slice();
  let queued = [];
  let stepAnnounced = false;
  let hmiRef = null;

  const setHmi = (h) => {
    hmiRef = h;
  };

  const landingY = (z) => BASE_Y + (detailed ? 0.002 : 0) - z * Math.sin(CHUTE_TILT);

  function refreshSensors() {
    const atExit = pucks.some((p) => p.position.x < -0.095 && Math.abs(p.position.z) < 0.05);
    const atEnd = pucks.some(
      (p) =>
        p.position.x < -0.095 &&
        Math.abs(p.position.z - (COUNT - 1) * PITCH) < 0.05
    );
    sensorOut.led.material = atExit ? sensorOut.onMat : mats.ledOff;
    sensorOut.beam.visible = atExit;
    sensorEnd.led.material = atEnd ? sensorEnd.onMat : mats.ledOff;
    sensorEnd.beam.visible = atEnd;
    if (lowLevelSensor) lowLevelSensor.led.material = mag.length <= 2 ? mats.ledAmber : mats.ledOff;
  }

  const ctl = {
    apply(action, p) {
      if (action !== "eject") return;
      if (mag.length === 0) {
        light.red.material = mats.ledRed;
        light.amber.material = mats.ledOff;
        light.green.material = mats.ledOff;
        hmiRef?.draw("MAGAZINE VAZIO", "error");
        return { stop: "MAGAZINE VAZIO", message: "Magazine vazio · programa interrompido" };
      }
      if (p < 0.08) stepAnnounced = false;
      const push = easeInOut(clamp01(p / 0.3));
      const queueAdvance = easeInOut(clamp01(push / 0.58));
      const drop = easeInOut(clamp01((p - 0.42) / 0.32));
      const retract = easeInOut(clamp01((p - 0.62) / 0.34));
      ejector.setExtension(push * (1 - retract));
      mag.forEach((pk, i) => {
        if (i === 0) {
          pk.position.set(
            mx - push * TRAVEL,
            BASE_Y + (detailed ? push * 0.002 : 0),
            0
          );
        } else {
          pk.position.set(mx, BASE_Y + (i - drop) * STACK_PITCH, 0);
        }
      });
      queued.forEach((q) => {
        const z = q.baseZ + queueAdvance * PITCH;
        q.mesh.position.set(CHUTE_X, landingY(z), z);
      });
      refreshSensors();
      if (!stepAnnounced && push > 0.55) {
        stepAnnounced = true;
        hmiRef?.draw(`SAÍDA ${Math.min(COUNT, queued.length + 1)}/${COUNT}`, "running");
      }
    },
    commit(action) {
      if (action !== "eject" || mag.length === 0) return;
      queued.forEach((q) => {
        q.baseZ += PITCH;
        q.mesh.position.set(CHUTE_X, landingY(q.baseZ), q.baseZ);
      });
      const out = mag.shift();
      out.position.set(CHUTE_X, landingY(0), 0);
      queued.unshift({ mesh: out, baseZ: 0 });
      refreshSensors();
      const full = queued.length >= COUNT;
      light.red.material = mats.ledOff;
      light.amber.material = full ? mats.ledOff : mats.ledAmber;
      light.green.material = full ? mats.ledGreen : mats.ledOff;
      hmiRef?.draw(
        full ? `CALHA CHEIA · ${COUNT}/${COUNT}` : `SAÍDA ${queued.length}/${COUNT}`,
        full ? "done" : "running"
      );
    },
    reset() {
      ejector.setExtension(0);
      queued = [];
      stepAnnounced = false;
      mag = pucks.slice();
      pucks.forEach((pk, i) => {
        pk.visible = true;
        pk.position.set(mx, BASE_Y + i * STACK_PITCH, 0);
      });
      refreshSensors();
      light.red.material = mats.ledRed;
      light.amber.material = mats.ledOff;
      light.green.material = mats.ledOff;
    },
    setHmi,
  };

  return { group: g, height: 0.44, ctl, light, persistResult: true };
}

let testBushingGeometry = null;

function createTestBushing(mats) {
  if (!testBushingGeometry) {
    const profile = [
      [0.015, 0],
      [0.044, 0],
      [0.052, 0],
      [0.052, 0.006],
      [0.049, 0.01],
      [0.04, 0.013],
      [0.04, 0.034],
      [0.037, 0.039],
      [0.015, 0.039],
      [0.015, 0],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    testBushingGeometry = new THREE.LatheGeometry(profile, 40);
    testBushingGeometry.computeVertexNormals();
  }

  const part = new THREE.Group();
  part.name = "test-bushing";
  const body = new THREE.Mesh(testBushingGeometry, mats.traySteel);
  body.castShadow = true;
  body.receiveShadow = true;
  part.add(body);

  const sleeve = cyl(0.0142, 0.0146, 0.026, mats.chrome, 32, 0, 0.019, 0);
  sleeve.castShadow = true;
  sleeve.receiveShadow = true;
  part.add(sleeve);

  const boreRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.0152, 0.0008, 6, 32),
    mats.aluDark
  );
  boreRim.rotation.x = Math.PI / 2;
  boreRim.position.y = 0.0391;
  part.add(boreRim);

  const witnessRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.0255, 0.0012, 6, 36),
    mats.bluePlastic
  );
  witnessRing.rotation.x = Math.PI / 2;
  witnessRing.position.y = 0.0394;
  part.add(witnessRing);

  const machinedRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.034, 0.0007, 5, 36),
    mats.chrome
  );
  machinedRing.rotation.x = Math.PI / 2;
  machinedRing.position.y = 0.0392;
  part.add(machinedRing);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * 0.0455;
    const z = Math.sin(a) * 0.0455;
    part.add(cyl(0.0033, 0.0033, 0.0012, mats.graphite, 12, x, 0.0106, z));
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.0036, 0.00045, 5, 16),
      mats.chrome
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, 0.0112, z);
    part.add(rim);
  }

  return part;
}

function buildTest(mats, renderer, code) {
  const g = new THREE.Group();
  g.add(tslotBase(mats));
  const B = 0.036;
  const px = 0.02;
  const rb = (w, h, d, r, mat, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  for (const sz of [-1, 1]) {
    g.add(rb(0.045, 0.46, 0.045, 0.006, mats.alu, px, B + 0.23, sz * 0.17));
    g.add(box(0.008, 0.4, 0.012, mats.graphite, px - 0.023, B + 0.235, sz * 0.17));
    g.add(rb(0.11, 0.018, 0.11, 0.004, mats.aluDark, px, B + 0.018, sz * 0.17));
    g.add(
      box(0.012, 0.12, 0.034, mats.aluDark, px - 0.038, B + 0.073, sz * 0.17, {
        rotZ: -0.55,
      })
    );
    for (const dx of [-0.035, 0.035]) {
      g.add(cyl(0.005, 0.005, 0.006, mats.chrome, 6, px + dx, B + 0.03, sz * 0.17));
    }
  }

  g.add(rb(0.16, 0.052, 0.41, 0.008, mats.alu, px, B + 0.485, 0));
  g.add(rb(0.13, 0.016, 0.15, 0.003, mats.graphite, px, B + 0.454, 0));
  g.add(rb(0.09, 0.006, 0.035, 0.002, mats.hazard, px - 0.025, B + 0.514, 0.185));

  const press = pneumaticCylinder(mats, { len: 0.25, r: 0.032, stroke: 0.05 });
  press.rotation.x = Math.PI;
  press.position.set(px, B + 0.45, 0);
  g.add(press);
  g.add(cyl(0.044, 0.044, 0.018, mats.aluDark, 24, px, B + 0.443, 0));
  g.add(cyl(0.033, 0.033, 0.028, mats.bluePlastic, 24, px, B + 0.368, 0));

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(cyl(0.0035, 0.0035, 0.215, mats.chrome, 10, px + sx * 0.043, B + 0.307, sz * 0.043));
    }
    g.add(cyl(0.007, 0.007, 0.31, mats.chrome, 18, px + sx * 0.072, B + 0.275, 0));
    g.add(cyl(0.014, 0.014, 0.024, mats.aluDark, 18, px + sx * 0.072, B + 0.43, 0));
    g.add(cyl(0.013, 0.013, 0.018, mats.aluDark, 18, px + sx * 0.072, B + 0.12, 0));
  }

  const head = new THREE.Group();
  head.name = "test-press-head";
  head.position.set(px, B + 0.19, 0);
  head.add(rb(0.19, 0.028, 0.15, 0.005, mats.aluDark, 0, 0, 0));
  head.add(rb(0.13, 0.009, 0.105, 0.002, mats.steel, 0, 0.018, 0));
  for (const sx of [-1, 1]) {
    head.add(cyl(0.015, 0.015, 0.05, mats.aluDark, 18, sx * 0.072, 0.012, 0));
    head.add(cyl(0.009, 0.009, 0.054, mats.chrome, 16, sx * 0.072, 0.012, 0));
  }
  head.add(cyl(0.027, 0.03, 0.022, mats.chrome, 28, 0, -0.027, 0));
  head.add(cyl(0.019, 0.019, 0.004, mats.rubber, 24, 0, -0.039, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      head.add(cyl(0.004, 0.004, 0.005, mats.chrome, 6, sx * 0.05, 0.025, sz * 0.04));
    }
  }
  g.add(head);

  g.add(rb(0.24, 0.018, 0.26, 0.004, mats.aluDark, px, B + 0.027, 0));
  g.add(rb(0.16, 0.014, 0.16, 0.003, mats.steel, px, B + 0.043, 0));
  g.add(cyl(0.06, 0.064, 0.012, mats.graphite, 32, px, B + 0.054, 0));
  g.add(cyl(0.0145, 0.0145, 0.003, mats.graphite, 24, px, B + 0.061, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(
      cyl(0.0035, 0.0035, 0.016, mats.chrome, 14, px + Math.cos(a) * 0.058, B + 0.068, Math.sin(a) * 0.058)
    );
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(cyl(0.004, 0.004, 0.005, mats.chrome, 6, px + sx * 0.068, B + 0.053, sz * 0.068));
    }
  }

  const part = createTestBushing(mats);
  part.position.set(px, B + 0.06, 0);
  g.add(part);

  const partSensor = sensorBeam(mats, px + 0.112, B + 0.074, 0.035);
  partSensor.children[1].material = mats.ledGreen;
  g.add(partSensor);
  g.add(box(0.014, 0.04, 0.014, mats.aluDark, px + 0.112, B + 0.055, 0.035));

  const limitSwitch = new THREE.Group();
  limitSwitch.position.set(px + 0.094, B + 0.137, -0.025);
  limitSwitch.add(box(0.024, 0.034, 0.02, mats.graphite, 0, 0, 0));
  limitSwitch.add(cyl(0.006, 0.006, 0.01, mats.steel, 12, -0.016, 0.013, 0, { rotZ: Math.PI / 2 }));
  const limitLed = cyl(0.004, 0.004, 0.005, mats.ledOff, 10, 0, 0.021, 0);
  limitSwitch.add(limitLed);
  g.add(limitSwitch);

  const frl = new THREE.Group();
  frl.position.set(0.285, B, -0.12);
  frl.add(cyl(0.026, 0.026, 0.07, mats.offWhite, 20, 0, 0.047, 0));
  frl.add(cyl(0.023, 0.023, 0.035, mats.glassClear, 20, 0, 0.013, 0));
  frl.add(cyl(0.03, 0.03, 0.012, mats.bluePlastic, 20, 0, 0.085, 0));
  frl.add(cyl(0.022, 0.022, 0.028, mats.graphite, 18, 0, 0.104, 0));
  frl.add(cyl(0.027, 0.027, 0.018, mats.blackPlastic, 18, 0, 0.126, 0));
  g.add(frl);

  const valve = valveBlock(mats);
  valve.position.set(0.3, B, 0.16);
  g.add(valve);
  g.add(rb(0.032, 0.024, 0.36, 0.003, mats.graphite, 0.265, B + 0.047, -0.01));
  g.add(hose([0.285, B + 0.126, -0.12], [0.3, B + 0.08, 0.14], 0.0042, mats.blueTube, 0.045, 0.015));
  g.add(hose([0.3, B + 0.09, 0.16], [px + 0.032, B + 0.39, 0.006], 0.0042, mats.blueTube, 0.06));
  g.add(hose([0.3, B + 0.09, 0.2], [px + 0.032, B + 0.25, -0.006], 0.0042, mats.blueTube, 0.075, -0.02));
  g.add(hose([0.04, B + 0.1, 0.22], [0.24, B + 0.08, 0.24], 0.0042, mats.blueTube, 0.035));
  g.add(hose([0.3, B + 0.05, 0.18], [0.3, B + 0.05, 0.25], 0.0055, mats.blackCable, 0.015));
  g.add(hose([px + 0.112, B + 0.09, 0.035], [0.265, B + 0.06, 0.06], 0.0028, mats.blackCable, 0.025, 0.01));

  const light = stackLight(mats);
  light.group.position.set(0.32, B, -0.2);
  g.add(light.group);
  g.add(nameplate(mats, renderer, code, "TESTE"));

  const ctl = {
    apply(action, p) {
      if (action !== "press") return;
      const k = p < 0.4 ? easeInOut(p / 0.4) : p < 0.64 ? 1 : 1 - easeInOut((p - 0.64) / 0.36);
      press.setExtension(k);
      head.position.y = B + 0.19 - k * 0.05;
      limitLed.material = p > 0.3 && p < 0.75 ? mats.ledRed : mats.ledOff;
    },
    reset() {
      press.setExtension(0);
      head.position.y = B + 0.19;
      limitLed.material = mats.ledOff;
    },
  };

  return { group: g, height: 0.55, ctl, light };
}

function buildProcessing(mats, renderer, code) {
  const g = new THREE.Group();
  g.add(tslotBase(mats));
  const B = 0.036;
  const DRUM_R = 0.172;
  const TABLE_R = 0.16;
  const FIX_R = 0.108;
  const DRILL_REST_Y = B + 0.21;
  const DRILL_TRAVEL = 0.062;

  const rb = (w, h, d, r, mat, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  /* index table pedestal */
  g.add(cyl(DRUM_R + 0.008, DRUM_R + 0.014, 0.012, mats.graphite, 40, 0, B + 0.006, 0));
  g.add(cyl(DRUM_R, DRUM_R + 0.006, 0.05, mats.darkGrey, 40, 0, B + 0.037, 0));
  g.add(cyl(DRUM_R + 0.004, DRUM_R + 0.004, 0.006, mats.aluDark, 40, 0, B + 0.065, 0));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.add(cyl(0.0042, 0.0042, 0.004, mats.chrome, 10, Math.cos(a) * 0.176, B + 0.014, Math.sin(a) * 0.176));
  }
  g.add(box(0.026, 0.01, 0.15, mats.hazard, -(DRUM_R + 0.002), B + 0.032, 0));

  /* rotating table with machined surface */
  const table = new THREE.Group();
  table.name = `${code}-processing-table`;
  table.position.set(0, B + 0.068, 0);
  table.add(cyl(TABLE_R + 0.004, TABLE_R + 0.004, 0.006, mats.aluDark, 48, 0, 0.002, 0));
  table.add(cyl(TABLE_R, TABLE_R, 0.012, mats.steel, 48, 0, 0.011, 0));
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * Math.PI * 2;
    table.add(box(0.105, 0.0015, 0.006, mats.graphite, Math.cos(a) * 0.082, 0.0178, Math.sin(a) * 0.082, { rotY: -a }));
  }
  table.add(cyl(0.044, 0.048, 0.008, mats.aluDark, 30, 0, 0.019, 0));
  table.add(cyl(0.03, 0.032, 0.024, mats.chrome, 24, 0, 0.033, 0));
  table.add(cyl(0.015, 0.015, 0.006, mats.graphite, 20, 0, 0.048, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    table.add(cyl(0.003, 0.003, 0.003, mats.graphite, 10, Math.cos(a) * 0.036, 0.0228, Math.sin(a) * 0.036));
  }
  table.add(box(0.03, 0.008, 0.005, mats.steel, -0.163, 0.022, 0)); // home flag

  /* fixtures: locating seat, dowels and spring clamp */
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const fixture = new THREE.Group();
    fixture.name = `${code}-processing-fixture-${i + 1}`;
    fixture.position.set(Math.cos(a) * FIX_R, 0.017, Math.sin(a) * FIX_R);
    fixture.rotation.y = -a;
    fixture.add(rb(0.078, 0.012, 0.078, 0.004, mats.alu, 0, 0.006, 0));
    fixture.add(cyl(0.04, 0.04, 0.004, mats.steel, 30, 0, 0.014, 0));
    fixture.add(cyl(0.035, 0.035, 0.002, mats.aluDark, 30, 0, 0.0155, 0));
    for (const [dx, dz] of [[-0.03, -0.03], [0.03, 0.03]]) {
      fixture.add(cyl(0.0032, 0.0032, 0.007, mats.chrome, 10, dx, 0.015, dz));
    }
    fixture.add(box(0.007, 0.04, 0.014, mats.graphite, 0.036, 0.032, 0));
    fixture.add(box(0.028, 0.004, 0.009, mats.chrome, 0.024, 0.0465, 0, { rotZ: 0.18 }));
    fixture.add(cyl(0.004, 0.004, 0.003, mats.rubber, 10, 0.013, 0.0415, 0));
    table.add(fixture);
    if (i % 2 === 1) {
      const part = createPuck(mats, 0.032, 0.024);
      part.position.set(Math.cos(a) * FIX_R, 0.028, Math.sin(a) * FIX_R);
      table.add(part);
    }
  }
  g.add(table);

  /* rotary actuator with pillow block and drive shaft */
  const actuator = new THREE.Group();
  actuator.name = `${code}-processing-actuator`;
  actuator.position.set(0.28, B, 0.045);
  actuator.add(rb(0.115, 0.012, 0.105, 0.003, mats.aluDark, 0, 0.006, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      actuator.add(cyl(0.0035, 0.0035, 0.005, mats.chrome, 10, sx * 0.048, 0.014, sz * 0.043));
    }
  }
  actuator.add(box(0.09, 0.012, 0.09, mats.graphite, 0, 0.018, 0));
  actuator.add(rb(0.085, 0.058, 0.085, 0.009, mats.bluePlastic, 0, 0.053, 0));
  actuator.add(rb(0.006, 0.062, 0.088, 0.003, mats.graphite, -0.045, 0.053, 0));
  actuator.add(rb(0.006, 0.062, 0.088, 0.003, mats.graphite, 0.045, 0.053, 0));
  actuator.add(cyl(0.018, 0.018, 0.014, mats.aluDark, 20, -0.055, 0.045, 0, { rotZ: Math.PI / 2 }));
  actuator.add(cyl(0.011, 0.011, 0.07, mats.chrome, 16, -0.086, 0.045, 0, { rotZ: Math.PI / 2 }));
  actuator.add(rb(0.04, 0.03, 0.06, 0.004, mats.aluDark, -0.076, 0.027, 0));
  actuator.add(rb(0.034, 0.05, 0.05, 0.006, mats.aluDark, -0.076, 0.045, 0));
  actuator.add(cyl(0.005, 0.005, 0.012, mats.blueTube, 10, -0.018, 0.086, 0.012));
  actuator.add(cyl(0.005, 0.005, 0.012, mats.blueTube, 10, 0.018, 0.086, 0.012));
  actuator.add(box(0.03, 0.001, 0.02, mats.offWhite, 0, 0.083, -0.02));
  g.add(actuator);

  /* pneumatic panel: FRL and valve manifold */
  const pneumatics = new THREE.Group();
  pneumatics.name = `${code}-processing-pneumatics`;
  pneumatics.add(rb(0.13, 0.012, 0.22, 0.003, mats.aluDark, 0.305, B + 0.006, -0.13));
  const valve = valveBlock(mats);
  valve.position.set(0.305, B + 0.012, -0.185);
  pneumatics.add(valve);
  pneumatics.add(cyl(0.03, 0.032, 0.008, mats.graphite, 20, 0.305, B + 0.016, -0.055));
  const frl = new THREE.Group();
  frl.position.set(0.305, B + 0.02, -0.055);
  frl.add(cyl(0.026, 0.026, 0.07, mats.offWhite, 20, 0, 0.047, 0));
  frl.add(cyl(0.023, 0.023, 0.035, mats.glassClear, 20, 0, 0.013, 0));
  frl.add(cyl(0.03, 0.03, 0.012, mats.bluePlastic, 20, 0, 0.085, 0));
  frl.add(cyl(0.022, 0.022, 0.028, mats.graphite, 18, 0, 0.104, 0));
  frl.add(cyl(0.027, 0.027, 0.018, mats.blackPlastic, 18, 0, 0.126, 0));
  frl.add(cyl(0.008, 0.008, 0.016, mats.chrome, 12, 0.028, 0.09, 0, { rotZ: Math.PI / 2 }));
  pneumatics.add(frl);
  g.add(pneumatics);

  /* gantry with pneumatic drill head over the process position */
  const frame = new THREE.Group();
  frame.name = `${code}-processing-head`;
  frame.add(rb(0.14, 0.012, 0.06, 0.003, mats.aluDark, 0, B + 0.006, 0.21));
  for (const sx of [-1, 1]) {
    frame.add(cyl(0.0065, 0.0065, 0.34, mats.chrome, 16, sx * 0.05, B + 0.182, 0.21));
    frame.add(cyl(0.012, 0.012, 0.016, mats.aluDark, 16, sx * 0.05, B + 0.022, 0.21));
    frame.add(cyl(0.0105, 0.0105, 0.014, mats.aluDark, 16, sx * 0.05, B + 0.338, 0.21));
  }
  frame.add(rb(0.12, 0.024, 0.14, 0.005, mats.alu, 0, B + 0.36, 0.15));
  frame.add(box(0.05, 0.002, 0.03, mats.hazard, 0, B + 0.373, 0.2));
  frame.add(cyl(0.03, 0.034, 0.008, mats.aluDark, 24, 0, B + 0.351, 0.105));

  const drill = pneumaticCylinder(mats, { len: 0.13, r: 0.021, stroke: DRILL_TRAVEL });
  drill.rotation.x = Math.PI;
  drill.position.set(0, B + 0.358, 0.105);
  frame.add(drill);

  const drillHead = new THREE.Group();
  drillHead.name = `${code}-processing-drill-head`;
  drillHead.position.set(0, DRILL_REST_Y, 0.105);
  drillHead.add(rb(0.09, 0.022, 0.075, 0.004, mats.aluDark, 0, 0, 0));
  drillHead.add(rb(0.06, 0.006, 0.05, 0.002, mats.steel, 0, 0.014, 0));
  const spindle = new THREE.Group();
  spindle.add(cyl(0.02, 0.024, 0.018, mats.chrome, 20, 0, -0.019, 0));
  spindle.add(cyl(0.006, 0.0025, 0.012, mats.steel, 14, 0, -0.034, 0));
  spindle.add(box(0.014, 0.003, 0.003, mats.chrome, 0.011, -0.019, 0));
  drillHead.add(spindle);
  const spindleLed = box(0.006, 0.004, 0.002, mats.ledOff, 0.028, 0.002, 0.0382);
  drillHead.add(spindleLed);
  frame.add(drillHead);
  g.add(frame);

  /* part-present sensor and rotary home sensor */
  const sensorArm = new THREE.Group();
  sensorArm.name = `${code}-processing-sensor-arm`;
  sensorArm.add(cyl(0.006, 0.008, 0.19, mats.aluDark, 12, 0, B + 0.095, -0.19));
  sensorArm.add(cyl(0.014, 0.014, 0.008, mats.graphite, 14, 0, B + 0.004, -0.19));
  sensorArm.add(box(0.014, 0.008, 0.09, mats.aluDark, 0, B + 0.19, -0.145));
  g.add(sensorArm);
  const partSensor = sensorBeam(mats, 0, B + 0.165, -0.108);
  partSensor.children[1].material = mats.ledGreen;
  g.add(partSensor);

  g.add(cyl(0.005, 0.006, 0.086, mats.aluDark, 10, -0.198, B + 0.043, 0));
  g.add(cyl(0.012, 0.012, 0.006, mats.graphite, 12, -0.198, B + 0.003, 0));
  const homeSensor = sensorBeam(mats, -0.198, B + 0.09, 0);
  homeSensor.children[1].material = mats.ledGreen;
  homeSensor.rotation.y = Math.PI;
  g.add(homeSensor);

  /* local PLC box */
  const plc = new THREE.Group();
  plc.name = `${code}-processing-plc`;
  plc.position.set(-0.225, B, 0.02);
  plc.add(rb(0.07, 0.05, 0.09, 0.004, mats.graphite, 0, 0.031, 0));
  plc.add(rb(0.074, 0.006, 0.094, 0.003, mats.aluDark, 0, 0.059, 0));
  for (let i = 0; i < 3; i++) {
    plc.add(cyl(0.0035, 0.0035, 0.003, [mats.ledGreen, mats.ledAmber, mats.ledOff][i], 10, -0.0365, 0.031, -0.02 + i * 0.02, { rotZ: Math.PI / 2 }));
  }
  g.add(plc);

  /* safety light curtain posts */
  for (const sz of [-1, 1]) {
    g.add(rb(0.04, 0.008, 0.04, 0.002, mats.aluDark, -0.33, B + 0.004, sz * 0.22));
    g.add(box(0.042, 0.0015, 0.042, mats.hazard, -0.33, B + 0.009, sz * 0.22));
    g.add(cyl(0.0095, 0.011, 0.3, mats.yellow, 16, -0.33, B + 0.164, sz * 0.22));
    g.add(cyl(0.0115, 0.0115, 0.012, mats.blackPlastic, 16, -0.33, B + 0.318, sz * 0.22));
    g.add(cyl(0.0075, 0.0075, 0.008, mats.ledRed, 12, -0.33, B + 0.328, sz * 0.22));
  }

  const light = stackLight(mats);
  g.add(rb(0.06, 0.008, 0.06, 0.002, mats.aluDark, 0.34, B + 0.004, 0.19));
  light.group.position.set(0.34, B + 0.008, 0.19);
  g.add(light.group);

  /* hoses and cables, anchored on fittings */
  g.add(hose([0.305, B + 0.155, -0.055], [0.305, B + 0.11, -0.17], 0.0042, mats.blueTube, 0.045, 0.012));
  g.add(tube([[0.322, B + 0.104, -0.16], [0.346, B + 0.115, -0.07], [0.35, B + 0.1, 0.0], [0.325, B + 0.095, 0.045], [0.3, B + 0.092, 0.057]], 0.0042, mats.blueTube, 22, 7));
  g.add(tube([[0.29, B + 0.104, -0.16], [0.255, B + 0.125, -0.07], [0.235, B + 0.1, 0.01], [0.25, B + 0.095, 0.045], [0.262, B + 0.092, 0.057]], 0.0042, mats.blueTube, 22, 7));
  g.add(tube([[0.33, B + 0.112, -0.18], [0.35, B + 0.18, -0.06], [0.34, B + 0.27, 0.04], [0.26, B + 0.33, 0.09], [0.12, B + 0.34, 0.105], [0.035, B + 0.332, 0.105]], 0.0042, mats.blueTube, 30, 7));
  g.add(tube([[0.285, B + 0.112, -0.18], [0.30, B + 0.17, -0.04], [0.28, B + 0.23, 0.06], [0.19, B + 0.27, 0.10], [0.09, B + 0.262, 0.108], [0.03, B + 0.258, 0.105]], 0.0042, mats.blueTube, 30, 7));
  g.add(box(0.016, 0.007, 0.02, mats.aluDark, 0.26, B + 0.3445, 0.09));
  g.add(box(0.016, 0.007, 0.02, mats.aluDark, 0.12, B + 0.3465, 0.105));
  g.add(tube([[0.0, B + 0.19, -0.125], [0.02, B + 0.21, -0.17], [0.12, B + 0.09, -0.205], [0.2, B + 0.045, -0.21], [0.1, B + 0.02, -0.225], [-0.05, B + 0.016, -0.215], [-0.16, B + 0.016, -0.15], [-0.21, B + 0.02, -0.06], [-0.238, B + 0.03, -0.005]], 0.0028, mats.blackCable, 34, 6));
  g.add(tube([[-0.198, B + 0.055, 0.014], [-0.206, B + 0.025, 0.02], [-0.214, B + 0.012, 0.008], [-0.24, B + 0.016, -0.004]], 0.0028, mats.blackCable, 12, 6));
  g.add(tube([[0.245, B + 0.026, -0.005], [0.19, B + 0.02, -0.12], [0.1, B + 0.016, -0.2], [-0.02, B + 0.014, -0.212], [-0.13, B + 0.014, -0.17], [-0.2, B + 0.016, -0.09], [-0.236, B + 0.026, -0.03]], 0.003, mats.blackCable, 30, 6));
  g.add(box(0.008, 0.008, 0.014, mats.aluDark, 0.1, B + 0.008, -0.2, { rotY: 0.5 }));
  g.add(box(0.008, 0.008, 0.014, mats.aluDark, -0.13, B + 0.008, -0.17, { rotY: -0.5 }));

  g.add(nameplate(mats, renderer, code, "PROCESSAMENTO"));

  let index = 0;
  const partLed = partSensor.children[1];
  const homeLed = homeSensor.children[1];
  const ctl = {
    apply(action, p) {
      if (action !== "rotate") return;
      const rot = clamp01((p - 0.38) / 0.62);
      table.rotation.y = -index * (Math.PI / 2) - easeInOut(rot) * (Math.PI / 2);

      const q = clamp01(p / 0.38);
      const k = q < 0.45 ? easeInOut(q / 0.45) : q < 0.6 ? 1 : 1 - easeInOut((q - 0.6) / 0.4);
      drill.setExtension(k * DRILL_TRAVEL);
      drillHead.position.y = DRILL_REST_Y - k * DRILL_TRAVEL;
      spindle.rotation.y = k * 16;
      spindleLed.material = k > 0.03 ? mats.ledBlue : mats.ledOff;

      const rotating = rot > 0.001 && rot < 0.999;
      homeLed.material = !rotating && index % 4 === 0 ? mats.ledGreen : mats.ledOff;
      partLed.material = !rotating && index % 2 === 0 ? mats.ledGreen : mats.ledOff;
    },
    commit(action) {
      if (action !== "rotate") return;
      index++;
      homeLed.material = index % 4 === 0 ? mats.ledGreen : mats.ledOff;
      partLed.material = index % 2 === 0 ? mats.ledGreen : mats.ledOff;
    },
    reset() {
      index = 0;
      table.rotation.y = 0;
      drill.setExtension(0);
      drillHead.position.y = DRILL_REST_Y;
      spindle.rotation.y = 0;
      spindleLed.material = mats.ledOff;
      homeLed.material = mats.ledGreen;
      partLed.material = mats.ledGreen;
    },
  };

  return { group: g, height: 0.3, ctl, light };
}

function createAssemblyBase(mats) {
  const g = new THREE.Group();
  g.name = "assembly-base";
  g.add(cyl(0.041, 0.043, 0.025, mats.offWhite, 28, 0, 0.0125, 0));
  g.add(cyl(0.043, 0.043, 0.005, mats.steel, 28, 0, 0.0025, 0));
  g.add(cyl(0.034, 0.034, 0.004, mats.steel, 28, 0, 0.027, 0));
  g.add(cyl(0.024, 0.026, 0.01, mats.aluDark, 24, 0, 0.034, 0));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0014, 6, 28), mats.chrome);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.039;
  g.add(ring);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(cyl(0.003, 0.003, 0.0012, mats.graphite, 12, Math.cos(a) * 0.029, 0.0294, Math.sin(a) * 0.029));
  }
  g.add(box(0.007, 0.005, 0.01, mats.pinkPlastic, 0.034, 0.029, 0));
  return g;
}

function createAssemblyCap(mats) {
  const g = new THREE.Group();
  g.name = "assembly-cap";
  g.add(cyl(0.031, 0.031, 0.016, mats.pinkPlastic, 26, 0, 0.008, 0));
  g.add(cyl(0.032, 0.032, 0.004, mats.steel, 26, 0, 0.002, 0));
  g.add(cyl(0.013, 0.014, 0.006, mats.chrome, 20, 0, 0.019, 0));
  g.add(box(0.008, 0.006, 0.012, mats.pinkPlastic, 0.028, 0.009, 0));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.001, 5, 26), mats.orangePlastic);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.0164;
  g.add(rim);
  return g;
}

function buildAssembly(mats, renderer, code) {
  const g = new THREE.Group();
  g.add(tslotBase(mats));
  const B = 0.036;
  const px = 0.02;
  const pressZ = -0.035;
  const feedZ = 0.045;
  const magX = px - 0.14;
  const baseMagX = -0.25;
  const baseMagZ = -0.16;
  const BASE_MAG_Y = B + 0.04;
  const BASE_MAG_PITCH = 0.045;
  const CAP_MAG_Y = B + 0.14;
  const CAP_MAG_PITCH = 0.022;
  const rb = (w, h, d, r, mat, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  for (const sz of [-1, 1]) {
    g.add(rb(0.045, 0.5, 0.045, 0.006, mats.alu, px, B + 0.25, sz * 0.21));
    g.add(box(0.008, 0.43, 0.012, mats.graphite, px - 0.023, B + 0.255, sz * 0.21));
    g.add(rb(0.12, 0.018, 0.12, 0.004, mats.aluDark, px, B + 0.018, sz * 0.21));
    g.add(box(0.012, 0.14, 0.036, mats.aluDark, px - 0.04, B + 0.08, sz * 0.21, { rotZ: -0.5 }));
    for (const dx of [-0.04, 0.04]) {
      g.add(cyl(0.005, 0.005, 0.006, mats.chrome, 6, px + dx, B + 0.03, sz * 0.21));
    }
  }
  g.add(rb(0.17, 0.052, 0.47, 0.008, mats.alu, px, B + 0.505, 0));
  g.add(rb(0.15, 0.014, 0.25, 0.003, mats.graphite, px, B + 0.472, 0));
  g.add(rb(0.1, 0.006, 0.035, 0.002, mats.hazard, px - 0.02, B + 0.534, 0.215));

  const press = pneumaticCylinder(mats, { len: 0.3, r: 0.028, stroke: 0.05 });
  press.rotation.x = Math.PI;
  press.position.set(px, B + 0.47, pressZ);
  g.add(press);
  g.add(cyl(0.04, 0.04, 0.016, mats.aluDark, 22, px, B + 0.463, pressZ));
  g.add(cyl(0.029, 0.029, 0.026, mats.bluePlastic, 22, px, B + 0.39, pressZ));

  const feeder = pneumaticCylinder(mats, { len: 0.27, r: 0.022, stroke: 0.07 });
  feeder.rotation.x = Math.PI;
  feeder.position.set(px, B + 0.47, feedZ);
  g.add(feeder);
  g.add(cyl(0.031, 0.031, 0.014, mats.aluDark, 20, px, B + 0.463, feedZ));
  g.add(cyl(0.023, 0.023, 0.022, mats.bluePlastic, 20, px, B + 0.4, feedZ));

  for (const z of [pressZ, feedZ]) {
    for (const sx of [-1, 1]) {
      g.add(cyl(0.006, 0.006, 0.29, mats.chrome, 16, px + sx * 0.043, B + 0.285, z));
      g.add(cyl(0.012, 0.012, 0.022, mats.aluDark, 16, px + sx * 0.043, B + 0.43, z));
      g.add(cyl(0.011, 0.011, 0.016, mats.aluDark, 16, px + sx * 0.043, B + 0.14, z));
    }
  }

  const pressHead = new THREE.Group();
  pressHead.name = "assembly-press-head";
  pressHead.position.set(px, B + 0.167, pressZ);
  pressHead.add(rb(0.14, 0.026, 0.12, 0.004, mats.aluDark, 0, 0, 0));
  pressHead.add(rb(0.09, 0.008, 0.08, 0.002, mats.steel, 0, 0.017, 0));
  for (const sx of [-1, 1]) {
    pressHead.add(cyl(0.013, 0.013, 0.046, mats.aluDark, 16, sx * 0.043, 0.008, 0));
  }
  pressHead.add(cyl(0.022, 0.025, 0.02, mats.chrome, 24, 0, -0.009, 0));
  pressHead.add(cyl(0.015, 0.015, 0.003, mats.rubber, 20, 0, -0.02, 0));
  g.add(pressHead);

  const feederHead = new THREE.Group();
  feederHead.name = "assembly-feeder-head";
  feederHead.position.set(px, B + 0.2, feedZ);
  feederHead.add(rb(0.12, 0.024, 0.1, 0.004, mats.aluDark, 0, 0, 0));
  for (const sx of [-1, 1]) {
    feederHead.add(cyl(0.011, 0.011, 0.042, mats.aluDark, 16, sx * 0.043, 0.006, 0));
  }
  feederHead.add(cyl(0.018, 0.02, 0.02, mats.chrome, 22, 0, -0.016, 0));
  feederHead.add(cyl(0.013, 0.013, 0.003, mats.rubber, 18, 0, -0.027, 0));
  g.add(feederHead);

  g.add(rb(0.23, 0.02, 0.25, 0.004, mats.aluDark, px, B + 0.022, 0));
  g.add(rb(0.15, 0.012, 0.13, 0.003, mats.steel, px, B + 0.038, pressZ));
  g.add(cyl(0.048, 0.052, 0.008, mats.graphite, 28, px, B + 0.047, pressZ));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(cyl(0.0035, 0.0035, 0.014, mats.chrome, 14, px + Math.cos(a) * 0.055, B + 0.055, pressZ + Math.sin(a) * 0.055));
  }

  const basePart = createAssemblyBase(mats);
  basePart.name = "assembly-magazine-base-1";
  basePart.position.set(baseMagX, BASE_MAG_Y, baseMagZ);
  g.add(basePart);

  const magazineBases = [basePart];
  for (let i = 1; i < 5; i++) {
    const base = createAssemblyBase(mats);
    base.name = `assembly-magazine-base-${i + 1}`;
    base.position.set(baseMagX, BASE_MAG_Y + i * BASE_MAG_PITCH, baseMagZ);
    magazineBases.push(base);
    g.add(base);
  }
  g.add(box(0.115, 0.008, 0.115, mats.aluDark, baseMagX, BASE_MAG_Y - 0.004, baseMagZ));
  g.add(box(0.11, 0.24, 0.004, mats.glassClear, baseMagX, B + 0.14, baseMagZ - 0.053));
  for (const sx of [-1, 1]) {
    g.add(cyl(0.003, 0.003, 0.25, mats.chrome, 12, baseMagX + sx * 0.057, B + 0.145, baseMagZ + 0.054));
  }
  g.add(rb(0.125, 0.01, 0.125, 0.003, mats.aluDark, baseMagX, B + 0.275, baseMagZ));
  g.add(box(0.055, 0.008, 0.004, mats.hazard, baseMagX, B + 0.282, baseMagZ + 0.064));

  const baseFeedX = pneumaticCylinder(mats, { len: 0.1, r: 0.018, stroke: 0.27, compactRod: true });
  baseFeedX.rotation.z = -Math.PI / 2;
  baseFeedX.position.set(baseMagX - 0.11, B + 0.06, baseMagZ);
  g.add(baseFeedX);
  g.add(rb(0.06, 0.028, 0.085, 0.003, mats.aluDark, baseMagX - 0.085, B + 0.04, baseMagZ));
  const basePusherX = new THREE.Group();
  basePusherX.name = "assembly-base-pusher-x";
  basePusherX.position.set(baseMagX - 0.052, B + 0.06, baseMagZ);
  basePusherX.add(rb(0.008, 0.035, 0.075, 0.002, mats.offWhite, 0, 0, 0));
  basePusherX.add(box(0.004, 0.028, 0.06, mats.rubber, 0.006, 0, 0));
  g.add(basePusherX);

  const baseFeedZ = pneumaticCylinder(mats, { len: 0.07, r: 0.016, stroke: 0.125 });
  baseFeedZ.rotation.x = Math.PI / 2;
  baseFeedZ.position.set(px + 0.11, B + 0.06, baseMagZ - 0.085);
  g.add(baseFeedZ);
  g.add(rb(0.05, 0.03, 0.07, 0.003, mats.aluDark, px + 0.11, B + 0.04, baseMagZ - 0.065));
  const basePusherZ = new THREE.Group();
  basePusherZ.name = "assembly-base-pusher-z";
  basePusherZ.position.set(px, B + 0.06, baseMagZ - 0.052);
  basePusherZ.add(rb(0.075, 0.035, 0.008, 0.002, mats.offWhite, 0, 0, 0));
  basePusherZ.add(box(0.06, 0.028, 0.004, mats.rubber, 0, 0, 0.006));
  g.add(basePusherZ);

  const shuttle = new THREE.Group();
  shuttle.name = "assembly-shuttle";
  shuttle.position.set(px, B + 0.072, feedZ);
  shuttle.add(rb(0.09, 0.01, 0.12, 0.002, mats.aluDark, 0, 0, 0));
  shuttle.add(box(0.012, 0.012, 0.1, mats.chrome, -0.034, 0.008, 0));
  shuttle.add(box(0.012, 0.012, 0.1, mats.chrome, 0.034, 0.008, 0));
  g.add(shuttle);

  const shuttleCylinder = pneumaticCylinder(mats, { len: 0.1, r: 0.016, stroke: 0.07 });
  shuttleCylinder.rotation.x = -Math.PI / 2;
  shuttleCylinder.position.set(px, B + 0.064, 0.145);
  g.add(shuttleCylinder);
  g.add(rb(0.06, 0.024, 0.05, 0.003, mats.aluDark, px, B + 0.047, 0.13));

  const transfer = pneumaticCylinder(mats, { len: 0.1, r: 0.014, stroke: 0.14 });
  transfer.rotation.z = -Math.PI / 2;
  transfer.position.set(magX - 0.11, B + 0.14, feedZ);
  g.add(transfer);
  g.add(rb(0.055, 0.026, 0.07, 0.003, mats.aluDark, magX - 0.08, B + 0.125, feedZ));
  const transferHead = new THREE.Group();
  transferHead.name = "assembly-transfer-head";
  transferHead.position.set(magX - 0.04, B + 0.15, feedZ);
  transferHead.add(rb(0.008, 0.03, 0.06, 0.002, mats.offWhite, 0, 0, 0));
  transferHead.add(box(0.004, 0.024, 0.048, mats.rubber, 0.006, 0, 0));
  g.add(transferHead);

  const capPart = createAssemblyCap(mats);
  capPart.name = "assembly-magazine-cap-1";
  capPart.position.set(magX, CAP_MAG_Y, feedZ);
  g.add(capPart);

  const magazineCaps = [capPart];
  for (let i = 1; i < 5; i++) {
    const cap = createAssemblyCap(mats);
    cap.name = `assembly-magazine-cap-${i + 1}`;
    cap.position.set(magX, CAP_MAG_Y + i * CAP_MAG_PITCH, feedZ);
    magazineCaps.push(cap);
    g.add(cap);
  }
  g.add(box(0.09, 0.008, 0.085, mats.aluDark, magX, CAP_MAG_Y - 0.004, feedZ));
  g.add(box(0.004, 0.13, 0.085, mats.glassClear, magX - 0.047, B + 0.2, feedZ));
  g.add(box(0.09, 0.13, 0.004, mats.glassClear, magX, B + 0.2, feedZ - 0.041));
  g.add(box(0.09, 0.13, 0.004, mats.glassClear, magX, B + 0.2, feedZ + 0.041));
  for (const sx of [-1, 1]) {
    g.add(cyl(0.003, 0.003, 0.14, mats.chrome, 12, magX + sx * 0.047, B + 0.2, feedZ + 0.042));
  }
  g.add(rb(0.105, 0.01, 0.1, 0.003, mats.aluDark, magX, B + 0.272, feedZ));
  g.add(box(0.05, 0.008, 0.004, mats.hazard, magX, B + 0.279, feedZ + 0.052));

  const pusher = pneumaticCylinder(mats, { len: 0.11, r: 0.02, stroke: 0.09 });
  pusher.rotation.z = Math.PI / 2;
  pusher.position.set(0.185, B + 0.065, pressZ);
  g.add(pusher);
  g.add(rb(0.07, 0.03, 0.075, 0.004, mats.aluDark, 0.175, B + 0.035, pressZ));
  g.add(cyl(0.025, 0.025, 0.024, mats.aluDark, 16, 0.148, B + 0.065, pressZ, { rotZ: Math.PI / 2 }));
  const paddle = rb(0.012, 0.045, 0.065, 0.003, mats.offWhite, px + 0.072, B + 0.075, pressZ);
  paddle.add(box(0.006, 0.035, 0.052, mats.rubber, -0.008, 0, 0));
  g.add(paddle);

  g.add(rb(0.23, 0.012, 0.14, 0.003, mats.aluDark, -0.145, B + 0.014, pressZ));
  g.add(rb(0.21, 0.006, 0.12, 0.002, mats.rubber, -0.145, B + 0.023, pressZ));
  for (const sx of [-1, 1]) {
    g.add(box(0.21, 0.024, 0.006, mats.alu, -0.145, B + 0.033, pressZ + sx * 0.06));
  }

  const baseSensor = sensorBeam(mats, px + 0.103, B + 0.077, pressZ);
  baseSensor.children[1].material = mats.ledGreen;
  const capSensor = sensorBeam(mats, px - 0.096, B + 0.105, feedZ);
  capSensor.children[1].material = mats.ledBlue;
  const shuttleSensor = sensorBeam(mats, px + 0.098, B + 0.091, pressZ + 0.04);
  shuttleSensor.children[1].material = mats.ledBlue;
  g.add(baseSensor, capSensor, shuttleSensor);
  g.add(box(0.018, 0.062, 0.018, mats.aluDark, px + 0.103, B + 0.057, pressZ));
  g.add(box(0.018, 0.064, 0.018, mats.aluDark, px - 0.096, B + 0.083, feedZ));
  g.add(box(0.018, 0.06, 0.018, mats.aluDark, px + 0.098, B + 0.069, pressZ + 0.04));

  const limitSwitch = new THREE.Group();
  limitSwitch.position.set(px + 0.092, B + 0.146, pressZ);
  limitSwitch.add(rb(0.028, 0.034, 0.022, 0.003, mats.graphite, 0, 0, 0));
  limitSwitch.add(cyl(0.006, 0.006, 0.012, mats.steel, 12, -0.018, 0.012, 0, { rotZ: Math.PI / 2 }));
  const limitLed = cyl(0.004, 0.004, 0.005, mats.ledOff, 10, 0, 0.022, 0);
  limitSwitch.add(limitLed);
  g.add(limitSwitch);

  const frl = new THREE.Group();
  frl.position.set(0.29, B, -0.2);
  frl.add(rb(0.09, 0.026, 0.065, 0.003, mats.aluDark, 0, 0.035, 0));
  frl.add(cyl(0.021, 0.021, 0.07, mats.offWhite, 18, -0.026, 0.078, 0));
  frl.add(cyl(0.019, 0.019, 0.055, mats.offWhite, 18, 0.01, 0.078, 0));
  frl.add(cyl(0.016, 0.016, 0.04, mats.glassClear, 20, 0.01, 0.082, 0));
  frl.add(cyl(0.022, 0.022, 0.008, mats.graphite, 18, -0.026, 0.112, 0));
  frl.add(cyl(0.022, 0.022, 0.008, mats.graphite, 18, 0.01, 0.108, 0));
  g.add(frl);

  const valve = valveBlock(mats);
  valve.position.set(0.285, B, 0.12);
  g.add(valve);
  const valve2 = valveBlock(mats);
  valve2.position.set(0.285, B, 0.22);
  g.add(valve2);
  g.add(rb(0.17, 0.035, 0.19, 0.004, mats.aluDark, 0.285, B + 0.007, 0.17));
  g.add(hose([0.26, B + 0.08, -0.2], [0.26, B + 0.08, 0.08], 0.0055, mats.blueTube, 0.04));
  g.add(hose([0.285, B + 0.1, 0.1], [px + 0.02, B + 0.42, pressZ], 0.0042, mats.blueTube, 0.07));
  g.add(hose([0.3, B + 0.11, 0.1], [px + 0.045, B + 0.29, pressZ], 0.0042, mats.blueTube, 0.07));
  g.add(hose([0.255, B + 0.1, 0.14], [px + 0.03, B + 0.42, feedZ], 0.0042, mats.blueTube, 0.06));
  g.add(hose([0.285, B + 0.11, 0.2], [px + 0.035, B + 0.09, 0.14], 0.0042, mats.blueTube, 0.06));
  g.add(hose([0.3, B + 0.11, 0.24], [0.18, B + 0.09, pressZ], 0.0042, mats.blueTube, 0.06));
  g.add(hose([0.3, B + 0.04, 0.12], [0.3, B + 0.04, -0.3], 0.0055, mats.blackCable, 0.03));
  g.add(box(0.045, 0.025, 0.23, mats.graphite, 0.34, B + 0.035, 0.02));
  g.add(hose([0.34, B + 0.05, -0.1], [0.34, B + 0.05, 0.27], 0.004, mats.blackCable, 0.02));

  const light = stackLight(mats);
  light.group.position.set(0.33, B, -0.12);
  g.add(light.group);
  g.add(nameplate(mats, renderer, code, "MONTAGEM"));

  const seg = (p, a, b) => easeInOut(clamp01((p - a) / (b - a)));
  const stages = ["CARREGANDO BASE", "ALIMENTANDO", "POSICIONANDO", "PRENSANDO", "VERIFICANDO", "EXPULSANDO"];
  const completed = [];
  let cycles = 0;
  let activeBase = null;
  let activeCap = null;
  let stage = -1;
  let hmiRef = null;

  const setHmi = (h) => {
    hmiRef = h;
  };

  function prepareCycle() {
    if (cycles >= magazineBases.length || cycles >= magazineCaps.length) return false;
    activeBase = magazineBases[cycles];
    activeBase.visible = true;
    activeBase.position.set(baseMagX, BASE_MAG_Y, baseMagZ);
    activeCap = magazineCaps[cycles];
    activeCap.visible = true;
    activeCap.position.set(magX, CAP_MAG_Y, feedZ);
    stage = -1;
    return true;
  }

  function refreshSensors(pressing = false, transferring = false) {
    const baseAtFixture = activeBase
      && Math.abs(activeBase.position.x - px) < 0.012
      && Math.abs(activeBase.position.z - pressZ) < 0.012;
    baseSensor.children[1].material = baseAtFixture ? mats.ledGreen : mats.ledOff;
    capSensor.children[1].material = activeCap && pForSensorActive ? mats.ledBlue : mats.ledOff;
    shuttleSensor.children[1].material = transferring ? mats.ledBlue : mats.ledOff;
    limitLed.material = pressing ? mats.ledRed : mats.ledOff;
  }

  let pForSensorActive = false;

  const ctl = {
    apply(action, p) {
      if (action !== "assemble") return;
      if (cycles >= magazineBases.length || cycles >= magazineCaps.length) {
        light.red.material = mats.ledRed;
        light.amber.material = mats.ledOff;
        light.green.material = mats.ledOff;
        hmiRef?.draw("MAGAZINE VAZIO", "error");
        return { stop: "MAGAZINE VAZIO", message: "Magazine de bases ou tampas vazio · programa interrompido" };
      }
      if (!activeBase || !activeCap) prepareCycle();
      if (!activeBase || !activeCap) return;

      const baseMoveX = seg(p, 0, 0.12);
      const baseMoveZ = seg(p, 0.1, 0.24);
      const baseFeedXExtension = baseMoveX * (1 - seg(p, 0.26, 0.38));
      const baseFeedZExtension = baseMoveZ * (1 - seg(p, 0.32, 0.44));
      const capTransfer = seg(p, 0.24, 0.38);
      const transferMove = capTransfer * (1 - seg(p, 0.42, 0.54));
      const feed = seg(p, 0.32, 0.46) * (1 - seg(p, 0.52, 0.64));
      const shuttleMove = seg(p, 0.46, 0.6) * (1 - seg(p, 0.9, 1));
      const pressMove = seg(p, 0.58, 0.72) * (1 - seg(p, 0.76, 0.84));
      const eject = seg(p, 0.82, 0.94) * (1 - seg(p, 0.96, 1));
      const baseEject = seg(p, 0.82, 0.94);
      const capDrop = seg(p, 0.32, 0.46) * 0.057 + pressMove * 0.006;
      const capSlide = seg(p, 0.46, 0.6);
      const baseStackDrop = seg(p, 0.12, 0.24);
      const capStackDrop = seg(p, 0.38, 0.5);
      for (let i = cycles + 1; i < magazineBases.length; i++) {
        magazineBases[i].position.set(
          baseMagX,
          BASE_MAG_Y + (i - cycles - baseStackDrop) * BASE_MAG_PITCH,
          baseMagZ
        );
      }
      for (let i = cycles + 1; i < magazineCaps.length; i++) {
        magazineCaps[i].position.set(
          magX,
          CAP_MAG_Y + (i - cycles - capStackDrop) * CAP_MAG_PITCH,
          feedZ
        );
      }
      baseFeedX.setExtension(baseFeedXExtension);
      baseFeedZ.setExtension(baseFeedZExtension);
      basePusherX.position.x = baseMagX - 0.052 + baseFeedXExtension * 0.27;
      basePusherZ.position.z = baseMagZ - 0.052 + baseFeedZExtension * 0.125;

      transfer.setExtension(transferMove);
      feeder.setExtension(feed);
      shuttleCylinder.setExtension(shuttleMove);
      press.setExtension(pressMove);
      pusher.setExtension(eject);
      transferHead.position.x = magX - 0.04 + transferMove * 0.14;
      feederHead.position.y = B + 0.2 - feed * 0.07;
      pressHead.position.y = B + 0.167 - pressMove * 0.05;
      shuttle.position.z = feedZ - shuttleMove * (feedZ - pressZ);
      activeCap.position.set(
        magX + capTransfer * (px - magX) - baseEject * 0.14,
        CAP_MAG_Y - capDrop,
        feedZ - capSlide * (feedZ - pressZ)
      );
      activeBase.position.set(
        baseMagX + baseMoveX * (px - baseMagX) - baseEject * 0.14,
        BASE_MAG_Y,
        baseMagZ + baseMoveZ * (pressZ - baseMagZ)
      );
      paddle.position.x = px + 0.072 - eject * 0.13;
      pForSensorActive = p > 0.32 && p < 0.64;
      refreshSensors(pressMove > 0.35, shuttleMove > 0.1 && shuttleMove < 0.95);

      const nextStage = p < 0.24 ? 0 : p < 0.46 ? 1 : p < 0.58 ? 2 : p < 0.76 ? 3 : p < 0.82 ? 4 : 5;
      if (nextStage !== stage) {
        stage = nextStage;
        hmiRef?.draw(stages[stage], stage === 4 ? "done" : "running");
      }
      light.red.material = mats.ledOff;
      light.amber.material = stage < 3 ? mats.ledAmber : mats.ledOff;
      light.green.material = stage >= 3 ? mats.ledGreen : mats.ledOff;
    },
    commit(action) {
      if (action !== "assemble" || !activeBase || !activeCap || cycles >= magazineBases.length || cycles >= magazineCaps.length) return;
      const finished = new THREE.Group();
      finished.name = `assembly-finished-${cycles + 1}`;
      const finishedBase = createAssemblyBase(mats);
      const finishedCap = createAssemblyCap(mats);
      finished.add(finishedBase, finishedCap);
      finishedCap.position.y = 0.04;
      finished.position.set(px - 0.13 - completed.length * 0.078, B + 0.025, pressZ);
      g.add(finished);
      completed.push(finished);
      activeBase.visible = false;
      activeCap.visible = false;
      activeBase = null;
      activeCap = null;
      cycles += 1;
      for (let i = cycles; i < magazineBases.length; i++) {
        magazineBases[i].position.set(baseMagX, BASE_MAG_Y + (i - cycles) * BASE_MAG_PITCH, baseMagZ);
      }
      for (let i = cycles; i < magazineCaps.length; i++) {
        magazineCaps[i].position.set(magX, CAP_MAG_Y + (i - cycles) * CAP_MAG_PITCH, feedZ);
      }
      paddle.position.x = px + 0.072;
      refreshSensors();
      light.green.material = cycles < magazineCaps.length ? mats.ledGreen : mats.ledOff;
      light.amber.material = cycles < magazineCaps.length ? mats.ledAmber : mats.ledOff;
      light.red.material = cycles >= magazineCaps.length ? mats.ledRed : mats.ledOff;
      hmiRef?.draw(
        cycles >= magazineCaps.length ? "MAGAZINE VAZIO" : `MONTAGEM ${cycles}/${magazineCaps.length}`,
        cycles >= magazineCaps.length ? "error" : "done"
      );
    },
    reset() {
      for (const part of completed) g.remove(part);
      completed.length = 0;
      cycles = 0;
      activeBase = null;
      activeCap = null;
      stage = -1;
      pForSensorActive = false;
      magazineBases.forEach((base, i) => {
        base.visible = true;
        base.position.set(baseMagX, BASE_MAG_Y + i * BASE_MAG_PITCH, baseMagZ);
      });
      magazineCaps.forEach((cap, i) => {
        cap.visible = true;
        cap.position.set(magX, CAP_MAG_Y + i * CAP_MAG_PITCH, feedZ);
      });
      press.setExtension(0);
      transfer.setExtension(0);
      feeder.setExtension(0);
      shuttleCylinder.setExtension(0);
      pusher.setExtension(0);
      baseFeedX.setExtension(0);
      baseFeedZ.setExtension(0);
      transferHead.position.x = magX - 0.04;
      pressHead.position.y = B + 0.167;
      feederHead.position.y = B + 0.2;
      shuttle.position.z = feedZ;
      basePusherX.position.x = baseMagX - 0.052;
      basePusherZ.position.z = baseMagZ - 0.052;
      paddle.position.x = px + 0.072;
      refreshSensors();
      light.red.material = mats.ledOff;
      light.amber.material = mats.ledAmber;
      light.green.material = mats.ledOff;
    },
    setHmi,
  };

  ctl.reset();

  return { group: g, height: 0.56, ctl, light, persistResult: true };
}

function buildStorage(mats, renderer, code) {
  const g = new THREE.Group();
  g.add(tslotBase(mats));
  const B = 0.036;

  const rx = 0.0;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      g.add(box(0.026, 0.52, 0.026, mats.alu, rx + sx * 0.19, B + 0.26, sz * 0.19));
    }
  }
  const levels = [0.1, 0.27, 0.44];
  let storePart = null;
  let storeBaseY = 0;
  levels.forEach((y, idx) => {
    g.add(box(0.42, 0.012, 0.42, mats.alu, rx, B + y, 0));
    if (idx < 2) {
      for (let i = 0; i < 3; i++) {
        const t = createTray(mats);
        t.scale.setScalar(0.9);
        t.rotation.y = Math.PI / 2;
        t.position.set(rx - 0.12 + i * 0.12, B + y + 0.013, idx === 0 ? 0.05 : -0.03);
        g.add(t);
      }
    } else {
      const p = createPuck(mats, 0.05, 0.03);
      p.position.set(rx - 0.08, B + y + 0.021, 0);
      g.add(p);
      const p2 = createPuck(mats, 0.05, 0.03);
      p2.position.set(rx + 0.06, B + y + 0.021, 0.06);
      g.add(p2);
      storePart = p2;
      storeBaseY = B + y + 0.021;
    }
  });

  const valve = valveBlock(mats);
  valve.position.set(0.3, B, 0.16);
  g.add(valve);
  g.add(hose([0.3, B + 0.09, 0.18], [-0.19, B + 0.2, 0.19], 0.0042, mats.blueTube, 0.06));
  g.add(hose([0.3, B + 0.05, 0.2], [0.3, B + 0.05, 0.26], 0.0055, mats.blackCable, 0.02));

  const light = stackLight(mats);
  light.group.position.set(0.32, B, -0.2);
  g.add(light.group);
  g.add(nameplate(mats, renderer, code, "ARMAZENAGEM"));

  const ctl = {
    apply(action, p) {
      if (action !== "store" || !storePart) return;
      const k = easeInOut(clamp01(p / 0.72));
      storePart.position.z = 0.06 + k * 0.07;
      storePart.position.y = storeBaseY;
      light.amber.material = p < 0.75 ? mats.ledAmber : mats.ledGreen;
    },
    reset() {
      if (storePart) storePart.position.set(0.06, storeBaseY, 0.06);
      light.amber.material = mats.ledAmber;
    },
  };

  return { group: g, height: 0.5, ctl, light };
}

function buildConveyorStation(mats, renderer, code) {
  const g = new THREE.Group();
  g.add(tslotBase(mats));
  const B = 0.036;

  const length = 0.84;
  const width = 0.27;
  const ENTRY_Z = 0.4;
  const conveyor = new THREE.Group();
  conveyor.position.set(0, B, 0);

  conveyor.add(box(width + 0.06, 0.024, length, mats.graphite, 0, 0.012, 0));
  for (const sx of [-1, 1]) {
    conveyor.add(box(0.035, 0.03, length, mats.alu, (sx * (width + 0.055)) / 2, 0.045, 0));
    const railStart = -length / 2;
    const railEnd = sx === -1 ? ENTRY_Z - 0.07 : length / 2;
    conveyor.add(
      box(
        0.01,
        0.05,
        railEnd - railStart,
        mats.aluDark,
        (sx * (width + 0.02)) / 2,
        0.075,
        (railStart + railEnd) / 2
      )
    );
  }

  const tex = mats.textures.belt.clone();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, length / 0.14);
  tex.needsUpdate = true;
  const beltMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.88,
    metalness: 0.04,
    color: 0x2f8b57,
  });
  const belt = new THREE.Mesh(new THREE.PlaneGeometry(width, length), beltMat);
  belt.rotation.x = -Math.PI / 2;
  belt.position.y = 0.06;
  belt.receiveShadow = true;
  conveyor.add(belt);
  conveyor.add(box(width - 0.02, 0.002, length - 0.08, mats.rubber, 0, 0.025, 0));

  for (const z of [-length / 2, length / 2]) {
    conveyor.add(
      cyl(0.03, 0.03, width, mats.steel, 16, 0, 0.06, z, { rotZ: Math.PI / 2 })
    );
  }
  g.add(conveyor);

  const SENSOR_Z = 0.32;
  const SENSOR_HALF = 0.05;
  const FEED_GAP = 0.14;
  const MAX_PIECES = 5;
  const BIN_CAP = 3;
  const LOT_SIZE = 3 * BIN_CAP; // one full set of ramps: 3 pieces per type
  const MAG_X = -0.32;
  const MAG_Z = 0.15;
  const MAG_PIECE_Y = 0.027;
  const MAG_PITCH = 0.095;
  const MAG_STACK_PITCH = 0.029;
  const MAG_COLS = BIN_CAP;
  const FEED_X = -0.2225;
  const FEED_Z0 = 0.015;
  const FEED_Y = B + 0.06;
  const BELT_MIN = -length / 2;
  const PIECE_Y = 0.071;
  const RETURN_Y = 0.037;
  const returnCurve = new THREE.CurvePath();
  returnCurve.add(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, PIECE_Y, BELT_MIN),
    new THREE.Vector3(0, PIECE_Y, BELT_MIN - 0.09),
    new THREE.Vector3(0, RETURN_Y, BELT_MIN - 0.09),
    new THREE.Vector3(0, RETURN_Y, BELT_MIN)
  ));
  returnCurve.add(new THREE.LineCurve3(
    new THREE.Vector3(0, RETURN_Y, BELT_MIN),
    new THREE.Vector3(0, RETURN_Y, ENTRY_Z)
  ));
  returnCurve.add(new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, RETURN_Y, ENTRY_Z),
    new THREE.Vector3(0, RETURN_Y, ENTRY_Z + 0.09),
    new THREE.Vector3(0, PIECE_Y, ENTRY_Z + 0.09),
    new THREE.Vector3(0, PIECE_Y, ENTRY_Z)
  ));
  const returnLength = returnCurve.getLength();
  const SORT_PIECE_H = 0.022;
  const SORT_PIECE_PITCH = 0.029;
  const BIN_X = 0.32;
  const RAMP_X = 0.245;
  const RAMP_LEN = 0.22;
  const RAMP_THICK = 0.006;
  const RAMP_ANGLE = -0.18;
  const RAMP_ENTRY_X = 0.12;
  const RAMP_Y =
    B + 0.06 -
    Math.tan(RAMP_ANGLE) * (RAMP_ENTRY_X - RAMP_X) -
    RAMP_THICK / (2 * Math.cos(RAMP_ANGLE));
  const rampSupportY = (x) =>
    RAMP_Y +
    Math.tan(RAMP_ANGLE) * (x - RAMP_X) +
    RAMP_THICK / (2 * Math.cos(RAMP_ANGLE)) -
    B;
  const BIN_Y = rampSupportY(BIN_X) + SORT_PIECE_H / 2;

  const TYPES = ["metal", "colored", "black"];
  const TYPE_LABEL = { metal: "METÁLICA", colored: "PLÁSTICA COLORIDA", black: "PLÁSTICA PRETA" };
  const RAMP_LABEL = { metal: "RAMPA 1", colored: "RAMPA 2", black: "RAMPA 3" };
  const RAMP = {
    metal: { z: 0.12, color: mats.bluePlastic, label: "METÁLICAS", sub: "RAMPA 1" },
    colored: { z: -0.04, color: mats.orangePlastic, label: "COLORIDAS", sub: "RAMPA 2" },
    black: { z: -0.2, color: mats.blackPlastic, label: "PRETAS", sub: "RAMPA 3" },
  };

  const magazine = new THREE.Group();
  magazine.name = `${code}-conveyor-magazine`;
  magazine.position.set(MAG_X, B + 0.036, MAG_Z);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      magazine.add(box(0.024, 0.036, 0.024, mats.aluDark, sx * 0.04, -0.018, sz * 0.118));
    }
  }
  magazine.add(box(0.11, 0.012, 0.29, mats.aluDark, 0, 0.006, 0));

  const acrylic = new THREE.MeshPhysicalMaterial({
    color: 0xd7e6ea,
    metalness: 0,
    roughness: 0.08,
    transparent: true,
    opacity: 0.3,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tubeBottom = MAG_PIECE_Y - 0.008;
  const tubeH = 0.086;
  for (const [row, type] of TYPES.entries()) {
    const z = (row - 1) * MAG_PITCH;
    magazine.add(cyl(0.046, 0.046, 0.012, mats.graphite, 24, 0, 0.01, z));
    magazine.add(cyl(0.045, 0.045, 0.003, RAMP[type].color, 24, 0, 0.014, z));
    const tube = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.042,
        0.042,
        tubeH,
        24,
        1,
        true,
        Math.PI / 2 + 0.32,
        Math.PI * 2 - 0.64
      ),
      acrylic
    );
    tube.name = `${code}-magazine-tube-${type}`;
    tube.position.set(0, tubeBottom + tubeH / 2, z);
    magazine.add(tube);
    magazine.add(cyl(0.046, 0.046, 0.012, mats.graphite, 24, 0, 0.11, z));
  }

  const magazinePieces = TYPES.map((type, row) =>
    Array.from({ length: MAG_COLS }, (_, col) => {
      const piece = createSortPuck(mats, 0.032, 0.022);
      piece.name = `${code}-magazine-${type}-${col + 1}`;
      piece.userData.setType(type);
      piece.position.set(0, MAG_PIECE_Y + col * MAG_STACK_PITCH, (row - 1) * MAG_PITCH);
      magazine.add(piece);
      return piece;
    })
  );

  const chuteAngle = Math.atan2(0.004, 0.085);
  for (const row of TYPES.keys()) {
    g.add(
      box(
        0.11,
        0.004,
        0.072,
        mats.alu,
        MAG_X + 0.04,
        B + 0.05,
        MAG_Z + (row - 1) * MAG_PITCH,
        { rotZ: chuteAngle }
      )
    );
  }

  const infeedLength = ENTRY_Z - FEED_Z0;
  const infeed = new THREE.Group();
  infeed.name = `${code}-conveyor-infeed`;
  infeed.add(box(0.08, 0.018, infeedLength, mats.aluDark, FEED_X, FEED_Y - 0.009, (FEED_Z0 + ENTRY_Z) / 2));
  const feederBelt = new THREE.Mesh(new THREE.PlaneGeometry(0.068, infeedLength), beltMat);
  feederBelt.rotation.x = -Math.PI / 2;
  feederBelt.position.set(FEED_X, FEED_Y, (FEED_Z0 + ENTRY_Z) / 2);
  feederBelt.receiveShadow = true;
  infeed.add(feederBelt);
  for (const sx of [-1, 1]) {
    infeed.add(box(0.006, 0.018, infeedLength, mats.alu, FEED_X + sx * 0.037, FEED_Y + 0.009, (FEED_Z0 + ENTRY_Z) / 2));
  }
  for (const z of [FEED_Z0, ENTRY_Z]) {
    infeed.add(cyl(0.018, 0.018, 0.075, mats.steel, 16, FEED_X, FEED_Y - 0.018, z, { rotZ: Math.PI / 2 }));
  }
  for (const z of [0.08, 0.28]) {
    infeed.add(box(0.06, 0.042, 0.05, mats.aluDark, FEED_X, B + 0.021, z));
  }
  g.add(infeed);

  g.add(box(0.31, 0.004, 0.055, mats.alu, -0.135, B + 0.058, ENTRY_Z));
  for (const sz of [-1, 1]) {
    g.add(box(0.31, 0.012, 0.004, mats.alu, -0.135, B + 0.064, ENTRY_Z + sz * 0.031));
  }

  const magazinePlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.075),
    makePlateMaterial(renderer, "MAGAZINE", "9 PEÇAS")
  );
  magazinePlate.scale.setScalar(0.4);
  magazinePlate.position.set(MAG_X, B + 0.105, MAG_Z + 0.146);
  g.add(magazinePlate);
  g.add(magazine);

  // three lateral ramps, each with a colour code and an end stop
  for (const type of TYPES) {
    const ramp = RAMP[type];
    const z = ramp.z;
    g.add(box(RAMP_LEN, RAMP_THICK, 0.08, mats.alu, RAMP_X, RAMP_Y, z, { rotZ: RAMP_ANGLE }));
    for (const sz of [-1, 1]) {
      g.add(
        box(RAMP_LEN, 0.018, 0.004, mats.alu, RAMP_X, RAMP_Y + 0.012, z + sz * 0.042, {
          rotZ: RAMP_ANGLE,
        })
      );
    }
    g.add(
      box(0.2, 0.004, 0.005, ramp.color, RAMP_X, RAMP_Y + 0.005, z - 0.043, { rotZ: RAMP_ANGLE })
    );
    g.add(box(0.04, 0.08, 0.09, mats.aluDark, 0.375, B + 0.04, z));
  }

  // diverter gantry shared by the three pushers
  g.add(box(0.05, 0.018, 0.52, mats.alu, 0.3, B + 0.18, 0));
  for (const sz of [-1, 1]) {
    g.add(box(0.03, 0.18, 0.03, mats.aluDark, 0.375, B + 0.09, sz * 0.24));
    g.add(box(0.08, 0.02, 0.03, mats.aluDark, 0.34, B + 0.171, sz * 0.24));
  }

  const pushers = {};
  for (const type of TYPES) {
    const z = RAMP[type].z;
    const piston = pneumaticCylinder(mats, { len: 0.1, r: 0.018, stroke: 0.12 });
    piston.rotation.z = Math.PI / 2;
    piston.position.set(0.23, B + 0.16, z);
    g.add(piston);
    g.add(box(0.05, 0.02, 0.03, mats.aluDark, 0.265, B + 0.17, z));
    const paddle = box(0.012, 0.11, 0.06, mats.yellow, 0.124, B + 0.115, z);
    g.add(paddle);
    pushers[type] = { piston, paddle };
  }

  // ramp nameplates above each pusher
  for (const type of TYPES) {
    const ramp = RAMP[type];
    g.add(box(0.004, 0.05, 0.1, mats.aluDark, 0.302, B + 0.215, ramp.z));
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.075),
      makePlateMaterial(renderer, ramp.label, ramp.sub)
    );
    plate.scale.setScalar(0.42);
    plate.position.set(0.2995, B + 0.222, ramp.z);
    plate.rotation.y = -Math.PI / 2;
    g.add(plate);
  }

  // sensor gate at the infeed: inductive (metal) and reflective (colour) heads
  const gate = { leds: {}, beam: null };
  for (const [kind, sx] of [
    ["metal", -1],
    ["color", 1],
  ]) {
    const head = new THREE.Group();
    head.add(box(0.03, 0.05, 0.03, mats.graphite, 0, 0, 0));
    const faceMat = kind === "metal" ? mats.bluePlastic : mats.glassClear;
    head.add(
      cyl(0.009, 0.009, 0.004, faceMat, 12, -sx * 0.017, 0, 0, { rotZ: Math.PI / 2 })
    );
    const led = cyl(0.0045, 0.0045, 0.006, mats.ledOff, 8, 0, 0.028, 0);
    head.add(led);
    const sensorX = kind === "metal" ? 0.155 : 0.19;
    head.position.set(sx * sensorX, B + 0.115, SENSOR_Z);
    g.add(head);
    g.add(box(0.014, 0.11, 0.014, mats.aluDark, sx * sensorX, B + 0.055, SENSOR_Z));
    g.add(box(0.05, 0.012, 0.05, mats.aluDark, sx * sensorX, B + 0.006, SENSOR_Z));
    gate.leds[kind] = led;
  }

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x49f08a,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const beam = box(0.34, 0.0025, 0.0025, beamMat, 0, B + 0.082, SENSOR_Z, {
    cast: false,
    receive: false,
  });
  beam.visible = false;
  g.add(beam);
  gate.beam = beam;

  const sensorLabel = (text, sub, sx) => {
    const sensorX = text === "INDUTIVO" ? 0.155 : 0.19;
    g.add(box(0.01, 0.03, 0.01, mats.aluDark, sx * sensorX, B + 0.16, SENSOR_Z));
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.075),
      makePlateMaterial(renderer, text, sub)
    );
    plate.scale.setScalar(0.34);
    plate.position.set(sx * (sensorX + 0.009), B + 0.185, SENSOR_Z);
    plate.rotation.y = (sx * Math.PI) / 2;
    g.add(plate);
  };
  sensorLabel("INDUTIVO", "METAL", -1);
  sensorLabel("ÓPTICO", "COR", 1);

  const valve = valveBlock(mats);
  valve.position.set(0.31, B, 0.32);
  g.add(valve);
  g.add(hose([0.31, B + 0.09, 0.3], [0.3, B + 0.18, 0.24], 0.0042, mats.blueTube, 0.04, 0.01));
  g.add(hose([0.31, B + 0.09, 0.34], [0.23, B + 0.16, 0.12], 0.0042, mats.blueTube, 0.06, 0.02));
  g.add(hose([0.31, B + 0.05, 0.36], [0.36, B + 0.01, 0.24], 0.0055, mats.blackCable, 0.02));

  const light = stackLight(mats);
  light.group.position.set(-0.32, B, -0.2);
  g.add(light.group);
  g.add(nameplate(mats, renderer, code, "TRANSFERÊNCIA"));

  // pucks are pooled: continuous infeed reuses them instead of allocating geometry
  const pool = [];
  for (let i = 0; i < 16; i++) {
    const mesh = createSortPuck(mats, 0.032, 0.022);
    mesh.visible = false;
    mesh.userData.inUse = false;
    conveyor.add(mesh);
    pool.push(mesh);
  }

  let pieces = [];
  let bins = { metal: [], colored: [], black: [] };
  let feedIndex = 0;
  let fed = 0;
  let sinceFeed = 0;
  let beltOffset = 0;
  let sort = null;
  let beltStep = null;
  let scanKey = "";
  let hmiRef = null;
  let transfer = null;
  let magazineDrops = [];

  const SORT_TYPE = { sortMetal: "metal", sortColor: "colored", sortBlack: "black" };
  const isSort = (action) => Object.prototype.hasOwnProperty.call(SORT_TYPE, action);
  // reach of the paddle around the ramp centre: piece radius + half paddle depth
  const SORT_WINDOW = 0.06;
  const SORT_ALIGN = 0.012;
  // belt catch-up is speed limited so a piece found late in the block never snaps
  const SORT_CATCH_SPEED = 0.5; // m/s
  const SORT_BLOCK_SECONDS = 3.0; // duration of the sort blocks in blocklab
  const BELT_BLOCK_SECONDS = 3.4; // duration of the belt block in blocklab

  const setHmi = (h) => {
    hmiRef = h;
  };

  function spawn(type, z, existingMesh = null) {
    const mesh = existingMesh || pool.find((m) => !m.userData.inUse);
    if (!mesh) return null;
    mesh.userData.inUse = true;
    mesh.visible = true;
    mesh.userData.setType(type);
    mesh.position.set(0, PIECE_Y, z);
    const piece = { mesh, type, z, classified: false, returning: false, returnDistance: 0 };
    pieces.push(piece);
    return piece;
  }

  function takeMagazinePiece(type, animate = true) {
    const stock = magazinePieces[TYPES.indexOf(type)];
    const piece = stock.find((p) => p.visible);
    if (!piece) return null;
    const source = {
      x: MAG_X + piece.position.x,
      y: 0.036 + piece.position.y,
      z: MAG_Z + piece.position.z,
    };
    piece.visible = false;
    let lowering = false;
    for (const item of stock) {
      if (item === piece) {
        lowering = true;
        continue;
      }
      if (!lowering || !item.visible) continue;
      if (animate) {
        magazineDrops.push({ piece: item, from: item.position.y, to: item.position.y - MAG_STACK_PITCH, t: 0 });
      } else {
        item.position.y -= MAG_STACK_PITCH;
      }
    }
    return source;
  }

  function restoreMagazine() {
    magazinePieces.forEach((row, rowIndex) => row.forEach((piece, col) => {
      piece.visible = true;
      piece.position.set(0, MAG_PIECE_Y + col * MAG_STACK_PITCH, (rowIndex - 1) * MAG_PITCH);
    }));
  }

  function feed() {
    if (fed >= LOT_SIZE || transfer) return;
    if (pieces.length >= MAX_PIECES - 1) return;
    if (pieces.some((p) => p.z > ENTRY_Z - 0.12)) return;
    const type = TYPES[feedIndex % TYPES.length];
    const mesh = pool.find((m) => !m.userData.inUse);
    if (!mesh) return;
    const source = takeMagazinePiece(type);
    if (!source) return;
    mesh.userData.inUse = true;
    mesh.visible = true;
    mesh.userData.setType(type);
    mesh.position.set(source.x, source.y, source.z);
    const row = TYPES.indexOf(type);
    const z = MAG_Z + (row - 1) * MAG_PITCH;
    const feederY = FEED_Y - B + 0.011;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(source.x, source.y, source.z),
      new THREE.Vector3(FEED_X, feederY, z),
      new THREE.Vector3(FEED_X, feederY, ENTRY_Z - 0.03),
      new THREE.Vector3(-0.08, PIECE_Y, ENTRY_Z),
      new THREE.Vector3(0, PIECE_Y, ENTRY_Z),
    ], false, "centripetal");
    transfer = { type, mesh, curve, length: curve.getLength(), distance: 0 };
    feedIndex += 1;
    sinceFeed = 0;
    hmiRef?.draw(`ALIMENTANDO · ${TYPE_LABEL[type]}`, "running");
  }

  function advanceFeeder(travel) {
    if (!travel) return;
    const seconds = travel / 0.25;
    magazineDrops = magazineDrops.filter((drop) => {
      drop.t += seconds;
      const k = easeInOut(clamp01(drop.t / 0.14));
      drop.piece.position.y = drop.from + (drop.to - drop.from) * k;
      return drop.t < 0.14;
    });
    if (!transfer) return;
    transfer.distance = Math.min(transfer.length, transfer.distance + travel);
    const k = transfer.distance / transfer.length;
    transfer.mesh.position.copy(transfer.curve.getPointAt(k));
    if (k < 1) return;
    const { type, mesh } = transfer;
    transfer = null;
    spawn(type, ENTRY_Z, mesh);
    fed += 1;
    sinceFeed = 0;
    updateSensor();
  }

  const lotDone = () => fed >= LOT_SIZE && pieces.length === 0;

  function updateSensor() {
    const active =
      pieces.find((p) => !p.returning && Math.abs(p.z - SENSOR_Z) <= SENSOR_HALF) || null;
    const metalOn = !!active && active.type === "metal";
    const reflectOn = !!active && active.type !== "black";
    gate.leds.metal.material = metalOn ? mats.ledBlue : mats.ledOff;
    gate.leds.color.material = reflectOn ? mats.ledGreen : mats.ledOff;
    gate.beam.visible = !!active;
    gate.beam.material.color.set(reflectOn ? 0x49f08a : 0xff5a4a);
    if (active) {
      if (active.type !== scanKey) {
        scanKey = active.type;
        active.classified = true;
        hmiRef?.draw(`${TYPE_LABEL[active.type]} · ${RAMP_LABEL[active.type]}`, "running");
      }
    } else if (scanKey) {
      scanKey = "";
    }
  }

  function advanceReturn(piece, travel) {
    piece.returnDistance = Math.max(0, Math.min(returnLength, piece.returnDistance + travel));
    const point = returnCurve.getPointAt(piece.returnDistance / returnLength);
    piece.z = point.z;
    piece.mesh.position.y = point.y;
    piece.mesh.position.z = point.z;
    if (piece.returnDistance === 0 || piece.returnDistance === returnLength) {
      const atEntry = piece.returnDistance === returnLength;
      piece.returning = false;
      piece.z = atEntry ? ENTRY_Z : BELT_MIN;
      piece.mesh.position.y = PIECE_Y;
      piece.mesh.position.z = piece.z;
    }
  }

  function moveBelt(delta) {
    if (!delta) return;
    beltOffset += delta;
    sinceFeed = Math.max(0, sinceFeed + delta);
    for (let i = pieces.length - 1; i >= 0; i--) {
      const p = pieces[i];
      if (p.returning) {
        advanceReturn(p, delta);
        continue;
      }
      p.z -= delta;
      if (p.z > ENTRY_Z) p.z = ENTRY_Z;
      if (p.z < BELT_MIN) {
        const overflow = BELT_MIN - p.z;
        p.z = BELT_MIN;
        p.returning = true;
        p.returnDistance = 0;
        advanceReturn(p, overflow);
      } else {
        p.mesh.position.y = PIECE_Y;
        p.mesh.position.z = p.z;
      }
    }
    if (sinceFeed >= FEED_GAP) feed();
    updateSensor();
    tex.offset.y = -(beltOffset / 0.14) % 1;
  }

  function divert(piece, type) {
    const bin = bins[type];
    bin.push(piece);
    piece.mesh.position.set(BIN_X, BIN_Y + (bin.length - 1) * SORT_PIECE_PITCH, RAMP[type].z);
    if (bin.length > BIN_CAP) {
      const old = bin.shift();
      old.mesh.visible = false;
      old.mesh.userData.inUse = false;
    }
    bin.forEach((p, i) => {
      p.mesh.position.set(BIN_X, BIN_Y + i * SORT_PIECE_PITCH, RAMP[type].z);
    });
    const idx = pieces.indexOf(piece);
    if (idx >= 0) pieces.splice(idx, 1);
  }

  function findSortTarget(type) {
    const zRamp = RAMP[type].z;
    let target = null;
    let best = SORT_WINDOW;
    // a piece already within the paddle's reach is caught even if slightly past the ramp
    for (const p of pieces) {
      if (p.returning || p.type !== type) continue;
      const d = Math.abs(p.z - zRamp);
      if (d <= best) {
        best = d;
        target = p;
      }
    }
    if (target) return target;
    best = Infinity;
    for (const p of pieces) {
      if (p.returning || p.type !== type) continue;
      const d = p.z - zRamp;
      if (d > SORT_WINDOW && d < best) {
        best = d;
        target = p;
      }
    }
    return target;
  }

  function beginSort(action) {
    const type = SORT_TYPE[action];
    sort = { action, type, target: findSortTarget(type), alignP: null, lastP: 0, lastMoveP: 0 };
  }

  function endSort() {
    if (!sort) return;
    const { target, type } = sort;
    if (target && target.mesh.userData.inUse && Math.abs(target.z - RAMP[type].z) < SORT_ALIGN) {
      divert(target, type);
    }
    sort = null;
  }

  function applySort(action, p) {
    if (!sort || sort.action !== action) beginSort(action);
    const zRamp = RAMP[sort.type].z;
    const ap = Math.min(p, 0.92);
    const moveDp = Math.max(0, ap - sort.lastMoveP);
    const maxStep = SORT_CATCH_SPEED * SORT_BLOCK_SECONDS * moveDp;
    let moved = 0;

    if (!sort.target) {
      // search at a steady pace; pieces fed during the block are acquired on the fly
      const step = Math.min((0.45 * moveDp) / 0.68, maxStep);
      if (step > 0) {
        moved = step;
        moveBelt(step);
      }
      sort.target = findSortTarget(sort.type);
    } else {
      // bring the piece to the ramp at a bounded speed: a piece only found near the
      // end of the block no longer teleports the whole belt in a couple of frames
      const remaining = sort.target.z - zRamp;
      if (Math.abs(remaining) > 0.0005) {
        const step = Math.max(-maxStep, Math.min(maxStep, remaining));
        if (step !== 0) {
          moved = step;
          moveBelt(step);
        }
      }
      if (sort.alignP === null && Math.abs(sort.target.z - zRamp) < SORT_ALIGN) {
        sort.alignP = Math.max(0.68, p);
      }
    }
    sort.lastMoveP = ap;
    const dp = Math.max(0, p - sort.lastP);
    sort.lastP = p;
    // the feeder keeps its own pace; stalling it with the belt made every next piece
    // arrive at the very end of its block
    advanceFeeder(Math.max(Math.abs(moved), 0.25 * dp * SORT_BLOCK_SECONDS));

    const target = sort.target;
    const aligned = !!target && Math.abs(target.z - zRamp) < SORT_ALIGN;
    // the paddle only strokes once the puck sits under it
    const pushStart = aligned ? Math.min(sort.alignP ?? 1, 0.92) : 1.01;
    const pushP = pushStart < 1 ? clamp01((p - pushStart) / Math.max(0.08, 1 - pushStart)) : 0;
    const k =
      pushP < 0.28
        ? easeInOut(pushP / 0.28)
        : pushP < 0.72
          ? 1
          : 1 - easeInOut((pushP - 0.72) / 0.28);
    const rig = pushers[sort.type];
    rig.piston.setExtension(k);
    rig.paddle.position.x = 0.124 - k * 0.12;

    if (target) {
      const slide = clamp01((pushP - 0.36) / 0.36);
      if (slide > 0) {
        const e = easeInOut(slide);
        target.mesh.position.x = RAMP_ENTRY_X + e * (BIN_X - RAMP_ENTRY_X);
        target.mesh.position.y = rampSupportY(target.mesh.position.x) + SORT_PIECE_H / 2;
        target.mesh.position.z = RAMP[sort.type].z;
        target.z = RAMP[sort.type].z;
      } else {
        target.mesh.position.x = k * RAMP_ENTRY_X;
      }
    }
  }

  function reset() {
    for (const type of TYPES) {
      pushers[type].piston.setExtension(0);
      pushers[type].paddle.position.x = 0.124;
      bins[type].forEach((p) => {
        p.mesh.visible = false;
        p.mesh.userData.inUse = false;
      });
    }
    pieces.forEach((p) => {
      p.mesh.visible = false;
      p.mesh.userData.inUse = false;
    });
    if (transfer) {
      transfer.mesh.visible = false;
      transfer.mesh.userData.inUse = false;
      transfer = null;
    }
    pieces = [];
    magazineDrops = [];
    bins = { metal: [], colored: [], black: [] };
    beltOffset = 0;
    sinceFeed = 0;
    feedIndex = 1;
    fed = 1;
    sort = null;
    beltStep = null;
    scanKey = "";
    tex.offset.y = 0;
    gate.leds.metal.material = mats.ledOff;
    gate.leds.color.material = mats.ledOff;
    gate.beam.visible = false;
    restoreMagazine();
    takeMagazinePiece("metal", false);
    spawn("metal", ENTRY_Z);
    updateSensor();
  }

  const ctl = {
    apply(action, p) {
      if (action === "belt" || isSort(action)) {
        if (lotDone()) {
          return {
            stop: "LOTE CONCLUÍDO",
            message: "Lote concluído · todas as peças separadas",
            kind: "done",
          };
        }
      }
      if (action === "belt") {
        if (!beltStep) beltStep = { last: 0 };
        const dp = Math.max(0, p - beltStep.last);
        const delta = dp * 0.5;
        beltStep.last = p;
        if (delta > 0) moveBelt(delta);
        advanceFeeder(Math.max(delta, 0.25 * dp * BELT_BLOCK_SECONDS));
      } else if (isSort(action)) {
        applySort(action, p);
      }
    },
    commit(action) {
      if (action === "belt") {
        beltStep = null;
      } else if (isSort(action)) {
        endSort();
      }
    },
    reset,
    setHmi,
  };

  reset();

  return { group: g, height: 0.27, ctl, light, persistResult: true };
}

/* ------------------------------------------------------------------ */
/* bench                                                               */
/* ------------------------------------------------------------------ */

function buildBench(mats, renderer, { length, stationZs, codes, types }) {
  const g = new THREE.Group();
  const bodyW = 0.8;

  // plinth + top band
  g.add(box(bodyW, 0.1, length, mats.whitePaint, 0, 0.1, 0));
  g.add(box(bodyW, 0.3, length, mats.whitePaint, 0, 0.75, 0));
  g.add(box(bodyW - 0.06, 0.03, length - 0.06, mats.graphite, 0, 0.17, 0));
  g.add(box(0.06, 0.84, length, mats.whitePaint, 0.36, 0.48, 0));
  g.add(box(bodyW, 0.84, 0.035, mats.whitePaint, 0, 0.48, -length / 2 + 0.0175));
  g.add(box(bodyW, 0.84, 0.035, mats.whitePaint, 0, 0.48, length / 2 - 0.0175));

  if (stationZs.length > 0) {
    for (let i = 1; i < stationZs.length; i++) {
      const z = (stationZs[i - 1] + stationZs[i]) / 2;
      g.add(box(bodyW - 0.08, 0.44, 0.03, mats.offWhite, 0, 0.39, z));
    }
  }

  // closed cabinet doors on the aisle side, one per station module
  const doorZ = [-length / 2 + 0.03];
  for (let i = 1; i < stationZs.length; i++) {
    doorZ.push((stationZs[i - 1] + stationZs[i]) / 2);
  }
  doorZ.push(length / 2 - 0.03);
  for (let i = 1; i < doorZ.length; i++) {
    const z0 = doorZ[i - 1] + 0.014;
    const z1 = doorZ[i] - 0.014;
    if (z1 - z0 < 0.05) continue;
    g.add(box(0.03, 0.41, z1 - z0, mats.whitePaint, -0.385, 0.395, (z0 + z1) / 2));
  }

  for (const z of stationZs) {
    // drives leaning inside the open compartment
    for (const dz of [-0.19, 0.19]) {
      const d = box(0.2, 0.16, 0.12, mats.lightGrey, 0.12, 0.3, z + dz);
      d.rotation.x = -0.32;
      g.add(d);
      const front = box(0.16, 0.1, 0.01, mats.darkGrey, 0.02, 0.31, z + dz);
      front.rotation.x = -0.32;
      g.add(front);
      const cable = hose(
        [0.0, 0.24, z + dz],
        [-0.16, 0.03, z + dz + 0.02],
        0.006,
        mats.blackCable,
        0.05
      );
      g.add(cable);
    }
  }

  // worktop
  g.add(box(0.86, 0.045, length, mats.benchTop, 0, 0.9225, 0));
  for (const sx of [-1, 1]) {
    g.add(box(0.035, 0.05, length, mats.alu, sx * 0.43, 0.9, 0));
  }

  // feet
  for (let i = 0; i <= Math.round(length / 1.8); i++) {
    const z = -length / 2 + 0.12 + (i * (length - 0.24)) / Math.max(1, Math.round(length / 1.8));
    for (const sx of [-1, 1]) {
      g.add(box(0.07, 0.05, 0.07, mats.blackPlastic, sx * 0.3, 0.025, z));
    }
  }

  // control panels + status
  const hmis = [];
  stationZs.forEach((z, i) => {
    const panel = new THREE.Group();
    panel.position.set(-0.41, 0.72, z);
    panel.add(box(0.03, 0.32, 0.3, mats.offWhite, 0, 0, 0));

    const buttons = [
      [mats.greenPlastic, -0.1],
      [mats.senaiRed, -0.035],
      [mats.yellow, 0.03],
      [mats.blackPlastic, 0.095],
    ];
    for (const [mat, dz] of buttons) {
      const b = cyl(0.016, 0.016, 0.012, mat, 14, -0.02, -0.055, dz, {
        rotZ: Math.PI / 2,
      });
      panel.add(b);
    }

    // mode selector
    const selector = cyl(0.017, 0.017, 0.012, mats.lightGrey, 14, -0.02, 0.0, -0.11, {
      rotZ: Math.PI / 2,
    });
    panel.add(selector);

    // emergency stop
    const estopBase = box(0.02, 0.07, 0.07, mats.yellow, -0.018, 0.0, 0.12);
    panel.add(estopBase);
    const estop = cyl(0.028, 0.024, 0.02, mats.redPaint, 16, -0.04, 0.0, 0.12, {
      rotZ: Math.PI / 2,
    });
    panel.add(estop);

    // station plate
    g.add(panel);

    const hmi = createHmi(mats, renderer, codes[i], types[i], z);
    g.add(hmi.root);
    hmis.push(hmi);
  });

  // air preparation unit on the back of the bench
  const frl = new THREE.Group();
  frl.position.set(0.3, 0.0, length / 2 - 0.4);
  frl.add(box(0.09, 0.1, 0.06, mats.graphite, 0, 1.02, 0));
  frl.add(cyl(0.035, 0.035, 0.14, mats.offWhite, 16, 0, 0.88, 0));
  frl.add(cyl(0.032, 0.032, 0.02, mats.bluePlastic, 16, 0, 0.79, 0));
  frl.add(cyl(0.04, 0.04, 0.02, mats.offWhite, 16, 0, 1.1, 0, { rotX: Math.PI / 2 }));
  const frlPipe = hose(
    [0.3, 1.11, length / 2 - 0.4],
    [0.22, 4.9, length / 2 - 0.9],
    0.012,
    mats.blueTube,
    0
  );
  g.add(frl, frlPipe);

  // power cables dropping to the floor
  for (const z of [-length / 3, length / 3]) {
    const cable = hose(
      [0.12, 0.15, z],
      [0.32, 0.02, z + 0.4],
      0.009,
      mats.blackCable,
      0.06
    );
    g.add(cable);
  }

  return { group: g, hmis };
}

/* ------------------------------------------------------------------ */
/* assembly                                                            */
/* ------------------------------------------------------------------ */

const INFO = {
  distribution: {
    name: "Estação de Distribuição",
    type: "Pneumática",
    desc: "Retira a peça do magazine de coluna com cilindro de ejeção e a deposita na rampa acumuladora. Um sensor indutivo confirma cada peça liberada e um sensor óptico no fim da rampa indica quando a calha está cheia.",
    tech: [
      "Cilindro duplo efeito",
      "Válvula 5/2",
      "Sensor indutivo",
      "Sensor óptico reflexivo",
      "Magazine tubular transparente",
      "Rampa acumuladora",
    ],
    tip: "Cada comando de ejeção libera uma peça do magazine e empurra a fila na rampa, que acumula as 8 peças. O sensor indutivo acende a cada peça na saída e o óptico no fim da rampa indica calha cheia. Quando o magazine esvazia, o programa para e as peças permanecem na rampa.",
  },
  test: {
    name: "Estação de Teste",
    type: "Pneumática",
    desc: "Prensa pneumática que verifica a montagem da peça. O cilindro desce sob pressão controlada e a altura final é conferida por sensores.",
    tech: ["Prensa pneumática", "Válvula reguladora", "Sensores de posição"],
    tip: "A prensa desce até encostar na peça do ninho. Os sensores confirmam o posicionamento e o fim do curso durante o teste.",
  },
  processing: {
    name: "Estação de Processamento",
    type: "Eletropneumática",
    desc: "Mesa rotativa indexada em quatro dispositivos com cabeçote pneumático de usinagem, sensor de peça e atuador rotativo com sensor de origem. A cada ciclo o cabeçote processa a peça na posição de trabalho e a mesa gira 90°.",
    tech: ["Atuador rotativo", "Mesa indexada 4 posições", "Cabeçote de usinagem pneumático", "Sensor de peça", "Sensor de origem"],
    tip: "O cabeçote desce sobre a peça, o sensor confirma a presença e a mesa gira 90° a cada comando, levando as peças ao próximo dispositivo. A cortina de luz protege o acesso.",
  },
  assembly: {
    name: "Estação de Montagem",
    type: "Eletropneumática",
    desc: "Célula de montagem com magazines de bases e tampas, alimentadores de dois eixos, escapador, shuttle de posicionamento, prensa e expulsor lateral. Sensores confirmam cada etapa e os magazines transparentes fornecem cinco conjuntos por ciclo.",
    tech: ["Magazine de 5 bases", "Magazine de 5 tampas", "Alimentador de 2 eixos", "Escapador linear", "Shuttle linear", "Prensa pneumática", "Sensores de posição", "Expulsor lateral"],
    tip: "O alimentador retira uma base do magazine e a posiciona no ninho. Em seguida, o escapador transfere a tampa, o shuttle a alinha, a prensa assenta o conjunto e o expulsor o envia para a bandeja. Ao usar as cinco bases e tampas, o programa é interrompido até a reposição.",
  },
  storage: {
    name: "Estação de Armazenagem",
    type: "Pneumática",
    desc: "Estante de três níveis que recebe e organiza as bandejas produzidas. O fluxo é controlado por sensores de nível e pelo CLP da bancada.",
    tech: ["Estante 3 níveis", "Sensores de nível", "Bandejas octogonais"],
    tip: "As peças ficam apoiadas nas prateleiras; o comando apenas desloca a peça para a posição de armazenagem, sem tirá-la do nível.",
  },
  conveyor: {
    name: "Estação de Transferência",
    type: "Sensoriamento",
    desc: "Esteira com triagem por material e três magazines tubulares laterais: três metálicas, três plásticas coloridas e três pretas. As peças saem uma por vez pela base, percorrem um alimentador lateral e entram na esteira. Um sensor indutivo identifica o metal e um sensor óptico reflexivo distingue o plástico colorido do preto. Três desviadores laterais encaminham cada peça para a rampa correspondente.",
    tech: ["3 magazines tubulares", "Alimentador lateral", "Esteira transportadora", "Sensor indutivo", "Sensor óptico reflexivo", "3 cilindros de desvio", "3 rampas de triagem"],
    tip: "Cada tubo libera uma peça por vez pela base; as pilhas descem um nível e a peça percorre o alimentador lateral até a esteira. O magazine começa com nove peças (3 de cada tipo) e o estoque visível diminui a cada alimentação. A leitura é: indutivo ligado = metálica; indutivo desligado e óptico ligado = plástico colorida; os dois desligados = plástico preta. Cada bloco de separação alinha a peça com o cilindro e a desvia. As peças que não são desviadas voltam para o início da esteira. Quando todas forem separadas, o programa para com LOTE CONCLUÍDO; o reset repõe o magazine.",
  },
};

function makeStationEntry({ code, kind, lineX, facing, z, group, height, sizeZ = 0.9 }) {
  const info = INFO[kind];
  const hitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.8, 1.0, sizeZ),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  hitbox.position.set(0, 0.42, 0);
  group.add(hitbox);

  return {
    code,
    kind,
    name: info.name,
    type: info.type,
    desc: info.desc,
    tech: info.tech,
    tip: info.tip,
    group,
    labelHeight: height + 0.32,
    hitbox,
    lineX,
    facing,
    z,
    station: true,
  };
}

export function buildLines(mats, renderer) {
  const root = new THREE.Group();
  root.name = "production-lines";
  const stations = [];
  const updaters = [];

  function attachProgram(entry, built, hmi) {
    const state = { programMode: false };
    entry.hmi = hmi;
    entry.state = state;
    built.ctl?.setHmi?.(hmi);

    const setSignal = (name) => {
      const lt = built.light;
      if (!lt) return;
      lt.red.material = name === "all" || name === "red" ? mats.ledRed : mats.ledOff;
      lt.amber.material = name === "all" || name === "amber" ? mats.ledAmber : mats.ledOff;
      lt.green.material = name === "all" || name === "green" ? mats.ledGreen : mats.ledOff;
    };

    entry.setProgramMode = (on, keepState = false) => {
      state.programMode = on;
      if (on) {
        if (built.persistResult) built.ctl?.reset?.();
        hmi?.draw("MODO PROGRAMA", "ready");
      } else {
        if (!keepState || !built.persistResult) built.ctl?.reset?.();
        setSignal("all");
        hmi?.draw("TOQUE PARA PROGRAMAR", "idle");
      }
    };

    entry.programStep = (action, p) => {
      if (action === "signalGreen") setSignal("green");
      else if (action === "signalAmber") setSignal("amber");
      else if (action === "signalOff") setSignal("off");
      else if (action === "piece" && built.light) {
        built.light.green.material =
          Math.floor(p * 5) % 2 === 0 ? mats.ledGreen : mats.ledOff;
      } else {
        return built.ctl?.apply?.(action, p);
      }
    };

    entry.programCommit = (action) => {
      built.ctl?.commit?.(action);
      if (action === "piece") setSignal("green");
    };

    return entry;
  }

  /* ---------------- right line ---------------- */
  const rightZ = [-2.7, -1.62, -0.54, 0.54, 1.62, 2.7];
  const rightCodes = ["MPS-01", "MPS-02", "MPS-03", "MPS-04", "MPS-05", "MPS-06"];
  const rightTypes = ["DISTRIBUIÇÃO", "TESTE", "PROCESSAMENTO", "MONTAGEM", "TESTE", "TRANSFERÊNCIA"];
  const rightKinds = ["distribution", "test", "processing", "assembly", "test", "conveyor"];

  const rightBench = new THREE.Group();
  rightBench.position.set(2.0, 0, 0);
  const rightHmis = buildBench(mats, renderer, {
    length: 7.2,
    stationZs: rightZ,
    codes: rightCodes,
    types: rightTypes,
  });
  rightBench.add(rightHmis.group);

  const rightBuilders = [
    buildDistribution,
    buildTest,
    buildProcessing,
    buildAssembly,
    buildTest,
    buildConveyorStation,
  ];

  rightZ.forEach((z, i) => {
    const built = rightBuilders[i](mats, renderer, rightCodes[i]);
    built.group.position.set(0, TOP_Y, z);
    rightBench.add(built.group);
    const stationState = makeStationEntry({
      code: rightCodes[i],
      kind: rightKinds[i],
      lineX: 2.0,
      facing: -1,
      z,
      group: built.group,
      height: built.height,
    });
    attachProgram(stationState, built, rightHmis.hmis[i]);
    stations.push(stationState);
  });
  root.add(rightBench);

  /* ---------------- left line ---------------- */
  const leftZ = [-3.0, -1.9, 1.9, 3.0];
  const leftWorldZ = [3.0, 1.9, -1.9, -3.0];
  const leftCodes = ["MPS-07", "MPS-08", "MPS-09", "MPS-10"];
  const leftTypes = ["DISTRIBUIÇÃO", "TESTE", "MONTAGEM", "TRANSFERÊNCIA"];
  const leftKinds = ["distribution", "test", "assembly", "conveyor"];
  const leftBuilders = [buildDistribution, buildTest, buildAssembly, buildConveyorStation];

  const leftBench = new THREE.Group();
  leftBench.position.set(-2.0, 0, 0);
  leftBench.rotation.y = Math.PI;
  const leftHmis = buildBench(mats, renderer, {
    length: 7.8,
    stationZs: leftZ,
    codes: leftCodes,
    types: leftTypes,
  });
  leftBench.add(leftHmis.group);

  leftZ.forEach((z, i) => {
    const built = leftBuilders[i](mats, renderer, leftCodes[i]);
    built.group.position.set(0, TOP_Y, z);
    leftBench.add(built.group);
    const stationState = makeStationEntry({
      code: leftCodes[i],
      kind: leftKinds[i],
      lineX: -2.0,
      facing: 1,
      z: leftWorldZ[i],
      group: built.group,
      height: built.height,
    });
    attachProgram(stationState, built, leftHmis.hmis[i]);
    stations.push(stationState);
  });
  root.add(leftBench);

  // robot area platform on the left bench (pallet + feed nest)
  const cellBase = new THREE.Group();
  cellBase.position.set(-2.0, TOP_Y, 0);
  const platform = box(0.72, 0.02, 2.35, mats.aluDark, 0, 0.01, 0.05);
  cellBase.add(platform);
  const guideMat = mats.graphite;
  for (const z of [-1.0, 1.05]) {
    cellBase.add(box(0.72, 0.03, 0.04, guideMat, 0, 0.03, z));
  }
  root.add(cellBase);

  root.updateMatrixWorld(true);

  // world-space metadata used by camera presets / labels
  const v = new THREE.Vector3();
  for (const s of stations) {
    s.group.getWorldPosition(v);
    s.world = v.clone();
    s.labelPos = new THREE.Vector3(v.x, TOP_Y + s.labelHeight, v.z);
    s.focus = {
      pos: new THREE.Vector3(v.x - Math.sign(v.x) * 1.6, 1.82, v.z + 0.75),
      target: new THREE.Vector3(v.x, 1.15, v.z),
    };
  }

  return { root, stations, updaters };
}
