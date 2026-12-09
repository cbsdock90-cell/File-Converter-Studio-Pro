/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Image Editor (Canvas, Drawing, Filters, Pixel Grid)
   ========================================================================== */
(function (global) {
  'use strict';

  var FCSP = global.FCSP = global.FCSP || {};

  var ed = {
    canvas: null,
    ctx: null,
    origImageData: null,
    undoStack: [],
    redoStack: [],
    tool: 'pencil', // pencil | brush | eraser | text | rect | circle | picker | bgremove | pixel
    color: '#3b82f6',
    size: 4,
    zoom: 1,
    drawing: false,
    startX: 0,
    startY: 0,
    snapshotBeforeShape: null,
    pixelGrid: false,
    showingCompare: false
  };

  FCSP.ImageEditor = {
    init: function () {
      this.render();
    },

    render: function () {
      var root = document.getElementById('page-image-editor');
      if (!root) return;
      root.innerHTML =
        '<div class="editor-toolbar">' +
          '<label class="btn btn-primary btn-sm" style="cursor:pointer;">Import Gambar<input type="file" id="edFileInput" accept="image/*,.heic,.tif,.tiff,.tga" hidden></label>' +
          '<button class="tool-btn active" data-tool="pencil">Pencil</button>' +
          '<button class="tool-btn" data-tool="brush">Brush</button>' +
          '<button class="tool-btn" data-tool="eraser">Eraser</button>' +
          '<button class="tool-btn" data-tool="text">Text</button>' +
          '<button class="tool-btn" data-tool="rect">Rect</button>' +
          '<button class="tool-btn" data-tool="circle">Circle</button>' +
          '<button class="tool-btn" data-tool="picker">Color Picker</button>' +
          '<button class="tool-btn" data-tool="bgremove" title="Klik warna background untuk dijadikan transparan">Hapus BG</button>' +
          '<input type="color" id="edColor" value="#3b82f6" title="Warna">' +
          '<input type="range" id="edSize" min="1" max="40" value="4" style="width:80px;" title="Ukuran kuas">' +
          '<button class="btn btn-secondary btn-sm" id="edRotateBtn">Rotate 90°</button>' +
          '<button class="btn btn-secondary btn-sm" id="edFlipHBtn">Flip H</button>' +
          '<button class="btn btn-secondary btn-sm" id="edFlipVBtn">Flip V</button>' +
          '<button class="btn btn-secondary btn-sm" id="edFilterGray">Grayscale</button>' +
          '<button class="btn btn-secondary btn-sm" id="edFilterInv">Invert</button>' +
          '<button class="btn btn-secondary btn-sm" id="edPixelGridBtn">Pixel Grid</button>' +
          '<button class="btn btn-secondary btn-sm" id="edZoomOut">-</button>' +
          '<button class="btn btn-secondary btn-sm" id="edFitBtn">Fit</button>' +
          '<button class="btn btn-secondary btn-sm" id="edZoomIn">+</button>' +
          '<button class="btn btn-secondary btn-sm" id="edUndoBtn">Undo</button>' +
          '<button class="btn btn-secondary btn-sm" id="edRedoBtn">Redo</button>' +
          '<button class="btn btn-secondary btn-sm" id="edCompareBtn">Before/After</button>' +
          '<button class="btn btn-danger-outline btn-sm" id="edResetBtn">Reset</button>' +
          '<select id="edExportFmt" class="form-select" style="width:auto;padding:5px 8px;"><option value="png">PNG</option><option value="jpg">JPG</option><option value="webp">WEBP</option><option value="bmp">BMP</option></select>' +
          '<button class="btn btn-success btn-sm" id="edExportBtn">Export</button>' +
        '</div>' +
        '<div class="editor-canvas-wrap" id="edCanvasWrap">' +
          '<canvas id="edCanvas" width="640" height="400" style="background:#1e293b;"></canvas>' +
        '</div>' +
        '<div class="flex flex-wrap items-center justify-between gap-2 mt-2 text-muted text-sm">' +
          '<span id="edStatus">Kanvas siap (640×400 px). Import gambar atau langsung menggambar. Untuk LED / Pixel Art, buat kanvas kecil &amp; aktifkan Pixel Grid.</span>' +
          '<div class="flex gap-2">' +
            '<input id="edNewW" type="number" class="form-control" style="width:78px;padding:4px 6px;" value="32" min="4" max="2048">' +
            '<input id="edNewH" type="number" class="form-control" style="width:78px;padding:4px 6px;" value="32" min="4" max="2048">' +
            '<button class="btn btn-secondary btn-sm" id="edResizeBtn">Resize / Pixel Canvas</button>' +
          '</div>' +
        '</div>';

      ed.canvas = document.getElementById('edCanvas');
      ed.ctx = ed.canvas.getContext('2d');
      ed.ctx.fillStyle = '#ffffff';
      ed.ctx.fillRect(0, 0, ed.canvas.width, ed.canvas.height);
      ed.origImageData = ed.ctx.getImageData(0, 0, ed.canvas.width, ed.canvas.height);
      this.pushUndo();
      this.bindEvents();
    },

    pushUndo: function () {
      ed.undoStack.push(ed.ctx.getImageData(0, 0, ed.canvas.width, ed.canvas.height));
      if (ed.undoStack.length > 25) ed.undoStack.shift();
      ed.redoStack = [];
    },

    applyZoom: function () {
      ed.canvas.style.width = Math.round(ed.canvas.width * ed.zoom) + 'px';
      ed.canvas.style.height = Math.round(ed.canvas.height * ed.zoom) + 'px';
      ed.canvas.classList.toggle('pixelated', ed.pixelGrid || ed.zoom >= 3);
    },

    bindEvents: function () {
      var self = this;

      document.getElementById('edFileInput').onchange = async function (e) {
        var f = e.target.files[0];
        if (!f) return;
        try {
          var c = await FCSP.ImageConverter.decodeFileToCanvas(f);
          ed.canvas.width = c.width;
          ed.canvas.height = c.height;
          ed.ctx.drawImage(c, 0, 0);
          ed.origImageData = ed.ctx.getImageData(0, 0, c.width, c.height);
          ed.undoStack = [];
          self.pushUndo();
          if (c.width <= 128 && c.height <= 128) {
            ed.pixelGrid = true;
            ed.zoom = Math.max(4, Math.floor(380 / Math.max(c.width, c.height)));
          } else {
            ed.pixelGrid = false;
            ed.zoom = 1;
          }
          self.applyZoom();
          document.getElementById('edStatus').textContent = f.name + ' (' + c.width + '×' + c.height + ' px)' + (ed.pixelGrid ? ' — Pixel Grid aktif' : '');
        } catch (err) {
          FCSP.toast(err.message, 'error');
        }
        e.target.value = '';
      };

      document.querySelectorAll('#page-image-editor .tool-btn').forEach(function (b) {
        b.onclick = function () {
          document.querySelectorAll('#page-image-editor .tool-btn').forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          ed.tool = b.getAttribute('data-tool');
        };
      });

      document.getElementById('edColor').oninput = function (e) { ed.color = e.target.value; };
      document.getElementById('edSize').oninput = function (e) { ed.size = parseInt(e.target.value, 10) || 4; };

      function getCoords(e) {
        var rect = ed.canvas.getBoundingClientRect();
        return {
          x: Math.floor(((e.clientX - rect.left) / rect.width) * ed.canvas.width),
          y: Math.floor(((e.clientY - rect.top) / rect.height) * ed.canvas.height)
        };
      }

      ed.canvas.onpointerdown = function (e) {
        var pt = getCoords(e);
        ed.startX = pt.x; ed.startY = pt.y;

        if (ed.tool === 'picker') {
          var px = ed.ctx.getImageData(pt.x, pt.y, 1, 1).data;
          var hex = '#' + [px[0], px[1], px[2]].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('');
          ed.color = hex;
          document.getElementById('edColor').value = hex;
          FCSP.toast('Warna dipilih: ' + hex, 'info');
          return;
        }

        if (ed.tool === 'bgremove') {
          self.pushUndo();
          var target = ed.ctx.getImageData(pt.x, pt.y, 1, 1).data;
          var img = ed.ctx.getImageData(0, 0, ed.canvas.width, ed.canvas.height);
          var d = img.data;
          var tol = 45;
          for (var i = 0; i < d.length; i += 4) {
            if (Math.abs(d[i] - target[0]) < tol && Math.abs(d[i + 1] - target[1]) < tol && Math.abs(d[i + 2] - target[2]) < tol) {
              d[i + 3] = 0;
            }
          }
          ed.ctx.putImageData(img, 0, 0);
          FCSP.toast('Background warna serupa dihapus menjadi transparan.', 'success');
          return;
        }

        if (ed.tool === 'text') {
          var txt = prompt('Masukkan teks:');
          if (txt) {
            self.pushUndo();
            ed.ctx.fillStyle = ed.color;
            ed.ctx.font = '700 ' + Math.max(14, ed.size * 4) + 'px Inter, sans-serif';
            ed.ctx.fillText(txt, pt.x, pt.y);
          }
          return;
        }

        ed.drawing = true;
        ed.snapshotBeforeShape = ed.ctx.getImageData(0, 0, ed.canvas.width, ed.canvas.height);
        if (ed.pixelGrid && (ed.tool === 'pencil' || ed.tool === 'eraser')) {
          if (ed.tool === 'eraser') ed.ctx.clearRect(pt.x, pt.y, 1, 1);
          else { ed.ctx.fillStyle = ed.color; ed.ctx.fillRect(pt.x, pt.y, 1, 1); }
        } else if (ed.tool === 'pencil' || ed.tool === 'brush' || ed.tool === 'eraser') {
          ed.ctx.beginPath();
          ed.ctx.moveTo(pt.x, pt.y);
        }
      };

      ed.canvas.onpointermove = function (e) {
        if (!ed.drawing) return;
        var pt = getCoords(e);
        if (ed.pixelGrid && (ed.tool === 'pencil' || ed.tool === 'eraser')) {
          if (ed.tool === 'eraser') ed.ctx.clearRect(pt.x, pt.y, 1, 1);
          else { ed.ctx.fillStyle = ed.color; ed.ctx.fillRect(pt.x, pt.y, 1, 1); }
          return;
        }
        if (ed.tool === 'pencil' || ed.tool === 'brush' || ed.tool === 'eraser') {
          ed.ctx.lineCap = 'round';
          ed.ctx.lineJoin = 'round';
          ed.ctx.lineWidth = ed.tool === 'brush' ? ed.size * 2.2 : ed.size;
          ed.ctx.globalCompositeOperation = ed.tool === 'eraser' ? 'destination-out' : 'source-over';
          ed.ctx.strokeStyle = ed.color;
          ed.ctx.lineTo(pt.x, pt.y);
          ed.ctx.stroke();
          ed.ctx.globalCompositeOperation = 'source-over';
        } else if (ed.tool === 'rect' || ed.tool === 'circle') {
          ed.ctx.putImageData(ed.snapshotBeforeShape, 0, 0);
          ed.ctx.strokeStyle = ed.color;
          ed.ctx.lineWidth = ed.size;
          if (ed.tool === 'rect') {
            ed.ctx.strokeRect(ed.startX, ed.startY, pt.x - ed.startX, pt.y - ed.startY);
          } else {
            var rx = Math.abs(pt.x - ed.startX) / 2;
            var ry = Math.abs(pt.y - ed.startY) / 2;
            ed.ctx.beginPath();
            ed.ctx.ellipse((ed.startX + pt.x) / 2, (ed.startY + pt.y) / 2, rx, ry, 0, 0, Math.PI * 2);
            ed.ctx.stroke();
          }
        }
      };

      window.addEventListener('pointerup', function () {
        if (ed.drawing) {
          ed.drawing = false;
          self.pushUndo();
        }
      });

      // Transforms
      document.getElementById('edRotateBtn').onclick = function () {
        self.pushUndo();
        var tmp = document.createElement('canvas');
        tmp.width = ed.canvas.height; tmp.height = ed.canvas.width;
        var tctx = tmp.getContext('2d');
        tctx.translate(tmp.width / 2, tmp.height / 2);
        tctx.rotate(Math.PI / 2);
        tctx.drawImage(ed.canvas, -ed.canvas.width / 2, -ed.canvas.height / 2);
        ed.canvas.width = tmp.width; ed.canvas.height = tmp.height;
        ed.ctx.drawImage(tmp, 0, 0);
        self.applyZoom();
      };

      document.getElementById('edFlipHBtn').onclick = function () {
        self.pushUndo();
        var tmp = document.createElement('canvas');
        tmp.width = ed.canvas.width; tmp.height = ed.canvas.height;
        var tctx = tmp.getContext('2d');
        tctx.translate(tmp.width, 0); tctx.scale(-1, 1); tctx.drawImage(ed.canvas, 0, 0);
        ed.ctx.clearRect(0, 0, ed.canvas.width, ed.canvas.height);
        ed.ctx.drawImage(tmp, 0, 0);
      };

      document.getElementById('edFlipVBtn').onclick = function () {
        self.pushUndo();
        var tmp = document.createElement('canvas');
        tmp.width = ed.canvas.width; tmp.height = ed.canvas.height;
        var tctx = tmp.getContext('2d');
        tctx.translate(0, tmp.height); tctx.scale(1, -1); tctx.drawImage(ed.canvas, 0, 0);
        ed.ctx.clearRect(0, 0, ed.canvas.width, ed.canvas.height);
        ed.ctx.drawImage(tmp, 0, 0);
      };

      // Filters
      document.getElementById('edFilterGray').onclick = function () {
        self.pushUndo();
        var img = ed.ctx.getImageData(0, 0, ed.canvas.width, ed.canvas.height);
        for (var i = 0; i < img.data.length; i += 4) {
          var g = img.data[i] * 0.299 + img.data[i + 1] * 0.587 + img.data[i + 2] * 0.114;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
        }
        ed.ctx.putImageData(img, 0, 0);
      };

      document.getElementById('edFilterInv').onclick = function () {
        self.pushUndo();
        var img = ed.ctx.getImageData(0, 0, ed.canvas.width, ed.canvas.height);
        for (var i = 0; i < img.data.length; i += 4) {
          img.data[i] = 255 - img.data[i];
          img.data[i + 1] = 255 - img.data[i + 1];
          img.data[i + 2] = 255 - img.data[i + 2];
        }
        ed.ctx.putImageData(img, 0, 0);
      };

      // Pixel Grid & Zoom
      document.getElementById('edPixelGridBtn').onclick = function () {
        ed.pixelGrid = !ed.pixelGrid;
        this.classList.toggle('btn-primary', ed.pixelGrid);
        if (ed.pixelGrid && ed.zoom < 4 && ed.canvas.width <= 128) ed.zoom = 8;
        self.applyZoom();
        FCSP.toast(ed.pixelGrid ? 'Pixel Grid aktif — edit 1×1 piksel presisi!' : 'Pixel Grid dimatikan.', 'info');
      };

      document.getElementById('edZoomIn').onclick = function () { ed.zoom = Math.min(16, ed.zoom * 1.5); self.applyZoom(); };
      document.getElementById('edZoomOut').onclick = function () { ed.zoom = Math.max(0.25, ed.zoom / 1.5); self.applyZoom(); };
      document.getElementById('edFitBtn').onclick = function () { ed.zoom = 1; self.applyZoom(); };

      document.getElementById('edResizeBtn').onclick = function () {
        var nw = Math.max(4, Math.min(2048, parseInt(document.getElementById('edNewW').value, 10) || 32));
        var nh = Math.max(4, Math.min(2048, parseInt(document.getElementById('edNewH').value, 10) || 32));
        var tmp = document.createElement('canvas');
        tmp.width = nw; tmp.height = nh;
        var tctx = tmp.getContext('2d');
        tctx.imageSmoothingEnabled = !ed.pixelGrid;
        tctx.drawImage(ed.canvas, 0, 0, nw, nh);
        ed.canvas.width = nw; ed.canvas.height = nh;
        ed.ctx.drawImage(tmp, 0, 0);
        if (nw <= 128 && nh <= 128) { ed.pixelGrid = true; ed.zoom = Math.max(6, Math.floor(380 / Math.max(nw, nh))); }
        self.pushUndo();
        self.applyZoom();
        document.getElementById('edStatus').textContent = 'Kanvas diubah ke ' + nw + '×' + nh + ' px.';
      };

      // Undo / Redo / Reset
      document.getElementById('edUndoBtn').onclick = function () {
        if (ed.undoStack.length <= 1) return;
        ed.redoStack.push(ed.undoStack.pop());
        var prev = ed.undoStack[ed.undoStack.length - 1];
        ed.canvas.width = prev.width; ed.canvas.height = prev.height;
        ed.ctx.putImageData(prev, 0, 0);
        self.applyZoom();
      };

      document.getElementById('edRedoBtn').onclick = function () {
        if (!ed.redoStack.length) return;
        var next = ed.redoStack.pop();
        ed.undoStack.push(next);
        ed.canvas.width = next.width; ed.canvas.height = next.height;
        ed.ctx.putImageData(next, 0, 0);
        self.applyZoom();
      };

      document.getElementById('edResetBtn').onclick = function () {
        if (!ed.origImageData) return;
        ed.canvas.width = ed.origImageData.width; ed.canvas.height = ed.origImageData.height;
        ed.ctx.putImageData(ed.origImageData, 0, 0);
        self.pushUndo();
        self.applyZoom();
      };

      // Before / After Modal
      document.getElementById('edCompareBtn').onclick = function () {
        if (!ed.origImageData) return;
        var cBefore = document.createElement('canvas');
        cBefore.width = ed.origImageData.width; cBefore.height = ed.origImageData.height;
        cBefore.getContext('2d').putImageData(ed.origImageData, 0, 0);
        FCSP.showModal('Perbandingan Before & After', '<div id="edCompareBox"></div>');
        FCSP.initBeforeAfter(document.getElementById('edCompareBox'), cBefore.toDataURL('image/png'), ed.canvas.toDataURL('image/png'), 'Before', 'After');
      };

      // Export
      document.getElementById('edExportBtn').onclick = function () {
        var fmt = document.getElementById('edExportFmt').value;
        if (fmt === 'bmp') {
          var blobBmp = FCSP.ImageBinary.encodeBMP(ed.ctx.getImageData(0, 0, ed.canvas.width, ed.canvas.height));
          FCSP.downloadBlob(blobBmp, 'edited-image.bmp');
          return;
        }
        var mime = fmt === 'jpg' ? 'image/jpeg' : (fmt === 'webp' ? 'image/webp' : 'image/png');
        ed.canvas.toBlob(function (blob) {
          FCSP.downloadBlob(blob, 'edited-image.' + fmt);
          FCSP.Storage.addHistory({
            fileName: 'edited-image.' + fmt,
            category: 'image',
            inputFormat: 'canvas',
            outputFormat: fmt,
            inputSize: blob.size,
            outputSize: blob.size,
            status: 'completed',
            tool: 'Image Editor'
          });
          FCSP.toast('Hasil editing diekspor!', 'success');
        }, mime, 0.92);
      };
    }
  };
})(window);
