import React from "react";
import { FaExclamationTriangle } from "react-icons/fa"; // Import ikon peringatan dari react-icons

const PeringatanHapus = ({ onClose, onConfirm }) => {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
      <div className="bg-white p-8 rounded-lg shadow-lg w-96 text-center">
        <FaExclamationTriangle className="text-red-500 text-6xl mx-auto mb-4" /> {/* Ikon peringatan */}
        <h2 className="text-xl font-bold mb-2 text-gray-800">Konfirmasi Hapus</h2>
        <p className="text-gray-600">Apakah Anda yakin ingin menghapus data ini?</p>
        <div className="mt-4 flex justify-center space-x-4">
          <button
            onClick={onClose}
            className="bg-gray-400 hover:bg-gray-500 text-white px-6 py-2 rounded-lg transition"
          >
            Batal
          </button>
          <button
            onClick={onConfirm} // Fungsi untuk menghapus data
            className="bg-red-500 hover:bg-red-600 text-white px-6 py-2 rounded-lg transition"
          >
            Hapus
          </button>
        </div>
      </div>
    </div>
  );
};

export default PeringatanHapus;
