import { useState, useEffect, useRef } from "react";
import { useSnapshot } from "valtio";
import { useProgress } from "@react-three/drei";

import state from "../store";
import { downloadCanvasToImage, reader, quitarFondo } from "../config/helpers";
import { COLORES } from "../config/colores";

// Modelos disponibles
const MODELS = [
  { id: "shirt_baked.glb", label: "Camiseta" },
  { id: "shirt_polo.glb", label: "Polo" },
  { id: "shirt_saco.glb", label: "Hoodie" },
];

const esTactil = () =>
  typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

const Icono = ({ d }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d.map((p, i) => <path key={i} d={p} />)}
  </svg>
);
const ICONOS = {
  color: ["M12 3c-4.5 4.8-7 8-7 11a7 7 0 0 0 14 0c0-3-2.5-6.2-7-11z"],
  logo: ["M4 5h16v14H4z", "M4 16l5-5 4 4 3-3 4 4", "M9 9.5h.01"],
  mover: ["M12 3v18", "M3 12h18", "M9 6l3-3 3 3", "M9 18l3 3 3-3", "M6 9l-3 3 3 3", "M18 9l3 3-3 3"],
  bajar: ["M12 4v11", "M7 11l5 5 5-5", "M5 20h14"],
  reset: ["M4 12a8 8 0 1 0 3-6.2", "M4 4v5h5"],
  cerrar: ["M6 6l12 12", "M18 6L6 18"],
};

const Cargando = () => {
  const { active, progress } = useProgress();
  if (!active) return null;
  return <div className="fz-cargando">Cargando… {Math.round(progress)}%</div>;
};

const HojaColor = () => {
  const snap = useSnapshot(state);
  return (
    <div className="fz-hoja-cuerpo">
      <div className="fz-paleta">
        {COLORES.map((c) => (
          <button
            key={c.nombre}
            className={"fz-swatch" + (snap.color === c.hex ? " activo" : "")}
            onClick={() => (state.color = c.hex)}
          >
            <span className="fz-swatch-punto" style={{ background: c.hex }} />
            <span className="fz-swatch-nombre">{c.nombre}</span>
          </button>
        ))}
      </div>
      <label className="fz-otro-color">
        <span>Otro color</span>
        <input type="color" value={snap.color} onChange={(e) => (state.color = e.target.value)} />
      </label>
    </div>
  );
};

const Deslizador = ({ etiqueta, valor, base, min, max, paso, onChange }) => (
  <div className="fz-fila-slider">
    <div className="fz-slider-txt"><span>{etiqueta}</span><b>{Math.round((valor / base) * 100)}%</b></div>
    <input type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => onChange(parseFloat(e.target.value))} />
  </div>
);

const HojaLogo = ({ tactil }) => {
  const snap = useSnapshot(state);
  const [nombre, setNombre] = useState("");
  const [sinFondo, setSinFondo] = useState(true);
  const [tolerancia, setTolerancia] = useState(30);
  const [procesando, setProcesando] = useState(false);
  const original = useRef(null); // imagen subida, sin tocar
  const token = useRef(0);

  const aplicar = async (src, quitar, tol) => {
    const mio = ++token.current;
    setProcesando(true);
    let res = src;
    try {
      if (quitar) res = await quitarFondo(src, tol);
    } catch (err) {
      console.error("No se pudo quitar el fondo", err);
    }
    if (mio !== token.current) return; // llegó una orden más nueva
    state.logoDecal = res;
    state.isLogoTexture = true;
    setProcesando(false);
  };

  const subir = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    setNombre(f.name);
    reader(f).then((res) => {
      original.current = res;
      aplicar(res, sinFondo, tolerancia);
    });
  };
  const cambiarSinFondo = (v) => {
    setSinFondo(v);
    if (original.current) aplicar(original.current, v, tolerancia);
  };
  const cambiarTolerancia = (v) => {
    setTolerancia(v);
    if (original.current) aplicar(original.current, sinFondo, v);
  };
  const proporcional = (v) => {
    const r = state.logoScaleY / state.logoScaleX || 0.6;
    state.logoScaleX = v;
    state.logoScaleY = Math.min(0.45, Math.max(0.05, v * r));
  };

  return (
    <div className="fz-hoja-cuerpo">
      <div className="fz-fila-botones">
        <label htmlFor="fz-logo-archivo" className="fz-btn fz-btn-dorado">Subir imagen</label>
        <input id="fz-logo-archivo" type="file" accept="image/*" onChange={subir} />
        <button className="fz-btn" onClick={() => { state.logoPositionX = 0; state.logoPositionY = 0.04; }}>Centrar logo</button>
      </div>
      <p className="fz-nota">{procesando ? "Quitando el fondo…" : nombre || "Sube tu imagen: el fondo se quita automáticamente."}</p>

      <label className="fz-interruptor">
        <input type="checkbox" checked={sinFondo} onChange={(e) => cambiarSinFondo(e.target.checked)} />
        <span>Quitar fondo</span>
      </label>
      {sinFondo && (
        <div className="fz-fila-slider">
          <div className="fz-slider-txt"><span>Sensibilidad del borrado</span><b>{tolerancia}</b></div>
          <input type="range" min="5" max="80" step="1" value={tolerancia} onChange={(e) => cambiarTolerancia(parseInt(e.target.value, 10))} />
        </div>
      )}

      <label className="fz-interruptor">
        <input type="checkbox" checked={snap.isLogoTexture} onChange={(e) => (state.isLogoTexture = e.target.checked)} />
        <span>Mostrar logo</span>
      </label>

      {snap.isLogoTexture && (
        <>
          <Deslizador etiqueta="Tamaño" valor={snap.logoScaleX} base={0.25} min="0.05" max="0.45" paso="0.01" onChange={proporcional} />
          <Deslizador etiqueta="Ancho" valor={snap.logoScaleX} base={0.25} min="0.05" max="0.45" paso="0.01" onChange={(v) => (state.logoScaleX = v)} />
          <Deslizador etiqueta="Alto" valor={snap.logoScaleY} base={0.15} min="0.05" max="0.45" paso="0.01" onChange={(v) => (state.logoScaleY = v)} />
          <p className="fz-nota">
            {tactil
              ? "Para moverlo, toca “Mover logo” abajo y arrástralo sobre la prenda."
              : "Para moverlo, arrástralo directamente sobre la prenda."}
          </p>
        </>
      )}
    </div>
  );
};

