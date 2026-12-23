import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  SphereGeometry,
  type Material,
} from "three";
import type { Point } from "@/features/world/exploration-motion";
import { park, pond } from "./layout";
import { seeded } from "./textures";

const shadow = (m: Mesh) => { m.castShadow = true; return m; };

/** Birds, ducks, rabbits, butterflies, fireflies and a friendly dog. */
export function createWildlife() {
  const group = new Group();
  group.name = "Wildlife";
  const random = seeded(2024);
  const white = new MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.8 });
  const grey = new MeshStandardMaterial({ color: "#8c939b", roughness: 0.8 });
  const dark = new MeshStandardMaterial({ color: "#2a2c30", roughness: 0.8 });
  const orange = new MeshStandardMaterial({ color: "#f39a2b", roughness: 0.6 });

  /** A bird with two flapping wings. */
  function bird(body: Material, wing: Material, scale: number) {
    const g = new Group();
    const torso = new Mesh(new SphereGeometry(0.16, 10, 8), body);
    torso.scale.set(0.8, 0.75, 1.9);
    const head = new Mesh(new SphereGeometry(0.09, 8, 6), body);
    head.position.set(0, 0.07, -0.3);
    const beak = new Mesh(new ConeGeometry(0.025, 0.1, 6), orange);
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, 0.06, -0.42);
    const wings = [-1, 1].map((side) => {
      const pivot = new Group();
      pivot.position.set(side * 0.08, 0.05, 0);
      const w = new Mesh(new BoxGeometry(0.62, 0.02, 0.24), wing);
      w.position.x = side * 0.31;
      pivot.add(w);
      return pivot;
    });
    g.add(torso, head, beak, ...wings);
    g.scale.setScalar(scale);
    group.add(g);
    return { g, wings };
  }

  // Seagulls circling over the beach and the bay.
  const gulls = Array.from({ length: 9 }, (_, i) => ({
    ...bird(white, i % 3 ? grey : white, 1.3),
    cx: -110 + random() * 120, cz: 90 + random() * 30, r: 10 + random() * 22, y: 9 + random() * 14,
    speed: (0.25 + random() * 0.25) * (random() > 0.5 ? 1 : -1), phase: random() * 6.28,
  }));
  // A loose flock crossing the city.
  const flock = Array.from({ length: 12 }, (_, i) => ({
    ...bird(dark, dark, 0.8),
    ox: (random() - 0.5) * 10, oz: (random() - 0.5) * 10, oy: (random() - 0.5) * 3, phase: random() * 6.28 + i,
  }));

  // Ducks on the pond.
  const ducks = Array.from({ length: 5 }, (_, i) => {
    const g = new Group();
    const body = shadow(new Mesh(new SphereGeometry(0.22, 12, 8), i === 0 ? new MeshStandardMaterial({ color: "#6b4a2b", roughness: 0.7 }) : white));
    body.scale.set(0.85, 0.6, 1.4);
    const head = new Mesh(new SphereGeometry(0.11, 10, 8), i % 2 ? new MeshStandardMaterial({ color: "#1f6b3a", roughness: 0.4 }) : body.material);
    head.position.set(0, 0.2, -0.22);
    const beak = new Mesh(new BoxGeometry(0.07, 0.03, 0.1), orange);
    beak.position.set(0, 0.18, -0.34);
    g.add(body, head, beak);
    group.add(g);
    const a = random() * 6.28;
    return { g, x: pond.x + Math.cos(a) * pond.rx * 0.5, z: pond.z + Math.sin(a) * pond.rz * 0.5, heading: random() * 6.28, turn: 0, timer: 0 };
  });

  // Rabbits hopping on the park lawn.
  const fur = new MeshStandardMaterial({ color: "#b49a7c", roughness: 0.9 });
  const rabbits = Array.from({ length: 4 }, () => {
    const g = new Group();
    const body = shadow(new Mesh(new SphereGeometry(0.16, 10, 8), fur));
    body.scale.set(0.9, 0.85, 1.3);
    body.position.y = 0.16;
    const head = new Mesh(new SphereGeometry(0.1, 10, 8), fur);
    head.position.set(0, 0.28, -0.17);
    const ears = [-1, 1].map((s) => {
      const e = new Mesh(new BoxGeometry(0.035, 0.16, 0.06), fur);
      e.position.set(s * 0.04, 0.42, -0.15);
      return e;
    });
    const tail = new Mesh(new SphereGeometry(0.05, 6, 6), white);
    tail.position.set(0, 0.2, 0.2);
    g.add(body, head, ...ears, tail);
    group.add(g);
    return { g, x: park.minX + 6 + random() * 40, z: park.minZ + 4 + random() * 25, heading: random() * 6.28, hop: 0, rest: random() * 2 };
  });

  // Butterflies by day.
  const wingColors = ["#ff9f1c", "#2ec4b6", "#e71d36", "#ffbf69", "#9b5de5", "#f15bb5"];
  const butterflies = Array.from({ length: 10 }, (_, i) => {
    const g = new Group();
    const mat = new MeshBasicMaterial({ color: wingColors[i % wingColors.length], side: DoubleSide });
    const wings = [-1, 1].map((side) => {
      const pivot = new Group();
      const w = new Mesh(new PlaneGeometry(0.14, 0.12), mat);
      w.position.x = side * 0.07;
      pivot.add(w);
      return pivot;
    });
    g.add(...wings);
    group.add(g);
    return { g, wings, cx: park.minX + 8 + random() * 42, cz: park.minZ + 4 + random() * 26, phase: random() * 6.28 };
  });

  // Fireflies by night over the park and pond.
  const fireflyCount = 70;
  const fireflyGeometry = new BufferGeometry();
  const fireflyBase: number[] = [];
  for (let i = 0; i < fireflyCount; i++) fireflyBase.push(park.minX + 3 + random() * (park.maxX - park.minX - 6), 0.4 + random() * 1.8, park.minZ + 2 + random() * (park.maxZ - park.minZ - 4));
  fireflyGeometry.setAttribute("position", new Float32BufferAttribute([...fireflyBase], 3));
  const fireflies = new Points(fireflyGeometry, new PointsMaterial({ color: new Color("#d9ff7a"), size: 0.22, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }));
  group.add(fireflies);

  // A friendly golden retriever that trots over and follows you around the park.
  const coat = new MeshStandardMaterial({ color: "#d39a4c", roughness: 0.85 });
  const dog = (() => {
    const g = new Group();
    const body = shadow(new Mesh(new SphereGeometry(0.3, 12, 10), coat));
    body.scale.set(0.75, 0.7, 1.55);
    body.position.y = 0.5;
    const head = shadow(new Mesh(new SphereGeometry(0.17, 12, 10), coat));
    head.position.set(0, 0.72, -0.48);
    const snout = new Mesh(new BoxGeometry(0.11, 0.09, 0.16), coat);
    snout.position.set(0, 0.68, -0.64);
    const nose = new Mesh(new SphereGeometry(0.03, 6, 6), dark);
    nose.position.set(0, 0.7, -0.72);
    const ears = [-1, 1].map((s) => {
      const e = new Mesh(new BoxGeometry(0.05, 0.14, 0.09), coat);
      e.position.set(s * 0.13, 0.68, -0.44);
      return e;
    });
    const legs = [[-0.13, -0.28], [0.13, -0.28], [-0.13, 0.28], [0.13, 0.28]].map(([x, z]) => {
      const pivot = new Group();
      pivot.position.set(x, 0.42, z);
      const leg = new Mesh(new BoxGeometry(0.08, 0.42, 0.08), coat);
      leg.position.y = -0.21;
      pivot.add(leg);
      return pivot;
    });
    const tailPivot = new Group();
    tailPivot.position.set(0, 0.6, 0.44);
    const tail = new Mesh(new BoxGeometry(0.05, 0.05, 0.32), coat);
    tail.position.z = 0.16;
    tail.rotation.x = 0.6;
    tailPivot.add(tail);
    g.add(body, head, snout, nose, ...ears, ...legs, tailPivot);
    group.add(g);
    return { g, legs, tailPivot, x: -86, z: 12, heading: 0, speed: 0, wander: { x: -86, z: 12 }, timer: 0, following: 0 };
  })();

  let time = 0;
  return {
    group,
    /** Colliders: just the dog, so you do not walk through it. */
    update(delta: number, player: Point, darkness: number) {
      time += delta;
      const day = darkness < 0.55;
      // Gulls: wide circles with soaring glides.
      for (const gull of gulls) {
        const a = time * gull.speed + gull.phase;
        gull.g.position.set(gull.cx + Math.cos(a) * gull.r, gull.y + Math.sin(time * 0.4 + gull.phase) * 1.5, gull.cz + Math.sin(a) * gull.r);
        gull.g.rotation.y = -(a + (gull.speed > 0 ? Math.PI : 0));
        gull.g.rotation.z = gull.speed > 0 ? 0.25 : -0.25;
        const flap = Math.sin(time * 7 + gull.phase) > 0.2 ? Math.sin(time * 9 + gull.phase) * 0.6 : 0.08;
        gull.wings[0].rotation.z = flap;
        gull.wings[1].rotation.z = -flap;
        gull.g.visible = day;
      }
      // Flock: follows a big lazy loop over the city.
      const t = time * 0.045;
      const lx = Math.sin(t) * 90, lz = Math.sin(t * 2) * 50, ly = 34 + Math.sin(t * 3) * 4;
      const nx = Math.sin(t + 0.01) * 90, nz = Math.sin((t + 0.01) * 2) * 50;
      const heading = Math.atan2(nx - lx, -(nz - lz));
      for (const b of flock) {
        b.g.position.set(lx + b.ox + Math.sin(time + b.phase) * 1.2, ly + b.oy, lz + b.oz + Math.cos(time * 0.8 + b.phase));
        b.g.rotation.y = -heading;
        const flap = Math.sin(time * 14 + b.phase) * 0.7;
        b.wings[0].rotation.z = flap;
        b.wings[1].rotation.z = -flap;
        b.g.visible = day;
      }
      // Ducks: wander inside the pond, paddling away from the player.
      for (const duck of ducks) {
        duck.timer -= delta;
        if (duck.timer < 0) { duck.turn = (Math.random() - 0.5) * 0.8; duck.timer = 2 + Math.random() * 3; }
        const nx2 = (duck.x - pond.x) / (pond.rx * 0.82), nz2 = (duck.z - pond.z) / (pond.rz * 0.82);
        if (nx2 * nx2 + nz2 * nz2 > 1) duck.heading = Math.atan2(pond.x - duck.x, -(pond.z - duck.z));
        else duck.heading += duck.turn * delta;
        const away = Math.hypot(player.x - duck.x, player.z - duck.z) < 4 ? 2.2 : 1;
        duck.x += Math.sin(duck.heading) * 0.45 * away * delta;
        duck.z -= Math.cos(duck.heading) * 0.45 * away * delta;
        duck.g.position.set(duck.x, 0.05 + Math.sin(time * 2 + duck.x) * 0.012, duck.z);
        duck.g.rotation.y = -duck.heading;
      }
      // Rabbits: hop, pause, flee when you come close.
      for (const r of rabbits) {
        const dx = r.x - player.x, dz = r.z - player.z;
        const scared = Math.hypot(dx, dz) < 4;
        if (scared) { r.heading = Math.atan2(dx, -dz); r.rest = 0; }
        if (r.rest > 0) r.rest -= delta;
        else {
          r.hop += delta * (scared ? 5 : 3);
          const speed = scared ? 3.2 : 1.1;
          const nxR = r.x + Math.sin(r.heading) * speed * delta, nzR = r.z - Math.cos(r.heading) * speed * delta;
          const insidePark = nxR > park.minX + 2 && nxR < park.maxX - 2 && nzR > park.minZ + 2 && nzR < park.maxZ - 2;
          const inPond = ((nxR - pond.x) / (pond.rx + 1)) ** 2 + ((nzR - pond.z) / (pond.rz + 1)) ** 2 < 1;
          if (insidePark && !inPond) { r.x = nxR; r.z = nzR; } else r.heading += Math.PI * 0.7;
          if (r.hop > Math.PI) { r.hop = 0; if (!scared && Math.random() < 0.35) { r.rest = 1 + Math.random() * 3; r.heading += (Math.random() - 0.5) * 2; } }
        }
        r.g.position.set(r.x, 0.06 + Math.sin(r.hop) * 0.22, r.z);
        r.g.rotation.y = -r.heading;
      }
      // Butterflies.
      for (const b of butterflies) {
        b.g.visible = day;
        const p = time * 0.6 + b.phase;
        b.g.position.set(b.cx + Math.sin(p) * 2.2 + Math.sin(p * 2.7) * 0.6, 0.9 + Math.sin(p * 3.1) * 0.35, b.cz + Math.cos(p * 0.8) * 1.8);
        b.g.rotation.y = -p;
        const flap = Math.sin(time * 22 + b.phase) * 1.1;
        b.wings[0].rotation.y = flap;
        b.wings[1].rotation.y = -flap;
      }
      // Fireflies.
      const material = fireflies.material as PointsMaterial;
      material.opacity = Math.max(0, darkness - 0.35) * 1.4;
      if (material.opacity > 0) {
        const positions = fireflyGeometry.attributes.position;
        for (let i = 0; i < fireflyCount; i++) {
          positions.setXYZ(i, fireflyBase[i * 3] + Math.sin(time * 0.5 + i) * 0.8, fireflyBase[i * 3 + 1] + Math.sin(time * 0.9 + i * 1.7) * 0.3, fireflyBase[i * 3 + 2] + Math.cos(time * 0.4 + i) * 0.8);
        }
        positions.needsUpdate = true;
      }
      // The dog: wanders the park, and follows you when you are near.
      const d = Math.hypot(player.x - dog.x, player.z - dog.z);
      const inPark = player.x > park.minX - 6 && player.x < park.maxX + 6 && player.z > park.minZ - 6 && player.z < park.maxZ + 6;
      if (d < 9 && inPark) dog.following = 6;
      dog.following -= delta;
      let tx = dog.wander.x, tz = dog.wander.z;
      if (dog.following > 0 && inPark) {
        tx = player.x;
        tz = player.z;
      } else {
        dog.timer -= delta;
        if (dog.timer < 0 || Math.hypot(tx - dog.x, tz - dog.z) < 0.5) {
          dog.timer = 3 + Math.random() * 4;
          dog.wander = { x: park.minX + 6 + Math.random() * (park.maxX - park.minX - 12), z: park.minZ + 4 + Math.random() * (park.maxZ - park.minZ - 8) };
          if (((dog.wander.x - pond.x) / (pond.rx + 2)) ** 2 + ((dog.wander.z - pond.z) / (pond.rz + 2)) ** 2 < 1) dog.wander.z = park.maxZ - 4;
        }
      }
      const gx = tx - dog.x, gz = tz - dog.z;
      const gd = Math.hypot(gx, gz);
      const stopAt = dog.following > 0 ? 1.6 : 0.3;
      const want = gd > stopAt ? Math.min(dog.following > 0 ? 6 : 1.6, (gd - stopAt) * 2) : 0;
      dog.speed += (want - dog.speed) * Math.min(1, delta * 4);
      if (gd > 0.05) {
        const target = Math.atan2(gx, -gz);
        dog.heading += Math.atan2(Math.sin(target - dog.heading), Math.cos(target - dog.heading)) * Math.min(1, delta * 6);
      }
      dog.x += Math.sin(dog.heading) * dog.speed * delta;
      dog.z -= Math.cos(dog.heading) * dog.speed * delta;
      dog.g.position.set(dog.x, 0.06, dog.z);
      dog.g.rotation.y = -dog.heading;
      const stride = time * (4 + dog.speed * 3);
      dog.legs.forEach((leg, i) => { leg.rotation.x = dog.speed > 0.1 ? Math.sin(stride + (i % 2 === (i < 2 ? 0 : 1) ? 0 : Math.PI)) * 0.6 : 0; });
      dog.tailPivot.rotation.y = Math.sin(time * (dog.following > 0 ? 16 : 5)) * 0.6;
    },
    dispose() {
      group.traverse((object) => {
        if (object instanceof Mesh || object instanceof Points) {
          object.geometry.dispose();
          (object.material as Material).dispose();
        }
      });
    },
  };
}
