// routes/kasirSSE.js
let sseClients = [];
let notifLayananTambahan = [];
let notifLayananPrasmanan = [];
let notifLayananRoomServiceResto = [];
// let notifPeringatanPesanan = []; // untuk notifikasi peringatan

export const ssePesananBaru = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sseClients.push(res);

  req.on("close", () => {
    sseClients = sseClients.filter(client => client !== res);
  });
};

export const broadcastPesananBaru = (data) => {
  sseClients.forEach(client => {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
};

export const sseNotifLayananTambahan = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  notifLayananTambahan.push(res);

  req.on("close", () => {
    notifLayananTambahan = notifLayananTambahan.filter(client => client !== res);
  });
};

export const broadcastNotifLayananTambahan = (data) => {
  notifLayananTambahan.forEach(client => {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
};

// sse layanan prasmanana
export const sseNotifLayananPrasmanan = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  notifLayananPrasmanan.push(res);

  req.on("close", () => {
    notifLayananPrasmanan = notifLayananPrasmanan.filter(client => client !== res);
  });
};

export const broadcastNotifLayananPrasmanan = (data) => {
  notifLayananPrasmanan.forEach(client => {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
};


// SSE endpoint untuk layanan room service dari hotel ke resto
export const sseNotifRoomServiceResto = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  notifLayananRoomServiceResto.push(res);

  req.on("close", () => {
    notifLayananRoomServiceResto = notifLayananRoomServiceResto.filter(client => client !== res);
  });
};

// Fungsi untuk broadcast ke semua listener SSE
export const broadcastNotifRoomServiceResto = (data) => {
  notifLayananRoomServiceResto.forEach(client => {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
};