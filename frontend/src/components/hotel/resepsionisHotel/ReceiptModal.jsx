import React from 'react';

const ReceiptModal = ({ receiptData, onClose }) => {
  if (!receiptData) {
    return (
      <div className="p-4">
        <h2 className="text-xl font-bold mb-4">Receipt</h2>
        <p className="text-red-500">No receipt data available</p>
        <div className="flex justify-end mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const { 
    idBooking, 
    tanggalCheckin, 
    tanggalCheckout, 
    namaPelanggan, 
    detailKamar, 
    totalBayar, 
    petugasCheckin 
  } = receiptData;

  return (
    <div className="p-4">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold">Check-in Receipt</h2>
        <button
          onClick={() => window.print()}
          className="px-3 py-1 bg-gray-100 text-gray-700 rounded border border-gray-300 hover:bg-gray-200 text-sm flex items-center"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print
        </button>
      </div>

      <div className="border-t border-b py-4 my-4">
        <div className="flex flex-col md:flex-row justify-between">
          <div className="mb-4 md:mb-0">
            <h3 className="font-semibold text-gray-800">Guest Information</h3>
            <p className="text-gray-600">Name: {namaPelanggan}</p>
            <p className="text-gray-600">Booking ID: {idBooking}</p>
          </div>
          <div>
            <h3 className="font-semibold text-gray-800">Stay Details</h3>
            <p className="text-gray-600">Check-in: {tanggalCheckin}</p>
            <p className="text-gray-600">Check-out: {tanggalCheckout}</p>
          </div>
        </div>
      </div>

      <div className="my-6">
        <h3 className="font-semibold text-gray-800 mb-3">Room Details</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full bg-white border">
            <thead>
              <tr className="bg-gray-50">
                <th className="py-2 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Room Number
                </th>
                <th className="py-2 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Room Type
                </th>
                <th className="py-2 px-4 border-b text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {detailKamar && detailKamar.map((room, index) => (
                <tr key={index}>
                  <td className="py-3 px-4 text-sm text-gray-500">
                    {room.nomorKamar}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-500">
                    {room.namaTypeKamar}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-500">
                    {room.hargaKamar}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 flex justify-between items-end">
        <div className="text-sm text-gray-600">
          <p>Checked in by: {petugasCheckin}</p>
          <p>Date: {new Date().toLocaleDateString()}</p>
        </div>
        <div className="text-right">
          <p className="text-gray-600">Total Amount:</p>
          <p className="text-xl font-bold text-gray-800">{totalBayar}</p>
        </div>
      </div>

      <div className="mt-8 text-sm text-gray-500 border-t pt-4">
        <p>Thank you for choosing our hotel. We hope you enjoy your stay!</p>
        <p>If you have any questions, please contact the front desk.</p>
      </div>

      <div className="flex justify-end mt-6">
        <button
          onClick={onClose}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default ReceiptModal;