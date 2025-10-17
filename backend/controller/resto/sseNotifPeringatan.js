// ssenotifikasiController.js dengan error handling yang lebih baik
import PesananResto from "../../models/resto/pesananRestoModel.js";
import { Op } from 'sequelize';

let notifPeringatanPesanan = []; // untuk notifikasi peringatan

export const sseNotifPeringatanPesanan = (req, res) => {
  console.log('SSE Peringatan - Client connected');
  
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Cache-Control");
  res.setHeader("X-Accel-Buffering", "no");
  
  res.flushHeaders();

  // Kirim pesan awal untuk konfirmasi koneksi
  const welcomeMessage = JSON.stringify({ 
    type: 'connection', 
    message: 'Connected to warning notifications',
    timestamp: new Date().toISOString()
  });
  
  res.write(`data: ${welcomeMessage}\n\n`);

  // Tambahkan metadata ke client untuk tracking
  const clientInfo = {
    response: res,
    connected: true,
    lastPing: Date.now(),
    id: Date.now() + Math.random(),
    isClosing: false // NEW: Flag untuk mencegah operasi pada koneksi yang sedang ditutup
  };

  notifPeringatanPesanan.push(clientInfo);
  console.log(`SSE Peringatan - Total clients: ${notifPeringatanPesanan.length}`);

  // Ping client secara berkala untuk memastikan koneksi masih aktif
  const pingInterval = setInterval(() => {
    if (clientInfo.connected && !clientInfo.isClosing) {
      try {
        // PERBAIKAN: Cek apakah response masih bisa ditulis sebelum ping
        if (res.writable && !res.destroyed) {
          res.write(`data: ${JSON.stringify({ type: 'ping', timestamp: new Date().toISOString() })}\n\n`);
          clientInfo.lastPing = Date.now();
        } else {
          console.log('Ping skipped - response not writable');
          cleanupClient(clientInfo);
          clearInterval(pingInterval);
        }
      } catch (error) {
        // PERBAIKAN: Hanya log jika bukan error yang expected
        if (error.code !== 'ECONNRESET' && error.code !== 'EPIPE') {
          console.log('Ping failed with unexpected error:', error.code);
        }
        cleanupClient(clientInfo);
        clearInterval(pingInterval);
      }
    } else {
      clearInterval(pingInterval);
    }
  }, 30000); // ping setiap 30 detik

  // PERBAIKAN: Cleanup function yang lebih robust
  const cleanupClient = (client) => {
    if (!client.isClosing) {
      client.isClosing = true;
      client.connected = false;
      
      // Remove dari array dengan safety check
      const index = notifPeringatanPesanan.findIndex(c => c.id === client.id);
      if (index > -1) {
        notifPeringatanPesanan.splice(index, 1);
      }
      
      console.log(`SSE Peringatan - Client removed. Remaining: ${notifPeringatanPesanan.length}`);
    }
  };

  // PERBAIKAN: Handle events dengan lebih baik
  req.on("close", () => {
    console.log('SSE Peringatan - Client disconnected (close)');
    clearInterval(pingInterval);
    cleanupClient(clientInfo);
  });

  req.on("error", (err) => {
    // PERBAIKAN: Filter error yang tidak perlu di-log
    if (err.code === 'ECONNRESET') {
      console.log('SSE Peringatan - Connection reset by client (normal pada refresh/close)');
    } else if (err.code === 'EPIPE') {
      console.log('SSE Peringatan - Broken pipe (normal)');
    } else {
      console.error('SSE Peringatan - Unexpected connection error:', err.code, err.message);
    }
    clearInterval(pingInterval);
    cleanupClient(clientInfo);
  });

  req.on("aborted", () => {
    console.log('SSE Peringatan - Connection aborted (normal pada refresh)');
    clearInterval(pingInterval);
    cleanupClient(clientInfo);
  });

  // PERBAIKAN: Handle response finish event
  res.on("finish", () => {
    console.log('SSE Peringatan - Response finished');
    clearInterval(pingInterval);
    cleanupClient(clientInfo);
  });

  res.on("error", (err) => {
    // PERBAIKAN: Filter response errors
    if (err.code === 'ECONNRESET' || err.code === 'EPIPE') {
      console.log('SSE Peringatan - Response connection closed by client');
    } else {
      console.error('SSE Peringatan - Response error:', err.code, err.message);
    }
    clearInterval(pingInterval);
    cleanupClient(clientInfo);
  });
};

