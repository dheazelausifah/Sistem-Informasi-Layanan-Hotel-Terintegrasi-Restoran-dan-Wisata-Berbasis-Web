import React from "react";

const KonfirmasiPesananModal = ({ order, onClose, onConfirm, loading }) => {
  if (!order) return null;

  const { orderId, orderType, tanggal, namaPemesan, table, items, subtotal, totalQty, namaPetugas, tanggalKehadiran } = order;

  const formatRupiah = (value) =>
    `Rp ${Number(value).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  const formatTanggal = (dateString) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center px-4">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl p-6 text-sm font-sans">
        {/* HEADER */}
        <div className="text-center border-b pb-4 mb-4">
          <h2 className="text-xl font-semibold uppercase tracking-wide text-gray-800">
            Konfirmasi Pesanan
          </h2>
          <p className="text-gray-500 text-xs mt-1">ID Pesanan: {orderId}</p>
        </div>

        <div className="mb-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {/* ID Pesanan */}
          <div>
            <label className="block text-gray-600 mb-1">Petugas</label>
            <input
              type="text"
              value={namaPetugas}
              disabled
              className="w-full bg-gray-100 text-black rounded-md px-3 py-2"
            />
          </div>
          {/* Jenis Pesanan */}
          <div>
            <label className="block text-gray-600 mb-1">Jenis Pesanan</label>
            <input
              type="text"
              value={orderType}
              disabled
              className="w-full bg-gray-100 text-black rounded-md px-3 py-2"
            />
          </div>

          {/* Nama Pemesan */}
          <div>
            <label className="block text-gray-600 mb-1">Nama Pemesan</label>
            <input
              type="text"
              value={namaPemesan?.namaPelanggan || "-"}
              disabled
              className="w-full bg-gray-100 text-black rounded-md px-3 py-2"
            />
          </div>

          {/* Nomor Telepon */}
          {orderType === "Prasmanan" && (
            <div>
              <label className="block text-gray-600 mb-1">Nomor Telepon</label>
              <input
                type="text"
                value={namaPemesan?.nomorTelepon || "-"}
                disabled
                className="w-full bg-gray-100 text-black rounded-md px-3 py-2"
              />
            </div>
          )}

          {/* Meja (jika Dine in) */}
          {orderType === "Dine in" && (
            <div>
              <label className="block text-gray-600 mb-1">Nomor Meja</label>
              <input
                type="text"
                value={table?.nomorMeja || "-"}
                disabled
                className="w-full bg-gray-100 text-black rounded-md px-3 py-2"
              />
            </div>
          )}

          {/* Tanggal */}
          {orderType === "Prasmanan" ? (
            <>
              <div>
                <label className="block text-gray-600 mb-1">Tanggal Pesanan</label>
                <input
                  type="text"
                  value={formatTanggal(tanggal)}
                  disabled
                  className="w-full bg-gray-100 text-black rounded-md px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-gray-600 mb-1">Tanggal Kehadiran</label>
                <input
                  type="text"
                  value={formatTanggal(tanggalKehadiran)}
                  disabled
                  className="w-full bg-gray-100 text-black rounded-md px-3 py-2"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-gray-600 mb-1">Tanggal</label>
              <input
                type="text"
                value={formatTanggal(tanggal)}
                disabled
                className="w-full bg-gray-100 text-black rounded-md px-3 py-2"
              />
            </div>
          )}
        </div>

        {/* DAFTAR MENU */}
        <div className="border-y py-4 mb-4 max-h-36 overflow-y-auto space-y-3 pr-2">
          {items.map((item, index) => (
            <div key={index} className="flex justify-between items-start">
              <div>
                <div className="font-medium text-gray-800">{item.namaMenu}</div>
                <div className="text-xs text-gray-500">
                  {item.jumlahItemPesan} x {formatRupiah(item.hargaMenu)}
                </div>
                {item.catatanPesanan && (
                  <div className="text-xs italic text-gray-400">
                    ({item.catatanPesanan})
                  </div>
                )}
              </div>
              <div className="text-right font-medium text-gray-700">
                {formatRupiah(item.jumlahItemPesan * item.hargaMenu)}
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
            className="px-4 py-1.5 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-1.5 rounded-lg text-white transition ${
              loading
                ? "bg-green-400 cursor-not-allowed"
                : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {loading ? "Memproses..." : "Konfirmasi"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default KonfirmasiPesananModal;