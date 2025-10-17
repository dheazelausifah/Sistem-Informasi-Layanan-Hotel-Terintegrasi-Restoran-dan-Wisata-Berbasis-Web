import React, { useEffect } from 'react';
import { MdOutlineNotifications, MdClose, MdRestaurantMenu } from 'react-icons/md';
import { BiDish } from 'react-icons/bi';
import { FaCheck, FaBell } from 'react-icons/fa';

const NotificationModal = ({ isOpen, onClose, notifications, markAsRead, goToPesanan }) => {
  // Ensure modal stays open if notified with isOpen
  useEffect(() => {
    if (isOpen && notifications.length > 0) {
      // Force focus to the modal for accessibility
      const modalElement = document.getElementById("notification-modal");
      if (modalElement) {
        modalElement.focus();
      }
    }
  }, [isOpen, notifications.length]);

  if (!isOpen) return null;

  return (
    <div 
      id="notification-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-60 backdrop-blur-sm"
      tabIndex="-1"
      role="dialog"
      aria-labelledby="notification-modal-title"
    >
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-fadeIn transform transition-all duration-300 scale-100">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-blue-500 px-6 py-4 flex justify-between items-center">
          <h3 id="notification-modal-title" className="text-white font-bold flex items-center text-lg">
            <FaBell className="mr-3 text-xl animate-pulse text-yellow-200" />
            Notifikasi Pesanan
          </h3>
          <button 
            onClick={onClose}
            className="text-white hover:text-gray-200 focus:outline-none bg-white bg-opacity-20 rounded-full p-1 transition-all duration-200 hover:bg-opacity-30"
            aria-label="Tutup"
          >
            <MdClose className="text-xl" />
          </button>
        </div>
        
        {/* Body */}
        <div className="max-h-96 overflow-y-auto p-5">
          {notifications.length > 0 ? (
            <div className="space-y-4">
              {notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className={`border rounded-xl p-4 transition-all duration-300 ${
                    notif.read 
                      ? 'bg-gray-50 border-gray-100' 
                      : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-100 shadow-md'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center">
                      <div className={`p-2 rounded-full ${
                        notif.read 
                          ? 'bg-gray-100' 
                          : 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white'
                      }`}>
                        <BiDish className="text-xl" />
                      </div>
                      <span className="ml-3 font-semibold text-gray-800">Pesanan Siap Diambil</span>
                    </div>
                    {!notif.read && (
                      <span className="bg-gradient-to-r from-green-400 to-blue-500 text-white text-xs px-3 py-1 rounded-full font-medium animate-pulse">
                        Baru
                      </span>
                    )}
                  </div>
                  
                  <p className="text-sm mb-4 text-gray-600">
                    Atas nama <span className="font-semibold text-indigo-600 capitalize">{notif.namaPelanggan}</span> {' '}
                    untuk layanan <span className="font-semibold text-indigo-600 capitalize">{notif.jenisPesanan}</span>
                    {notif.noMeja ? (
                      <> di meja <span className="font-semibold text-indigo-600">{notif.nomorMeja}</span></>
                    ) : (
                      <> tanpa nomor meja</>
                    )} telah siap dan dapat diambil.
                  </p>
                  
                  <div className="flex justify-end space-x-3">
                    {!notif.read && (
                      <button 
                        onClick={() => markAsRead(notif.id)}
                        className="flex items-center text-xs text-gray-600 border border-gray-200 rounded-full px-4 py-2 hover:bg-gray-100 transition-colors duration-200"
                      >
                        <FaCheck className="mr-2 text-gray-500" /> Tandai Dibaca
                      </button>
                    )}
                    <button 
                      onClick={() => {
                        markAsRead(notif.id);
                        goToPesanan(notif.idPesanan);
                        onClose();
                      }}
                      className="flex items-center text-xs text-white bg-gradient-to-r from-indigo-600 to-blue-500 rounded-full px-4 py-2 hover:from-indigo-700 hover:to-blue-600 transition-all duration-200 shadow-md"
                    >
                      <MdRestaurantMenu className="mr-2" /> Lihat Pesanan
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10">
              <div className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mb-4 shadow-inner">
                <MdOutlineNotifications className="text-gray-400 text-3xl" />
              </div>
              <p className="text-gray-500 font-medium">Tidak ada notifikasi saat ini</p>
              <p className="text-gray-400 text-sm mt-1">Semua notifikasi pesanan akan muncul di sini</p>
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 border-t flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-gradient-to-r from-gray-200 to-gray-300 text-gray-700 rounded-full hover:from-gray-300 hover:to-gray-400 transition-all duration-200 font-medium"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationModal;