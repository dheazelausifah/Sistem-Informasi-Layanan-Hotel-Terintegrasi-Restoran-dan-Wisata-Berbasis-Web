import React, { useState } from 'react';
import { Bell, X, Clock, Globe, MapPin, Phone, User, Calendar, Bed, Users, DollarSign, Check, XCircle, ArrowRight } from 'lucide-react';

const NotifikasiPesananHotel = () => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [notificationCount, setNotificationCount] = useState(2);
  
  // Data pesanan masuk
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      type: 'website',
      source: 'Website Hotel',
      customer: 'Budi Santoso',
      phone: '0812-3456-7890',
      room: 'Standard Double Room',
      jumlahKamar: 1,
      checkIn: '25 Mei 2025',
      checkOut: '27 Mei 2025',
      guests: 2,
      nights: 2,
      total: 318312,
      time: '2 menit yang lalu',
      isRead: false,
      status: 'pending'
    },
    {
      id: 2,
      type: 'loket',
      source: 'Loket Wisata Kota',
      customer: 'Keluarga Ahmad',
      phone: '0856-9876-5432',
      room: 'Suite Superior Room',
      jumlahKamar: 2,
      checkIn: '24 Mei 2025',
      checkOut: '26 Mei 2025',
      guests: 4,
      nights: 2,
      total: 762962,
      time: '15 menit yang lalu',
      isRead: false,
      status: 'pending'
    }
  ]);

  const confirmBooking = (id) => {
    setNotifications(prev => 
      prev.map(notif => 
        notif.id === id ? { ...notif, status: 'confirmed', isRead: true } : notif
      )
    );
    setNotificationCount(prev => Math.max(0, prev - 1));
    setSelectedOrder(null);
    
    setTimeout(() => {
      setNotifications(prev => prev.filter(notif => notif.id !== id));
      alert('Pesanan berhasil dikonfirmasi dan masuk ke status booking!');
    }, 1000);
  };

  const rejectBooking = (id) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
    setNotificationCount(prev => Math.max(0, prev - 1));
    setSelectedOrder(null);
    alert('Pesanan ditolak dan dihapus dari daftar.');
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getSourceIcon = (type) => {
    return type === 'website' ? <Globe className="w-4 h-4" /> : <MapPin className="w-4 h-4" />;
  };

  const getSourceColor = (type) => {
    return type === 'website' ? 'text-blue-600 bg-blue-50' : 'text-green-600 bg-green-50';
  };

  return (
    <div className="relative">
      {/* Bell Icon */}
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        className="relative p-2 rounded-full hover:bg-gray-100 transition-colors duration-200"
      >
        <Bell className="w-6 h-6 text-gray-600" />
        {notificationCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-semibold">
            {notificationCount}
          </span>
        )}
      </button>

      {/* Notifications Panel */}
      {showNotifications && !selectedOrder && (
        <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-xl border border-gray-100 z-50 overflow-hidden">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Pesanan Masuk</h3>
              <button
                onClick={() => setShowNotifications(false)}
                className="p-1 hover:bg-white hover:bg-opacity-20 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notification List */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <p className="font-medium">Tidak ada pesanan baru</p>
                <p className="text-sm">Pesanan akan muncul di sini</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  onClick={() => setSelectedOrder(notification)}
                  className="p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {/* Source Badge */}
                      <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium mb-2 ${getSourceColor(notification.type)}`}>
                        {getSourceIcon(notification.type)}
                        {notification.source}
                      </div>

                      {/* Customer Info */}
                      <div className="space-y-1">
                        <h4 className="font-semibold text-gray-900">{notification.customer}</h4>
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Phone className="w-3 h-3" />
                          <span>{notification.phone}</span>
                        </div>
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Bed className="w-3 h-3" />
                          <span>{notification.jumlahKamar} kamar • {notification.guests} tamu</span>
                        </div>
                      </div>

                      {/* Time */}
                      <div className="flex items-center gap-1 text-xs text-gray-400 mt-2">
                        <Clock className="w-3 h-3" />
                        <span>{notification.time}</span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end">
                      {!notification.isRead && (
                        <div className="w-2 h-2 bg-red-500 rounded-full mb-2"></div>
                      )}
                      <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="p-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-lg">Detail Pesanan</h3>
                  <div className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium mt-2 bg-white bg-opacity-20`}>
                    {getSourceIcon(selectedOrder.type)}
                    {selectedOrder.source}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1 hover:bg-white hover:bg-opacity-20 rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              {/* Customer Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3">Informasi Pelanggan</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-500" />
                    <span className="font-medium">{selectedOrder.customer}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-gray-500" />
                    <span>{selectedOrder.phone}</span>
                  </div>
                </div>
              </div>

              {/* Booking Details */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3">Detail Pemesanan</h4>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Bed className="w-4 h-4 text-gray-500" />
                    <span>{selectedOrder.room}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 flex items-center justify-center text-xs font-bold text-gray-500">#</span>
                    <span>{selectedOrder.jumlahKamar} kamar</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-gray-500" />
                    <span>{selectedOrder.guests} tamu</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-gray-500" />
                    <span>{selectedOrder.checkIn} - {selectedOrder.checkOut}</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    ({selectedOrder.nights} malam)
                  </div>
                </div>
              </div>

              {/* Total */}
              <div className="bg-green-50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-gray-900">Total Pembayaran</span>
                  <div className="flex items-center gap-1">
                    <DollarSign className="w-4 h-4 text-green-600" />
                    <span className="font-bold text-green-600 text-lg">
                      {formatCurrency(selectedOrder.total)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Time */}
              <div className="flex items-center gap-1 text-sm text-gray-500">
                <Clock className="w-4 h-4" />
                <span>Diterima {selectedOrder.time}</span>
              </div>
            </div>

            {/* Actions */}
            {selectedOrder.status === 'pending' && (
              <div className="p-6 bg-gray-50 border-t">
                <div className="flex gap-3">
                  <button
                    onClick={() => rejectBooking(selectedOrder.id)}
                    className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                  >
                    <XCircle className="w-4 h-4" />
                    Tolak
                  </button>
                  <button
                    onClick={() => confirmBooking(selectedOrder.id)}
                    className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white py-3 px-4 rounded-lg font-medium transition-colors"
                  >
                    <Check className="w-4 h-4" />
                    Konfirmasi
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Overlay */}
      {(showNotifications || selectedOrder) && (
        <div
          className="fixed inset-0 bg-black bg-opacity-20 z-40"
          onClick={() => {
            setShowNotifications(false);
            setSelectedOrder(null);
          }}
        />
      )}
    </div>
  );
};

export default NotifikasiPesananHotel;