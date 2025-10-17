import React, { useState, useEffect } from "react";
import SidebarRestoPelayan from "../sidebarResto/SidebarPelayanResto";
import NavbarPelayan from "../navbarResto/NavbarPelayan";
import { format } from "date-fns";
import { FaEdit, FaTrash } from "react-icons/fa";
import { HiOutlineShoppingCart } from "react-icons/hi";
import {
  FiList,
  FiCoffee,
  FiPackage,
  FiCheckCircle,
  FiXCircle,
  FiSearch,
} from "react-icons/fi";
import { IoFastFoodOutline } from "react-icons/io5";
import { RiDrinksLine } from "react-icons/ri";
import { useNavigate } from "react-router-dom";

// Modal Components

import JenisPesananModal from "./modals/JenisPesananModal";
import InputNamaPelangganModal from "./modals/InputNamaPelangganModal";
import PilihMejaModal from "./modals/PilihMejaModal";
import MenuDetailModal from "./modals/MenuDetailModal";
import PreviewPesananModal from "./modals/PreviewPesananModal";
import EditPesananModal from "./modals/EditPesananModal";
import KonfirmasiPesananModal from "./modals/KonfirmasiPesananModal";
import BatalPesananModal from "./modals/BatalPesananModal";
import TanggalKehadiranModal from "./modals/TanggalKehadiranModal";
import TambahBerhasil from "../alert/TambahBerhasil";

