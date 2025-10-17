import { useState } from 'react';

const SimpanBerhasil = ({ isOpen, onClose }) => {
  return (
    <div 
      className={`fixed inset-0 flex items-center justify-center z-50 bg-black bg-opacity-50 transition-opacity duration-300 ${
        isOpen ? 'opacity-100' : 'opacity-0'
      }`}
      onClick={onClose}
    >
      <div 
        className={`bg-white rounded-lg p-8 shadow-lg max-w-md w-11/12 text-center transform transition-transform duration-300 ${
          isOpen ? 'translate-y-0' : '-translate-y-4'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col items-center">
          {/* Icon sukses (SVG digunakan sebagai placeholder untuk berhasilsimpan.png) */}
          <div className="w-32 h-32 mb-4 bg-blue-100 rounded-full flex items-center justify-center">
            <svg className="w-20 h-20" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="50" cy="50" r="40" fill="#EDF2F7" />
              <path d="M50 10C27.9086 10 10 27.9086 10 50C10 72.0914 27.9086 90 50 90C72.0914 90 90 72.0914 90 50C90 27.9086 72.0914 10 50 10Z" fill="#F8FAFC" />
              <path d="M70 35L45 60L30 45" stroke="#4299E1" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M35 25C32.2386 25 30 27.2386 30 30C30 32.7614 32.2386 35 35 35C37.7614 35 40 32.7614 40 30C40 27.2386 37.7614 25 35 25Z" fill="#FED7D7" />
              <path d="M65 65C62.2386 65 60 67.2386 60 70C60 72.7614 62.2386 75 65 75C67.7614 75 70 72.7614 70 70C70 67.2386 67.7614 65 65 65Z" fill="#FED7D7" />
              <path d="M25 55C22.2386 55 20 57.2386 20 60C20 62.7614 22.2386 65 25 65C27.7614 65 30 62.7614 30 60C30 57.2386 27.7614 55 25 55Z" fill="#FED7D7" />
            </svg>
          </div>

          {/* Judul Popup */}
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Pesanan Sukses</h2>

          {/* Tombol Tutup */}
          <button
            onClick={onClose}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-md transition-colors duration-200"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

export default function PopupDemo() {
  const [showPopup, setShowPopup] = useState(false);
  
  return (
    <div className="p-8 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-4">Hotel Ugul Ugul</h1>
      <p className="mb-6">Klik tombol di bawah untuk melihat demo popup Pesanan Sukses</p>
      
      <button
        onClick={() => setShowPopup(true)}
        className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-6 rounded-md"
      >
        Lihat Demo Popup
      </button>
      
      <SimpanBerhasil isOpen={showPopup} onClose={() => setShowPopup(false)} />
    </div>
  );
}