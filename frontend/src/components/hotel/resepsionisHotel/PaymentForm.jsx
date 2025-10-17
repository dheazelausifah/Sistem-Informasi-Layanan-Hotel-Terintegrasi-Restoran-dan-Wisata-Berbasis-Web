import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const PaymentForm = ({ 
  idBooking, 
  totalAmount, 
  remainingAmount, 
  onCancel 
}) => {
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Set initial payment amount to remaining balance when component mounts
  useEffect(() => {
    if (remainingAmount) {
      setPaymentAmount(remainingAmount.toFixed(2));
    }
  }, [remainingAmount]);

  // Handle payment submission
  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate payment amount
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("Masukkan jumlah pembayaran yang valid");
      return;
    }
    
    if (amount > remainingAmount) {
      alert(`Jumlah pembayaran tidak boleh melebihi saldo yang tersisa sebesar Rp ${remainingAmount.toLocaleString()}`);
      return;
    }
    
    // Additional validation for reference number if not cash
    if (paymentMethod !== 'cash' && !referenceNumber.trim()) {
      alert("Nomor referensi diperlukan untuk pembayaran non-tunai");
      return;
    }
    
    setIsSubmitting(true);
    
    // Prepare data for submission
    const paymentData = {
      idBooking: idBooking,
      metodePembayaran: paymentMethod,
      jumlahPembayaran: amount,
      nomorReferensi: referenceNumber.trim() || null,
      catatan: notes.trim() || null
    };
    
    // Instead of submitting via onSubmit prop, navigate to bayar-pesanan with data
    try {
      // You can either:
      // 1. Store data in localStorage/sessionStorage and then navigate
      sessionStorage.setItem('pendingPayment', JSON.stringify(paymentData));
      navigate(`/bayar-pesanan/${idBooking}`);
      
      // Or 2. Pass data via state if using React Router
      // navigate(`/bayar-pesanan/${idBooking}`, { state: { paymentData } });
    } catch (error) {
      console.error("Error processing payment:", error);
      setIsSubmitting(false);
      alert("Terjadi kesalahan saat memproses pembayaran. Silakan coba lagi.");
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Proses Pembayaran</h2>
      <p className="mb-4 text-gray-600">
        ID Booking: {idBooking}
      </p>
      
      <div className="mb-4 p-3 bg-gray-50 rounded-md">
        <div className="flex justify-between mb-2">
          <span className="text-gray-600">Total Jumlah:</span>
          <span className="font-medium">
            {typeof totalAmount === 'number' 
              ? `Rp ${totalAmount.toLocaleString()}`
              : totalAmount}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Sisa Saldo:</span>
          <span className="font-bold text-red-600">
            Rp {remainingAmount.toLocaleString()}
          </span>
        </div>
      </div>
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="paymentMethod">
            Metode Pembayaran
          </label>
          <select
            id="paymentMethod"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="form-select w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="cash">Tunai</option>
            <option value="credit_card">Kartu Kredit</option>
            <option value="debit_card">Kartu Debit</option>
            <option value="bank_transfer">Transfer Bank</option>
            <option value="payment_app">Aplikasi Pembayaran</option>
          </select>
        </div>
        
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="paymentAmount">
            Jumlah Pembayaran
          </label>
          <div className="flex items-center">
            <span className="mr-2">Rp</span>
            <input
              id="paymentAmount"
              type="number"
              step="1000"
              min="1000"
              max={remainingAmount}
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              className="form-input w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>
        
        {paymentMethod !== 'cash' && (
          <div className="mb-4">
            <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="referenceNumber">
              Nomor Referensi
            </label>
            <input
              id="referenceNumber"
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              className="form-input w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        )}
        
        <div className="mb-4">
          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="notes">
            Catatan (Opsional)
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="form-textarea w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            rows="2"
          ></textarea>
        </div>
        
        <div className="flex justify-end mt-6 space-x-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
            disabled={isSubmitting}
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className={`px-4 py-2 bg-blue-600 text-white rounded ${
              isSubmitting ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-700'
            }`}
          >
            {isSubmitting ? 'Memproses...' : 'Proses Pembayaran'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PaymentForm;