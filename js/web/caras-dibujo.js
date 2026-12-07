/* Dibujo de las caras en un canvas 2D: tarjeta enmarcada o recortada con borde de pegatina.
   Lo usan juego.html (texturas) y caras.html (vista previa y creador). */
export function roundRect(x, X, Y, W, H, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
  x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
}

/* Amplía una imagen a w×h con interpolación de calidad y, si se agranda, un leve desenfoque (filtro de suavizado)
   para que no se vean escalones ni bloques. La usan las caras del jefe, que se ven al doble de tamaño */
export function smoothUpscale(img, w, h) {
  w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const ratio = w / (img.width || w);
  if (ratio > 1.05) g.filter = `blur(${Math.min(2, ratio / 3).toFixed(2)}px)`;
  g.drawImage(img, 0, 0, w, h);
  return c;
}
// Dibuja la tarjeta en un lienzo de 256×256 (también se usa para la vista previa del creador de caras)
export function drawFaceCard(x, img, color, style = 'player', up = 1) {
  const S = 256;
  {
    x.clearRect(0, 0, S, S);
    roundRect(x, 6, 6, S - 12, S - 12, 44); x.fillStyle = '#fff'; x.fill();
    x.save(); roundRect(x, 20, 20, S - 40, S - 40, 32); x.clip();
    if (img) {
      // Fondo de color: se ve a través de las zonas transparentes (cara con el fondo quitado)
      const g = x.createRadialGradient(128, 100, 20, 128, 128, 150);
      g.addColorStop(0, '#ffffff'); g.addColorStop(.15, color); g.addColorStop(1, color);
      x.fillStyle = g; x.fillRect(0, 0, S, S);
      const k = Math.max((S - 40) / img.width, (S - 40) / img.height);
      const w = img.width * k, h = img.height * k;
      x.drawImage(up > 1 ? smoothUpscale(img, w * up, h * up) : img, (S - w) / 2, (S - h) / 2, w, h);
    } else {
      x.fillStyle = color; x.fillRect(0, 0, S, S);
      const INK = '#1d1d2e';
      const eyes = (r, pr, dx = 6, dy = 4) => {
        x.fillStyle = '#fff'; x.beginPath(); x.arc(92, 110, r, 0, 7); x.arc(164, 110, r, 0, 7); x.fill();
        x.fillStyle = INK; x.beginPath(); x.arc(92 + dx, 110 + dy, pr, 0, 7); x.arc(164 + dx, 110 + dy, pr, 0, 7); x.fill();
      };
      x.strokeStyle = INK; x.lineWidth = 10; x.lineCap = 'round'; x.lineJoin = 'round';
      if (style === 'vagabundo') {            // bizco y despistado
        eyes(30, 13, 0, 0);
        x.fillStyle = INK; x.beginPath(); x.arc(102, 104, 13, 0, 7); x.arc(152, 118, 13, 0, 7); x.fill();
        x.beginPath(); x.moveTo(90, 170); x.quadraticCurveTo(110, 150, 128, 168); x.quadraticCurveTo(146, 186, 166, 164); x.stroke();
      } else if (style === 'perseguidor') {     // cejas enfadadas y dientes
        eyes(24, 12, 0, 6);
        x.beginPath(); x.moveTo(62, 74); x.lineTo(116, 96); x.moveTo(194, 74); x.lineTo(140, 96); x.stroke();
        x.fillStyle = '#fff'; x.fillRect(84, 156, 88, 30); x.strokeRect(84, 156, 88, 30);
        x.lineWidth = 5; x.beginPath(); for (let i = 1; i < 4; i++) { x.moveTo(84 + i * 22, 156); x.lineTo(84 + i * 22, 186); } x.stroke();
      } else if (style === 'bombardero') {     // gafas de aviador
        x.fillStyle = '#3d3d55'; roundRect(x, 48, 84, 160, 56, 26); x.fill();
        x.fillStyle = '#ffd166'; x.beginPath(); x.arc(92, 112, 22, 0, 7); x.arc(164, 112, 22, 0, 7); x.fill();
        x.fillStyle = '#fff'; x.beginPath(); x.arc(84, 104, 7, 0, 7); x.arc(156, 104, 7, 0, 7); x.fill();
        x.beginPath(); x.moveTo(100, 172); x.lineTo(156, 172); x.stroke();
      } else if (style === 'jefe') {         // influencer: gafas de sol, sonrisa de anuncio e insignia de verificado
        x.fillStyle = INK; roundRect(x, 46, 86, 74, 46, 18); x.fill(); roundRect(x, 136, 86, 74, 46, 18); x.fill();
        x.fillRect(112, 96, 32, 8);
        x.fillStyle = 'rgba(255,255,255,.55)';
        x.beginPath(); x.moveTo(58, 96); x.lineTo(78, 96); x.lineTo(62, 120); x.fill();
        x.beginPath(); x.moveTo(148, 96); x.lineTo(168, 96); x.lineTo(152, 120); x.fill();
        x.fillStyle = '#fff'; x.lineWidth = 8;
        x.beginPath(); x.moveTo(70, 158); x.quadraticCurveTo(128, 222, 186, 158); x.closePath(); x.fill(); x.stroke();
        x.lineWidth = 4; x.beginPath(); x.moveTo(78, 166); x.lineTo(178, 166); x.stroke();
        x.fillStyle = '#1d9bf0'; x.beginPath();
        for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 22 : 28; x.lineTo(200 + Math.cos(a) * r, 56 + Math.sin(a) * r); }
        x.fill();
        x.strokeStyle = '#fff'; x.lineWidth = 7;
        x.beginPath(); x.moveTo(188, 56); x.lineTo(197, 66); x.lineTo(213, 47); x.stroke();
      } else {                             // jugador: sonriente
        eyes(26, 12);
        x.beginPath(); x.arc(128, 150, 38, .2 * Math.PI, .8 * Math.PI); x.stroke();
      }
    }
    x.restore();
    x.lineWidth = 10; x.strokeStyle = color; roundRect(x, 11, 11, S - 22, S - 22, 40); x.stroke();
  }
}

/* Cara recortada: sólo la imagen (con el fondo quitado) y un borde de pegatina blanco y negro, estilo cómic */
export function drawCutout(x, img, S = 256) {
  if (!img) return;
  const pad = S * 0.07, k = Math.min((S - 2 * pad) / img.width, (S - 2 * pad) / img.height);
  const w = img.width * k, h = img.height * k, X = (S - w) / 2, Y = (S - h) / 2;
  if (S > 256) img = smoothUpscale(img, w, h);   // cara del jefe (512): ampliada con suavizado
  const sil = color => {
    const c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d');
    g.drawImage(img, X, Y, w, h);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, S, S);
    return c;
  };
  const ring = (c, r) => { for (let a = 0; a < 16; a++) x.drawImage(c, Math.cos(a * Math.PI / 8) * r, Math.sin(a * Math.PI / 8) * r); };
  ring(sil('#1d1d2e'), S * 0.035);
  ring(sil('#ffffff'), S * 0.022);
  x.drawImage(img, X, Y, w, h);
}