const Customizer = () => {
  const snap = useSnapshot(state);
  const [hoja, setHoja] = useState(null); // null | "color" | "logo"
  const tactil = esTactil();

  useEffect(() => { state.sheetOpen = hoja !== null; }, [hoja]);

  if (snap.intro) return null;

  const alternar = (nombre) => setHoja((h) => (h === nombre ? null : nombre));

  return (
    <>
      <Cargando />

      {/* selector de prenda */}
      <div className="fz-prendas">
        {MODELS.map((m) => (
          <button
            key={m.id}
            className={"fz-chip" + (snap.currentModel === m.id ? " activo" : "")}
            onClick={() => (state.currentModel = m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {!snap.embed && (
        <button className="fz-cerrar" aria-label="Volver" onClick={() => (state.intro = true)}>
          <Icono d={ICONOS.cerrar} />
        </button>
      )}

      {/* centrar la vista (después de girar / hacer zoom) */}
      <button
        className="fz-reset"
        aria-label="Centrar vista"
        onClick={() => { state.rotX = 0; state.rotY = 0; state.cameraZ = 2; }}
      >
        <Icono d={ICONOS.reset} />
      </button>

      {tactil && snap.moverLogo && <div className="fz-aviso">Arrastra el logo sobre la prenda</div>}

      {/* hoja inferior */}
      {hoja && (
        <div className="fz-hoja" role="dialog">
          <div className="fz-hoja-cab">
            <b>{hoja === "color" ? "Color de la prenda" : "Tu logo"}</b>
            <button className="fz-hoja-x" aria-label="Cerrar" onClick={() => setHoja(null)}><Icono d={ICONOS.cerrar} /></button>
          </div>
          {hoja === "color" ? <HojaColor /> : <HojaLogo tactil={tactil} />}
        </div>
      )}

      {/* barra inferior */}
      <div className="fz-barra">
        <button className={"fz-barra-btn" + (hoja === "color" ? " activo" : "")} onClick={() => alternar("color")}>
          <span className="fz-punto-color" style={{ background: snap.color }} />
          <span>Color</span>
        </button>
        <button className={"fz-barra-btn" + (hoja === "logo" ? " activo" : "")} onClick={() => alternar("logo")}>
          <Icono d={ICONOS.logo} /><span>Logo</span>
        </button>
        {tactil && (
          <button className={"fz-barra-btn" + (snap.moverLogo ? " activo" : "")} onClick={() => (state.moverLogo = !state.moverLogo)}>
            <Icono d={ICONOS.mover} /><span>Mover logo</span>
          </button>
        )}
        <button className="fz-barra-btn" onClick={downloadCanvasToImage}>
          <Icono d={ICONOS.bajar} /><span>Guardar</span>
        </button>
      </div>
    </>
  );
};

export default Customizer;
