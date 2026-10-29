import { useRef, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { easing } from "maath";

import store from "../store";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const CameraRig = ({ children }) => {
  const group = useRef();
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;

    // Rueda del ratón (PC)
    const handleWheel = (e) => {
      e.preventDefault();
      store.cameraZ = clamp(store.cameraZ + e.deltaY * 0.001, 1, 4);
    };

    // Táctil: un dedo gira la prenda, dos dedos hacen zoom (pellizco)
    const pts = new Map();
    let pinch = null;
    const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };

    const down = (e) => {
      if (e.pointerType === "mouse") return;
      store.touchActive = true;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) pinch = { d: dist(), z: store.cameraZ };
    };
    const move = (e) => {
      if (e.pointerType === "mouse") { store.touchActive = false; return; }
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2 && pinch) {
        store.cameraZ = clamp(pinch.z * pinch.d / Math.max(dist(), 1), 1, 4);
      } else if (pts.size === 1 && !store.draggingLogo) {
        store.rotY += dx * 0.012;
        store.rotX = clamp(store.rotX + dy * 0.006, -0.5, 0.5);
      }
    };
    const up = (e) => { pts.delete(e.pointerId); pinch = null; };

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("wheel", handleWheel);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [gl]);

  useFrame((three, delta) => {
    const isBreakpoint = window.innerWidth <= 1260;
    const isMobile = window.innerWidth <= 600;
    const z = store.cameraZ;

    let targetPosition = [-0.4, 0, z];
    if (store.intro) {
      if (isBreakpoint) targetPosition = [0, 0, z];
      if (isMobile) targetPosition = [0, 0.2, z];
    } else {
      // con la hoja inferior abierta, la prenda sube un poco para que no quede tapada
      targetPosition = [0, store.sheetOpen ? -0.13 * (z / 2) : 0, z];
    }

    easing.damp3(three.camera.position, targetPosition, 0.25, delta);

    const rot = store.touchActive
      ? [store.rotX, store.rotY, 0]
      : [three.pointer.y / 7, -three.pointer.x / 2, 0];
    easing.dampE(group.current.rotation, rot, 0.20, delta);
  });

  return <group ref={group}>{children}</group>;
};

export default CameraRig;
