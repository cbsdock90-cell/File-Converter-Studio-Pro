/* ==========================================================================
   FILE CONVERTER STUDIO PRO — Video Queue Coordinator Worker (Hosting Mode)
   ========================================================================== */
self.onmessage = function (e) {
  var msg = e.data || {};
  if (msg.type === 'estimate-bitrate') {
    var targetMB = Number(msg.targetMB) || 10;
    var durationSec = Math.max(1, Number(msg.durationSec) || 10);
    var audioKbps = Number(msg.audioKbps) || 128;
    var videoKbps = Math.max(150, Math.floor((targetMB * 8192) / durationSec) - audioKbps);
    self.postMessage({ id: msg.id, videoKbps: videoKbps });
  }
};
