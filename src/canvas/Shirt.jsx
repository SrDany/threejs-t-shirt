import { easing } from "maath";
import { useSnapshot } from "valtio";
import { useFrame } from "@react-three/fiber";
import { Decal, useGLTF, useTexture } from "@react-three/drei";
import { useRef, useState, useEffect } from "react";

import state from "../store";

const DRACO_PATH = "/draco/";   // decodificador Draco propio (los modelos .glb están comprimidos)

const Shirt = () => {
  const snap = useSnapshot(state);
  const { nodes, materials } = useGLTF(`/${snap.currentModel}`, DRACO_PATH);

  // El logo se proyecta sobre una copia liviana de la prenda (el hoodie tiene 375 mil triángulos y recalcularlo
  // al arrastrar tardaba más de un segundo). Se dibuja sobre la prenda completa, así que no se pierde detalle.
  const decalModel = useGLTF(snap.currentModel === "shirt_saco.glb" ? "/shirt_saco_decal.glb" : `/${snap.currentModel}`, DRACO_PATH);
  const decalGeometry = (Object.values(decalModel.nodes).find((n) => n.isMesh) || {}).geometry;
  const decalRef = useRef();

  const logoTexture = useTexture(snap.logoDecal);
  const fullTexture = useTexture(snap.fullDecal);

  const material = Object.values(materials)[0];
  const mesh = Object.values(nodes).find((n) => n.isMesh);

  const [isDragging, setIsDragging] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const posStartRef = useRef({ x: snap.logoPositionX, y: snap.logoPositionY });

  useFrame((state, delta) => {
    if (material) easing.dampC(material.color, snap.color, 0.25, delta);
  });

  const esTactil = (e) => ((e.nativeEvent || e).pointerType || "mouse") !== "mouse";

  const handlePointerDown = (e) => {
    // En pantallas táctiles el dedo gira la prenda; solo mueve el logo si se activó "Mover logo".
    if (esTactil(e) && !state.moverLogo) return;
    state.logoSelected = true;
    state.draggingLogo = true;
    setIsDragging(true);
    setHasMoved(false);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    posStartRef.current = { x: snap.logoPositionX, y: snap.logoPositionY };
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;

    const moved = Math.abs(e.clientX - dragStartRef.current.x) > 5 ||
                  Math.abs(e.clientY - dragStartRef.current.y) > 5;
    setHasMoved(moved);

    if (moved) {
      const deltaX = (e.clientX - dragStartRef.current.x) * 0.001;
      const deltaY = (e.clientY - dragStartRef.current.y) * 0.001;

      let newX = posStartRef.current.x + deltaX;
      let newY = posStartRef.current.y - deltaY;

      newX = Math.max(-0.3, Math.min(0.3, newX));
      newY = Math.max(-0.4, Math.min(0.4, newY));

      state.logoPositionX = newX;
      state.logoPositionY = newY;
    }
  };

  const handlePointerUp = () => {
    if (isDragging && !hasMoved) {
      state.logoSelected = false;
    }
    state.draggingLogo = false;
    setIsDragging(false);
    setHasMoved(false);
  };

  // La prenda solo se reconstruye cuando cambia algo de las calcomanías o el modelo.
  // (Antes dependía de TODO el estado: cada cambio de color, zoom o giro la reconstruía y se trababa en el celular.)
  // Si el dedo/ratón se suelta fuera de la prenda, también termina el arrastre.
  useEffect(() => {
    const fin = () => { state.draggingLogo = false; setIsDragging(false); setHasMoved(false); };
    window.addEventListener("pointerup", fin);
    window.addEventListener("pointercancel", fin);
    return () => { window.removeEventListener("pointerup", fin); window.removeEventListener("pointercancel", fin); };
  }, []);

  const stateString = [
    snap.currentModel, snap.logoDecal.length + snap.logoDecal.slice(-24), snap.fullDecal,
    snap.isLogoTexture, snap.isFullTexture,
    snap.logoPositionX, snap.logoPositionY, snap.logoPositionZ,
    snap.logoScaleX, snap.logoScaleY, snap.fullScaleX, snap.fullScaleY,
  ].join("|");

  if (!mesh) return null;

  const isSaco = snap.currentModel === 'shirt_saco.glb';

  return (
    <group key={stateString}>
      <mesh ref={decalRef} geometry={decalGeometry || mesh.geometry} visible={false} />
      <mesh
        castShadow
        geometry={mesh.geometry}
        material={material}
        material-roughness={1}
        dispose={null}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        {snap.isFullTexture && (
          <Decal
            mesh={decalRef}
            position={[0, 0, 0]}
            rotation={[0, 0, 0]}
            scale={[snap.fullScaleX, snap.fullScaleY, 1]}
            map={fullTexture}
            depthTest={isSaco}
            depthWrite={!isSaco}
          />
        )}
        {snap.isLogoTexture && (
          <Decal
            mesh={decalRef}
            position={[snap.logoPositionX, snap.logoPositionY, snap.logoPositionZ]}
            rotation={[0, 0, 0]}
            scale={[snap.logoScaleX, snap.logoScaleY, 1]}
            map={logoTexture}
            anisotropy={16}
            polygonOffsetFactor={isSaco ? -60 : -10}
            depthTest={isSaco}
            depthWrite={!isSaco}
          />
        )}
      </mesh>
    </group>
  );
};

// Solo se precarga el modelo con el que arranca; los demás se descargan al elegirlos.
useGLTF.preload(`/${state.currentModel}`, DRACO_PATH);
useGLTF.preload(state.currentModel === "shirt_saco.glb" ? "/shirt_saco_decal.glb" : `/${state.currentModel}`, DRACO_PATH);

export default Shirt;
