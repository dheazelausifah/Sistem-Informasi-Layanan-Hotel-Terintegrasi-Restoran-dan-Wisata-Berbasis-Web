import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import Sidebar from "../sidebar/sidebar";
import HapusUsers from "./hapusUsers";
import UbahUsers from "./ubahUsers";

/**
 * Komponen KelolaUser - Halaman untuk mengelola data pengguna/petugas
 * Fungsi utama:
 * - Menampilkan daftar semua petugas dalam bentuk tabel
 * - Mencari petugas berdasarkan nama
 * - Menambah, mengubah, dan menghapus data petugas
 * - Menampilkan/menyembunyikan password petugas
 * - Menampilkan role/peran petugas
 */
const KelolaUser = () => {
  // State untuk menyimpan data petugas yang diambil dari API
  const [data, setData] = useState([]);
  
  // State untuk menyimpan data hak akses/role dari tabel hakakses
  const [hakAksesData, setHakAksesData] = useState([]);
  
  // State untuk menyimpan kata kunci pencarian
  const [searchTerm, setSearchTerm] = useState("");
  
  // State untuk menyimpan data petugas yang dipilih (untuk edit/hapus)
  const [selectedUser, setSelectedUser] = useState(null);
  
  // State untuk mengontrol tampilan modal konfirmasi hapus (true = tampil, false = sembunyi)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  
  // State untuk mengontrol tampilan modal edit petugas (true = tampil, false = sembunyi)
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // State untuk mengontrol visibilitas password setiap petugas
  // Format: { idPetugas1: true, idPetugas2: false, ... }
  const [visiblePasswords, setVisiblePasswords] = useState({});

  // Hook untuk navigasi antar halaman
  const navigate = useNavigate();

  /**
   * Effect untuk memeriksa autentikasi pengguna
   * Jika tidak ada token, redirect ke halaman login
   */
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginwisata");
    }
  }, [navigate]);

  /**
   * Mendapatkan tanggal saat ini dalam format Indonesia
   * Contoh: "Rabu, 11 Juni 2025"
   */
  const currentDate = new Date().toLocaleDateString("id-ID", {
    weekday: "long",    // Nama hari (Senin, Selasa, dll)
    day: "numeric",     // Tanggal (1, 2, 3, dll)
    month: "long",      // Nama bulan (Januari, Februari, dll)
    year: "numeric",    // Tahun penuh (2025)
  });

  /**
   * Fungsi untuk mendapatkan nama role berdasarkan ID Hak Akses dari data hakakses
   * @param {string} idHakAkses - ID hak akses dari database
   * @returns {string} - Nama role yang sesuai dari tabel hakakses
   */
  const getRoleName = (idHakAkses) => {
    console.log("Mencari role untuk idHakAkses:", idHakAkses); // Debug log
    console.log("Data hakAksesData:", hakAksesData); // Debug log
    
    // Jika data hakakses belum dimuat
    if (!hakAksesData || hakAksesData.length === 0) {
      return "Loading...";
    }
    
    // Cari berdasarkan string comparison, bukan integer
    const hakAkses = hakAksesData.find(item => {
      // Compare as strings directly
      const itemId = item.idHakAkses || item.id;
      return itemId === idHakAkses;
    });
    
    console.log("Hasil pencarian hakAkses:", hakAkses); // Debug log
    
    if (hakAkses) {
      // Coba berbagai kemungkinan nama field untuk nama role
      const roleName = hakAkses.role || 
                      hakAkses.namaHakAkses || 
                      hakAkses.nama || 
                      hakAkses.roleName || 
                      hakAkses.hakAkses ||
                      hakAkses.nama_hak_akses ||
                      "Unknown Field";
      
      console.log("Role name found:", roleName); // Debug log
      return roleName;
    }
    
    return `Unknown ID: ${idHakAkses}`;
  };

  /**
   * Fungsi untuk mendapatkan warna badge berdasarkan nama role
   * @param {string} roleName - Nama role dari database
   * @returns {string} - Class CSS untuk styling badge
   */
  const getRoleBadgeColor = (roleName) => {
    // Cek jika roleName undefined atau null
    if (!roleName || typeof roleName !== 'string') {
      return "bg-gray-100 text-gray-800";
    }
    
    const lowerRole = roleName.toLowerCase();
    if (lowerRole.includes('super admin') || lowerRole.includes('superadmin')) {
      return "bg-purple-100 text-purple-800";
    } else if (lowerRole.includes('admin')) {
      return "bg-blue-100 text-blue-800";
    } else if (lowerRole.includes('petugas')) {
      return "bg-green-100 text-green-800";
    } else if (lowerRole.includes('operator')) {
      return "bg-yellow-100 text-yellow-800";
    } else {
      return "bg-gray-100 text-gray-800";
    }
  };

  /**
   * Effect untuk mengambil data petugas dan hak akses dari API saat komponen dimuat
   */
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Mengambil data petugas wisata
        const petugasResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/allpetugas/wisata`
        );
        const petugasResult = await petugasResponse.json();
        console.log("Data Petugas:", petugasResult); // Debug log
        setData(petugasResult);

        // Mengambil data hak akses/role
        const hakAksesResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/all-hak-akses`
        );
        const hakAksesResult = await hakAksesResponse.json();
        console.log("Data Hak Akses:", hakAksesResult); // Debug log
        setHakAksesData(hakAksesResult);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    fetchData();
  }, []);

  /**
   * Fungsi untuk membuka modal edit petugas
   * @param {Object} user - Data petugas yang akan diedit
   */
  const handleEditClick = (user) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  /**
   * Fungsi untuk menutup modal edit petugas
   */
  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedUser(null);
  };

  /**
   * Fungsi untuk membuka modal konfirmasi hapus petugas
   * @param {Object} user - Data petugas yang akan dihapus
   */
  const handleDeleteClick = (user) => {
    setSelectedUser(user);
    setIsDeleteModalOpen(true);
  };

  /**
   * Filter data petugas berdasarkan kata kunci pencarian
   * Pencarian dilakukan pada nama petugas dan role (case insensitive)
   */
  const filteredData = data.filter((item) =>
    item.namaPetugas.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getRoleName(item.idHakAkses).toLowerCase().includes(searchTerm.toLowerCase())
  );

  /**
   * Fungsi untuk menutup modal konfirmasi hapus
   */
  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setSelectedUser(null);
  };

  /**
   * Fungsi untuk toggle (menampilkan/menyembunyikan) password petugas
   * @param {string} id - ID petugas yang passwordnya akan di-toggle
   */
  const togglePasswordVisibility = (id) => {
    setVisiblePasswords((prev) => ({
      ...prev,
      [id]: !prev[id], // Membalik status visibility password untuk ID tertentu
    }));
  };

  return (
    <div className="flex h-screen bg-gray-100"> {/* Container utama - Layout flex horizontal, tinggi penuh layar, background abu-abu terang */}
      {/* Komponen Sidebar - Menu navigasi di sisi kiri */}
      <Sidebar />
      
      {/* Container konten utama */}
      <div className="flex-1 p-6"> {/* flex-1 = mengisi sisa ruang, padding 24px semua sisi */}
        
        {/* Header halaman */}
        <div className="flex justify-between items-center mb-4"> {/* Layout flex horizontal, space between, margin bottom 16px */}
          <h1 className="text-2xl font-bold text-gray-800">Kelola User</h1> {/* Judul halaman - ukuran besar, tebal, warna abu-abu gelap */}
          
          {/* Info admin dan tanggal */}
          <div className="text-right"> {/* Align text ke kanan */}
            <p className="text-sm text-gray-700 font-medium">Admin</p> {/* Label admin - text kecil, abu-abu gelap, semi tebal */}
            <p className="text-xs text-gray-500">{currentDate}</p> {/* Tanggal - text sangat kecil, abu-abu sedang */}
          </div>
        </div>

        {/* Section judul dan pencarian */}
        <div className="flex justify-between items-center mb-4"> {/* Layout flex horizontal, space between */}
          <h2 className="text-lg font-semibold text-gray-700">Users</h2> {/* Sub judul - ukuran sedang, semi tebal, abu-abu gelap */}
          
          {/* Input pencarian */}
          <input
            type="text"
            placeholder="Cari User atau Role"
            className="border p-2 rounded" /* Border abu-abu default, padding 8px, sudut membulat */
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)} // Update state pencarian saat user mengetik
          />
        </div>

        {/* Container tabel */}
        <div className="overflow-x-auto bg-white p-6 rounded-lg shadow"> {/* Scroll horizontal jika perlu, background putih, padding 24px, sudut membulat besar, bayangan */}
          
          {/* Header tabel dengan tombol tambah */}
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-700">Daftar User</h2> {/* Judul tabel */}
            
            {/* Tombol tambah user */}
            <Link 
              to="/admin/kelolausers/tambahusers" 
              className="bg-blue-500 text-white px-4 py-2 rounded text-sm hover:bg-blue-600 transition-colors" /* Background biru, text putih, padding horizontal 16px vertikal 8px, sudut membulat, text kecil, hover effect */
            >
              + Tambah User
            </Link>
          </div>

          {/* Tabel data petugas */}
          <table className="w-full border-collapse border border-gray-300 text-sm"> {/* Lebar penuh, border collapse, border abu-abu, text kecil */}
            
            {/* Header tabel */}
            <thead>
              <tr className="bg-gray-50 text-left"> {/* Background abu-abu sangat terang, align text kiri */}
                <th className="border border-gray-300 px-4 py-2">ID Petugas</th> {/* Border abu-abu, padding horizontal 16px vertikal 8px */}
                <th className="border border-gray-300 px-4 py-2">Role</th>
                <th className="border border-gray-300 px-4 py-2">Nama Petugas</th>
                <th className="border border-gray-300 px-4 py-2">Nomor Telepon</th>
                <th className="border border-gray-300 px-4 py-2">Email</th>
                <th className="border border-gray-300 px-4 py-2">Password</th>
                <th className="border border-gray-300 px-4 py-2">Aksi</th>
              </tr>
            </thead>
            
            {/* Body tabel */}
            <tbody>
              {filteredData.map((item, index) => (
                <tr key={index} className="text-center hover:bg-gray-50 transition-colors"> {/* Align text ke tengah, hover effect */}
                  {/* Kolom ID Petugas */}
                  <td className="border border-gray-300 px-4 py-2">{item.idPetugas}</td>
                  
                  {/* Kolom Role dengan badge */}
                  <td className="border border-gray-300 px-4 py-2">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(getRoleName(item.idHakAkses))}`}>
                      {getRoleName(item.idHakAkses)}
                    </span>
                  </td>
                  
                  {/* Kolom Nama Petugas */}
                  <td className="border border-gray-300 px-4 py-2 text-left">{item.namaPetugas}</td>
                  
                  {/* Kolom Nomor Telepon */}
                  <td className="border border-gray-300 px-4 py-2">{item.nomorTelepon}</td>
                  
                  {/* Kolom Email */}
                  <td className="border border-gray-300 px-4 py-2 text-left">{item.email}</td>
                  
                  {/* Kolom Password dengan toggle visibility */}
                  <td className="border border-gray-300 px-4 py-2 text-xs break-words w-28"> {/* Text sangat kecil, break kata panjang, lebar tetap 112px */}
                    <div className="flex items-center justify-center">
                      {/* Tampilkan password atau bintang sesuai state visibility */}
                      <span className="mr-2">
                        {visiblePasswords[item.idPetugas] ? item.password : "••••••"}
                      </span>
                      
                      {/* Tombol toggle password */}
                      <button
                        onClick={() => togglePasswordVisibility(item.idPetugas)}
                        className="text-blue-500 hover:text-blue-700 transition-colors" /* Text biru, hover effect */
                      >
                        {visiblePasswords[item.idPetugas] ? "👁️‍🗨️" : "👁️"}
                      </button>
                    </div>
                  </td>
                  
                  {/* Kolom Aksi dengan tombol hapus dan ubah */}
                  <td className="border border-gray-300 px-4 py-2"> {/* Layout flex vertikal, jarak antar elemen 8px */}
                    <div className="flex flex-col space-y-2">
                      {/* Tombol Hapus */}
                      <button
                        className="bg-red-500 text-white px-3 py-1 rounded text-xs hover:bg-red-600 transition-colors" /* Background merah, text putih, padding, sudut membulat, hover effect */
                        onClick={() => handleDeleteClick(item)}
                      >
                        Hapus
                      </button>
                      
                      {/* Tombol Ubah */}
                      <button
                        className="bg-blue-500 text-white px-3 py-1 rounded text-xs hover:bg-blue-600 transition-colors" /* Background biru, text putih, padding, sudut membulat, hover effect */
                        onClick={() => handleEditClick(item)}
                      >
                        Ubah
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {/* Pesan jika tidak ada data */}
          {filteredData.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              {searchTerm ? `Tidak ada user yang sesuai dengan "${searchTerm}"` : "Belum ada data user"}
            </div>
          )}
        </div>
      </div>

      {/* Modal konfirmasi hapus - tampil jika isDeleteModalOpen true dan ada selectedUser */}
      {isDeleteModalOpen && selectedUser && (
        <HapusUsers user={selectedUser} onClose={closeDeleteModal} />
      )}

      {/* Modal edit petugas - tampil jika isModalOpen true dan ada selectedUser */}
      {isModalOpen && selectedUser && (
        <UbahUsers user={selectedUser} onClose={closeModal} />
      )}
    </div>
  );
};

export default KelolaUser;