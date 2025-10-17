// components/kasirResto/modalsKasir/ModalLihatPesanan.jsx
import React from "react";

const ModalLihatPesanan = ({ isOpen, onClose, notificationId, orderData, onConfirmOrder, isConfirming }) => {
  if (!isOpen) return null;

  // Debug: Log data yang diterima
  console.log('orderData received:', orderData);

  // Handle jika data masih dalam wrapper response
  const data = orderData?.data || orderData;

  // Jika tidak ada data, tampilkan loading atau pesan error
  if (!data) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 backdrop-blur-sm">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Memuat data pesanan...</p>
        </div>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    // Konversi string ke number jika diperlukan
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return `Rp ${numAmount.toLocaleString('id-ID')}`;
  };

  const formatDateTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'menunggu konfirmasi':
        return 'bg-yellow-100 text-yellow-800';
      case 'dijadwalkan':
        return 'bg-blue-100 text-blue-800';
      case 'selesai':
        return 'bg-green-100 text-green-800';
      case 'dibatalkan':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full max-h-[95vh] overflow-y-auto">
        
        {/* Header */}
        <div className="relative p-4 pb-3">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-all duration-200"
            disabled={isConfirming}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* Title Section */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
              <span className="text-lg">🍽️</span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-orange-600">Detail Pesanan Resto</h2>
              <div className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(data?.statusPesananResto)}`}>
                {data?.statusPesananResto}
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 pb-4 space-y-4">
          
          {/* ID Pesanan */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <span className="text-gray-600 text-sm">ID Pesanan</span>
            </div>
            <span className="font-semibold text-gray-900 text-sm">{data?.idPesanan}</span>
          </div>

          {/* Informasi Pelanggan */}
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center mb-2">
              <div className="w-6 h-6 bg-green-100 rounded-lg flex items-center justify-center mr-2">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <span className="text-green-600 font-semibold text-sm">Data Pelanggan</span>
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Nama:</span>
                <span className="font-semibold text-gray-900">{data?.pelanggan?.nama || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Telepon:</span>
                <span className="font-semibold text-gray-900">{data?.pelanggan?.telepon || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">No. Meja:</span>
                <span className="font-semibold text-gray-900">{data?.meja?.nomor || '-'}</span>
              </div>
            </div>
          </div>

          {/* Tanggal Pesanan */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="text-gray-600 text-sm">Tanggal Pesan</span>
            </div>
            <span className="font-semibold text-gray-900 text-sm">{formatDateTime(data?.tanggalPesanan)}</span>
          </div>

          {/* Tanggal Kehadiran */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <span className="text-gray-600 text-sm">Tanggal Kehadiran</span>
            </div>
            <span className="font-semibold text-gray-900 text-sm">{formatDateTime(data?.tanggalKehadiran)}</span>
          </div>

          {/* Jam Kehadiran */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="text-gray-600 text-sm">Jam Kehadiran</span>
            </div>
            <span className="font-semibold text-gray-900 text-sm">{formatTime(data?.tanggalKehadiran)}</span>
          </div>

          {/* Jenis Pesanan */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </div>
              <span className="text-gray-600 text-sm">Jenis Pesanan</span>
            </div>
            <span className="font-semibold text-gray-900 text-sm capitalize">{data?.jenisPesanan}</span>
          </div>

          {/* Detail Menu Section */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mr-3">
                  <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                </div>
                <span className="text-blue-600 font-semibold text-sm">Detail Menu</span>
              </div>
              <span className="text-gray-500 text-xs">Total: {data?.totalQty} item</span>
            </div>
            
            {/* Items dari order */}
            {data?.items && data.items.length > 0 && data.items.map((item, index) => (
              <div key={index} className="bg-blue-50 rounded-lg p-3 mb-3">
                <div className="mb-2">
                  <span className="font-semibold text-gray-900 text-sm">{item.namaMenu}</span>
                  <span className="text-gray-500 text-xs ml-2">({item.kategori})</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Jumlah:</span>
                    <span className="font-semibold text-gray-900">{item.jumlahItemPesan}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Harga Satuan:</span>
                    <span className="font-semibold text-gray-900">{formatCurrency(item.hargaSatuan)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-bold text-blue-600">{formatCurrency(item.subtotal)}</span>
                  </div>
                  {item.catatanPesanan && item.catatanPesanan !== '-' && (
                    <div className="mt-2 p-2 bg-yellow-50 rounded border-l-4 border-yellow-400">
                      <span className="text-gray-600 text-xs">Catatan: </span>
                      <span className="text-gray-800 text-xs">{item.catatanPesanan}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Ringkasan Pembayaran */}
          <div className="bg-gray-50 rounded-lg p-3 mt-4">
            <div className="flex items-center mb-2">
              <div className="w-6 h-6 bg-green-100 rounded-lg flex items-center justify-center mr-2">
                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
              <span className="text-green-600 font-semibold text-sm">Ringkasan Pembayaran</span>
            </div>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Total Bayar:</span>
                <span className="font-bold text-gray-900">{formatCurrency(data?.totalBayar)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Metode Pembayaran:</span>
                <span className="font-semibold text-gray-900">{data?.pembayaran?.metode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Status Pembayaran:</span>
                <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(data?.pembayaran?.status)}`}>
                  {data?.pembayaran?.status}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer dengan tombol aksi */}
        <div className="p-4">
          {data?.statusPesananResto?.toLowerCase() === 'menunggu konfirmasi' && (
            <button
              onClick={() => onConfirmOrder(notificationId)}
              disabled={isConfirming}
              className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white py-3 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center justify-center"
            >
              {isConfirming ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Sedang Memvalidasi...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Validasi Pesanan
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
};

export default ModalLihatPesanan;