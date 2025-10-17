// routes/dapurSSE.js
let sseClientsPesananSiap = [];

export const ssePesananSiap = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sseClientsPesananSiap.push(res);
  
  req.on("close", () => {
    sseClientsPesananSiap = sseClientsPesananSiap.filter(client => client !== res);
  });
};

export const broadcastPesananSiap = (data) => {
  sseClientsPesananSiap.forEach(client => {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
};

// Simpan koneksi SSE pelayan/kasir
let notifDapur = [];

export const ssenotifikasiDapur = (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Tambahkan client ke daftar notifDapur
  notifDapur.push(res);

  // Hapus client jika koneksi ditutup
  req.on("close", () => {
    notifDapur = notifDapur.filter(client => client !== res);
  });
};

// Kirim notifikasi ke semua pelayan/kasir
export const sendNotificationToResto = (data) => {
  notifDapur.forEach(client => {
    client.write(`data: ${JSON.stringify(data)}\n\n`);
  });
};