const DashboardPelayanResto = () => {
  // State for menu data
  const [allMenus, setAllMenus] = useState([]);
  const [filteredMenus, setFilteredMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // State for orders
  const [orderId, setOrderId] = useState("");
  const [currentOrder, setCurrentOrder] = useState([]);
  const [orderType, setOrderType] = useState("");
  const [inputNamaPelangganModal, setInputNamaPelangganModal] = useState(false);
  const [dataPelanggan, setDataPelanggan] = useState(null); // untuk simpan data pelanggan
  const [selectedTable, setSelectedTable] = useState(null);
  const [subtotal, setSubtotal] = useState(0);
  const [totalQty, setTotalQty] = useState(0);
  const [showTanggalKehadiran, setShowTanggalKehadiran] = useState(false);
  const [tanggalPrasmanan, setTanggalPrasmanan] = useState(new Date());
  const [submitLoading, setSubmitLoading] = useState(false);
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen
  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    } else {
      setLoading(false); // lanjut render kalau token ada
    }
  }, [navigate]);

  // State for filters
  const [activeFilters, setActiveFilters] = useState({
    AllMenu: true,
    Makanan: false,
    Minuman: false,
    Reguler: false,
    Paket: false,
    Prasmanan: false,
    tersedia: false,
    habis: false,
  });

  // State for modals
  const [jenisPesananModal, setJenisPesananModal] = useState(false);
  const [pilihMejaModal, setPilihMejaModal] = useState(false);
  const [menuDetailModal, setMenuDetailModal] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState(null);
  const [previewPesananModal, setPreviewPesananModal] = useState(false);
  const [editPesananModal, setEditPesananModal] = useState(false);
  const [itemToEdit, setItemToEdit] = useState(null);
  const [konfirmasiPesananModal, setKonfirmasiPesananModal] = useState(false);
  const [batalPesananModal, setBatalPesananModal] = useState(false);
  // state for alert
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  // State for tables
  const [availableTables, setAvailableTables] = useState([]);
  const [mejaTerpakai, setMejaTerpakai] = useState([]);

  // Generate Order ID function
  const generateOrderId = () => {
    const now = new Date();
    const formatted = format(now, "ddMMyyyyHHmmss");
    return `PRST-${formatted}`;
  };

  // Initialize order
  const initializeOrder = (type) => {
    setOrderType(type);
    // Reset current order data when changing order type
    setCurrentOrder([]);
    setOrderId("");
    setSelectedTable(null);
    setDataPelanggan(null);

    setJenisPesananModal(false);

    // For Prasmanan, first show tanggal kehadiran modal
    if (type === "Prasmanan") {
      console.log("Opening tanggal kehadiran modal for Prasmanan");
      setShowTanggalKehadiran(true);
    } else {
      // For other types, proceed with customer input
      console.log("Opening customer input modal for", type);
      setInputNamaPelangganModal(true);
    }
  };

  // Fetch menu data
  useEffect(() => {
    const fetchMenus = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allMenu`
        );
        const data = await response.json();

        // Ensure all menu items have a price property, defaulting to 0 if missing
        const processedData = data.map((menu) => ({
          ...menu,
          harga: menu.harga !== undefined ? menu.harga : 0,
        }));

        setAllMenus(processedData);
        setFilteredMenus(processedData);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching menu data:", error);
        setLoading(false);
      }
    };

    const fetchTables = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allmeja`
        );
        const data = await response.json();
        setAvailableTables(data);
      } catch (error) {
        console.error("Error fetching tables:", error);
      }
    };

    fetchMenus();
    fetchTables();
  }, []);

  // Calculate order totals
  useEffect(() => {
    if (currentOrder.length > 0) {
      const total = currentOrder.reduce((sum, item) => {
        const price = Number(item.hargaMenu) || 0;
        const qty = Number(item.jumlahItemPesan) || 0;
        return sum + price * qty;
      }, 0);

      const qty = currentOrder.reduce(
        (sum, item) => sum + Number(item.jumlahItemPesan) || 0,
        0
      );

      setSubtotal(total);
      setTotalQty(qty);
    } else {
      setSubtotal(0);
      setTotalQty(0);
    }
  }, [currentOrder]);

  // Handle search
  useEffect(() => {
    if (
      searchTerm.trim() === "" &&
      activeFilters.AllMenu &&
      !Object.values(activeFilters).some(
        (filter) => filter && filter !== activeFilters.AllMenu
      )
    ) {
      setFilteredMenus(allMenus);
      return;
    }

    // Apply search and filters
    let filtered = [...allMenus];

    // Search filter
    if (searchTerm.trim() !== "") {
      filtered = filtered.filter((menu) =>
        menu.namaMenu.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Category filters
    if (!activeFilters.AllMenu) {
      if (activeFilters.Reguler) {
        filtered = filtered.filter((menu) => menu.kategoriMenu === "Reguler");
      }

      if (activeFilters.Paket) {
        filtered = filtered.filter((menu) => menu.kategoriMenu === "Paket");
      }
      if (activeFilters.Prasmanan) {
        filtered = filtered.filter((menu) => menu.kategoriMenu === "Prasmanan");
      }

      if (activeFilters.Makanan) {
        filtered = filtered.filter((menu) => menu.jenisMenu === "Makanan");
      }

      if (activeFilters.Minuman) {
        filtered = filtered.filter((menu) => menu.jenisMenu === "Minuman");
      }

      if (activeFilters.tersedia) {
        filtered = filtered.filter(
          (menu) => menu.statusKetersediaan === "tersedia"
        );
      }
      if (activeFilters.habis) {
        filtered = filtered.filter(
          (menu) => menu.statusKetersediaan === "habis"
        );
      }
    }

    setFilteredMenus(filtered);
  }, [searchTerm, activeFilters, allMenus]);

  // Toggle filter function
  const toggleFilter = (filter) => {
    const newFilters = Object.keys(activeFilters).reduce((acc, key) => {
      acc[key] = key === filter;
      return acc;
    }, {});
    setActiveFilters(newFilters);
  };

  const filterOptions = [
    { label: "Semua", key: "AllMenu", icon: <FiList /> },
    { label: "Makanan", key: "Makanan", icon: <IoFastFoodOutline /> },
    { label: "Minuman", key: "Minuman", icon: <RiDrinksLine /> },
    { label: "Reguler", key: "Reguler", icon: <FiCoffee /> },
    { label: "Paket", key: "Paket", icon: <FiPackage /> },
    { label: "Prasmanan", key: "Prasmanan", icon: <FiPackage /> },
    { label: "tersedia", key: "tersedia", icon: <FiCheckCircle /> },
    { label: "habis", key: "habis", icon: <FiXCircle /> },
  ];

  // Add item to order
  const addToOrder = (menu, jumlahItemPesan, catatanPesanan) => {
    const existingItemIndex = currentOrder.findIndex(
      (item) =>
        item.idMenu === menu.idMenu && item.catatanPesanan === catatanPesanan
    );

    if (existingItemIndex !== -1) {
      // Item dengan catatan sama sudah ada → update jumlah
      const updatedOrder = [...currentOrder];
      updatedOrder[existingItemIndex] = {
        ...updatedOrder[existingItemIndex],
        jumlahItemPesan:
          updatedOrder[existingItemIndex].jumlahItemPesan + jumlahItemPesan,
      };
      setCurrentOrder(updatedOrder);
    } else {
      // Tambahkan item baru
      setCurrentOrder([
        ...currentOrder,
        {
          ...menu,
          jumlahItemPesan,
          catatanPesanan,
        },
      ]);
    }

    setMenuDetailModal(false);
  };
  // Update order item
  const updateOrderItem = (updatedItem) => {
    const { idMenu, catatanPesanan, jumlahItemPesan } = updatedItem;

    const updatedOrder = [...currentOrder];

    // Temukan index dari item yang lama (yang sedang diedit)
    const oldIndex = updatedOrder.findIndex(
      (item) =>
        item.idMenu === itemToEdit.idMenu &&
        item.catatanPesanan === itemToEdit.catatanPesanan &&
        item.jumlahItemPesan === itemToEdit.jumlahItemPesan
    );

    if (oldIndex === -1) {
      console.warn("Item to edit not found");
      return;
    }

    // Cek apakah ada item lain (selain yang diedit) yang cocok dengan hasil perubahan
    const duplicateIndex = updatedOrder.findIndex(
      (item, index) =>
        index !== oldIndex &&
        item.idMenu === idMenu &&
        item.catatanPesanan === catatanPesanan
    );

    if (duplicateIndex !== -1) {
      // Jika duplikat ditemukan, gabungkan jumlah lalu hapus yang diedit
      updatedOrder[duplicateIndex].jumlahItemPesan += jumlahItemPesan;
      updatedOrder.splice(oldIndex, 1); // Hapus yang sedang diedit
    } else {
      // Kalau tidak ada duplikat, langsung update
      updatedOrder[oldIndex] = updatedItem;
    }

    setCurrentOrder(updatedOrder);
    setEditPesananModal(false);
  };

  // Remove item from order
  const removeOrderItem = (index) => {
    const updatedOrder = [...currentOrder];
    updatedOrder.splice(index, 1);
    setCurrentOrder(updatedOrder);
  };

  // Open menu detail modal
  const openMenuDetail = (menu) => {
    setSelectedMenu(menu);
    setMenuDetailModal(true);
  };

  // Open edit item modal
  const openEditModal = (item) => {
    setItemToEdit(item);
    setEditPesananModal(true);
  };

  // Submit order
  const submitOrder = async () => {
    try {
      setSubmitLoading(true);

      console.log("Data pelanggan state:", dataPelanggan);

      // Validate staff data
      const userId = sessionStorage.getItem("userId");
      if (!userId) {
        throw new Error("ID Petugas tidak tersedia. Silakan login kembali.");
      }

      const namaPelanggan = dataPelanggan?.namaPelanggan;
      const nomorTelepon = dataPelanggan?.nomorTelepon;
      const email = dataPelanggan?.email;

      if (!namaPelanggan) {
        throw new Error("Data pelanggan harus diisi terlebih dahulu");
      }

      if (orderType === "Prasmanan" && (!nomorTelepon || !email)) {
        throw new Error(
          "Untuk pesanan Prasmanan, nama, nomor telepon, dan email pelanggan harus diisi"
        );
      }

      // Create new customer data if needed
      let pelangganId = dataPelanggan?.idPelanggan;

      if (!pelangganId) {
        // Generate new customer ID with PLG/ prefix
        const now = new Date();
        const timestamp = format(now, "ddMMyyyyHHmmss");
        const newPelangganId = `PLG-${timestamp}`;

        // Prepare customer data based on order type
        const newPelangganData = {
          idPelanggan: newPelangganId,
          namaPelanggan: namaPelanggan,
          nomorTelepon: orderType === "Prasmanan" ? nomorTelepon : null,
          email: orderType === "Prasmanan" ? email : null,
        };

        // Call API to create new customer
        const pelangganResponse = await fetch(
          `${process.env.REACT_APP_API_URL}/addPlgResto`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(newPelangganData),
          }
        );

        const pelangganResult = await pelangganResponse.json();

        if (!pelangganResponse.ok) {
          throw new Error(
            pelangganResult.msg || "Gagal menambahkan data pelanggan"
          );
        }

        // Get new customer ID
        pelangganId = pelangganResult.data.idPelanggan || newPelangganId;
      }

      // Rest of your code remains the same
      const now = new Date();
      const timestamp = format(now, "ddMMyyyyHHmmss");

      // Prepare detail pesanan data
      const detailPesanan = currentOrder.map((item, index) => {
        return {
          idDetailPesanan: `DTPSR-${timestamp}${index
            .toString()
            .padStart(2, "0")}`,
          idMenu: item.idMenu,
          hargaPermenu: item.hargaMenu,
          jumlahItemPesan: item.jumlahItemPesan,
          subtotalBayar: item.hargaMenu * item.jumlahItemPesan,
          statusMakanan: "menunggu",
          catatanPesanan: item.catatanPesanan || "",
        };
      });

      // Get table IDs as array
      const tableId = selectedTable?.idMeja;
      console.log("Selected table:", selectedTable);

      // Set tanggalKehadiran based on orderType
      let tanggalKehadiran = new Date();
      if (orderType === "Prasmanan") {
        // For Prasmanan, use the selected date
        tanggalKehadiran = tanggalPrasmanan;
      }

      // Prepare the order data
      const orderData = {
        idPesananResto: orderId,
        idPelanggan: pelangganId,
        idPetugas: userId,
        idMeja: tableId,
        jenisPesanan: orderType,
        tanggalPesanResto: new Date().toISOString(),
        tanggalKehadiran: tanggalKehadiran.toISOString(),
        jumlahPesan: totalQty,
        totalBayar: subtotal,
        detailPesanan: detailPesanan,
      };

      console.log("Submitting order:", orderData);

      // Send to backend
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/addPesananRestoPelayan`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(orderData),
        }
      );

      const result = await response.json();

      if (response.ok) {
        // ✅ Update status meja menjadi "Terpakai"
        if (tableId) {
          await fetch(
            `${process.env.REACT_APP_API_URL}/pelayanUpdateMeja/${tableId}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ statusMeja: "Terpakai" }),
            }
          );
          // Now update local state to reflect table is used
          setMejaTerpakai((prev) => [...prev, tableId]);
        }
        //    // ✅ Update state lokal agar modal tahu meja ini sudah terpakai
        // setMejaTerpakai((prev) => [...prev, tableId]);
        // Reset the order state after submission
        setOrderId("");
        setCurrentOrder([]);
        setOrderType("");
        setSelectedTable([]);
        setDataPelanggan(null);
        setKonfirmasiPesananModal(false);

        localStorage.removeItem("orderId");

        // Show success message
        setShowSuccessAlert(true);
      } else {
        throw new Error(result.msg || "Gagal membuat pesanan");
      }
    } catch (error) {
      console.error("Error submitting order:", error);
      alert("Terjadi kesalahan saat membuat pesanan: " + error.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  // Cancel order
  const cancelOrder = () => {
    setOrderId("");
    setCurrentOrder([]);
    setOrderType("");
    setSelectedTable([]);
    setDataPelanggan(null);
    setBatalPesananModal(false);
  };

  // Start new order
  const startNewOrder = () => {
    if (currentOrder.length > 0) {
      // Ask for confirmation if there's an ongoing order
      if (
        window.confirm(
          "Ada pesanan yang belum selesai. Yakin ingin memulai pesanan baru?"
        )
      ) {
        // Reset all order data
        setOrderId("");
        setCurrentOrder([]);
        setOrderType("");
        setSelectedTable(null);
        setDataPelanggan(null);
        // Then show jenis pesanan modal
        setJenisPesananModal(true);
      }
    } else {
      setJenisPesananModal(true);
    }
  };
  // fortmat uang
  const formatRupiah = (value) =>
    `Rp ${Number(value)
      .toFixed(0)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-100">
      <SidebarRestoPelayan />
      <div className="flex flex-col flex-1 overflow-hidden">
        <NavbarPelayan />
        <div className="flex h-full">
          {/* Left Side - Menu List */}
          <div className="w-2/3 p-4 flex flex-col h-full">
            {/* Search Bar */}
            <div className="mb-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Cari menu..."
                  className="w-full px-4 py-2 pl-10 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <div className="absolute inset-y-0 left-0 flex items-center pl-3">
                  <FiSearch className="w-5 h-5 text-gray-400" />
                </div>
              </div>
            </div>

            {/* Filter Buttons */}
            {/* Filter Buttons */}
            <div className="bg-white mb-3 p-3 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex flex-wrap gap-2">
                {filterOptions.map(({ label, key, icon }) => (
                  <button
                    key={key}
                    onClick={() => toggleFilter(key)}
                    className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-full border transition-all duration-200
                        ${
                          activeFilters[key]
                            ? "bg-blue-600 text-white border-blue-600 hover:bg-blue-700"
                            : "bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200"
                        }`}
                  >
                    {icon} {label}
                  </button>
                ))}
              </div>
            </div>
            {/* Scrollable Menu Content */}
            <div className="bg-white p-3 rounded-lg border border-gray-200 overflow-y-auto h-full border-t-4 border-t-blue-500">
              {loading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="text-gray-500">Loading menu...</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {filteredMenus.length > 0 ? (
                    filteredMenus.map((menu) => (
                      <div
                        key={menu.idMenu}
                        onClick={() => {
                          if (menu.statusKetersediaan === "tersedia") {
                            openMenuDetail(menu);
                          }
                        }}
                        className={`bg-white rounded-lg shadow-lg border border-gray-200 transition-transform 
                          ${
                            menu.statusKetersediaan === "tersedia"
                              ? "hover:border-blue-300 hover:scale-[1.02] cursor-pointer"
                              : "opacity-50 cursor-not-allowed"
                          }`}
                      >
                        <div className="h-44 sm:h-40 overflow-hidden">
                          <div className="w-full h-full p-2">
                            <img
                              src={`${process.env.REACT_APP_API_URL}${menu.fotoMenu}`}
                              alt={menu.namaMenu}
                              className="w-full h-full object-cover rounded-md"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = "/uploads/default.jpg";
                              }}
                            />
                          </div>
                        </div>
                        <div className="p-3">
                          <h3 className="font-medium text-gray-800 text-sm truncate mb-2">
                            {menu.namaMenu}
                          </h3>
                          <div className="flex justify-between items-center">
                            <div className="text-gray-500 text-xs truncate max-w-[60%]">
                              {menu.kategoriMenu || "Uncategorized"}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-xs ${
                                menu.statusKetersediaan === "tersedia"
                                  ? "bg-green-100 text-green-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {menu.statusKetersediaan === "tersedia"
                                ? "Tersedia"
                                : "Habis"}
                            </span>
                          </div>
                          <div className="mt-2 text-blue-600 font-bold text-sm">
                            {formatRupiah(menu.hargaMenu)}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full text-center text-gray-500 py-12">
                      Menu tidak ditemukan
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Side - Current Order */}
          <div className="w-1/3 h-[calc(100vh-64px)] bg-white border-l border-gray-200 flex flex-col">
            <div className="p-4 border-b border-gray-200">
              <div className="flex items-center justify-between ">
                <h2 className="text-lg font-semibold">Pesnan Saat Ini</h2>
                <button
                  onClick={startNewOrder}
                  className="inline-block rounded-2xl border border-blue-500 px-8 py-2 text-sm font-medium text-blue-500 hover:bg-blue-500 hover:text-white focus:ring-3 focus:outline-hidden"
                >
                  {currentOrder.length > 0 ? "Ubah Pesanan" : "Pesanan Baru"}
                </button>
              </div>

              {orderId && (
                <div className="p-1  bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">ID Pesanan</p>
                      <p className="font-medium">{orderId}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Jenis</p>
                      <p className="font-medium">{orderType}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-1">
                    <div>
                      <p className="text-sm text-gray-500">Nama Pelanggan</p>
                      <p className="font-medium">
                        {dataPelanggan?.namaPelanggan || "-"}
                      </p>
                    </div>

                    {orderType === "Dine in" && selectedTable && (
                      <div className="text-right">
                        <p className="text-sm text-gray-500">No Meja</p>
                        <p className="font-medium">{selectedTable.nomorMeja}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Order Items */}

            <div className="flex-1 overflow-y-auto p-3">
              {currentOrder.length > 0 ? (
                currentOrder.map((item, index) => (
                  <div
                    key={`${item.idMenu}-${index}`}
                    className="mb-2 border border-gray-300 rounded-lg overflow-hidden shadow-sm bg-white"
                  >
                    <div className="flex items-stretch">
                      {" "}
                      {/* Ubah items-center ke items-stretch agar tinggi konten menyesuaikan */}
                      {/* Gambar - menggunakan h-full untuk menyesuaikan dengan tinggi parent */}
                      <div className="flex gap-4 items-start border p-2 rounded">
                        <img
                          src={`${process.env.REACT_APP_API_URL}${item.fotoMenu}`}
                          alt={item.namaMenu}
                          className="w-16 h-16 object-cover rounded"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "/uploads/default.jpg";
                          }}
                        />
                      </div>
                      {/* Konten */}
                      <div className="flex-1 px-3 py-2 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start text-sm">
                            <h4 className="font-medium leading-tight">
                              {item.namaMenu}
                            </h4>
                            <span className="text-xs font-semibold">
                              x{item.jumlahItemPesan}
                            </span>
                          </div>

                          {item.catatanPesanan && (
                            <p className="text-xs text-gray-500 mt-0.5">
                              Catatan: {item.catatanPesanan}
                            </p>
                          )}
                        </div>

                        <div className="flex justify-between items-center mt-1">
                          <p className="text-blue-600 text-sm font-semibold">
                            {formatRupiah(
                              (item.hargaMenu || 0) * item.jumlahItemPesan
                            )}
                          </p>
                          <div className="flex space-x-1">
                            <button
                              onClick={() => openEditModal(item)}
                              className="p-1 bg-yellow-100 text-yellow-700 rounded hover:bg-yellow-200"
                            >
                              <FaEdit size={14} />
                            </button>
                            <button
                              onClick={() => removeOrderItem(index)}
                              className="p-1 bg-red-100 text-red-700 rounded hover:bg-red-200"
                            >
                              <FaTrash size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <HiOutlineShoppingCart className="w-12 h-12 mb-2" />
                  <p className="text-center">Belum ada item dalam pesanan</p>
                  <button
                    onClick={() => setJenisPesananModal(true)}
                    className="mt-4 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                  >
                    Mulai Pesanan
                  </button>
                </div>
              )}
            </div>

            {/* Order Summary & Actions */}
            {currentOrder.length > 0 && (
              <div className="border-t border-gray-200 p-4">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex justify-between mb-4">
                  <span className="text-gray-600">Total Qty</span>
                  <span className="font-medium">{totalQty} item</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setPreviewPesananModal(true)}
                    className="w-full py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Preview
                  </button>
                  <button
                    type="button" // Menambahkan type="button" untuk mencegah form submit jika ada di dalam form
                    onClick={() => {
                      console.log("Order ID sebelum konfirmasi:", orderId); // Debugging
                      console.log("currentOrder length:", currentOrder.length); // Debugging
                      setKonfirmasiPesananModal(true); // Mengubah state modal konfirmasi menjadi true
                    }}
                    className="w-full py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                    disabled={!orderId || currentOrder.length === 0}
                  >
                    Pesan
                  </button>
                  <button
                    onClick={() => setBatalPesananModal(true)}
                    className="w-full py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    disabled={!orderId || currentOrder.length === 0}
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {inputNamaPelangganModal && (
        <InputNamaPelangganModal
          orderType={orderType}
          onClose={() => {
            setInputNamaPelangganModal(false);
            setOrderType(""); // Reset order type if user cancels
          }}
          onSave={(data) => {
            console.log("Customer data saved:", data, "orderType:", orderType);
            setDataPelanggan(data);
            setInputNamaPelangganModal(false);

            // Different flow based on order type
            if (orderType === "Dine in") {
              setPilihMejaModal(true); // For Dine-In, show table selection next
            } else {
              // For Take Away and Prasmanan, generate order ID now
              console.log("Generating order ID for", orderType);
              setOrderId(generateOrderId());
            }
          }}
        />
      )}

      {/* Modals */}
      {jenisPesananModal && (
        <JenisPesananModal
          onClose={() => setJenisPesananModal(false)}
          onSelect={initializeOrder}
        />
      )}

      {pilihMejaModal && (
        <PilihMejaModal
          table={availableTables}
          mejaTerpakai={mejaTerpakai}
          onClose={() => {
            setPilihMejaModal(false);
            setOrderType(""); // Reset order type if user cancels
          }}
          onSelect={(table) => {
            setSelectedTable(table);
            setPilihMejaModal(false);

            // Now generate order ID after table selection is complete
            setOrderId(generateOrderId());
          }}
        />
      )}

      {menuDetailModal && selectedMenu && (
        <MenuDetailModal
          menu={selectedMenu}
          onClose={() => setMenuDetailModal(false)}
          onAddToOrder={addToOrder}
        />
      )}

      {previewPesananModal && (
        <PreviewPesananModal
          pesanan={{
            id: orderId,
            orderType,
            dataPelanggan,
            meja: selectedTable,
            items: currentOrder,
          }}
          onClose={() => setPreviewPesananModal(false)}
        />
      )}

      {editPesananModal && itemToEdit && (
        <EditPesananModal
          item={itemToEdit}
          onClose={() => setEditPesananModal(false)}
          onSave={updateOrderItem}
        />
      )}
      {showTanggalKehadiran && (
        <TanggalKehadiranModal
          onClose={() => {
            setShowTanggalKehadiran(false);
            // Reset if cancelled
          }}
          onSelect={(date) => {
            setTanggalPrasmanan(date);
            setOrderType("Prasmanan");
            setShowTanggalKehadiran(false);
            setInputNamaPelangganModal(true);
            // setOrderId(generateOrderId());
          }}
          initialDate={new Date()}
        />
      )}

      {konfirmasiPesananModal && (
        <KonfirmasiPesananModal
          order={{
            orderId,
            orderType,
            namaPemesan: dataPelanggan,
            table: selectedTable,
            items: currentOrder,
            subtotal,
            totalQty,
            namaPetugas: sessionStorage.getItem("userName"), // Mengambil nama petugas dari localStorage
            tanggal: new Date().toISOString(), // Tanggal pemesanan saat ini
            tanggalKehadiran:
              orderType === "Prasmanan" ? tanggalPrasmanan.toISOString() : null, // Tanggal kehadiran untuk Prasmanan
          }}
          loading={submitLoading}
          onClose={() => setKonfirmasiPesananModal(false)}
          onConfirm={submitOrder}
        />
      )}
      {batalPesananModal && (
        <BatalPesananModal
          onClose={() => setBatalPesananModal(false)}
          onBatal={cancelOrder}
        />
      )}
      {showSuccessAlert && (
        <TambahBerhasil onClose={() => setShowSuccessAlert(false)} />
      )}
    </div>
  );
};

export default DashboardPelayanResto;