export const broadcastNotifPeringatanPesanan = (data) => {
  console.log('Broadcasting warning notification to clients:', notifPeringatanPesanan.length);
  console.log('Data being broadcast:', data);
  
  // Filter client yang masih aktif sebelum broadcast
  const activeClients = notifPeringatanPesanan.filter(client => 
    client.connected && !client.isClosing && client.response && !client.response.destroyed
  );
  
  if (activeClients.length === 0) {
    console.log('No active clients to broadcast to');
    return;
  }

  const clientsToRemove = [];
  let successCount = 0;
  
  activeClients.forEach((client, index) => {
    try {
      // PERBAIKAN: Multiple checks sebelum menulis
      if (client.response && 
          !client.response.destroyed && 
          client.response.writable && 
          !client.isClosing) {
        
        client.response.write(`data: ${JSON.stringify(data)}\n\n`);
        successCount++;
        console.log(`Message sent to client ${index + 1}`);
      } else {
        console.log(`Client ${index + 1} is no longer available`);
        client.isClosing = true;
        clientsToRemove.push(client);
      }
    } catch (error) {
      // PERBAIKAN: Handle specific error types
      if (error.code === 'ECONNRESET' || error.code === 'EPIPE') {
        console.log(`Client ${index + 1} connection closed during broadcast`);
      } else {
        console.error(`Unexpected error sending to client ${index + 1}:`, error.code, error.message);
      }
      
      client.isClosing = true;
      clientsToRemove.push(client);
    }
  });

  // Bersihkan client yang tidak aktif
  if (clientsToRemove.length > 0) {
    notifPeringatanPesanan = notifPeringatanPesanan.filter(
      client => !clientsToRemove.includes(client)
    );
    console.log(`Removed ${clientsToRemove.length} inactive clients. Active: ${notifPeringatanPesanan.length}`);
  }

  console.log(`Broadcast completed: ${successCount}/${activeClients.length} clients reached`);
};

// Scheduler function dengan error handling yang lebih baik
let schedulerInterval = null;

