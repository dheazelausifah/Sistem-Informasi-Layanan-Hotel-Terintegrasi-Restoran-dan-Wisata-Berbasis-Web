import React from "react";
import { FaBell, FaArrowRight, FaTimes } from "react-icons/fa";

export default function NotifikasiKasir({ newOrder, onDismiss, onConfirm }) {
  if (!newOrder || !newOrder.idPesanan) return null;

  console.log("New Order: ", newOrder);
  
  // Format tanggal ke tampilan Indonesia
const formatTanggal = (tanggalString) => {
  const options = { year: "numeric", month: "long", day: "numeric" };
  return new Date(tanggalString).toLocaleDateString("id-ID", options);
};
 
  const formatRupiah = (value) => `Rp ${Number(value).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
      onClick={onDismiss}
    >
      <div
        className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
              <FaBell size={20} />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Pesanan Baru</h3>
              <p className="text-sm text-gray-500">Ada pesanan baru masuk</p>
            </div>
          </div>
          <button onClick={onDismiss} className="text-gray-400 hover:text-gray-600 transition">
            <FaTimes size={18} />
          </button>
        </div>
  
        {/* Info Pesanan dalam kotak */}
        <div className="bg-gray-50 rounded-xl p-4 text-sm space-y-3">
          <div className="flex justify-between">
            <span className="text-gray-500">ID Pesanan:</span>
            <span className="font-medium text-gray-800">{newOrder.idPesanan}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Pelanggan:</span>
            <span className="font-medium text-gray-800">{newOrder.namaPelanggan}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Tanggal:</span>
            <span className="font-medium text-gray-800">{formatTanggal(newOrder.tanggal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Jenis Pesanan:</span>
            <span className="font-medium text-gray-800">{newOrder.jenisPesanan}</span>
          </div>
        </div>
  
        {/* Total Bayar Besar */}
        <div className="mt-4 text-center">
          <p className="text-gray-500 text-sm">Total Bayar</p>
          <p className="text-2xl font-bold text-green-600">{formatRupiah(newOrder.totalBayar)}</p>
        </div>
  
        {/* Tombol Aksi */}
        <div className="flex justify-end mt-6">
          <button
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition"
            onClick={onConfirm}
          >
            Konfirmasi <FaArrowRight size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}