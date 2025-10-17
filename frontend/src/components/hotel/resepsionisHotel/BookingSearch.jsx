import React, { useState } from 'react';
import SidebarResepsionis from './SidebarResepsionis';
import Header from './HeaderResepsionis';

const SearchBooking = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [selectedRooms, setSelectedRooms] = useState([]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Mock data for demonstration
  const bookings = [
    {
      idBooking: 'AGD08999',
      nama: 'Nala',
      namaTypeKamar: 'Suite',
      jumlahPesanKamar: 1,
      tanggalCheckin: '29/05/2025',
      tanggalCheckout: '30/05/2025',
      subtotal: 'Rp 210.000',
      asalBooking: 'Agoda',
      statusBayar: 'Lunas',
      nomorTelepon: '081234567890',
      email: 'nala@example.com',
    },
    {
      idBooking: 'OYO0987',
      nama: 'Budi',
      namaTypeKamar: 'Standard',
      jumlahPesanKamar: 2,
      tanggalCheckin: '19/05/2025',
      tanggalCheckout: '20/05/2025',
      subtotal: 'Rp 249.000',
      asalBooking: 'OYO',
      statusBayar: 'Lunas',
      nomorTelepon: '087654321098',
      email: 'budi@example.com',
    },
    {
      idBooking: 'TRV77678',
      nama: 'Asih',
      namaTypeKamar: 'Twin',
      jumlahPesanKamar: 1,
      tanggalCheckin: '21/05/2025',
      tanggalCheckout: '22/05/2025',
      subtotal: 'Rp 153.000',
      asalBooking: 'Traveloka',
      statusBayar: 'Lunas',
      nomorTelepon: '081122334455',
      email: 'asih@example.com',
    },
    {
      idBooking: 'AGD5566',
      nama: 'Fghjkl',
      namaTypeKamar: 'Suite',
      jumlahPesanKamar: 1,
      tanggalCheckin: '14/05/2025',
      tanggalCheckout: '15/05/2025',
      subtotal: 'Rp 179.000',
      asalBooking: 'Agoda',
      statusBayar: 'Belum Lunas',
      nomorTelepon: '089988776655',
      email: 'fghjkl@example.com',
    },
    {
      idBooking: 'HTLR-17468814771814',
      nama: 'Hahaha',
      namaTypeKamar: 'Suite',
      jumlahPesanKamar: 1,
      tanggalCheckin: '11/05/2025',
      tanggalCheckout: '12/05/2025',
      subtotal: 'Rp 179.000',
      asalBooking: 'Resepsionis',
      statusBayar: 'Belum Lunas',
      nomorTelepon: '081212121212',
      email: 'hahaha@example.com',
    }
  ];

  // Mock available rooms data
  const availableRooms = {
    'Suite': ['101', '102', '103', '104', '105'],
    'Standard': ['201', '202', '203', '204', '205', '206'],
    'Twin': ['301', '302', '303', '304']
  };

  const handleSearch = (e) => {
    e.preventDefault();
    
    setLoading(true);
    setError('');
    setSearchResults([]);
    setSelectedBooking(null);
    
    // Simulate API call with timeout
    setTimeout(() => {
      if (!searchTerm.trim()) {
        setSearchResults(bookings);
      } else {
        const filtered = bookings.filter(booking => 
          booking.idBooking.toLowerCase().includes(searchTerm.toLowerCase()) ||
          booking.nama.toLowerCase().includes(searchTerm.toLowerCase()) ||
          booking.nomorTelepon.includes(searchTerm)
        );
        
        if (filtered.length > 0) {
          setSearchResults(filtered);
        } else {
          setError('No bookings found matching your search criteria.');
        }
      }
      
      setLoading(false);
    }, 500);
  };

  const handleViewDetails = (booking) => {
    setSelectedBooking(booking);
    // Initialize selected rooms array based on the number of rooms booked
    setSelectedRooms(Array(booking.jumlahPesanKamar).fill(''));
  };

  const handleClear = () => {
    setSearchTerm('');
    setSearchResults([]);
    setSelectedBooking(null);
    setSelectedRooms([]);
    setError('');
    setShowPaymentModal(false);
  };
  
  const handleRoomChange = (index, roomNumber) => {
    const newSelectedRooms = [...selectedRooms];
    newSelectedRooms[index] = roomNumber;
    setSelectedRooms(newSelectedRooms);
  };
  
  const handleCheckin = () => {
    // Check if all rooms are selected
    if (selectedRooms.some(room => room === '')) {
      alert('Please select a room number for each room.');
      return;
    }
    
    // Here you would implement the check-in process
    alert(`Check-in processed successfully! Assigned rooms: ${selectedRooms.join(', ')}`);
    handleClear();
  };
  
  const handleShowPayment = () => {
    setShowPaymentModal(true);
  };
  
  const handleProcessPayment = () => {
    // Here you would implement the payment process
    alert('Payment processed successfully!');
    setShowPaymentModal(false);
    
    // Update the booking status in the state
    if (selectedBooking) {
      const updatedBooking = { ...selectedBooking, statusBayar: 'Lunas' };
      setSelectedBooking(updatedBooking);
      
      // Update search results as well
      const updatedResults = searchResults.map(booking => 
        booking.idBooking === selectedBooking.idBooking ? updatedBooking : booking
      );
      setSearchResults(updatedResults);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 text-sm">
      <SidebarResepsionis />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto mt-20 px-4 pb-10 space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Search Booking</h2>
            
            <form onSubmit={handleSearch} className="mb-6">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search by ID, customer name, or phone number"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {loading ? 'Searching...' : 'Search'}
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </form>
            
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}
            
            {searchResults.length > 0 && !selectedBooking && (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="py-2 px-3 text-left border-b">ID Booking</th>
                      <th className="py-2 px-3 text-left border-b">Name</th>
                      <th className="py-2 px-3 text-left border-b">Room Type</th>
                      <th className="py-2 px-3 text-left border-b">Check-in</th>
                      <th className="py-2 px-3 text-left border-b">Check-out</th>
                      <th className="py-2 px-3 text-left border-b">Status</th>
                      <th className="py-2 px-3 text-left border-b">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {searchResults.map((booking, index) => (
                      <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="py-2 px-3 border-b">{booking.idBooking}</td>
                        <td className="py-2 px-3 border-b">{booking.nama}</td>
                        <td className="py-2 px-3 border-b">{booking.namaTypeKamar}</td>
                        <td className="py-2 px-3 border-b">{booking.tanggalCheckin}</td>
                        <td className="py-2 px-3 border-b">{booking.tanggalCheckout}</td>
                        <td className="py-2 px-3 border-b">
                          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${booking.statusBayar === 'Lunas' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                            {booking.statusBayar}
                          </span>
                        </td>
                        <td className="py-2 px-3 border-b">
                          <button
                            onClick={() => handleViewDetails(booking)}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            
            {selectedBooking && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-semibold text-blue-800">Booking Details</h3>
                  <button
                    onClick={() => setSelectedBooking(null)}
                    className="text-blue-600 hover:text-blue-800"
                  >
                    Back to Results
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                  <div>
                    <p className="font-semibold text-gray-700">ID Booking</p>
                    <p>{selectedBooking.idBooking}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Customer Name</p>
                    <p>{selectedBooking.nama}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Phone Number</p>
                    <p>{selectedBooking.nomorTelepon}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Email</p>
                    <p>{selectedBooking.email}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Address</p>
                    <p>{selectedBooking.alamat}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Room Type</p>
                    <p>{selectedBooking.namaTypeKamar}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Number of Rooms</p>
                    <p>{selectedBooking.jumlahPesanKamar}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Check-in Date</p>
                    <p>{selectedBooking.tanggalCheckin}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Check-out Date</p>
                    <p>{selectedBooking.tanggalCheckout}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Total Price</p>
                    <p>{selectedBooking.subtotal}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Booking Source</p>
                    <p>{selectedBooking.asalBooking}</p>
                  </div>
                  
                  <div>
                    <p className="font-semibold text-gray-700">Payment Status</p>
                    <p className={`font-semibold ${selectedBooking.statusBayar === 'Lunas' ? 'text-green-600' : 'text-yellow-600'}`}>
                      {selectedBooking.statusBayar}
                    </p>
                  </div>
                </div>
                
                {/* Room Selection Section */}
                <div className="mt-6 border-t border-blue-200 pt-4">
                  <h4 className="font-semibold text-blue-800 mb-3">Room Assignment</h4>
                  
                  {Array.from({ length: selectedBooking.jumlahPesanKamar }).map((_, index) => (
                    <div key={index} className="mb-3 flex items-center">
                      <span className="mr-3 text-gray-700 w-24">Room {index + 1}:</span>
                      <select
                        value={selectedRooms[index] || ''}
                        onChange={(e) => handleRoomChange(index, e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">-- Select Room --</option>
                        {availableRooms[selectedBooking.namaTypeKamar]?.map((roomNumber) => (
                          <option 
                            key={roomNumber} 
                            value={roomNumber}
                            disabled={selectedRooms.includes(roomNumber) && selectedRooms.indexOf(roomNumber) !== index}
                          >
                            {roomNumber}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
                
                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    Edit
                  </button>
                  
                  {selectedBooking.statusBayar === 'Belum Lunas' && (
                    <button
                      onClick={handleShowPayment}
                      className="px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                    >
                      Process Payment
                    </button>
                  )}
                  
                  <button
                    onClick={handleCheckin}
                    className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                  >
                    Process Check-in
                  </button>
                </div>
              </div>
            )}
            
            {/* Payment Modal */}
            {showPaymentModal && (
              <div className="fixed inset-0 bg-gray-600 bg-opacity-75 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-6 max-w-md w-full">
                  <h3 className="text-lg font-semibold mb-4">Process Payment</h3>
                  
                  <div className="mb-4">
                    <p className="font-semibold text-gray-700">Booking ID</p>
                    <p>{selectedBooking.idBooking}</p>
                  </div>
                  
                  <div className="mb-4">
                    <p className="font-semibold text-gray-700">Customer Name</p>
                    <p>{selectedBooking.nama}</p>
                  </div>
                  
                  <div className="mb-4">
                    <p className="font-semibold text-gray-700">Amount Due</p>
                    <p className="text-lg font-bold">{selectedBooking.subtotal}</p>
                  </div>
                  
                  <div className="mb-4">
                    <label className="block font-semibold text-gray-700 mb-1">Payment Method</label>
                    <select className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500">
                      <option value="cash">Cash</option>
                      <option value="credit_card">Credit Card</option>
                      <option value="debit_card">Debit Card</option>
                      <option value="transfer">Bank Transfer</option>
                    </select>
                  </div>
                  
                  <div className="flex justify-end space-x-3 mt-6">
                    <button
                      onClick={() => setShowPaymentModal(false)}
                      className="px-4 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-500"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleProcessPayment}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500"
                    >
                      Confirm Payment
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default SearchBooking;