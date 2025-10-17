import React from "react";
import { CheckCircle, Receipt, CalendarDays, User, CreditCard, Bookmark, Package } from 'lucide-react';



const ModalPembayaranBerhasil = ({ isOpen, onClose, onLihatStruk, orderDetails }) => {
  if (!isOpen || !orderDetails) return null;

  // Format rupiah untuk tampilan nominal bayar
  const formatRupiah = (value) => `Rp ${Number(value || 0).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  // Calculate total and other payment details
  const totalAmount = orderDetails.totalHarga || 0;
  const paidAmount = orderDetails.nominalBayar || 0;
  const uangDimasukkan = orderDetails.uangDimasukkan || paidAmount;
  const kembalian = orderDetails.kembalian || 0;
  const isDp = orderDetails.jenisPembayaran === "DP";
  const isCash = orderDetails.metodePembayaran === "Cash";
  const formatTanggalSekarang = () => {
  const now = new Date();

  const options = {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  };

  return new Intl.DateTimeFormat("id-ID", options).format(now) + " WIB";
};
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-lg w-full max-w-md mx-4 overflow-hidden animate-fadeIn">
        {/* Success Icon and Status */}
        <div className="flex items-center gap-3 p-5 border-b border-gray-100">
          <div className="bg-green-100 p-2 rounded-full">
            <CheckCircle size={20} className="text-green-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-green-600">Pembayaran Berhasil</h2>
            <p className="text-sm text-gray-500">
              Pesanan <span className="font-medium">{orderDetails.idPesanan}</span> telah dikonfirmasi
            </p>
          </div>
        </div>

        {/* Receipt-like Content */}
        <div className="p-5">
          {/* Customer Details */}
          <div className="space-y-3 mb-5">
            <div className="flex items-center gap-3">
              <User size={16} className="text-gray-400" />
              <div className="flex justify-between w-full">
                <span className="text-gray-600">Pelanggan</span>
                <span className="font-medium text-gray-800">{orderDetails.namaPelanggan}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <CreditCard size={16} className="text-gray-400" />
              <div className="flex justify-between w-full">
                <span className="text-gray-600">Metode</span>
                <span className="font-medium text-gray-800">{orderDetails.metodePembayaran}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Package size={16} className="text-gray-400" />
              <div className="flex justify-between w-full">
                <span className="text-gray-600">Jenis Pesanan</span>
                <span className="font-medium text-gray-800">{orderDetails.jenisPesanan}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Bookmark size={16} className="text-gray-400" />
              <div className="flex justify-between w-full">
                <span className="text-gray-600">Jenis Pembayaran</span>
                <span className="font-medium text-gray-800">{isDp ? "DP (Uang Muka)" : "Pembayaran Penuh"}</span>
              </div>
            </div>
          </div>
          
          {/* Dashed separator */}
          <div className="border-t border-dashed border-gray-200 my-4"></div>

          {/* Payment Summary */}
          <div className="space-y-2.5">
            {/* Total Order Amount */}
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Pesanan</span>
              <span className="font-medium">{formatRupiah(totalAmount)}</span>
            </div>
            
            {/* Paid Amount */}
            <div className="flex justify-between items-center">
              <span className="text-gray-600">{isDp ? "DP Dibayarkan" : "Dibayarkan"}</span>
              <span className="font-medium">{formatRupiah(paidAmount)}</span>
            </div>
            
            {/* Show Cash Amount (Uang Dimasukkan) for Cash payments */}
            {isCash && (
              <div className="flex justify-between items-center text-gray-600">
                <span>Uang Dimasukkan</span>
                <span className="font-medium">{formatRupiah(uangDimasukkan)}</span>
              </div>
            )}
            
            {/* Show Change (Kembalian) for Cash payments */}
            {isCash && kembalian > 0 && (
              <div className="flex justify-between items-center text-green-600">
                <span>Kembalian</span>
                <span className="font-medium">{formatRupiah(kembalian)}</span>
              </div>
            )}
            
            {/* Show Remaining Amount for DP payments */}
            {isDp && (
              <div className="flex justify-between items-center text-blue-600">
                <span>Sisa Pembayaran</span>
                <span className="font-medium">{formatRupiah(totalAmount - paidAmount)}</span>
              </div>
            )}
          </div>
          
          {/* Total Line */}
          <div className="bg-gray-50 p-4 rounded-lg mt-4 flex justify-between items-center">
            <span className="font-medium text-gray-700">{isDp ? "Total DP" : "Total Bayar"}</span>
            <span className="text-xl font-bold text-green-600">{formatRupiah(paidAmount)}</span>
          </div>
          
          {/* Timestamp - Optional */}
          <div className="flex items-center justify-center gap-1.5 mt-4 text-xs text-gray-500">
        <CalendarDays size={14} className="text-gray-400" />
        <span>{formatTanggalSekarang()}</span>
      </div>
        </div>

        {/* Action Buttons */}
        <div className="p-5 border-t border-gray-100">
          <div className="flex gap-3">
            <button
              onClick={onLihatStruk}
              className="flex-1 bg-gray-100 text-gray-700 hover:bg-gray-200 py-3 rounded-lg font-medium flex items-center justify-center gap-2 transition-all"
            >
              <Receipt size={18} />
              Lihat Struk
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-green-600 text-white hover:bg-green-700 py-3 rounded-lg font-medium transition-all"
            >
              Selesai
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModalPembayaranBerhasil;