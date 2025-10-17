import React, { useEffect, useState } from "react";
// Import komponen Ant Design untuk UI
import { Table, Tooltip, Tag, Badge, Space, Spin, Input, Select, DatePicker, Row, Col, Button } from "antd";
import { SearchOutlined, ClearOutlined } from "@ant-design/icons";
import axios from "axios"; // Library untuk HTTP request
import "antd/dist/reset.css"; // CSS reset untuk Ant Design
import dayjs from "dayjs"; // Library untuk manipulasi tanggal

const { Option } = Select;

const OrderListPesananWisata = () => {
  // ==================== STATE MANAGEMENT ====================
  
  // State untuk menyimpan daftar pesanan wisata
  const [orders, setOrders] = useState([]); // Array berisi data pesanan dari API
  const [filteredOrders, setFilteredOrders] = useState([]); // Array berisi data pesanan yang sudah difilter
  
  // State untuk mengontrol baris tabel yang sedang di-expand (diklik untuk melihat detail)
  const [expandedRowKey, setExpandedRowKey] = useState(null); // null = tidak ada yang di-expand
  
  // State untuk menampilkan loading spinner saat fetch data
  const [loading, setLoading] = useState(true); // true = sedang loading, false = selesai loading

  // ==================== STATE UNTUK PENCARIAN ====================
  const [searchFilters, setSearchFilters] = useState({
    namaPelanggan: '', // Filter berdasarkan nama pelanggan
    jenisPesanan: '', // Filter berdasarkan jenis pesanan (loket/reservasi)
    tanggalKunjungan: null, // Filter berdasarkan tanggal kunjungan
  });

  // ==================== FETCH DATA DARI API ====================
  
  // useEffect untuk fetch data saat komponen pertama kali dimuat
  useEffect(() => {
    setLoading(true); // Mulai loading
    
    // Fetch data pesanan wisata dari API endpoint
      axios
      .get(`${process.env.REACT_APP_API_URL}/dashboard/wisata/OrderListWisata`)
      .then(response => {
        // Proses data response dan tambahkan unique key untuk setiap item
        const dataWithKeys = (response.data.data || []).map((item, index) => {
          return {
            ...item, // Spread semua property dari item
            // Buat unique key untuk Ant Design Table (wajib untuk performa)
            key: item.id || `order-${index}` // Gunakan ID jika ada, atau fallback ke index
          };
        });
        setOrders(dataWithKeys); // Simpan data ke state
        setFilteredOrders(dataWithKeys); // Inisialisasi filtered data
        setLoading(false); // Matikan loading
      })
      .catch(error => {
        console.error("Error fetching orders:", error);
        setLoading(false); // Matikan loading meskipun error
      });
  }, []); // Dependency array kosong = hanya dijalankan sekali saat mount

  // ==================== FUNGSI UNTUK FILTERING DATA ====================
  
  // useEffect untuk memfilter data setiap kali searchFilters berubah
  useEffect(() => {
    let filtered = [...orders];

    // Filter berdasarkan nama pelanggan
    if (searchFilters.namaPelanggan) {
      filtered = filtered.filter(order => 
        order.namaPelanggan.toLowerCase().includes(searchFilters.namaPelanggan.toLowerCase())
      );
    }

    // Filter berdasarkan jenis pesanan
    if (searchFilters.jenisPesanan) {
      filtered = filtered.filter(order => 
        order.jenisPesanan.toLowerCase() === searchFilters.jenisPesanan.toLowerCase()
      );
    }

    // Filter berdasarkan tanggal kunjungan
    if (searchFilters.tanggalKunjungan) {
      const selectedDate = dayjs(searchFilters.tanggalKunjungan).format('YYYY-MM-DD');
      filtered = filtered.filter(order => {
        const orderDate = dayjs(order.tanggalKunjungan).format('YYYY-MM-DD');
        return orderDate === selectedDate;
      });
    }

    setFilteredOrders(filtered);
  }, [searchFilters, orders]);

  // ==================== HANDLER UNTUK SEARCH FILTERS ====================

  // Handler untuk mengubah filter nama pelanggan
  const handleNameSearch = (value) => {
    setSearchFilters(prev => ({
      ...prev,
      namaPelanggan: value
    }));
  };

  // Handler untuk mengubah filter jenis pesanan
  const handleOrderTypeChange = (value) => {
    setSearchFilters(prev => ({
      ...prev,
      jenisPesanan: value
    }));
  };

  // Handler untuk mengubah filter tanggal kunjungan
  const handleDateChange = (date) => {
    setSearchFilters(prev => ({
      ...prev,
      tanggalKunjungan: date
    }));
  };

  // Handler untuk reset semua filter
  const handleClearFilters = () => {
    setSearchFilters({
      namaPelanggan: '',
      jenisPesanan: '',
      tanggalKunjungan: null,
    });
  };

  // ==================== FUNGSI UNTUK WARNA STATUS KUNJUNGAN ====================
  
  /**
   * Fungsi untuk menentukan warna badge status kunjungan
   * @param {string} status - Status kunjungan (belum mendekati, sudah mendekati, dll)
   * @returns {string} - Warna badge untuk Ant Design Badge component
   */
  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "belum mendekati hari h":
        // WARNA DEFAULT (abu-abu) - untuk acara yang masih jauh
        return "default";
      case "sudah mendekati hari h":
        // WARNA WARNING (kuning/orange) - untuk acara yang tinggal 1-2 hari
        return "warning";
      case "acara sudah selesai":
        // WARNA ERROR (merah) - untuk acara yang sudah lewat
        return "error";
      case "acara hari h":
        // WARNA PROCESSING (biru beranimasi) - untuk acara hari ini
        return "processing";
      default:
        // WARNA DEFAULT sebagai fallback
        return "default";
    }
  };

  // ==================== FUNGSI UNTUK STATUS PEMBAYARAN ====================
  
  /**
   * Fungsi untuk menentukan warna dan text status pembayaran
   * @param {string} status - Status pembayaran dari database
   * @returns {object} - Object berisi color dan text untuk Tag component
   */
  const getPaymentStatus = (status) => {
    // Validasi jika status kosong atau undefined
    if (!status) return { color: "default", text: "Tidak Diketahui" };
  
    switch (status.toLowerCase()) {
      case "selesai":
        // WARNA HIJAU - pembayaran sudah lunas/selesai
        return { color: "green", text: "Lunas" };
      case "menunggu":
        // WARNA ORANGE - pembayaran belum lunas, masih dalam proses
        return { color: "orange", text: "Belum Lunas" };
      case "dibatalkan":
        // WARNA MERAH - pembayaran gagal atau dibatalkan
        return { color: "red", text: "Gagal" };
      case "menunggu pembayaran":
        // WARNA BIRU - masih menunggu pembayaran dari customer
        return { color: "blue", text: "Menunggu Pembayaran" };
      default:
        // WARNA HITAM - tampilkan status asli jika tidak cocok dengan case di atas
        return { color: "black", text: status };
    }
  };

  // ==================== LOGIKA UNTUK MENENTUKAN STATUS KUNJUNGAN ====================
  
  /**
   * Fungsi untuk menentukan status kunjungan berdasarkan tanggal dan jenis pesanan
   * @param {string} visitDate - Tanggal kunjungan dalam format ISO
   * @param {string} orderType - Jenis pesanan ("loket" atau "reservasi")
   * @returns {string} - Status kunjungan yang akan ditampilkan
   */
  const getVisitStatus = (visitDate, orderType) => {
    // Buat object Date untuk hari ini, set ke midnight (00:00:00)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Buat object Date untuk tanggal kunjungan, set ke midnight
    const visit = new Date(visitDate);
    visit.setHours(0, 0, 0, 0);

    // Hitung selisih waktu dalam milliseconds
    const timeDiff = visit - today;
    // Konversi ke selisih hari (positif = masa depan, negatif = masa lalu)
    const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    // LOGIKA UNTUK PESANAN LOKET (pembelian di hari yang sama)
    if (orderType.toLowerCase() === "loket") {
      if (daysDiff < 0) {
        // Tanggal kunjungan sudah lewat
        return "Acara Sudah Selesai";
      } else if (daysDiff === 0) {
        // Tanggal kunjungan adalah hari ini
        return "Acara Hari H";
      } else {
        // Tanggal kunjungan masih di masa depan (jarang terjadi untuk loket)
        return "Belum Mendekati Hari H";
      }
    }

    // LOGIKA UNTUK PESANAN RESERVASI (pemesanan di muka)
    if (orderType.toLowerCase() === "reservasi") {
      if (daysDiff < 0) {
        // Tanggal kunjungan sudah lewat
        return "Acara Sudah Selesai";
      } else if (daysDiff === 0) {
        // Tanggal kunjungan adalah hari ini
        return "Acara Hari H";
      } else if (daysDiff >= 1 && daysDiff <= 2) {
        // Tanggal kunjungan tinggal 1-2 hari lagi
        return "Sudah Mendekati Hari H";
      } else {
        // Tanggal kunjungan masih lebih dari 2 hari
        return "Belum Mendekati Hari H";
      }
    }

    // Fallback jika jenis pesanan tidak dikenali
    return "Status Tidak Diketahui";
  };

  // ==================== KONFIGURASI KOLOM TABEL ====================
  
  const columns = [
    // KOLOM 1: TANGGAL KUNJUNGAN
    {
      title: "Tanggal Kunjungan", // Header kolom
      dataIndex: "tanggalKunjungan", // Key dari data object
      key: "tanggalKunjungan", // Unique key untuk kolom
      width: 130, // Lebar kolom dalam pixel
      ellipsis: {
        showTitle: false, // Tidak tampilkan title default browser saat hover
      },
      render: (text) => {
        // Format tanggal ke format Indonesia (contoh: 15 Jan 2024)
        const date = new Date(text);
        const formattedDate = date.toLocaleDateString("id-ID", {
          day: "numeric", // Hari tanpa leading zero
          month: "short", // Bulan dalam format pendek (Jan, Feb, dll)
          year: "numeric" // Tahun 4 digit
        });
        return (
          // Tooltip untuk menampilkan tanggal lengkap saat hover
          <Tooltip placement="topLeft" title={formattedDate}>
            <span className="font-medium">{formattedDate}</span>
          </Tooltip>
        );
      },
    },
    
    // KOLOM 2: NAMA PELANGGAN
    {
      title: "Nama Pelanggan",
      dataIndex: "namaPelanggan",
      key: "namaPelanggan",
      width: 150,
      ellipsis: {
        showTitle: false,
      },
      render: (text) => (
        // Tooltip untuk nama lengkap dan styling warna biru
        <Tooltip placement="topLeft" title={text}>
          <span className="text-blue-600 hover:text-blue-800 font-medium">{text}</span>
        </Tooltip>
      ),
    },
    
    // KOLOM 3: JENIS PESANAN
    {
      title: "Jenis Pesanan",
      dataIndex: "jenisPesanan",
      key: "jenisPesanan",
      width: 120,
      align: "center", // Text rata tengah
      render: (text) => (
        // Tag dengan warna berbeda berdasarkan jenis pesanan
        <Tag 
          color={text.toLowerCase() === "reservasi" ? "blue" : "green"} 
          className="px-3 py-1"
        >
          {/* WARNA BIRU untuk "Reservasi", HIJAU untuk "Loket" */}
          {text}
        </Tag>
      ),
    },
    
    // KOLOM 4: TOTAL BAYAR
    {
      title: "Total Bayar",
      dataIndex: "totalBayar",
      key: "totalBayar",
      width: 130,
      align: "right", // Angka rata kanan
      render: (total) => (
        <span className="font-semibold text-emerald-600">
          {/* Format rupiah dengan pemisah ribuan dan warna hijau emerald */}
          Rp {total.toLocaleString("id-ID")}
        </span>
      )
    },
    
    // KOLOM 5: STATUS KUNJUNGAN
    {
      title: "Status Kunjungan",
      dataIndex: "statusKunjungan",
      key: "statusKunjungan",
      width: 180,
      render: (status, record) => {
        // Gunakan logika yang sudah diperbaiki untuk menentukan status
        const statusText = getVisitStatus(record.tanggalKunjungan, record.jenisPesanan);
        
        return (
          <Tooltip placement="topLeft" title={statusText}>
            {/* Badge dengan warna sesuai status kunjungan */}
            <Badge status={getStatusColor(statusText)} text={statusText} />
          </Tooltip>
        );
      }
    }
  ];

  // ==================== RENDER KOMPONEN UTAMA ====================
  
  return (
    <div className="bg-white rounded-lg shadow-lg border border-gray-100 overflow-hidden">
      {/* ==================== HEADER TABEL ==================== */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-4">
          {/* Judul komponen */}
          <h2 className="text-lg font-bold text-gray-800">Order List Pesanan Wisata</h2>
          {/* Counter total pesanan (hanya tampil jika tidak loading) */}
          <div className="text-sm text-gray-500">
            {!loading && `Total ${filteredOrders.length} dari ${orders.length} Pesanan`}
          </div>
        </div>

        {/* ==================== FILTER PENCARIAN ==================== */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <Row gutter={[16, 16]}>
            {/* PENCARIAN BERDASARKAN NAMA PELANGGAN */}
            <Col xs={24} sm={8} md={6}>
              <div className="mb-2">
                <label className="text-sm font-medium text-gray-700 block mb-1">
                  Nama Pelanggan
                </label>
                <Input
                  placeholder="Cari nama pelanggan..."
                  prefix={<SearchOutlined className="text-gray-400" />}
                  value={searchFilters.namaPelanggan}
                  onChange={(e) => handleNameSearch(e.target.value)}
                  allowClear
                />
              </div>
            </Col>

            {/* FILTER BERDASARKAN JENIS PESANAN */}
            <Col xs={24} sm={8} md={6}>
              <div className="mb-2">
                <label className="text-sm font-medium text-gray-700 block mb-1">
                  Jenis Pesanan
                </label>
                <Select
                  placeholder="Pilih jenis pesanan"
                  value={searchFilters.jenisPesanan || undefined}
                  onChange={handleOrderTypeChange}
                  allowClear
                  style={{ width: '100%' }}
                >
                  <Option value="loket">Loket</Option>
                  <Option value="reservasi">Reservasi</Option>
                </Select>
              </div>
            </Col>

            {/* FILTER BERDASARKAN TANGGAL KUNJUNGAN */}
            <Col xs={24} sm={8} md={6}>
              <div className="mb-2">
                <label className="text-sm font-medium text-gray-700 block mb-1">
                  Tanggal Kunjungan
                </label>
                <DatePicker
                  placeholder="Pilih tanggal"
                  value={searchFilters.tanggalKunjungan}
                  onChange={handleDateChange}
                  format="DD/MM/YYYY"
                  style={{ width: '100%' }}
                  allowClear
                />
              </div>
            </Col>

            {/* TOMBOL RESET FILTER */}
            <Col xs={24} sm={24} md={6}>
              <div className="mb-2">
                <label className="text-sm font-medium text-gray-700 block mb-1">
                  Aksi
                </label>
                <Button
                  icon={<ClearOutlined />}
                  onClick={handleClearFilters}
                  disabled={!searchFilters.namaPelanggan && !searchFilters.jenisPesanan && !searchFilters.tanggalKunjungan}
                  style={{ width: '100%' }}
                >
                  Reset Filter
                </Button>
              </div>
            </Col>
          </Row>

          {/* INDIKATOR FILTER AKTIF */}
          {(searchFilters.namaPelanggan || searchFilters.jenisPesanan || searchFilters.tanggalKunjungan) && (
            <div className="mt-3 pt-3 border-t border-gray-200">
              <div className="text-sm text-gray-600 mb-2">Filter aktif:</div>
              <Space size={[0, 8]} wrap>
                {searchFilters.namaPelanggan && (
                  <Tag 
                    closable 
                    onClose={() => handleNameSearch('')}
                    color="blue"
                  >
                    Nama: {searchFilters.namaPelanggan}
                  </Tag>
                )}
                {searchFilters.jenisPesanan && (
                  <Tag 
                    closable 
                    onClose={() => handleOrderTypeChange('')}
                    color="green"
                  >
                    Jenis: {searchFilters.jenisPesanan}
                  </Tag>
                )}
                {searchFilters.tanggalKunjungan && (
                  <Tag 
                    closable 
                    onClose={() => handleDateChange(null)}
                    color="orange"
                  >
                    Tanggal: {dayjs(searchFilters.tanggalKunjungan).format('DD/MM/YYYY')}
                  </Tag>
                )}
              </Space>
            </div>
          )}
        </div>
      </div>
      
      {/* ==================== TABEL UTAMA ==================== */}
      <div className="p-0">
        <Table
          loading={loading} // Tampilkan spinner jika loading = true
          columns={columns} // Konfigurasi kolom yang sudah didefinisikan
          dataSource={filteredOrders} // Data yang sudah difilter
          rowKey={record => record.key || record.id} // Unique key untuk setiap baris
          
          // KONFIGURASI PAGINATION
          pagination={{ 
            pageSize: 5, // Tampilkan 5 baris per halaman
            showSizeChanger: true, // Izinkan user mengubah jumlah per halaman
            pageSizeOptions: ['5', '10', '20'], // Opsi jumlah per halaman
            showTotal: (total, range) => `${range[0]}-${range[1]} dari ${total} pesanan`, // Text info total
            className: "p-4" // Padding untuk pagination
          }}
          
          size="middle" // Ukuran tabel medium
          
          // STYLING BARIS BERGANTIAN (zebra striping)
          rowClassName={(record, index) => 
            // Baris genap = background putih, baris ganjil = background abu-abu muda
            // Semua baris memiliki hover effect biru muda
            index % 2 === 0 ? 'bg-white hover:bg-blue-50' : 'bg-gray-50 hover:bg-blue-50'
          }
          
          className="ant-table-striped" // Class CSS untuk styling tambahan
          scroll={{ x: "max-content" }} // Horizontal scroll jika konten terlalu lebar
          
          // ==================== KONFIGURASI EXPANDABLE ROWS ====================
          expandable={{
            // RENDER KONTEN KETIKA BARIS DI-EXPAND
            expandedRowRender: (record) => (
              <div className="bg-blue-50 p-4 rounded-lg m-4 border border-blue-100">
                {/* Layout grid 2 kolom untuk detail pesanan */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* KOLOM KIRI: INFO UMUM */}
                  <div>
                    {/* Tanggal Pesan */}
                    <div className="mb-3">
                      <span className="text-gray-600 font-medium">Tanggal Pesan:</span>
                      <div className="text-gray-800 mt-1">
                        {new Date(record.tanggalPesan).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "long", // Bulan dalam format panjang (Januari, Februari, dll)
                          year: "numeric"
                        })}
                      </div>
                    </div>
                    
                    {/* Status Pembayaran */}
                    <div>
                      <span className="text-gray-600 font-medium">Status Pembayaran:</span>
                      <div className="mt-1">
                        <Tag
                          color={getPaymentStatus(record.statusPembayaran).color}
                          className={
                            // Animasi pulse untuk status "menunggu pembayaran"
                            record.statusPembayaran?.toLowerCase() === "menunggu pembayaran"
                              ? "animate-pulse font-semibold"
                              : "font-semibold"
                          }
                        >
                          {getPaymentStatus(record.statusPembayaran).text}
                        </Tag>
                      </div>
                    </div>
                  </div>
                  
                  {/* KOLOM KANAN: DETAIL WISATA */}
                  <div>
                    <span className="text-gray-600 font-medium">Detail Pesanan:</span>
                    <div className="mt-2">
                      {/* Loop through semua item wisata dalam pesanan */}
                      {record.wisata && record.wisata.map((item, index) => (
                        <div 
                          key={`wisata-${record.key || record.id}-${index}`} 
                          className="flex items-center justify-between p-2 my-1 border-b border-blue-100 last:border-0"
                        >
                          {/* Nama wisata */}
                          <span className="text-gray-800 font-medium">{item.namaWisata}</span>
                          {/* Jumlah tiket dengan tag biru */}
                          <Tag color="blue" className="ml-2">
                            {item.jumlahTiket} tiket
                          </Tag>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ),
            
            // KONDISI KAPAN BARIS BISA DI-EXPAND
            rowExpandable: (record) => record.wisata && record.wisata.length > 0,
            
            // KONTROL BARIS MANA YANG SEDANG DI-EXPAND
            expandedRowKeys: expandedRowKey ? [expandedRowKey] : [], // Array berisi key baris yang di-expand
            
            // HANDLER KETIKA USER KLIK EXPAND/COLLAPSE
            onExpand: (expanded, record) => {
              // Jika di-expand, set key-nya. Jika di-collapse, set null
              setExpandedRowKey(expanded ? (record.key || record.id) : null);
            },
            
            // CUSTOM ICON UNTUK EXPAND/COLLAPSE
            expandIcon: ({ expanded, onExpand, record }) => 
              expanded ? (
                // ICON MINUS (tutup) ketika sudah di-expand
                <button 
                  onClick={e => onExpand(record, e)}
                  className="text-blue-500 hover:text-blue-700 focus:outline-none"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5 10a1 1 0 011-1h8a1 1 0 110 2H6a1 1 0 01-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              ) : (
                // ICON PLUS (buka) ketika belum di-expand
                <button 
                  onClick={e => onExpand(record, e)}
                  className="text-blue-500 hover:text-blue-700 focus:outline-none"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" />
                  </svg>
                </button>
              )
          }}
        />
      </div>
    </div>
  );
};

export default OrderListPesananWisata;