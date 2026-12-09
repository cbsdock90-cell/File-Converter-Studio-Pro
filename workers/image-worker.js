/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Image Web Worker (Hosting Mode Offload)
   ========================================================================== */
self.onmessage = async function (e) {
  var msg = e.data || {};
  if (msg.type === 'convert-bitmap' && typeof OffscreenCanvas === 'function') {
    try {
      var bmp = await createImageBitmap(msg.blob);
      var w = msg.width || bmp.width;
      var h = msg.height || bmp.height;
      var canvas = new OffscreenCanvas(w, h);
      var ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = !msg.pixelArt;
      ctx.drawImage(bmp, 0, 0, w, h);
      bmp.close();
      var outBlob = await canvas.convertToBlob({
        type: msg.mime || 'image/png',
        quality: msg.quality || 0.9
      });
      self.postMessage({ id: msg.id, ok: true, blob: outBlob, width: w, height: h });
    } catch (err) {
      self.postMessage({ id: msg.id, ok: false, error: err.message });
    }
  }
};
