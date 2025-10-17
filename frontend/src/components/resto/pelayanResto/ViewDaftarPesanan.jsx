import React from "react";

const ViewDetailPesanan = ({ isOpen, onClose, detailPesanan }) => {
  if (!isOpen) return null;

  const formatRupiah = (value) => `Rp ${Number(value).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
  
  const formatTanggalIndonesia = (tanggalString) => {
    const tanggal = new Date(tanggalString);
    
    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    return tanggal.toLocaleDateString('id-ID', options);
  }
  

  const totalQty = detailPesanan?.detailMenu?.reduce((acc, item) => acc + item.jumlahItemPesan, 0) || 0;
  const subtotal = detailPesanan?.totalHarga || 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center px-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl p-6 text-sm font-sans">
        {/* HEADER */}
        <div className="text-center border-b pb-4 mb-4">
          <h2 className="text-xl font-semibold uppercase tracking-wide text-gray-800">
            Detail Pesanan
          </h2>
          <p className="text-gray-500 text-xs mt-1">ID Pesanan: {detailPesanan?.idPesanan}</p>
        </div>
        {/* INFO PEMESAN - Grid Layout */}
             <div className="mb-4 text-sm">
          <div className="grid grid-cols-2 gap-2">
            {/* Left Column */}
            <div className="space-y-1">
              {/* Nama */}
              {detailPesanan?.namaPelanggan && (
                <p>
                  <span className="font-medium text-gray-700">Nama:</span>{" "}
                  {detailPesanan.namaPelanggan}
                </p>
              )}

              {/* Telepon kalau Prasmanan */}
              {detailPesanan?.jenisPesanan === "Prasmanan" && detailPesanan?.nomorTelepon && (
                <p>
                  <span className="font-medium text-gray-700">Telepon:</span>{" "}
                  {detailPesanan.nomorTelepon}
                </p>
              )}

              {/* Jenis */}
              <p>
                <span className="font-medium text-gray-700">Jenis:</span>{" "}
                {detailPesanan?.jenisPesanan}
              </p>

              {/* Meja hanya untuk Dine in */}
              {detailPesanan?.jenisPesanan === "Dine in" && (
                <p>
                  <span className="font-medium text-gray-700">Meja:</span>{" "}
                  {detailPesanan?.nomorMeja || "-"}
                </p>
              )}
            </div>

            {/* Right Column */}
            <div className="space-y-1 text-right">
              {/* Tanggal */}
              <p>
                <span className="font-medium text-gray-700">Tanggal:</span>{" "}
                {detailPesanan?.tanggal ? formatTanggalIndonesia(detailPesanan.tanggal) : "-"}
              </p>

              {/* Status Pembayaran */}
              <p>
                <span className="font-medium text-gray-700">Pembayaran:</span>{" "}
                <span className={detailPesanan?.statusPembayaran === "pending" ? "text-yellow-600" : 
                                  detailPesanan?.statusPembayaran === "paid" ? "text-green-600" : "text-gray-600"}>
                  {detailPesanan?.statusPembayaran || "-"}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* DAFTAR MENU */}
        <div className="border-y py-4 mb-4 max-h-48 overflow-y-auto space-y-3 pr-2">
          {detailPesanan?.detailMenu?.map((item, index) => (
            <div key={index} className="flex justify-between items-start">
              <div>
                <div className="font-medium text-gray-800">{item.namaMenu}</div>
                <div className="text-xs text-gray-500">
                  {item.jumlahItemPesan} x {formatRupiah(item.hargaPermenu)}
                </div>
                {item.catatanPesanan && (
                  <div className="text-xs italic text-gray-400">
                    ({item.catatanPesanan})
                  </div>
                )}
                {item.statusMakanan && (
                  <div className="text-xs text-gray-500 mt-1">
                    Status: <span className={
                      item.statusMakanan === "Menunggu" ? "text-yellow-600" :
                      item.statusMakanan === "Diproses" ? "text-blue-600" :
                      item.statusMakanan === "Selesai" ? "text-green-600" : "text-gray-600"
                    }>{item.statusMakanan}</span>
                  </div>
                )}
              </div>
              <div className="text-right font-medium text-gray-700">
                {formatRupiah(item.subtotalBayar)}
              </div>
            </div>
          ))}
        </div>

        {/* TOTAL */}
        <div className="text-sm mb-2 flex justify-between text-gray-700">
          <span>Total Item:</span>
          <span className="font-semibold">{totalQty}</span>
        </div>
        <div className="text-lg font-bold flex justify-between border-t pt-3 text-green-700">
          <span>Total Bayar:</span>
          <span>{formatRupiah(subtotal)}</span>
        </div>

        {/* BUTTONS */}
        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-white bg-red-500 hover:bg-red-600 transition"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

export default ViewDetailPesanan;