import React, { useState, useEffect, useCallback } from "react";
import { X, Wallet, QrCode, ChevronsRight, Receipt, CreditCard, ArrowDownSquare, AlertCircle  } from 'lucide-react';

const formatRupiah = (value) =>
  `Rp ${Number(value || 0)
    .toFixed(0)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

export default function ModalPembayaran({ isOpen, onClose, pesanan, onSubmit }) {
  const [metodePembayaran, setMetodePembayaran] = useState("Cash");
  const [jenisPembayaran, setJenisPembayaran] = useState("penuh");
  const [nominalBayar, setNominalBayar] = useState(0);
  const [isNominalEditable, setIsNominalEditable] = useState(true);
  const [isPembayaranDPAllowed, setIsPembayaranDPAllowed] = useState(false);
  const [kembalian, setKembalian] = useState(0);

  // Initialize based on pesanan type
  const initializeValues = useCallback(() => {
    if (pesanan) {
      const totalAmount = pesanan.totalBayar || pesanan.totalHarga || 0;
      
      // Set initial values based on pesanan type
      if (pesanan.jenisPesanan === "Prasmanan") {
        setIsPembayaranDPAllowed(true);
        if (jenisPembayaran === "DP") {
          setNominalBayar(totalAmount / 2);
        } else {
          setNominalBayar(totalAmount);
        }
      } else {
        // For Dine In and Take Away
        setIsPembayaranDPAllowed(false);
        setJenisPembayaran("penuh");
        setNominalBayar(totalAmount);
      }
    }
  }, [pesanan, jenisPembayaran]);
  
  useEffect(() => {
    initializeValues();
  }, [initializeValues]);

  // Handle payment method changes and update nominal accordingly
  const updateNominalBasedOnMethod = useCallback(() => {
    if (metodePembayaran === "Cash") {
      setIsNominalEditable(true);
    } else {
      setIsNominalEditable(false);
      if (pesanan) {
        const totalAmount = pesanan.totalBayar || pesanan.totalHarga || 0;
        if (jenisPembayaran === "DP") {
          setNominalBayar(totalAmount / 2);
        } else {
          setNominalBayar(totalAmount);
        }
      }
    }
  }, [metodePembayaran, pesanan, jenisPembayaran]);
  
  useEffect(() => {
    updateNominalBasedOnMethod();
  }, [updateNominalBasedOnMethod]);
  
  // Calculate kembalian function
  const calculateKembalian = useCallback(() => {
    if (pesanan && metodePembayaran === "Cash") {
      const totalAmount = pesanan.totalBayar || pesanan.totalHarga || 0;
      setKembalian(Math.max(nominalBayar - totalAmount, 0));
    } else {
      setKembalian(0);
    }
  }, [pesanan, metodePembayaran, nominalBayar]);
  
  // Update kembalian whenever relevant values change
  useEffect(() => {
    calculateKembalian();
  }, [calculateKembalian]);

  if (!isOpen || !pesanan) return null;

  const handleMetodePembayaranChange = (e) => {
    setMetodePembayaran(e.target.value);
  };

const handleJenisPembayaranChange = (e) => {
  const value = e.target.value;
  setJenisPembayaran(value);
  
  const totalAmount = pesanan.totalBayar || pesanan.totalHarga || 0;
  
  if (value === "DP") {
    // Tetapkan nominal bayar untuk DP tepat 50% dari total
    const minimalDP = totalAmount * 0.5;
    setNominalBayar(minimalDP);
  } else {
    setNominalBayar(totalAmount);
  }
};

const handleNominalChange = (e) => {
  // Clear the input field immediately when user starts typing
  const rawValue = e.target.value.replace(/[^0-9]/g, "");
  const value = parseInt(rawValue || 0, 10);
  
  // Jika jenis pembayaran adalah DP, pastikan nominal tidak kurang dari 50%
  if (jenisPembayaran === "DP") {
    const totalAmount = pesanan.totalBayar || pesanan.totalHarga || 0;
    const minimalDP = totalAmount * 0.5;
    
    // Validasi bahwa nominal tidak kurang dari minimal DP
    if (value < minimalDP) {
      // Optional: Tampilkan pesan peringatan real-time jika diperlukan
      // Atau biarkan user memasukkan apapun, tapi nanti akan ada validasi di handleBayar
    }
  }
  
  setNominalBayar(value);
  // calculateKembalian will be called automatically via useEffect
};
// Modifikasi pada handleBayar di ModalPembayaran.jsx

const handleBayar = () => {
  const totalAmount = pesanan.totalBayar || pesanan.totalHarga || 0;
  const minimalDP = totalAmount * 0.5;
  
  if (nominalBayar <= 0) {
    alert("Nominal pembayaran tidak boleh 0");
    return;
  }
  
  if (jenisPembayaran === "DP") {
    if (nominalBayar < minimalDP) {
      alert(`Pembayaran DP minimal 50% dari total tagihan (${formatRupiah(minimalDP)})`);
      return;
    }
  } else if (metodePembayaran === "Cash" && nominalBayar < totalAmount) {
    alert("Pembayaran kurang dari total tagihan");
    return;
  }

  let actualPaymentAmount;
      
  if (jenisPembayaran === "DP") {
    // Untuk DP, simpan jumlah nominal yang dibayarkan
    actualPaymentAmount = nominalBayar;
  } else {
    // Untuk pembayaran penuh, simpan nilai total tagihan, bukan nominal yang dibayarkan
    actualPaymentAmount = totalAmount;
  }

  const pembayaranData = {
    idPesanan: pesanan.idPesanan,
    idPembayaran: pesanan.idPembayaran,
    idDetailPembayaran: pesanan.idDetailPembayaran,
    jenisPembayaran,
    metodePembayaran,
    nominalBayar: actualPaymentAmount, // Payment amount for the database
    uangDimasukkan: nominalBayar, // Store the exact amount entered by customer
    kembalian: metodePembayaran === "Cash" ? kembalian : 0,
    tanggalPembayaran: pesanan.tanggalPembayaran || new Date().toISOString(),
  };
  // PERBAIKAN TAMBAHAN: Simpan data pembayaran ke localStorage
  const dataPembayaranStruk = {
    idPesanan: pesanan.idPesanan,
    uangDimasukkan: nominalBayar,
    kembalian: metodePembayaran === "Cash" ? kembalian : 0,
    metodePembayaran: metodePembayaran,
    jenisPembayaran: jenisPembayaran,
    timestamp: new Date().getTime()
  };
  
  localStorage.setItem(`pembayaran_${pesanan.idPesanan}`, JSON.stringify(dataPembayaranStruk));

  onSubmit(pembayaranData);
};

  // Calculate sisa pembayaran
  const totalAmount = pesanan.totalBayar || pesanan.totalHarga || 0;
  const sisaPembayaran = Math.max(totalAmount - nominalBayar, 0);

return (
  <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-70"
    onClick={onClose}
  >
    <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full mx-4 overflow-hidden animate-fadeIn"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Enhanced Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 text-white px-6 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Receipt size={22} className="text-white" />
            <h3 className="font-semibold text-lg">Pembayaran</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-white hover:bg-opacity-20 rounded-full transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        
        {/* Order Quick Info in Header */}
        <div className="mt-3 bg-white bg-opacity-20 p-3 rounded-lg flex justify-between text-sm">
          <div className="flex flex-col">
            <span className="text-white text-opacity-80 text-xs">Pesanan ID</span>
            <span className="font-medium">{pesanan.idPesanan}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-white text-opacity-80 text-xs">Pelanggan</span>
            <span className="font-medium">{pesanan.namaPelanggan}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-white text-opacity-80 text-xs">Total</span>
            <span className="font-bold text-lg text-yellow-200">{formatRupiah(totalAmount)}</span>
          </div>
        </div>
      </div>

      <div className="p-5">
        <div className="space-y-4">
          {/* Payment Details */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg shadow-sm">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-gray-500 text-xs block">ID Pembayaran</span>
                <span className="font-medium text-sm block">{pesanan.idPembayaran}</span>
              </div>
              <div>
                <span className="text-gray-500 text-xs block">Jenis Pesanan</span>
                <span className="font-medium text-sm block">{pesanan.jenisPesanan}</span>
              </div>
            </div>
          </div>

          {/* Jenis Pembayaran */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Jenis Pembayaran
            </label>
            <select
              value={jenisPembayaran}
              onChange={handleJenisPembayaranChange}
              disabled={!isPembayaranDPAllowed}
              className={`w-full px-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${!isPembayaranDPAllowed ? "bg-gray-100" : "bg-white"}`}
            >
              <option value="penuh">Pembayaran Penuh</option>
              {isPembayaranDPAllowed && <option value="DP">DP (Uang Muka)</option>}
            </select>
            {!isPembayaranDPAllowed && (
              <p className="text-xs text-gray-500 mt-1 px-1">Hanya pesanan Prasmanan yang bisa menggunakan DP</p>
            )}
          </div>

          {/* Metode Pembayaran */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                className={`flex flex-col items-center justify-center py-3 px-2 border rounded-lg transition-all ${
                  metodePembayaran === 'Cash'
                    ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-md scale-105'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-600'
                }`}
                onClick={() => handleMetodePembayaranChange({ target: { value: 'Cash' } })}
              >
                <Wallet size={18} className={metodePembayaran === 'Cash' ? 'text-blue-500' : 'text-gray-400'} />
                <span className="mt-1 text-xs font-medium">Cash</span>
              </button>
              <button
                type="button"
                className={`flex flex-col items-center justify-center py-3 px-2 border rounded-lg transition-all ${
                  metodePembayaran === 'QRIS'
                    ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-md scale-105'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-600'
                }`}
                onClick={() => handleMetodePembayaranChange({ target: { value: 'QRIS' } })}
              >
                <QrCode size={18} className={metodePembayaran === 'QRIS' ? 'text-blue-500' : 'text-gray-400'} />
                <span className="mt-1 text-xs font-medium">QRIS</span>
              </button>
              <button
                type="button"
                className={`flex flex-col items-center justify-center py-3 px-2 border rounded-lg transition-all ${
                  metodePembayaran === 'TransferBank'
                    ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-md scale-105'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-600'
                }`}
                onClick={() => handleMetodePembayaranChange({ target: { value: 'TransferBank' } })}
              >
                <CreditCard size={18} className={metodePembayaran === 'TransferBank' ? 'text-blue-500' : 'text-gray-400'} />
                <span className="mt-1 text-xs font-medium">Transfer</span>
              </button>
            </div>
          </div>

          {/* Nominal Bayar */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Input Nominal
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-500 font-medium text-sm">
                Rp
              </span>
              <input
                type="text"
                value={formatRupiah(nominalBayar).replace("Rp ", "")}
                onChange={handleNominalChange}
                disabled={!isNominalEditable}
                onClick={(e) => isNominalEditable && e.target.select()}
                className={`w-full pl-10 pr-3 py-2.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-right ${!isNominalEditable ? "bg-gray-100" : "bg-white"}`}
              />
            </div>
            {!isNominalEditable && (
              <p className="text-xs text-gray-500 mt-1 px-1">Nominal tidak bisa diubah untuk metode non-cash</p>
            )}
          </div>

          {/* Kembalian - Shown for Cash payments when nominalBayar > totalAmount */}
          {metodePembayaran === "Cash" && kembalian > 0 && (
            <div className="bg-green-50 p-3 rounded-lg text-sm">
              <div className="flex items-center">
                <ArrowDownSquare size={16} className="text-green-500 mr-2" />
                <p className="font-medium text-green-700">Kembalian: {formatRupiah(kembalian)}</p>
              </div>
            </div>
          )}

          {/* Sisa Pembayaran - Show for any payment type if there's remaining balance */}
          {sisaPembayaran > 0 && (
            <div className={`${jenisPembayaran === "DP" ? "bg-blue-50" : "bg-red-50"} p-3 rounded-lg text-sm`}>
              <div className="flex items-center">
                <AlertCircle size={16} className={`${jenisPembayaran === "DP" ? "text-blue-500" : "text-red-500"} mr-2`} />
                <p className={`${jenisPembayaran === "DP" ? "text-blue-700" : "text-red-700"} font-medium`}>
                  Sisa Pembayaran: {formatRupiah(sisaPembayaran)}
                </p>
              </div>
              {jenisPembayaran === "DP" && nominalBayar < totalAmount * 0.5 && (
                <div className="mt-2 flex items-center text-red-600 text-xs">
                  <AlertCircle className="w-3 h-3 mr-1" />
                  Nominal DP minimal adalah 50% dari total ({formatRupiah(totalAmount * 0.5)})
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-colors text-sm"
            onClick={onClose}
          >
            Batal
          </button>
          <button
            className="px-4 py-2 flex items-center justify-center gap-2 rounded-lg transition-all text-white font-medium text-sm bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 shadow-lg hover:shadow-blue-200"
            onClick={handleBayar}
          >
            Proses Pembayaran <ChevronsRight size={16} />
          </button>
        </div>
      </div>
    </div>
  </div>
);
}