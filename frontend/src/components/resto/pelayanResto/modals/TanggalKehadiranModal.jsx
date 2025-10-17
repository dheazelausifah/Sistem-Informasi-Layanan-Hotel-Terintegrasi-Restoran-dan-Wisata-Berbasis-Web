import React, { useState } from 'react';

const TanggalKehadiranModal = ({ onClose, onSelect, initialDate }) => {
  const formatDateForInput = (date) => {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatTimeForInput = (date) => {
    const d = new Date(date);
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const today = formatDateForInput(new Date());
  const [selectedDate, setSelectedDate] = useState(formatDateForInput(initialDate || new Date()));
  const [selectedTime, setSelectedTime] = useState(formatTimeForInput(initialDate || new Date()));

  const handleSave = () => {
    const [year, month, day] = selectedDate.split("-");
    const [hour, minute] = selectedTime.split(":");
    const finalDate = new Date(year, month - 1, day, hour, minute);
    onSelect(finalDate); // Kirim tanggal+jam ke parent
    onClose(); // Tutup modal
  };

  const formatDisplayDate = () => {
    const d = new Date(`${selectedDate}T${selectedTime}`);
    const formatted = d.toLocaleDateString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const time = d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${capitalize(formatted)}, ${time}`;
  };

  const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold">Pilih Tanggal & Jam Kehadiran</h2>
        </div>

        <div className="p-4">
          <p className="text-sm text-gray-600 mb-2">
            Tanggal kehadiran yang dipilih:
          </p>
          <p className="text-blue-700 font-medium mb-4">
            {formatDisplayDate()}
          </p>

          <div className="mb-4">
            <label htmlFor="reservation-date" className="block text-sm font-medium text-gray-700 mb-1">
              Tanggal
            </label>
            <input
              type="date"
              id="reservation-date"
              className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              min={today}
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="reservation-time" className="block text-sm font-medium text-gray-700 mb-1">
              Jam
            </label>
            <input
              type="time"
              id="reservation-time"
              className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
          >
            Batal
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Simpan
          </button>
        </div>
      </div>
    </div>
  );
};

export default TanggalKehadiranModal;
