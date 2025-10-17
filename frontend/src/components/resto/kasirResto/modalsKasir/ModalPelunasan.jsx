import React, { useState, useEffect, useRef } from 'react';
import { X, Wallet, QrCode, ChevronsRight, Receipt } from 'lucide-react';

const ModalPelunasan = ({ isOpen, onClose, orderDetails, onSubmit }) => {
  const [displayValue, setDisplayValue] = useState('');
  const [nominalBayar, setNominalBayar] = useState('');
  const [metodeBayar, setMetodeBayar] = useState('Cash');
  const [kembalian, setKembalian] = useState(0);
  const [isButtonDisabled, setIsButtonDisabled] = useState(true);
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens
      const initialValue = orderDetails.sisaPembayaran.toString();
      setNominalBayar(initialValue);
      setDisplayValue(formatRupiahInput(initialValue));
      setMetodeBayar('Cash');
    }
  }, [isOpen, orderDetails]);

useEffect(() => {
  const numericBayar = parseInt(nominalBayar || '0', 10);

  if (metodeBayar === 'Cash') {
    const kembalianValue = numericBayar - orderDetails.sisaPembayaran;
    setKembalian(kembalianValue >= 0 ? kembalianValue : 0);
  } else {
    setKembalian(0);
  }

  setIsButtonDisabled(
    metodeBayar === 'Cash'
      ? numericBayar < orderDetails.sisaPembayaran
      : false
  );

  if (metodeBayar === 'QRIS') {
    const sisaPembayaranValue = orderDetails.sisaPembayaran.toString();
    setNominalBayar(sisaPembayaranValue);
    setDisplayValue(formatRupiahInput(sisaPembayaranValue));
  }
}, [nominalBayar, metodeBayar, orderDetails]);



