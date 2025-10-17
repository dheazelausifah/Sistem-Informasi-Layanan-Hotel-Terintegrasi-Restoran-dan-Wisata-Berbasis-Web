import React, { useState } from "react";

const FilterLaporanResto = ({ onClose, onApply }) => {
  const [tanggalAwal, setTanggalAwal] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const [jenisPesanan, setJenisPesanan] = useState("all");
  const [metodePembayaran, setMetodePembayaran] = useState("all");
  const [statusPembayaran, setStatusPembayaran] = useState("all");

  // Function untuk set filter hari ini
  const setFilterHariIni = () => {
    const today = new Date().toISOString().split('T')[0];
    setTanggalAwal(today);
    setTanggalAkhir(today);
  };

  // Function untuk reset semua filter
  const resetFilter = () => {
    setTanggalAwal("");
    setTanggalAkhir("");
    setJenisPesanan("all");
    setMetodePembayaran("all");
    setStatusPembayaran("all");
  };

  const handleApply = () => {
    onApply({
      tanggalAwal,
      tanggalAkhir,
      jenisPesanan,
      metodePembayaran,
      statusPembayaran,
    });
    onClose(); // Tutup modal setelah diterapkan
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-6 rounded-lg shadow-lg w-96 max-h-[90vh] overflow-y-auto">
        <h2 className="text-xl font-bold mb-4">Filter Laporan</h2>

        {/* Quick Actions */}
        <div className="mb-4 flex gap-2">
          <button
            className="bg-green-500 text-white px-3 py-1 rounded text-sm"
            onClick={setFilterHariIni}
          >
            Hari Ini
          </button>
          <button
            className="bg-gray-400 text-white px-3 py-1 rounded text-sm"
            onClick={resetFilter}
          >
            Reset
          </button>
        </div>

        {/* Tanggal Awal */}
        <label className="block mb-2 font-medium">Tanggal Awal</label>
        <input
          type="date"
          className="w-full p-2 border rounded mb-4 focus:border-blue-500 focus:outline-none"
          value={tanggalAwal}
          onChange={(e) => setTanggalAwal(e.target.value)}
        />

        {/* Tanggal Akhir */}
        <label className="block mb-2 font-medium">Tanggal Akhir</label>
        <input
          type="date"
          className="w-full p-2 border rounded mb-4 focus:border-blue-500 focus:outline-none"
          value={tanggalAkhir}
          onChange={(e) => setTanggalAkhir(e.target.value)}
        />

        {/* Jenis Pesanan */}
        <label className="block mb-2 font-medium">Jenis Pesanan</label>
        <select
          className="w-full p-2 border rounded mb-4 focus:border-blue-500 focus:outline-none"
          value={jenisPesanan}
          onChange={(e) => setJenisPesanan(e.target.value)}
        >
          <option value="all">Semua</option>
          <option value="dine-in">Dine-In</option>
          <option value="takeaway">Takeaway</option>
          <option value="delivery">Prasmanan</option>
          <option value="delivery">Layanan Hotel (Room Service)</option>
        </select>

        {/* Metode Pembayaran */}
        <label className="block mb-2 font-medium">Metode Pembayaran</label>
        <select
          className="w-full p-2 border rounded mb-4 focus:border-blue-500 focus:outline-none"
          value={metodePembayaran}
          onChange={(e) => setMetodePembayaran(e.target.value)}
        >
          <option value="all">Semua</option>
          <option value="qriz">QRIS</option>
          <option value="cash">Cash</option>
        </select>

        {/* Status Pembayaran */}
        <label className="block mb-2 font-medium">Status Pembayaran</label>
        <select
          className="w-full p-2 border rounded mb-4 focus:border-blue-500 focus:outline-none"
          value={statusPembayaran}
          onChange={(e) => setStatusPembayaran(e.target.value)}
        >
          <option value="all">Semua</option>
          <option value="success">Selesai</option>
          <option value="pending">Pending</option>
          <option value="failed">Gagal</option>
          <option value="cancelled">Dibatalkan</option>
        </select>

        {/* Action Buttons */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <button
            className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600 transition-colors"
            onClick={onClose}
          >
            Batal
          </button>
          <button
            className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition-colors"
            onClick={handleApply}
          >
            Terapkan
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterLaporanResto;