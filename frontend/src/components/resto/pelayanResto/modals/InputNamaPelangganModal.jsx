import React, { useState, useEffect } from "react";

const InputNamaPelangganModal = ({ orderType, onClose, onSave }) => {
  // State untuk form data
  const [namaPelanggan, setNamaPelanggan] = useState("");
  const [nomorTelepon, setNomorTelepon] = useState("");
  const [email, setEmail] = useState("");
  
  // State untuk search functionality
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  const isPrasmanan = orderType === "Prasmanan";

  // Function untuk mencari data pelanggan
  const searchPelanggan = async (query) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(`${process.env.REACT_APP_API_URL}/cari/data/pelanggan/resto?search=${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        setSearchResults(data.data); // ambil hanya array "data"
        setShowDropdown(true);
      } else {
        console.error("Error searching customers:", response.statusText);
        setSearchResults([]);
        setShowDropdown(false);
      }
    } catch (error) {
      console.error("Error searching customers:", error);
      setSearchResults([]);
      setShowDropdown(false);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounce search untuk menghindari terlalu banyak request
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm.trim()) {
        searchPelanggan(searchTerm);
      } else {
        setSearchResults([]);
        setShowDropdown(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Handle ketika pelanggan dipilih dari dropdown search
  const handleSelectCustomer = (customer) => {
    // Isi data ke form
    setNamaPelanggan(customer.namaPelanggan || customer.nama || "");
    setNomorTelepon(customer.nomorTelepon || customer.telepon || "");
    setEmail(customer.email || "");
    
    // Tutup dropdown dan clear search
    setShowDropdown(false);
    setSearchTerm("");
    
    console.log("Selected customer:", customer);
  };

  // Handle submit form
  const handleSubmit = (e) => {
    e.preventDefault();

    const customerData = {
      namaPelanggan,
      ...(isPrasmanan && {
        nomorTelepon,
        email,
      }),
    };

    console.log("Saving customer data:", customerData);
    onSave(customerData);
  };

  // Reset form ketika modal dibuka ulang
  useEffect(() => {
    setNamaPelanggan("");
    setNomorTelepon("");
    setEmail("");
    setSearchTerm("");
    setSearchResults([]);
    setShowDropdown(false);
  }, [orderType]);

  // Close dropdown ketika klik di luar
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.search-container')) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      <div className="bg-white rounded-2xl shadow-lg p-6 w-full max-w-md mx-4">
        {/* Header Modal */}
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800">
            Masukkan Data Pelanggan {isPrasmanan && "(Prasmanan)"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl"
          >
            ×
          </button>
        </div>

        {/* Form Content */}
        <div className="space-y-4">
          {/* Search Pelanggan */}
          <div className="search-container relative">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Cari Pelanggan (Opsional)
            </label>
            <div className="relative">
              <input
                type="text"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 pr-10 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Ketik nama untuk mencari pelanggan..."
              />
              
              {/* Loading indicator */}
              {isSearching && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                </div>
              )}
              
              {/* Search icon */}
              {!isSearching && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              )}
            </div>
            
            {/* Dropdown hasil pencarian */}
            {showDropdown && searchResults.length > 0 && (
              <div className="absolute z-20 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {searchResults.map((customer, index) => (
                  <div
                    key={index}
                    className="px-4 py-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0 transition-colors"
                    onClick={() => handleSelectCustomer(customer)}
                  >
                    {/* Nama Pelanggan */}
                    <div className="font-semibold text-gray-900 mb-1">
                      👤 {customer.namaPelanggan || customer.nama || 'Nama tidak tersedia'}
                    </div>
                    
                    {/* Nomor Telepon */}
                    <div className="text-sm text-gray-600 mb-1">
                      📞 {customer.nomorTelepon || customer.telepon || 'Nomor tidak tersedia'}
                    </div>
                    
                    {/* Email */}
                    <div className="text-sm text-gray-600 mb-1">
                      ✉️ {customer.email || 'Email tidak tersedia'}
                    </div>
                    
                    {/* Jenis Transaksi */}
                    <div className="text-sm text-blue-600 font-medium">
                      🏷️ {customer.jenisTransaksi || customer.jenis_transaksi || 'Jenis transaksi tidak tersedia'}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {/* Pesan jika tidak ada hasil */}
            {showDropdown && searchResults.length === 0 && searchTerm.trim() && !isSearching && (
              <div className="absolute z-20 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-4">
                <div className="text-gray-500 text-sm text-center">
                  ❌ Tidak ada pelanggan ditemukan untuk "{searchTerm}"
                </div>
              </div>
            )}
            
            {/* Pesan jika sedang mencari */}
            {isSearching && searchTerm.trim() && (
              <div className="absolute z-20 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-4">
                <div className="text-blue-600 text-sm text-center">
                  🔍 Mencari pelanggan...
                </div>
              </div>
            )}
          </div>

          {/* Input Nama Pelanggan */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nama Pelanggan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              value={namaPelanggan}
              onChange={(e) => setNamaPelanggan(e.target.value)}
              placeholder="Masukkan nama pelanggan"
              required
            />
          </div>

          {/* Input tambahan untuk Prasmanan */}
          {isPrasmanan && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nomor Telepon <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={nomorTelepon}
                  onChange={(e) => setNomorTelepon(e.target.value)}
                  placeholder="Masukkan nomor telepon"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Masukkan email"
                  required
                />
              </div>
            </>
          )}
        </div>

        {/* Button Actions */}
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
          <button
            type="button"
            className="px-4 py-2 bg-gray-300 hover:bg-gray-400 text-gray-700 rounded-lg transition-colors"
            onClick={onClose}
          >
            Batal
          </button>
          <button
            type="button"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:bg-blue-300"
            onClick={handleSubmit}
            disabled={!namaPelanggan || (isPrasmanan && (!nomorTelepon || !email))}
          >
            Simpan
          </button>
        </div>
      </div>
    </div>
  );
};

export default InputNamaPelangganModal;