const handleSubmit = (e) => {
  if (e) {
    e.preventDefault();
  }
  
  // Untuk QRIS selalu kirim sisaPembayaran, untuk Cash kirim nilai yang dimasukkan
  // dan juga kirim nilai kembalian
onSubmit(
  {
    idPembayaran: orderDetails.idPembayaran,
    metodeBayar,
    // Selalu kirim nilai sisa pembayaran sebagai nominal yang dibayarkan
    nominalBayar: orderDetails.sisaPembayaran.toString(),
  },
  // Tetap kirim kembalian sebagai parameter terpisah untuk metode Cash
  metodeBayar === 'Cash' ? kembalian : 0
  );
};

 const formatRupiah = (value) => {
  const number = Number(value);
  if (isNaN(number)) return 'Rp 0';
  return `Rp ${number.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;
};

  const formatRupiahInput = (value) => {
    // Remove non-numeric characters
    const numericValue = value.toString().replace(/\D/g, '');
    // Format with thousand separators
    return numericValue === '' ? '' : numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    // Remove all non-numeric characters for processing
    const numericValue = value.replace(/\D/g, '');
    
    // Update the actual value for calculations
    setNominalBayar(numericValue);
    
    // Update the display value with formatting
    setDisplayValue(formatRupiahInput(numericValue));
  };

  const handleInputFocus = (e) => {
    // Select all text when input is focused for easy editing
    e.target.select();
  };

  const handleInputClick = (e) => {
    // Select all text when clicked for easy editing
    e.target.select();
  };

  if (!isOpen) return null;

return (
  <div className="fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-70">
    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden animate-fadeIn">
      {/* Enhanced Header */}
      <div className="bg-gradient-to-r from-green-600 to-green-500 text-white px-5 py-4">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Receipt size={20} className="text-white" />
            <h3 className="font-semibold text-lg">Pelunasan Pesanan</h3>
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
            <span className="font-medium">{orderDetails.idPesanan}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-white text-opacity-80 text-xs">Pelanggan</span>
            <span className="font-medium">{orderDetails.namaPelanggan}</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-white text-opacity-80 text-xs">Sisa Bayar</span>
            <span className="font-bold text-yellow-200">{formatRupiah(orderDetails.sisaPembayaran)}</span>
          </div>
        </div>
      </div>

      <div className="p-4">
        <div className="space-y-4">
          {/* Order details summary */}
          <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg shadow-sm border border-green-200">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <div>
                  <span className="text-gray-600 text-xs block">Total Pesanan</span>
                  <span className="font-medium text-sm block text-gray-800">{formatRupiah(orderDetails.totalHarga)}</span>
                </div>
                <div>
                  <span className="text-gray-600 text-xs block">DP Diterima</span>
                  <span className="font-medium text-sm text-green-700 block">{formatRupiah(orderDetails.nominalDP)}</span>
                </div>
              </div>
              <div className="flex flex-col justify-center items-center bg-gradient-to-br from-green-100 to-green-200 rounded-lg px-3 py-2 border border-green-300">
                <span className="text-green-700 text-xs mb-1 font-medium">Sisa Pembayaran</span>
                <span className="text-green-800 text-lg font-bold">{formatRupiah(orderDetails.sisaPembayaran)}</span>
              </div>
            </div>
          </div>

          {/* Payment method */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                className={`flex flex-col items-center justify-center py-3 px-3 border-2 rounded-lg transition-all ${
                  metodeBayar === 'Cash'
                    ? 'bg-green-50 border-green-500 text-green-700 shadow-md scale-105'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-600'
                }`}
                onClick={() => setMetodeBayar('Cash')}
              >
                <Wallet size={20} className={metodeBayar === 'Cash' ? 'text-green-500' : 'text-gray-400'} />
                <span className="mt-1 text-xs font-medium">Cash</span>
              </button>
              <button
                type="button"
                className={`flex flex-col items-center justify-center py-3 px-3 border-2 rounded-lg transition-all ${
                  metodeBayar === 'QRIS'
                    ? 'bg-green-50 border-green-500 text-green-700 shadow-md scale-105'
                    : 'border-gray-200 hover:bg-gray-50 text-gray-600'
                }`}
                onClick={() => setMetodeBayar('QRIS')}
              >
                <QrCode size={20} className={metodeBayar === 'QRIS' ? 'text-green-500' : 'text-gray-400'} />
                <span className="mt-1 text-xs font-medium">QRIS</span>
              </button>
            </div>
          </div>

          {/* Nominal Bayar */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Input Nominal
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-600 font-medium text-sm">
                Rp
              </span>
              <input
                ref={inputRef}
                type="text"
                value={displayValue}
                onChange={handleInputChange}
                onFocus={handleInputFocus}
                onClick={handleInputClick}
                disabled={metodeBayar === 'QRIS'}
                className={`w-full pl-10 pr-3 py-3 border rounded-lg shadow-sm text-sm text-right ${
                  metodeBayar === 'QRIS'
                    ? 'bg-gray-100 border-gray-300 text-gray-500 cursor-not-allowed'
                    : 'border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500'
                }`}
                placeholder="Contoh: 50.000"
              />
            </div>
            
            {metodeBayar === 'QRIS' && (
              <div className="mt-2 text-xs text-green-700 bg-green-50 p-3 rounded-lg border border-green-200">
                <div className="flex items-center">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2"></div>
                  <span className="font-medium">Pembayaran QRIS otomatis ({formatRupiah(orderDetails.sisaPembayaran)})</span>
                </div>
              </div>
            )}
            
            {metodeBayar === 'Cash' && Number(nominalBayar) > orderDetails.sisaPembayaran && (
              <div className="mt-2 text-xs text-emerald-700 bg-emerald-50 p-3 rounded-lg border border-emerald-200">
                <div className="flex items-center">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-2"></div>
                  <span className="font-medium">Kembalian: {formatRupiah(kembalian)}</span>
                </div>
              </div>
            )}
            
            {metodeBayar === 'Cash' && Number(nominalBayar) < orderDetails.sisaPembayaran && nominalBayar !== '' && (
              <div className="mt-2 text-xs text-red-700 bg-red-50 p-3 rounded-lg border border-red-200">
                <div className="flex items-center">
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full mr-2"></div>
                  <span className="font-medium">Nominal bayar kurang dari sisa pembayaran</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5">
          <button
            onClick={handleSubmit}
            disabled={isButtonDisabled}
            className={`w-full py-3 px-4 flex items-center justify-center gap-2 rounded-lg transition-all text-white font-medium text-sm ${
              isButtonDisabled
                ? 'bg-gray-300 cursor-not-allowed'
                : 'bg-gradient-to-r from-green-600 to-green-500 hover:from-green-700 hover:to-green-600 shadow-lg hover:shadow-green-200'
            }`}
          >
            {metodeBayar === 'Cash' ? 'Proses Pembayaran Cash' : 'Proses Pembayaran QRIS'} <ChevronsRight size={18} />
          </button>
        </div>
      </div>
    </div>
  </div>
);
};

export default ModalPelunasan;