import { proxy } from 'valtio';

// Parámetros de la URL (los usa la página de producto al abrir el visualizador):
//   ?embed=1        -> sin pantalla de inicio ni botón "Volver" (lo cierra la página que lo contiene)
//   ?modelo=tee|polo|saco   -> prenda con la que arranca
//   ?color=%230f9b6c        -> color de la prenda (hex)
const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
const MODELOS = {
  tee: 'shirt_baked.glb', camiseta: 'shirt_baked.glb',
  polo: 'shirt_polo.glb',
  saco: 'shirt_saco.glb', hoodie: 'shirt_saco.glb', buzo: 'shirt_saco.glb',
};
const embed = params.get('embed') === '1';
const modelo = MODELOS[(params.get('modelo') || '').toLowerCase()] || 'shirt_baked.glb';
const colorParam = (params.get('color') || '').replace('#', '');
const color = /^[0-9a-f]{6}$/i.test(colorParam) ? '#' + colorParam.toLowerCase() : '#353934';

const state = proxy({
  intro: !embed,
  embed,
  color,
  isLogoTexture: true,
  isFullTexture: false,
  logoDecal: './threejs.png',
  fullDecal: './circuit.png',
  logoScaleX: 0.25,
  logoScaleY: 0.15,
  fullScaleX: 1,
  fullScaleY: 1,
  logoPositionX: 0,
  logoPositionY: 0.04,
  logoPositionZ: 0.15,
  logoSelected: false,
  cameraZ: 2,
  currentModel: modelo,
  // táctil
  moverLogo: false,     // en pantallas táctiles: true = arrastrar mueve el logo, false = arrastrar gira la prenda
  draggingLogo: false,
  touchActive: false,   // la última interacción fue táctil
  rotX: 0,
  rotY: 0,
  sheetOpen: false,     // hoja inferior abierta (sube un poco la prenda para que no la tape)
});

export default state;