export function startSchedulerPeringatanPesanan() {
  console.log('Starting scheduler for warning notifications...');
  
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
  }
  
  schedulerInterval = setInterval(async () => {
    try {
      // Skip jika tidak ada client aktif
      const activeClientCount = notifPeringatanPesanan.filter(c => c.connected && !c.isClosing).length;
      if (activeClientCount === 0) {
        console.log('No active clients, skipping notification check');
        return;
      }

      const now = new Date();
      const satuJamDepan = new Date(now.getTime() + 60 * 60 * 1000);
      const tigaJamDepan = new Date(now.getTime() + 3 * 60 * 60 * 1000);
      
      console.log('Checking for scheduled orders...');
      console.log('Current time:', now.toISOString());
      console.log('Active clients:', activeClientCount);
      
      // Cari pesanan yang akan datang sekitar +/-1 menit dari 1 jam dan 3 jam ke depan
      const pesananPeringatanTerjadwal = await PesananResto.findAll({
        where: {
          statusPesananResto: 'dijadwalkan',
          jenisPesanan: { 
            [Op.in]: [
              'prasmanan', 
              'layanan wisata (Take away)',
              'layanan wisata (Dine in)', 
              'layanan hotel (Room service)', 
              'layanan hotel (Dine in)'
            ] 
          },
          tanggalKehadiran: {
            [Op.or]: [
              { 
                [Op.between]: [
                  new Date(satuJamDepan.getTime() - 60000), 
                  new Date(satuJamDepan.getTime() + 60000)
                ] 
              },
              { 
                [Op.between]: [
                  new Date(tigaJamDepan.getTime() - 60000), 
                  new Date(tigaJamDepan.getTime() + 60000)
                ] 
              }
            ]
          }
        }
      });

      // Cari pesanan yang tanggal kehadirannya kurang dari 1 jam dari sekarang
      const pesananUrgent = await PesananResto.findAll({
        where: {
          statusPesananResto: 'dijadwalkan',
          jenisPesanan: { 
            [Op.in]: [
              'prasmanan', 
              'layanan wisata (Take away)',
              'layanan wisata (Dine in)', 
              'layanan hotel (Room service)', 
              'layanan hotel (Dine in)'
            ] 
          },
          tanggalKehadiran: {
            [Op.and]: [
              { [Op.gte]: now },
              { [Op.lt]: satuJamDepan }
            ]
          }
        }
      });

      console.log(`Found ${pesananPeringatanTerjadwal.length} scheduled orders`);
      console.log(`Found ${pesananUrgent.length} urgent orders`);

      // Kirim notifikasi untuk pesanan terjadwal (1 jam dan 3 jam)
      pesananPeringatanTerjadwal.forEach(pesanan => {
        const waktuSisa = new Date(pesanan.tanggalKehadiran) - now;
        const jamSisa = Math.round(waktuSisa / (60 * 60 * 1000));
        
        const notificationData = {
          idPesanan: pesanan.idPesananResto,
          jenisPesanan: pesanan.jenisPesanan,
          tanggalKehadiran: pesanan.tanggalKehadiran,
          pesan: `Pesanan ${pesanan.jenisPesanan} akan dimulai dalam ${jamSisa} jam.`,
          type: 'scheduled',
          waktuSisa: jamSisa,
          timestamp: new Date().toISOString()
        };
        
        console.log('Sending scheduled notification:', notificationData);
        broadcastNotifPeringatanPesanan(notificationData);
      });

      // Kirim notifikasi untuk pesanan urgent (kurang dari 1 jam)
      pesananUrgent.forEach(pesanan => {
        const waktuSisa = new Date(pesanan.tanggalKehadiran) - now;
        const menitSisa = Math.round(waktuSisa / (60 * 1000));
        
        const notificationData = {
          idPesanan: pesanan.idPesananResto,
          jenisPesanan: pesanan.jenisPesanan,
          tanggalKehadiran: pesanan.tanggalKehadiran,
          pesan: `🚨 URGENT: Pesanan ${pesanan.jenisPesanan} akan dimulai dalam ${menitSisa} menit!`,
          type: 'urgent',
          waktuSisa: menitSisa,
          timestamp: new Date().toISOString()
        };
        
        console.log('Sending urgent notification:', notificationData);
        broadcastNotifPeringatanPesanan(notificationData);
      });

      // Log untuk debugging
      if (pesananPeringatanTerjadwal.length > 0 || pesananUrgent.length > 0) {
        console.log(`Peringatan dikirim: ${pesananPeringatanTerjadwal.length} terjadwal, ${pesananUrgent.length} urgent`);
      }

    } catch (err) {
      console.error("Error scheduler notifikasi peringatan pesanan:", err);
    }
  }, 60 * 1000); // tiap 1 menit
  
  console.log('Scheduler started successfully');
}

export function stopSchedulerPeringatanPesanan() {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    console.log('Scheduler stopped');
  }
}

// Fungsi untuk testing manual dengan better error handling
export const testBroadcastPeringatan = () => {
  const testData = {
    idPesanan: 'TEST123',
    jenisPesanan: 'prasmanan',
    tanggalKehadiran: new Date(),
    pesan: 'Test notification',
    type: 'test',
    timestamp: new Date().toISOString()
  };
  
  console.log('Broadcasting test notification');
  broadcastNotifPeringatanPesanan(testData);
};