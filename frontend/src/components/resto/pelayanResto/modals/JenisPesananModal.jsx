import React from "react";
import { FiChevronRight } from "react-icons/fi";

const JenisPesananModal = ({ onClose, onSelect }) => {
  const jenisPesananList = ["Dine in", "Take away", "Prasmanan"];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg w-full max-w-md mx-4 shadow-lg animate-fadeIn">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 text-center">PILIH JENIS PESANAN</h2>
        </div>
        <div className="p-4">
          <div className="space-y-3">
            {jenisPesananList.map((jenis) => (
              <button
                key={jenis}
                className="w-full p-3 font-semibold bg-gray-200 hover:bg-gray-300 rounded-lg flex items-center justify-between transition-colors"
                onClick={() => onSelect(jenis)}
              >
                <span>{jenis}</span>
                <FiChevronRight className="text-gray-500 w-5 h-5" />
              </button>
            ))}
          </div>
        </div>
        <div className="p-4 border-t border-gray-200">
          <button
            className="w-full p-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white font-medium"
            onClick={onClose}
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
};

export default JenisPesananModal;