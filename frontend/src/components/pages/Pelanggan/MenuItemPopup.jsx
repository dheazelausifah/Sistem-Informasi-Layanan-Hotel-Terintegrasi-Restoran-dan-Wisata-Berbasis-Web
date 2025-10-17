import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Search,
  ShoppingCart,
  Coffee,
  Utensils,
  Package,
  Calendar,
  X,
  Minus,
  Plus,
} from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

// Menu Item Popup Component
const MenuItemPopup = ({ item, onClose, onAddToCart }) => {
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [jenisPesanan, setJenisPesanan] = useState("");
  const [nomorMeja, setNomorMeja] = useState("");
  const [mejaList, setMejaList] = useState([]);
  const [tersediaMeja, setTersediaMeja] = useState([]);

  // Fetch meja data
  useEffect(() => {
    const fetchMejaData = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/allmeja`
        );
        const data = await response.json();
        setMejaList(data);
        // Filter meja yang tersedia
        const availableMeja = data.filter(
          (meja) => meja.statusMeja === "tersedia"
        );
        setTersediaMeja(availableMeja);
      } catch (err) {
        console.error("Gagal mengambil data meja:", err);
      }
    };

    fetchMejaData();
  }, []);

  // Handle click outside to close
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (e.target.classList.contains("popup-overlay")) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [onClose]);

  const decreaseQuantity = () => {
    if (quantity > 1) {
      setQuantity(quantity - 1);
    }
  };

  const increaseQuantity = () => {
    setQuantity(quantity + 1);
  };

  const handleJenisPesananChange = (e) => {
    const value = e.target.value;
    setJenisPesanan(value);
    // Reset nomor meja jika tidak mengandung "Dine in"
    if (!value.includes("Dine in")) {
      setNomorMeja("");
    }
  };

  // When adding an item to cart
  const handleAddToCart = () => {
    // Validasi: kalau jenisPesanan mengandung "Dine in" tapi nomorMeja belum diisi
    if (jenisPesanan.includes("Dine in") && !nomorMeja) {
      alert("Silakan pilih nomor meja untuk layanan Dine in");
      return;
    }

    // Get the selected item data
    const selectedMenuItem = item;

    // Create the order item with required format
    const orderItem = {
      idMenu: selectedMenuItem.idMenu,
      namaMenu: selectedMenuItem.namaMenu,
      hargaMenu: selectedMenuItem.hargaMenu,
      fotoMenu: selectedMenuItem.fotoMenu,
      deskripsiMenu: selectedMenuItem.deskripsiMenu,
      jumlah: quantity,
      jumlahPesan: quantity,
      totalBayar: Number(selectedMenuItem.hargaMenu) * quantity,
      catatan: notes,
      catatanPesanan: notes,
      jenisPesanan,
      nomorMeja: jenisPesanan.includes("Dine in") ? nomorMeja : "-",
      idPesananResto: `resto-${Date.now()}`,
      tanggalPesan: new Date().toLocaleDateString("id-ID"),
      statusMakanan: "menunggu",
    };

    // Use only one storage key for restaurant items
    const existingItems = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );

    // Check if item with same ID already exists
    const existingItemIndex = existingItems.findIndex(
      (existingItem) => existingItem.idMenu === orderItem.idMenu
    );

    if (existingItemIndex >= 0) {
      // Update existing item
      existingItems[existingItemIndex].jumlah += quantity;
      existingItems[existingItemIndex].jumlahPesan += quantity;
      existingItems[existingItemIndex].totalBayar =
        existingItems[existingItemIndex].hargaMenu *
        existingItems[existingItemIndex].jumlah;

      // Update notes if provided
      if (notes) {
        existingItems[existingItemIndex].catatan = notes;
        existingItems[existingItemIndex].catatanPesanan = notes;
      }
    } else {
      // Add new item
      existingItems.push(orderItem);
    }

    // Use consistent storage keys
    sessionStorage.setItem(
      "rincianPesananResto",
      JSON.stringify(existingItems)
    );
    sessionStorage.setItem("cartItems", JSON.stringify(existingItems));

    // Get tourism items to calculate total cart count
    const tourismItems = JSON.parse(
      sessionStorage.getItem("rincianPesanan") || "[]"
    );

    // Update cart count with TOTAL items (both resto and tourism)
    const totalItemsCount = existingItems.length + tourismItems.length;
    onAddToCart(orderItem, totalItemsCount);

    onClose(); // Close the popup after adding to cart
  };

  if (!item) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 popup-overlay">
      <div className="bg-white w-full max-w-md rounded-lg overflow-hidden">
        {/* Header */}
        <div className="relative bg-gray-50 p-4">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-0">
          {/* Image */}
          <div className="w-full h-64">
            <img
              src={
                item.fotoMenu
                  ? `${process.env.REACT_APP_API_URL}${item.fotoMenu}`
                  : "/placeholder.jpg"
              }
              alt={item.namaMenu}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Menu details */}
          <div className="p-4">
            <h3 className="text-xl font-bold mb-1">{item.namaMenu}</h3>
            <p className="text-sm text-gray-600 mb-2">
              {item.deskripsiMenu || "Deskripsi menu tidak tersedia"}
            </p>
            <div className="flex justify-between items-center mb-4">
              <span className="text-green-500 font-medium">
                {item.statusKetersediaan}
              </span>
              <span className="text-blue-600 font-bold">
                Rp {parseInt(item.hargaMenu).toLocaleString()}
              </span>
            </div>

            {/* Jenis Pesanan */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Jenis Pesanan
              </label>
              <select
                className="w-full border rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-300 text-gray-600"
                value={jenisPesanan}
                onChange={handleJenisPesananChange}
              >
                <option value="">-----Pilih Jenis Pesanan-----</option>
                <option value="Dine in">Dine in</option>
                <option value="Take away">Take away</option>
                <option value="layanan wisata (Take away)">
                  Layanan Wisata (Take away)
                </option>
                <option value="layanan wisata (Dine in)">
                  Layanan Wisata (Dine in)
                </option>
                <option value="layanan hotel (Take away)">
                  Layanan Hotel (Take away)
                </option>
                <option value="layanan hotel (Dine in)">
                  Layanan Hotel (Dine in)
                </option>
              </select>
            </div>

            {/* Nomor meja hanya muncul jika jenis pesanan mengandung "Dine in" */}
            {jenisPesanan && jenisPesanan.includes("Dine in") && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nomor Meja
                </label>

                {tersediaMeja.length > 0 ? (
                  <div className="grid grid-cols-4 gap-2 mt-1">
                    {mejaList.map((meja) => (
                      <div
                        key={meja.idMeja}
                        onClick={() => {
                          if (meja.statusMeja === "tersedia") {
                            setNomorMeja(meja.idMeja);
                            console.log(
                              "Meja terpilih:",
                              meja.idMeja,
                              meja.nomorMeja
                            );
                          }
                        }}
                        className={`
                          py-2 px-3 rounded-md text-center font-medium cursor-pointer transition-all
                          ${
                            meja.statusMeja === "tersedia"
                              ? nomorMeja === meja.idMeja
                                ? "bg-blue-500 text-white border-2 border-blue-600"
                                : "bg-green-100 text-green-800 border border-green-300 hover:bg-green-200"
                              : "bg-red-100 text-red-500 border border-red-300 opacity-70 cursor-not-allowed"
                          }
                        `}
                      >
                        {meja.nomorMeja}
                        <div className="text-xs mt-1">
                          {meja.statusMeja === "tersedia"
                            ? "Tersedia"
                            : "Terpakai"}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="w-full border rounded-md px-3 py-2 bg-red-50 text-red-600">
                    Maaf, semua meja sedang terpakai
                  </div>
                )}
              </div>
            )}

            {/* Quantity */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Jumlah
              </label>
              <div className="flex items-center border rounded-lg overflow-hidden">
                <button
                  onClick={decreaseQuantity}
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600"
                >
                  <Minus size={16} />
                </button>
                <div className="flex-1 px-4 py-2 text-center font-medium">
                  {quantity}
                </div>
                <button
                  onClick={increaseQuantity}
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            {/* Notes */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Berikan catatan jika ada
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Tidak pedas, tanpa bawang, dll."
                className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                rows="2"
              />
            </div>
          </div>
        </div>

        {/* Total and add button */}
        <div className="p-4 border-t">
          <div className="flex justify-between items-center mb-4">
            <div>
              <span className="block text-sm text-gray-500">Total</span>
              <span className="text-lg font-bold text-blue-600">
                Rp {(parseInt(item.hargaMenu) * quantity).toLocaleString()}
              </span>
            </div>
            <div className="flex items-center">
              <div className="flex items-center mr-2 bg-gray-100 px-2 py-1 rounded">
                <span>{quantity}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={
              !jenisPesanan || (jenisPesanan.includes("Dine in") && !nomorMeja)
            }
            className={`w-full py-3 text-white font-medium rounded-lg transition 
              ${
                !jenisPesanan ||
                (jenisPesanan.includes("Dine in") && !nomorMeja)
                  ? "bg-gray-400 cursor-not-allowed"
                  : "bg-red-500 hover:bg-red-600"
              }`}
          >
            Tambah pembelian
          </button>
        </div>
      </div>
    </div>
  );
};
// Example usage with consistent data structure
export default ({ menuItem, onClose, onItemAdded }) => {
  // If menuItem is not provided, use a sample for demonstration
  const sampleItem = {
    _id: "menu123",
    namaMenu: "Nasi Goreng Jawa",
    deskripsiMenu:
      "Nasi goreng dengan kombinasi telur orak arik dan telur dadar ditambah dengan irisan timun dan tomat serta kerupuk",
    hargaMenu: 25000,
    jenisMenu: "makanan",
    kategoriMenu: "nasi",
    fotoMenu: "/placeholder.jpg",
  };

  const item = menuItem || sampleItem;

  const handleAddToCart = (orderItem) => {
    // Always use consistent property names
    const formattedOrderItem = {
      idMenu: orderItem.idMenu || item._id,
      namaMenu: orderItem.namaMenu,
      hargaMenu: orderItem.hargaMenu,
      fotoMenu: orderItem.fotoMenu,
      deskripsiMenu: orderItem.deskripsiMenu,
      // Use both property names for compatibility
      jumlah: orderItem.jumlahPesan,
      jumlahPesan: orderItem.jumlahPesan,
      totalBayar: orderItem.totalBayar,
      catatan: orderItem.catatanPesanan,
      catatanPesanan: orderItem.catatanPesanan,
      idPesananResto: `resto-${Date.now()}`,
    };

    // Use ONLY rincianPesananResto for consistent storage
    const existingItems = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );

    // Check if item with the same ID already exists
    const existingItemIndex = existingItems.findIndex(
      (existingItem) => existingItem.idMenu === formattedOrderItem.idMenu
    );

    if (existingItemIndex >= 0) {
      // Update existing item quantity and total
      existingItems[existingItemIndex].jumlah += formattedOrderItem.jumlah;
      existingItems[existingItemIndex].jumlahPesan +=
        formattedOrderItem.jumlahPesan;
      existingItems[existingItemIndex].totalBayar =
        existingItems[existingItemIndex].hargaMenu *
        existingItems[existingItemIndex].jumlah;

      // Update or append notes if provided
      if (formattedOrderItem.catatan) {
        existingItems[existingItemIndex].catatan = formattedOrderItem.catatan;
        existingItems[existingItemIndex].catatanPesanan =
          formattedOrderItem.catatan;
      }
    } else {
      // Add new item
      existingItems.push(formattedOrderItem);
    }

    // Store in BOTH sessionStorage keys for compatibility
    sessionStorage.setItem(
      "rincianPesananResto",
      JSON.stringify(existingItems)
    );
    sessionStorage.setItem("cartItems", JSON.stringify(existingItems));

    // Update cart count for display - count total items (both resto and tourism)
    updateCartCountGlobally(existingItems.length);

    if (onItemAdded) {
      onItemAdded(formattedOrderItem);
    }

    onClose();
  };

  // Function to update cart count globally if possible
  const updateCartCountGlobally = (restoItemsCount) => {
    // Get tourism items count
    const tourismItems = JSON.parse(
      sessionStorage.getItem("rincianPesanan") || "[]"
    );
    const totalCount = restoItemsCount + tourismItems.length;

    // Update global cart count if available
    if (window && window.updateCartCount) {
      window.updateCartCount(totalCount);
    }
  };

  return (
    <MenuItemPopup
      item={item}
      onClose={onClose || (() => {})}
      onAddToCart={handleAddToCart}
    />
  );
};
