import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, Pencil, Trash2 } from "lucide-react";
import SidebarPelanggan, {
  MobileMenuButton,
} from "../SidebarPelanggan/SidebarPelanggan";

const KeranjangPelanggan = () => {
  const navigate = useNavigate();
  const [cartItems, setCartItems] = useState([]);
  const [restoItems, setRestoItems] = useState([]);
  const [hotelItems, setHotelItems] = useState([]);
  const [userName, setUserName] = useState("");
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [totalHarga, setTotalHarga] = useState(0);
  const [selectedItems, setSelectedItems] = useState({});
  const [selectedRestoItems, setSelectedRestoItems] = useState({});
  const [selectedHotelItems, setSelectedHotelItems] = useState({});

  useEffect(() => {
    // Check authentication
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/loginpelanggan");
      return;
    }

    // Get user data
    const userData = JSON.parse(sessionStorage.getItem("userData") || "{}");
    setUserName(userData.namaPelanggan || "Pelanggan");

    console.log("Loading cart data from sessionStorage");

    // Get tourism items from sessionStorage
    const items = JSON.parse(sessionStorage.getItem("rincianPesanan") || "[]");
    console.log("Raw tourism items from sessionStorage:", items);

    // Make sure each item has a totalBayar property
    const validatedItems = items.map((item) => {
      if (item.totalBayar === undefined) {
        // Calculate totalBayar if missing
        const jumlahTiket = Number(item.jumlahTiket) || 0;
        const hargaWisata = Number(item.hargaWisata) || 0;
        return { ...item, totalBayar: jumlahTiket * hargaWisata };
      }
      return item;
    });

    console.log("Validated tourism items:", validatedItems);
    setCartItems(validatedItems);

    // Get restaurant items from sessionStorage
    const resto = JSON.parse(
      sessionStorage.getItem("rincianPesananResto") || "[]"
    );
    console.log("Raw restaurant items from sessionStorage:", resto);

    // Normalize the restaurant item data structure
    const normalizedResto = resto.map((item) => ({
      ...item,
      // Map jumlah to jumlahPesan if needed
      jumlahPesan: item.jumlahPesan || item.jumlah || 1,
      // Make sure totalBayar exists
      totalBayar:
        item.totalBayar ||
        Number(item.hargaMenu) * (item.jumlah || item.jumlahPesan || 1),
      // Map catatan to catatanPesanan if needed
      catatanPesanan: item.catatanPesanan || item.catatan || "",
    }));

    console.log("Normalized restaurant items:", normalizedResto);
    setRestoItems(normalizedResto);

    // Get hotel items from sessionStorage
    const hotel = JSON.parse(
      sessionStorage.getItem("rincianPesananHotel") || "[]"
    );
    console.log("Raw hotel items from sessionStorage:", hotel);
    setHotelItems(hotel);

    // Initialize selected items (all selected by default)
    const initialSelected = {};
    validatedItems.forEach((item, index) => {
      initialSelected[index] = true;
    });
    setSelectedItems(initialSelected);

    // Initialize selected restaurant items (all selected by default)
    const initialSelectedResto = {};
    normalizedResto.forEach((item, index) => {
      initialSelectedResto[index] = true;
    });
    setSelectedRestoItems(initialSelectedResto);

    // Initialize selected hotel items (all selected by default)
    const initialSelectedHotel = {};
    hotel.forEach((item, index) => {
      initialSelectedHotel[index] = true;
    });
    setSelectedHotelItems(initialSelectedHotel);

    // Calculate initial total for tourism, restaurant, and hotel items
    calculateTotal(
      validatedItems,
      initialSelected,
      normalizedResto,
      initialSelectedResto,
      hotel,
      initialSelectedHotel
    );

    // Update cart count in parent window if available
    updateGlobalCartCount(
      validatedItems.length + normalizedResto.length + hotel.length
    );

    // Clear any previous payment-specific data
    sessionStorage.removeItem("itemsForPayment");
    sessionStorage.removeItem("restoItemsForPayment");
    sessionStorage.removeItem("hotelItemsForPayment");
  }, [navigate]);

  // Function to update global cart count
  const updateGlobalCartCount = (count) => {
    if (window && window.updateCartCount) {
      window.updateCartCount(count);
    }
  };

  const calculateTotal = (
    items,
    selected,
    restoItems,
    selectedResto,
    hotelItems,
    selectedHotel
  ) => {
    // Calculate total for tourism items
    const totalTourism = items.reduce((sum, item, index) => {
      const itemTotal = selected[index] ? Number(item.totalBayar) || 0 : 0;
      return sum + itemTotal;
    }, 0);

    // Calculate total for restaurant items
    const totalResto = restoItems.reduce((sum, item, index) => {
      const itemTotal = selectedResto[index] ? Number(item.totalBayar) || 0 : 0;
      return sum + itemTotal;
    }, 0);

    // Calculate total for hotel items
    const totalHotel = hotelItems.reduce((sum, item, index) => {
      const itemTotal = selectedHotel[index] ? Number(item.totalBayar) || 0 : 0;
      return sum + itemTotal;
    }, 0);

    const finalTotal = totalTourism + totalResto + totalHotel;
    console.log("Calculated total:", {
      tourismTotal: totalTourism,
      restoTotal: totalResto,
      hotelTotal: totalHotel,
      finalTotal: finalTotal,
    });

    // Set combined total
    setTotalHarga(finalTotal);
  };

  const toggleSidebar = () => {
    setSidebarVisible(!sidebarVisible);
  };

  const handleItemSelect = (index, type) => {
    if (type === "resto") {
      // For restaurant items
      const newSelected = { ...selectedRestoItems };
      newSelected[index] = !newSelected[index];
      setSelectedRestoItems(newSelected);
      calculateTotal(
        cartItems,
        selectedItems,
        restoItems,
        newSelected,
        hotelItems,
        selectedHotelItems
      );
    } else if (type === "hotel") {
      // For hotel items
      const newSelected = { ...selectedHotelItems };
      newSelected[index] = !newSelected[index];
      setSelectedHotelItems(newSelected);
      calculateTotal(
        cartItems,
        selectedItems,
        restoItems,
        selectedRestoItems,
        hotelItems,
        newSelected
      );
    } else {
      // For tourism items
      const newSelected = { ...selectedItems };
      newSelected[index] = !newSelected[index];
      setSelectedItems(newSelected);
      calculateTotal(
        cartItems,
        newSelected,
        restoItems,
        selectedRestoItems,
        hotelItems,
        selectedHotelItems
      );
    }
  };

  const handleEdit = (index, type) => {
    if (type === "resto") {
      // For restaurant items, navigate to edit page with index
      navigate(`/editPesananResto/${index}`);
    } else if (type === "hotel") {
      // For hotel items, navigate to edit page with ID and index
      const item = hotelItems[index];
      navigate(`/editPesananHotel/${item.idTypeKamar}/${index}`);
    } else {
      // For tourism items, navigate to edit page with both ID and index
      const item = cartItems[index];
      navigate(`/editPesananWisata/${item.idWisata}/${index}`);
    }
  };

  const handleDelete = (index, type) => {
    if (type === "resto") {
      // Delete restaurant item
      const newRestoItems = [...restoItems];
      newRestoItems.splice(index, 1);
      setRestoItems(newRestoItems);

      // Update sessionStorage
      sessionStorage.setItem(
        "rincianPesananResto",
        JSON.stringify(newRestoItems)
      );

      // Update selected items
      const newSelected = { ...selectedRestoItems };
      delete newSelected[index];

      // Renumber keys
      const renumberedSelected = {};
      Object.keys(newSelected).forEach((key, i) => {
        if (parseInt(key) > index) {
          renumberedSelected[i] = newSelected[key];
        } else if (parseInt(key) < index) {
          renumberedSelected[i] = newSelected[key];
        }
      });

      setSelectedRestoItems(renumberedSelected);
      calculateTotal(
        cartItems,
        selectedItems,
        newRestoItems,
        renumberedSelected,
        hotelItems,
        selectedHotelItems
      );
    } else if (type === "hotel") {
      // Delete hotel item
      const newHotelItems = [...hotelItems];
      newHotelItems.splice(index, 1);
      setHotelItems(newHotelItems);

      // Update sessionStorage
      sessionStorage.setItem(
        "rincianPesananHotel",
        JSON.stringify(newHotelItems)
      );

      // Update selected items
      const newSelected = { ...selectedHotelItems };
      delete newSelected[index];

      // Renumber keys
      const renumberedSelected = {};
      Object.keys(newSelected).forEach((key, i) => {
        if (parseInt(key) > index) {
          renumberedSelected[i] = newSelected[key];
        } else if (parseInt(key) < index) {
          renumberedSelected[i] = newSelected[key];
        }
      });

      setSelectedHotelItems(renumberedSelected);
      calculateTotal(
        cartItems,
        selectedItems,
        restoItems,
        selectedRestoItems,
        newHotelItems,
        renumberedSelected
      );
    } else {
      // Delete tourism item
      const newCartItems = [...cartItems];
      newCartItems.splice(index, 1);
      setCartItems(newCartItems);

      // Update sessionStorage
      sessionStorage.setItem("rincianPesanan", JSON.stringify(newCartItems));

      // Update selected items
      const newSelected = { ...selectedItems };
      delete newSelected[index];

      // Renumber keys
      const renumberedSelected = {};
      Object.keys(newSelected).forEach((key, i) => {
        if (parseInt(key) > index) {
          renumberedSelected[i] = newSelected[key];
        } else if (parseInt(key) < index) {
          renumberedSelected[i] = newSelected[key];
        }
      });

      setSelectedItems(renumberedSelected);
      calculateTotal(
        newCartItems,
        renumberedSelected,
        restoItems,
        selectedRestoItems,
        hotelItems,
        selectedHotelItems
      );
    }

    // Update global cart count
    updateGlobalCartCount(
      type === "resto"
        ? cartItems.length + (restoItems.length - 1) + hotelItems.length
        : type === "hotel"
        ? cartItems.length + restoItems.length + (hotelItems.length - 1)
        : cartItems.length - 1 + restoItems.length + hotelItems.length
    );
  };

  const handleBackClick = () => {
    // navigate(-1); // Go back to previous page
    navigate("/dashboardPelanggan");
  };

  const handlePembayaran = () => {
    // Filter items based on selection status
    const filteredWisata = cartItems.filter((_, index) => selectedItems[index]);
    const filteredResto = restoItems.filter(
      (_, index) => selectedRestoItems[index]
    );
    const filteredHotel = hotelItems.filter(
      (_, index) => selectedHotelItems[index]
    );

    console.log("Selected items for checkout:", {
      wisata: filteredWisata,
      resto: filteredResto,
      hotel: filteredHotel,
    });

    // Check if any items are selected
    if (
      filteredWisata.length === 0 &&
      filteredResto.length === 0 &&
      filteredHotel.length === 0
    ) {
      alert("Silakan pilih minimal satu item untuk melanjutkan ke pembayaran.");
      return;
    }

    // Check if trying to check out only restaurant items
    if (
      filteredWisata.length === 0 &&
      filteredHotel.length === 0 &&
      filteredResto.length > 0
    ) {
      alert(
        "Pesanan resto tidak dapat diproses sendiri. Silakan tambahkan pesanan wisata atau hotel."
      );
      return;
    }

    // Get current date and time
    const now = new Date();
    const waktuPemesanan = `${formatDate(now)} ${formatTime(now)}`;

    // Generate unique IDs based on current timestamp
    const timestamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
      now.getDate()
    )}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;

    const idPesananWisata =
      filteredWisata.length > 0 ? `PLGWS-${timestamp}` : "";
    const idPesananResto = filteredResto.length > 0 ? `PLGRS-${timestamp}` : "";
    const idBookingHotel = filteredHotel.length > 0 ? `PLGHL-${timestamp}` : "";

    console.log("Generated order IDs:", {
      idPesananWisata,
      idPesananResto,
      idBookingHotel,
    });

    // Save data to sessionStorage
    sessionStorage.setItem("waktuPemesanan", waktuPemesanan);

    // Only save IDs if there are selected items
    if (idPesananWisata) {
      sessionStorage.setItem("idPesananWisata", idPesananWisata);
    } else {
      sessionStorage.removeItem("idPesananWisata");
    }

    if (idPesananResto) {
      sessionStorage.setItem("idPesananResto", idPesananResto);
    } else {
      sessionStorage.removeItem("idPesananResto");
    }

    if (idBookingHotel) {
      sessionStorage.setItem("idBookingHotel", idBookingHotel);
    } else {
      sessionStorage.removeItem("idBookingHotel");
    }

    // Update the items with their IDs and generate detail IDs
    if (filteredWisata.length > 0) {
      // Add detail IDs to each tourism item
      const wisataWithIds = filteredWisata.map((item, index) => ({
        ...item,
        idDetailPesanan: `PLGDWS-${timestamp}${index}`,
      }));

      console.log("Tourism items with detail IDs:", wisataWithIds);
      sessionStorage.setItem("itemsForPayment", JSON.stringify(wisataWithIds));
    } else {
      sessionStorage.removeItem("itemsForPayment");
    }

    if (filteredResto.length > 0) {
      // Add detail IDs to each restaurant item
      const restoWithIds = filteredResto.map((item, index) => ({
        ...item,
        idDetailPesanan: `PLGDRS-${timestamp}${index}`,
      }));

      console.log("Restaurant items with detail IDs:", restoWithIds);
      sessionStorage.setItem(
        "restoItemsForPayment",
        JSON.stringify(restoWithIds)
      );
    } else {
      sessionStorage.removeItem("restoItemsForPayment");
    }

    if (filteredHotel.length > 0) {
      // Add detail IDs to each hotel item
      const hotelWithIds = filteredHotel.map((item, index) => ({
        ...item,
        idDetailBooking: `PLGDHL-${timestamp}${index}`,
      }));

      console.log("Hotel items with detail IDs:", hotelWithIds);
      sessionStorage.setItem(
        "hotelItemsForPayment",
        JSON.stringify(hotelWithIds)
      );
    } else {
      sessionStorage.removeItem("hotelItemsForPayment");
    }

    // Save total harga - recalculate based only on selected items
    const selectedTotalHarga =
      filteredWisata.reduce(
        (sum, item) => sum + (Number(item.totalBayar) || 0),
        0
      ) +
      filteredResto.reduce(
        (sum, item) => sum + (Number(item.totalBayar) || 0),
        0
      ) +
      filteredHotel.reduce(
        (sum, item) => sum + (Number(item.totalBayar) || 0),
        0
      );

    console.log("Final total for selected items:", selectedTotalHarga);
    sessionStorage.setItem("totalHarga", selectedTotalHarga.toString());

    navigate("/rincianPelanggan");
  };

  // Helper function to pad single digit numbers
  const pad = (num) => {
    return num.toString().padStart(2, "0");
  };

  // Helper function to format date
  const formatDate = (date) => {
    return `${pad(date.getDate())}/${pad(
      date.getMonth() + 1
    )}/${date.getFullYear()}`;
  };

  // Helper function to format time
  const formatTime = (date) => {
    return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  };

  // Safe formatter function to handle undefined values
  const formatPrice = (price) => {
    const numPrice = Number(price);
    return !isNaN(numPrice) ? numPrice.toLocaleString() : "0";
  };

  // Check if cart is empty
  const isCartEmpty =
    cartItems.length === 0 &&
    restoItems.length === 0 &&
    hotelItems.length === 0;

  // Check if any items are selected
  const hasSelectedTourismItems = Object.values(selectedItems).some(
    (selected) => selected
  );
  const hasSelectedRestoItems = Object.values(selectedRestoItems).some(
    (selected) => selected
  );
  const hasSelectedHotelItems = Object.values(selectedHotelItems).some(
    (selected) => selected
  );

  // Restaurant items can only be checked out if there are also tourism or hotel items selected
  const canCheckoutRestoItems =
    hasSelectedRestoItems && (hasSelectedTourismItems || hasSelectedHotelItems);

  // Can checkout if there are tourism or hotel items selected, or if resto items can be checked out
  const hasSelectedItems =
    hasSelectedTourismItems ||
    hasSelectedHotelItems ||
    (hasSelectedRestoItems &&
      (hasSelectedTourismItems || hasSelectedHotelItems));

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <SidebarPelanggan userName={userName} />
      </div>

      {/* Mobile Sidebar */}
      <div className="md:hidden">
        <SidebarPelanggan
          userName={userName}
          isVisible={sidebarVisible}
          onToggleSidebar={toggleSidebar}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Header - Fixed */}
        <header className="bg-white shadow-sm flex-shrink-0">
          <div className="p-4 flex items-center">
            <button onClick={handleBackClick} className="mr-4">
              <ChevronLeft size={24} />
            </button>
            <h1 className="text-xl font-bold">Keranjang Saya</h1>
          </div>
        </header>

        {/* Cart content - Scrollable */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-4 pb-20">
            {isCartEmpty ? (
              <div className="bg-white rounded-lg shadow-md p-8 text-center">
                <p className="text-gray-500">Keranjang anda kosong</p>
                <div className="mt-4 flex flex-wrap justify-center gap-4">
                  <button
                    onClick={() => navigate("/menuWisataPelanggan")}
                    className="bg-blue-500 text-white px-4 py-2 rounded-lg"
                  >
                    Lihat Wisata
                  </button>
                  <button
                    onClick={() => navigate("/menuRestoPelanggan")}
                    className="bg-green-500 text-white px-4 py-2 rounded-lg"
                  >
                    Lihat Resto
                  </button>
                  <button
                    onClick={() => navigate("/menuHotelPelanggan")}
                    className="bg-indigo-500 text-white px-4 py-2 rounded-lg"
                  >
                    Lihat Hotel
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Hotel Items Section */}
                {hotelItems.length > 0 && (
                  <div className="bg-white rounded-lg shadow-md">
                    <div className="p-4 border-b">
                      <h2 className="font-medium">Hotel</h2>
                    </div>

                    {hotelItems.map((item, index) => (
                      <div key={`hotel-${index}`} className="p-4 border-b">
                        <div className="flex items-start">
                          <input
                            type="checkbox"
                            className="mt-1 mr-3"
                            checked={selectedHotelItems[index] || false}
                            onChange={() => handleItemSelect(index, "hotel")}
                          />
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <h3 className="font-bold">
                                {item.namaTypeKamar}
                              </h3>
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleEdit(index, "hotel")}
                                  className="text-gray-500 bg-gray-100 p-1 rounded"
                                >
                                  <Pencil size={16} />
                                </button>
                                <button
                                  onClick={() => handleDelete(index, "hotel")}
                                  className="text-red-500 p-1"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>

                            <div className="flex mt-2 items-center">
                              <img
                                src={`${process.env.REACT_APP_API_URL}${item.fotoHotel}`}
                                alt={item.namaTypeKamar}
                                className="w-16 h-16 object-cover rounded mr-3"
                                onError={(e) => {
                                  e.target.src = "/placeholder.jpg";
                                }}
                              />
                              <div className="flex-1">
                                <div className="flex justify-between text-sm mb-1">
                                  <span>Jumlah Kamar</span>
                                  <span>{item.jumlahPesanKamar}</span>
                                </div>
                                <div className="flex justify-between text-sm mb-1">
                                  <span>Harga per malam</span>
                                  <span>Rp {formatPrice(item.hargaKamar)}</span>
                                </div>
                                <div className="flex justify-between text-sm mb-1">
                                  <span>Durasi</span>
                                  <span>{item.durasi || 0} malam</span>
                                </div>
                                <div className="flex justify-between text-sm font-bold text-blue-600">
                                  <span>Total</span>
                                  <span>Rp {formatPrice(item.totalBayar)}</span>
                                </div>
                                <div className="flex justify-between text-sm mt-1">
                                  <span>Check-in</span>
                                  <span>{item.tanggalCheckin}</span>
                                </div>
                                <div className="flex justify-between text-sm mt-1">
                                  <span>Check-out</span>
                                  <span>{item.tanggalCheckout}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Restaurant Items Section */}
                {restoItems.length > 0 && (
                  <div className="bg-white rounded-lg shadow-md">
                    <div className="p-4 border-b">
                      <h2 className="font-medium">Resto</h2>
                    </div>

                    {restoItems.map((item, index) => (
                      <div key={`resto-${index}`} className="p-4 border-b">
                        <div className="flex items-start">
                          <input
                            type="checkbox"
                            className="mt-1 mr-3"
                            checked={selectedRestoItems[index] || false}
                            onChange={() => handleItemSelect(index, "resto")}
                          />
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <h3 className="font-bold">{item.namaMenu}</h3>
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleEdit(index, "resto")}
                                  className="text-gray-500 bg-gray-100 p-1 rounded"
                                >
                                  <Pencil size={16} />
                                </button>
                                <button
                                  onClick={() => handleDelete(index, "resto")}
                                  className="text-red-500 p-1"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>

                            <div className="flex mt-2 items-center">
                              <img
                                src={
                                  item.fotoMenu
                                    ? item.fotoMenu.startsWith("/uploads")
                                      ? `${process.env.REACT_APP_API_URL}${item.fotoMenu}`
                                      : item.fotoMenu
                                    : "/placeholder.jpg"
                                }
                                alt={item.namaMenu}
                                className="w-16 h-16 object-cover rounded mr-3"
                                onError={(e) => {
                                  e.target.src = "/placeholder.jpg";
                                }}
                              />
                              <div className="flex-1">
                                <div className="flex justify-between text-sm mb-1">
                                  <span>Jumlah</span>
                                  <span>
                                    {item.jumlahPesan || item.jumlah || 1}
                                  </span>
                                </div>
                                <div className="flex justify-between text-sm mb-1">
                                  <span>Harga</span>
                                  <span>Rp {formatPrice(item.hargaMenu)}</span>
                                </div>
                                <div className="flex justify-between text-sm font-bold text-blue-600">
                                  <span>Total</span>
                                  <span>Rp {formatPrice(item.totalBayar)}</span>
                                </div>
                                {(item.catatanPesanan || item.catatan) && (
                                  <div className="text-xs text-gray-500 mt-1">
                                    <span className="font-medium">
                                      Catatan:
                                    </span>{" "}
                                    {item.catatanPesanan || item.catatan}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tourism Items Section */}
                {cartItems.length > 0 && (
                  <div className="bg-white rounded-lg shadow-md">
                    <div className="p-4 border-b">
                      <h2 className="font-medium">Wisata</h2>
                    </div>

                    {cartItems.map((item, index) => (
                      <div key={`wisata-${index}`} className="p-4 border-b">
                        <div className="flex items-start">
                          <input
                            type="checkbox"
                            className="mt-1 mr-3"
                            checked={selectedItems[index] || false}
                            onChange={() => handleItemSelect(index, "tourism")}
                          />
                          <div className="flex-1">
                            <div className="flex justify-between items-start">
                              <h3 className="font-bold">{item.namaWisata}</h3>
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleEdit(index, "tourism")}
                                  className="text-gray-500 bg-gray-100 p-1 rounded"
                                >
                                  <Pencil size={16} />
                                </button>
                                <button
                                  onClick={() => handleDelete(index, "tourism")}
                                  className="text-red-500 p-1"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>

                            <div className="flex mt-2 items-center">
                              <img
                                src={`${process.env.REACT_APP_API_URL}${item.fotoWisata}`}
                                alt={item.namaWisata}
                                className="w-16 h-16 object-cover rounded mr-3"
                                onError={(e) => {
                                  e.target.src = "/placeholder.jpg";
                                }}
                              />
                              <div className="flex-1">
                                <div className="flex justify-between text-sm mb-1">
                                  <span>Jumlah Tiket</span>
                                  <span>{item.jumlahTiket}</span>
                                </div>
                                <div className="flex justify-between text-sm mb-1">
                                  <span>Harga</span>
                                  <span>
                                    Rp {formatPrice(item.hargaWisata)}
                                  </span>
                                </div>
                                <div className="flex justify-between text-sm font-bold text-blue-600">
                                  <span>Total</span>
                                  <span>Rp {formatPrice(item.totalBayar)}</span>
                                </div>
                                <div className="flex justify-between text-sm mt-1">
                                  <span>Tanggal Kunjungan</span>
                                  <span>{item.tanggalKunjungan}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom payment bar - Fixed */}
        {!isCartEmpty && (
          <div className="fixed bottom-0 left-0 right-0 bg-white shadow-t-md border-t border-gray-200 flex-shrink-0">
            <div className="flex justify-between items-center p-4">
              <div>
                <div className="text-sm">Harga Total</div>
                <div className="font-bold text-blue-600">
                  Rp {formatPrice(totalHarga)}
                </div>
              </div>
              <button
                onClick={handlePembayaran}
                className={`${
                  hasSelectedItems ? "bg-red-500" : "bg-gray-400"
                } text-white px-8 py-3 rounded`}
                disabled={!hasSelectedItems}
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KeranjangPelanggan;
