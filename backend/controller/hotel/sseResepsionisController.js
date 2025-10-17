// // routes/resepsionisSSE.js
// let resepsionisPesananClients = [];

// // === SSE UNTUK PESANAN BARU ===
// export const sseResepsionisPesananBaru = (req, res) => {
//   res.setHeader("Content-Type", "text/event-stream");
//   res.setHeader("Cache-Control", "no-cache");
//   res.setHeader("Connection", "keep-alive");
//   res.setHeader("Access-Control-Allow-Origin", "*");
//   res.setHeader("Access-Control-Allow-Headers", "Cache-Control");
//   res.flushHeaders();

//   resepsionisPesananClients.push(res);
//   console.log(`📡 Resepsionis connected to SSE. Total: ${resepsionisPesananClients.length}`);

//   // Send initial connection message
//   res.write(`data: ${JSON.stringify({
//     type: 'connected',
//     message: 'SSE connected successfully',
//     timestamp: new Date().toISOString()
//   })}\n\n`);

//   // Send heartbeat every 30 seconds to keep connection alive
//   const heartbeat = setInterval(() => {
//     try {
//       res.write(`data: ${JSON.stringify({
//         type: 'heartbeat',
//         timestamp: new Date().toISOString()
//       })}\n\n`);
//     } catch (err) {
//       clearInterval(heartbeat);
//     }
//   }, 30000);

//   // Handle client disconnect
//   req.on("close", () => {
//     clearInterval(heartbeat);
//     resepsionisPesananClients = resepsionisPesananClients.filter(client => client !== res);
//     console.log(`📡 Resepsionis disconnected from SSE. Remaining: ${resepsionisPesananClients.length}`);
//   });

//   req.on("error", (err) => {
//     clearInterval(heartbeat);
//     console.error("SSE connection error:", err);
//     resepsionisPesananClients = resepsionisPesananClients.filter(client => client !== res);
//   });
// };

// // BROADCAST PESANAN BARU ke semua resepsionis yang terhubung
// export const broadcastPesananBaru = (bookingData) => {
//   const payload = {
//     type: 'pesanan_baru',
//     data: bookingData,
//     timestamp: new Date().toISOString()
//   };

//   console.log(`📢 Broadcasting pesanan baru to ${resepsionisPesananClients.length} clients`);

//   // Filter out closed connections and send to active ones
//   resepsionisPesananClients = resepsionisPesananClients.filter(client => {
//     try {
//       client.write(`data: ${JSON.stringify(payload)}\n\n`);
//       return true;
//     } catch (err) {
//       console.error('❌ Error broadcasting to client:', err.message);
//       return false; // Remove this client from the list
//     }
//   });
// };

// // BROADCAST UPDATE JUMLAH NOTIFIKASI
// export const broadcastNotificationCount = (count) => {
//   const payload = {
//     type: 'notification_count_update',
//     data: { count },
//     timestamp: new Date().toISOString()
//   };

//   console.log(`📢 Broadcasting notification count: ${count}`);

//   resepsionisPesananClients = resepsionisPesananClients.filter(client => {
//     try {
//       client.write(`data: ${JSON.stringify(payload)}\n\n`);
//       return true;
//     } catch (err) {
//       console.error('❌ Error broadcasting count to client:', err.message);
//       return false;
//     }
//   });
// };

// // BROADCAST KONFIRMASI/PENOLAKAN PESANAN
// export const broadcastPesananUpdate = (bookingId, status, data = {}) => {
//   const payload = {
//     type: status === 'confirmed' ? 'pesanan_dikonfirmasi' : 'pesanan_ditolak',
//     data: {
//       bookingId,
//       status,
//       ...data
//     },
//     timestamp: new Date().toISOString()
//   };

//   console.log(`📢 Broadcasting pesanan ${status}: ${bookingId}`);

//   resepsionisPesananClients = resepsionisPesananClients.filter(client => {
//     try {
//       client.write(`data: ${JSON.stringify(payload)}\n\n`);
//       return true;
//     } catch (err) {
//       console.error('❌ Error broadcasting update to client:', err.message);
//       return false;
//     }
//   });
// };

// // Get connected clients count (untuk monitoring)
// export const getConnectedClientsCount = () => {
//   return resepsionisPesananClients.length;
// };