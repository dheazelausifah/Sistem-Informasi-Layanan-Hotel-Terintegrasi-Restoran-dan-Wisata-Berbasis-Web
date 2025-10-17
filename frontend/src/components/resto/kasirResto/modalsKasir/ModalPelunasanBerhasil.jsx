import React from 'react';
import { CheckCircle, FileText, X } from 'lucide-react';

const ModalPelunasanBerhasil = ({ isOpen, onClose, onLihatStruk, orderDetails, kembalian }) => {
  if (!isOpen) return null;

  const formatRupiah = (value) => {
    const numValue = Number(value || 0);
    return `Rp ${numValue.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
  };

  // Pastikan kembalian tidak undefined
  const kembalianValue = kembalian?.kembalian || 0;

  return (
  <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-60">
    <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 overflow-hidden animate-fadeIn">
      
      {/* Tombol close */}
      <div className="flex items-center justify-end px-6 pt-4">
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-100 rounded-full transition-colors text-gray-500"
        >
          <X size={20} />
        </button>
      </div>

      {/* Konten utama */}
      <div className="px-6 pb-6 text-center">
        
        {/* Icon berhasil */}
        <div className="mb-6 flex justify-center">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
            <CheckCircle size={50} className="text-green-500" />
          </div>
        </div>

        <h3 className="text-2xl font-bold text-gray-800 mb-2">Pelunasan Berhasil!</h3>
        <p className="text-gray-600 mb-6">
          Pesanan dengan ID {orderDetails.idPesanan} telah berhasil dilunasi.
        </p>

        {/* BOX informasi pembayaran */}
        <div className="bg-gray-50 rounded-lg p-4 mb-6 text-sm text-left">

          {/* Total Bayar besar */}
          <div className="text-center mb-4">
            <span className="text-gray-600 text-sm block">Total Bayar</span>
            <span className="text-2xl font-bold text-green-600">
              {formatRupiah(orderDetails.totalHarga)}
            </span>
          </div>

          {/* Info pelanggan */}
          <div className="flex justify-between mb-2">
            <span className="text-gray-600">Pelanggan:</span>
            <span className="font-medium text-gray-800">{orderDetails.namaPelanggan}</span>
          </div>

          {/* Sisa pelunasan */}
          <div className="flex justify-between">
            <span className="text-gray-600">Sisa yang Dilunasi:</span>
            <span className="font-medium text-green-600">{formatRupiah(orderDetails.sisaPembayaran)}</span>
          </div>

          {/* Kembalian jika ada */}
          {kembalianValue > 0 && (
            <div className="flex justify-between mt-2">
              <span className="text-gray-600">Kembalian:</span>
              <span className="font-medium text-blue-600">{formatRupiah(kembalianValue)}</span>
            </div>
          )}
        </div>

        {/* Tombol aksi */}
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={onLihatStruk}
            className="w-full py-3 px-4 bg-blue-500 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2 hover:bg-blue-600 transition-colors"
          >
            <FileText size={16} />
            Lihat Struk
          </button>
          <button
            onClick={onClose}
            className="w-full py-3 px-4 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Kembali
          </button>
        </div>
      </div>
    </div>
  </div>
);

};

export default ModalPelunasanBerhasil;