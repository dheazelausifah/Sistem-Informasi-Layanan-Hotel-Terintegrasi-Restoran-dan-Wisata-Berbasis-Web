import React from "react";

const BatalPesananModal = ({ onClose, onBatal }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-lg">
        <h2 className="text-xl font-bold mb-4">Batalkan Pesanan?</h2>
        <p className="text-sm text-gray-600">
          Apakah Anda yakin ingin membatalkan pesanan ini? Semua data yang telah dipilih akan dihapus.
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
          >
            Kembali
          </button>
          <button
            onClick={onBatal}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            Ya, Batalkan
          </button>
        </div>
      </div>
    </div>
  );
};

export default BatalPesananModal;
