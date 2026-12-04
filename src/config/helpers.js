export const downloadCanvasToImage = () => {
  const canvas = document.querySelector("canvas");
  const dataURL = canvas.toDataURL();
  const link = document.createElement("a");

  link.href = dataURL;
  link.download = "canvas.png";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const reader = (file) =>
  new Promise((resolve, reject) => {
    const fileReader = new FileReader();
    fileReader.onload = () => resolve(fileReader.result);
    fileReader.readAsDataURL(file);
  });

export const getContrastingColor = (color) => {
  // Remove the '#' character if it exists
  const hex = color.replace("#", "");

  // Convert the hex string to RGB values
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  // Calculate the brightness of the color
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;

  // Return black or white depending on the brightness
  return brightness > 128 ? "black" : "white";
};

const cargarImagen = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/**
 * Quita el fondo de una imagen (dataURL) y devuelve un PNG transparente (dataURL).
 * - Si la imagen ya tiene transparencia, se devuelve igual.
 * - Toma el color de fondo de los bordes y borra, desde los bordes hacia adentro,
 *   los píxeles parecidos a ese color (relleno por inundación), así no borra
 *   zonas internas del diseño que tengan el mismo color.
 * @param {string} dataURL
 * @param {number} tolerancia 0-100 (qué tan parecido al fondo debe ser un píxel para borrarlo)
 */
export const quitarFondo = async (dataURL, tolerancia = 14) => {
  const img = await cargarImagen(dataURL);
  const MAX = 1600;
  const esc = Math.min(1, MAX / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * esc));
  const h = Math.max(1, Math.round(img.height * esc));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // ¿ya tiene transparencia en los bordes? entonces no hay nada que quitar
  const idx = (x, y) => (y * w + x) * 4;
  const borde = [];
  for (let x = 0; x < w; x++) { borde.push([x, 0], [x, h - 1]); }
  for (let y = 1; y < h - 1; y++) { borde.push([0, y], [w - 1, y]); }
  const transparentes = borde.filter(([x, y]) => d[idx(x, y) + 3] < 200).length;
  if (transparentes / borde.length > 0.5) return dataURL;

  // color de fondo = mediana de los píxeles del borde
  const med = (c) => {
    const v = borde.map(([x, y]) => d[idx(x, y) + c]).sort((a, b) => a - b);
    return v[Math.floor(v.length / 2)];
  };
  const bg = [med(0), med(1), med(2)];

  const umbral = (tolerancia / 100) * 441.67; // 441.67 = distancia máxima RGB
  const dist = (i) => {
    const dr = d[i] - bg[0], dg = d[i + 1] - bg[1], db = d[i + 2] - bg[2];
    return Math.sqrt(dr * dr + dg * dg + db * db);
  };

  // relleno por inundación desde los bordes
  const visto = new Uint8Array(w * h);
  const pila = [];
  const meter = (x, y) => {
    const p = y * w + x;
    if (visto[p]) return;
    if (dist(p * 4) <= umbral) { visto[p] = 1; pila.push(p); }
  };
  for (const [x, y] of borde) meter(x, y);
  while (pila.length) {
    const p = pila.pop();
    const x = p % w, y = (p - x) / w;
    if (x > 0) meter(x - 1, y);
    if (x < w - 1) meter(x + 1, y);
    if (y > 0) meter(x, y - 1);
    if (y < h - 1) meter(x, y + 1);
  }

  // borrar fondo + suavizar el contorno (1 px) para que no quede halo
  for (let p = 0; p < w * h; p++) {
    if (visto[p]) { d[p * 4 + 3] = 0; continue; }
    const x = p % w, y = (p - x) / w;
    const vecino =
      (x > 0 && visto[p - 1]) || (x < w - 1 && visto[p + 1]) ||
      (y > 0 && visto[p - w]) || (y < h - 1 && visto[p + w]);
    if (vecino) {
      const k = Math.min(1, dist(p * 4) / (umbral * 2 || 1));
      d[p * 4 + 3] = Math.round(d[p * 4 + 3] * Math.max(0.35, k));
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL("image/png");
};
