import React, { useState, useEffect } from "react";
import {
  Clock,
  User,
  MapPin,
  Phone,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle,
  FileText,
  DollarSign,
  Calendar,
  Filter,
  ArrowLeft,
  ArrowRight,
  Search,
  UserCheck,
  Loader,
} from "lucide-react";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";

const PesananRestoHotel = () => {
  const [currentStep, setCurrentStep] = useState("order"); // order, confirm, payment, receipt
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [checkinSearch, setCheckinSearch] = useState("");
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [checkedInGuests, setCheckedInGuests] = useState([]);
  const [filteredGuests, setFilteredGuests] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [searchTimeout, setSearchTimeout] = useState(null);

  // State untuk menu items dari database
  const [menuItems, setMenuItems] = useState([]);
  const [isLoadingMenu, setIsLoadingMenu] = useState(false);

  // State untuk order data
  const [orderData, setOrderData] = useState(null);
  const [orderId, setOrderId] = useState(null);
  const [cartItems, setCartItems] = useState([]);

  // State untuk tracking existing orders
  const [existingOrder, setExistingOrder] = useState(null);
  const [isLoadingExistingOrder, setIsLoadingExistingOrder] = useState(false);
  const [existingRestaurantTotal, setExistingRestaurantTotal] = useState(0);
  const [orderForm, setOrderForm] = useState({
    checkinId: "",
    customerName: "",
    roomNumber: "",
    phoneNumber: "",
    deliveryTime: "",
    specialRequest: "",
  });

  // Fetch existing order for selected guest
  const fetchExistingOrder = async (checkinId) => {
    try {
      const baseUrl = `${process.env.REACT_APP_API_URL}`;
      const response = await fetch(
        `${baseUrl}/hotel-orders/guest/${checkinId}`
      );

      if (!response.ok) {
        // Jika tidak ada pesanan sebelumnya, itu normal - set ke 0
        if (response.status === 404) {
          setExistingRestaurantTotal(0);
          console.log(
            "🍽️ Tidak ada pesanan restaurant sebelumnya untuk tamu ini"
          );
          return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success && result.data && result.data.length > 0) {
        // Hitung total dari semua pesanan restaurant sebelumnya
        const total = result.data.reduce((sum, order) => {
          return sum + parseFloat(order.totalHarga || order.totalPrice || 0);
        }, 0);
        setExistingRestaurantTotal(total);
        console.log("🍽️ Total tagihan restaurant existing:", total);
        console.log("📋 Detail pesanan sebelumnya:", result.data);
      } else {
        setExistingRestaurantTotal(0);
        console.log("🍽️ Tidak ada data pesanan restaurant sebelumnya");
      }
    } catch (error) {
      console.error("Error fetching existing orders:", error);
      // Set ke 0 jika ada error, jangan sampai crash
      setExistingRestaurantTotal(0);
      // Hanya alert jika bukan error 404 (tidak ada data)
      if (!error.message.includes("404")) {
        console.warn(
          "⚠️ Gagal mengambil data pesanan sebelumnya, melanjutkan dengan total 0"
        );
      }
    }
  };

  // Fetch menu items from database
  const fetchMenuItems = async () => {
    try {
      setIsLoadingMenu(true);
      const baseUrl = `${process.env.REACT_APP_API_URL}`;

      let url = `${baseUrl}/hotel-orders/menu`;
      if (selectedCategory !== "all" || selectedType !== "all") {
        const params = new URLSearchParams();
        if (selectedCategory !== "all")
          params.append("category", selectedCategory);
        if (selectedType !== "all") params.append("type", selectedType);
        url += `?${params.toString()}`;
      }

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        setMenuItems(result.data);
      } else {
        console.error("API returned error:", result.message);
        alert(
          "Gagal mengambil data menu: " + (result.message || "Unknown error")
        );
      }
    } catch (error) {
      console.error("Error fetching menu items:", error);
      if (error.message.includes("Failed to fetch")) {
        alert(
          "Tidak dapat terhubung ke server. Pastikan server berjalan di localhost:5000"
        );
      } else {
        alert("Terjadi kesalahan saat mengambil data menu: " + error.message);
      }
    } finally {
      setIsLoadingMenu(false);
    }
  };

  // Create new hotel order
  const createHotelOrder = async (orderData) => {
    try {
      const baseUrl = `${process.env.REACT_APP_API_URL}`;

      // Enhanced order data with accumulation info
      const enhancedOrderData = {
        ...orderData,
        existingRestaurantTotal: existingRestaurantTotal,
        shouldAccumulate: true, // Flag to tell backend to accumulate rather than replace
      };

      const response = await fetch(`${baseUrl}/add/hotel-orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(enhancedOrderData),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        console.log(
          "✅ Pesanan berhasil dibuat dan tagihan hotel sudah diupdate dengan akumulasi"
        );
        console.log("📋 Detail pesanan:", result.data);
        console.log("💰 Info pembayaran:", result.data.paymentUpdate);
        console.log(
          "🏨 Total tagihan restaurant sekarang:",
          result.data.accumulatedRestaurantTotal
        );

        // Update existing total for next orders
        setExistingRestaurantTotal(
          result.data.accumulatedRestaurantTotal ||
            existingRestaurantTotal + orderData.totalPrice
        );

        return result.data;
      } else {
        throw new Error(result.message || "Gagal membuat pesanan");
      }
    } catch (error) {
      console.error("Error creating hotel order:", error);
      throw error;
    }
  };

  // Add items to existing order
  const addItemsToExistingOrder = async (orderId, cartItems) => {
    try {
      const baseUrl = `${process.env.REACT_APP_API_URL}`;
      const response = await fetch(
        `${baseUrl}/hotel-orders/${orderId}/add-items`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            cartItems: cartItems,
            additionalTotal: getTotalPrice(),
            idPetugas: "PTG19", // You can get this from user session
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        console.log("✅ Item berhasil ditambahkan ke pesanan existing");
        console.log("📋 Detail pesanan update:", result.data);
        console.log("💰 Total tagihan baru:", result.data.newTotal);

        return result.data;
      } else {
        throw new Error(result.message || "Gagal menambahkan item ke pesanan");
      }
    } catch (error) {
      console.error("Error adding items to existing order:", error);
      throw error;
    }
  };

  // Updated handleConfirmOrder function
  const handleConfirmOrder = async () => {
    if (validateForm()) {
      try {
        setIsCreatingOrder(true);

        const currentOrderTotal = getTotalPrice();
        const newAccumulatedTotal = existingRestaurantTotal + currentOrderTotal;

        // Prepare order data for backend
        const orderPayload = {
          checkinId: selectedGuest.id,
          customerName: selectedGuest.name,
          roomNumber: selectedGuest.roomNumber,
          phoneNumber: selectedGuest.phone,
          deliveryTime: orderForm.deliveryTime,
          specialRequest: orderForm.specialRequest,
          cartItems: cartItems,
          totalPrice: currentOrderTotal,
          existingRestaurantTotal: existingRestaurantTotal,
          newAccumulatedTotal: newAccumulatedTotal,
          idPetugas: "PTG19", // You can get this from user session
        };

        console.log("🚀 Mengirim data pesanan dengan akumulasi:");
        console.log("💰 Tagihan restaurant existing:", existingRestaurantTotal);
        console.log("🛒 Pesanan baru:", currentOrderTotal);
        console.log("📊 Total akumulasi:", newAccumulatedTotal);
        console.log("📦 Data lengkap:", orderPayload);

        // Send order to backend (backend akan akumulasi tagihan restaurant)
        const createdOrder = await createHotelOrder(orderPayload);

        // Store order data for next steps
        setOrderData(createdOrder);
        setOrderId(createdOrder.pesanan?.idPesananResto);

        // Show success notification with accumulation info
        alert(
          `✅ Pesanan berhasil dibuat!\n💰 Total tagihan restaurant: ${formatCurrency(
            newAccumulatedTotal
          )}\n📋 ID Pesanan: ${createdOrder.pesanan?.idPesananResto}`
        );

        // Move to confirmation step
        setCurrentStep("confirm");
      } catch (error) {
        console.error("❌ Error saat membuat pesanan:", error);
        alert("Gagal membuat pesanan: " + error.message);
      } finally {
        setIsCreatingOrder(false);
      }
    }
  };

  // Fetch checked-in guests from API
  const fetchCheckedInGuests = async (searchQuery = "") => {
    try {
      setIsSearching(true);

      const baseUrl = `${process.env.REACT_APP_API_URL}`;

      let url;
      if (searchQuery) {
        const searchParams = new URLSearchParams({
          search: searchQuery.trim(),
          fields: "idCheckin,namaPelanggan,nomorKamar",
          limit: "10",
        });
        url = `${baseUrl}/checkin-guests/search?${searchParams.toString()}`;
      } else {
        url = `${baseUrl}/checkin-guests?limit=10`;
      }

      console.log("Fetching from URL:", url);

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const textResponse = await response.text();
        console.error("Non-JSON response received:", textResponse);
        throw new Error("Server returned non-JSON response");
      }

      const result = await response.json();

      if (result.success) {
        const guests = result.data.map((guest) => ({
          id: guest.idCheckin,
          name: guest.namaPelanggan,
          roomNumber: guest.nomorKamar,
          phone: guest.nomorTelepon,
          checkInDate: guest.checkInDate,
          idPelanggan: guest.idPelanggan,
          idKamar: guest.idKamar,
          idBooking: guest.idBooking,
        }));

        if (searchQuery) {
          setFilteredGuests(guests);
        } else {
          setCheckedInGuests(guests);
          setFilteredGuests(guests);
        }
      } else {
        console.error("API returned error:", result.message);
        setFilteredGuests([]);
        alert(
          "Gagal mengambil data tamu: " + (result.message || "Unknown error")
        );
      }
    } catch (error) {
      console.error("Error fetching checked-in guests:", error);
      setFilteredGuests([]);

      if (error.message.includes("Failed to fetch")) {
        alert(
          "Tidak dapat terhubung ke server. Pastikan server berjalan di localhost:5000"
        );
      } else if (error.message.includes("HTTP error")) {
        alert("Server error: " + error.message);
      } else if (error.message.includes("non-JSON response")) {
        alert("Server mengembalikan response yang tidak valid");
      } else {
        alert("Terjadi kesalahan: " + error.message);
      }
    } finally {
      setIsSearching(false);
    }
  };

  // Initial load of checked-in guests and menu items
  useEffect(() => {
    fetchCheckedInGuests();
    fetchMenuItems();
  }, []);

  // Fetch menu when filters change
  useEffect(() => {
    fetchMenuItems();
  }, [selectedCategory, selectedType]);

  // Handle search with debouncing
  useEffect(() => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    const timeout = setTimeout(() => {
      if (checkinSearch.trim()) {
        fetchCheckedInGuests(checkinSearch.trim());
      } else {
        setFilteredGuests(checkedInGuests);
      }
    }, 500);

    setSearchTimeout(timeout);

    return () => {
      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [checkinSearch, checkedInGuests]);

  // Updated handle guest selection to check for existing orders
  const handleGuestSelect = async (guest) => {
    try {
      const baseUrl = `${process.env.REACT_APP_API_URL}`;
      const response = await fetch(`${baseUrl}/checkin-guests/${guest.id}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const textResponse = await response.text();
        console.error("Non-JSON response received:", textResponse);
        throw new Error("Server returned non-JSON response");
      }

      const result = await response.json();

      if (result.success) {
        const detailedGuest = {
          id: result.data.idCheckin,
          name: result.data.namaPelanggan,
          roomNumber: result.data.nomorKamar,
          phone: result.data.nomorTelepon,
          email: result.data.email,
          checkInDate: result.data.checkInDate,
          idPelanggan: result.data.idPelanggan,
          idKamar: result.data.idKamar,
          idBooking: result.data.idBooking,
        };

        setSelectedGuest(detailedGuest);
        setOrderForm({
          ...orderForm,
          checkinId: detailedGuest.id,
          customerName: detailedGuest.name,
          roomNumber: detailedGuest.roomNumber,
          phoneNumber: detailedGuest.phone,
        });
        setCheckinSearch("");

        // Fetch existing orders untuk menghitung total tagihan sebelumnya
        await fetchExistingOrder(detailedGuest.id);
      } else {
        alert(
          "Gagal mengambil detail tamu: " + (result.message || "Unknown error")
        );
      }
    } catch (error) {
      console.error("Error fetching guest details:", error);

      if (error.message.includes("Failed to fetch")) {
        alert(
          "Tidak dapat terhubung ke server. Pastikan server berjalan di localhost:5000"
        );
      } else if (error.message.includes("HTTP error")) {
        alert("Server error: " + error.message);
      } else if (error.message.includes("non-JSON response")) {
        alert("Server mengembalikan response yang tidak valid");
      } else {
        alert("Terjadi kesalahan saat mengambil detail tamu: " + error.message);
      }
    }
  };

  const addToCart = (item) => {
    const existingItem = cartItems.find((cartItem) => cartItem.id === item.id);
    if (existingItem) {
      setCartItems(
        cartItems.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem
        )
      );
    } else {
      setCartItems([...cartItems, { ...item, quantity: 1 }]);
    }
  };

  const updateQuantity = (id, change) => {
    setCartItems(
      cartItems
        .map((item) => {
          if (item.id === id) {
            const newQuantity = item.quantity + change;
            return newQuantity > 0 ? { ...item, quantity: newQuantity } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const removeFromCart = (id) => {
    setCartItems(cartItems.filter((item) => item.id !== id));
  };

  const getTotalPrice = () => {
    return cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0
    );
  };

  // Enhanced total calculation including existing bills
  const getGrandTotalPrice = () => {
    return existingRestaurantTotal + getTotalPrice();
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
    }).format(amount);
  };

  const generateOrderNumber = () => {
    return `RSTK-${new Date().getFullYear()}${(
      Math.random() * 100000000
    ).toFixed(0)}`;
  };

  const filteredMenuItems = menuItems.filter((item) => {
    const categoryMatch =
      selectedCategory === "all" || item.category === selectedCategory;
    const typeMatch = selectedType === "all" || item.type === selectedType;
    return categoryMatch && typeMatch;
  });

  const validateForm = () => {
    if (!selectedGuest) {
      alert("Mohon pilih tamu yang akan memesan");
      return false;
    }
    if (cartItems.length === 0) {
      alert("Mohon pilih minimal satu menu");
      return false;
    }
    return true;
  };

  // UPDATED: Direct navigation to checkout page
  const handleProceedToPayment = () => {
    if (selectedGuest?.idBooking) {
      // Navigate to checkout page with booking ID search
      window.location.href = `/resepsionis/hotel/checkout?search=${selectedGuest.idBooking}`;
    } else {
      // Fallback to detail page
      if (orderId) {
        window.location.href = `/resepsionis/restaurant/detail-pesanan-hotel/${orderId}`;
      } else {
        setCurrentStep("payment");
      }
    }
  };

  const handleCompletePayment = () => {
    setCurrentStep("receipt");
  };

  const resetForm = () => {
    setCurrentStep("order");
    setCartItems([]);
    setSelectedGuest(null);
    setOrderData(null);
    setOrderId(null);
    setExistingOrder(null);
    setOrderForm({
      checkinId: "",
      customerName: "",
      roomNumber: "",
      phoneNumber: "",
      deliveryTime: "",
      specialRequest: "",
    });
    setCheckinSearch("");
    fetchCheckedInGuests();
  };

  // Step 1: Order Form (rest of the component remains the same)
  if (currentStep === "order") {
    return (
      <div className="flex h-screen text-xs md:text-sm">
        <SidebarResepsionis />
        <div className="flex-1 overflow-auto px-4 py-4 mt-0">
          <Header />
          <div className="flex-1 overflow-y-auto mt-5 px-4 pb-10 space-y-6">
            <div className="max-w-7xl mx-auto">
              <h1 className="text-2xl font-bold text-gray-800 mb-6">
                Pesanan Restaurant Hotel
              </h1>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Guest Selection & Order Info */}
                <div className="lg:col-span-1 space-y-6">
                  {/* Guest Selection */}
                  <div className="bg-white rounded-lg shadow-sm p-6">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                      <UserCheck className="w-5 h-5 mr-2 text-blue-600" />
                      Pilih Tamu Check-in
                    </h2>

                    <div className="space-y-4">
                      <div className="relative">
                        <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
                        <input
                          type="text"
                          value={checkinSearch}
                          onChange={(e) => setCheckinSearch(e.target.value)}
                          className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          placeholder="Cari ID Check-in, Nama, atau No. Kamar"
                        />
                        {isSearching && (
                          <Loader className="w-4 h-4 absolute right-3 top-3 text-gray-400 animate-spin" />
                        )}
                      </div>

                      {checkinSearch && (
                        <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg">
                          {isSearching ? (
                            <div className="p-3 text-center text-gray-500 text-sm">
                              <Loader className="w-4 h-4 animate-spin mx-auto mb-2" />
                              Mencari tamu...
                            </div>
                          ) : filteredGuests.length > 0 ? (
                            filteredGuests.map((guest) => (
                              <div
                                key={guest.id}
                                onClick={() => handleGuestSelect(guest)}
                                className="p-3 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                              >
                                <div className="flex justify-between items-start">
                                  <div>
                                    <p className="font-medium text-sm">
                                      {guest.name}
                                    </p>
                                    <p className="text-xs text-gray-600">
                                      ID: {guest.id}
                                    </p>
                                    <p className="text-xs text-gray-600">
                                      Kamar: {guest.roomNumber}
                                    </p>
                                    <p className="text-xs text-gray-600">
                                      Telp: {guest.phone}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="p-3 text-center text-gray-500 text-sm">
                              Tidak ada tamu yang sesuai
                            </div>
                          )}
                        </div>
                      )}

                      {selectedGuest && (
                        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                          <h3 className="font-medium text-blue-800 mb-2">
                            Tamu Dipilih:
                          </h3>
                          <div className="space-y-1 text-sm">
                            <p>
                              <span className="text-gray-600">
                                ID Check-in:
                              </span>{" "}
                              {selectedGuest.id}
                            </p>
                            <p>
                              <span className="text-gray-600">Nama:</span>{" "}
                              {selectedGuest.name}
                            </p>
                            <p>
                              <span className="text-gray-600">No. Kamar:</span>{" "}
                              {selectedGuest.roomNumber}
                            </p>
                            <p>
                              <span className="text-gray-600">Telepon:</span>{" "}
                              {selectedGuest.phone}
                            </p>
                            {selectedGuest.checkInDate && (
                              <p>
                                <span className="text-gray-600">Check-in:</span>{" "}
                                {new Date(
                                  selectedGuest.checkInDate
                                ).toLocaleDateString("id-ID")}
                              </p>
                            )}
                            <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded">
                              <p className="text-xs text-green-700">
                                ✅ <strong>Auto Billing:</strong> Pesanan akan
                                otomatis masuk ke tagihan hotel
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setSelectedGuest(null);
                              setOrderForm({
                                checkinId: "",
                                customerName: "",
                                roomNumber: "",
                                phoneNumber: "",
                                deliveryTime: "",
                                specialRequest: "",
                              });
                            }}
                            className="mt-2 text-xs text-red-600 hover:text-red-800"
                          >
                            Ganti Tamu
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Additional Order Info */}
                  {selectedGuest && (
                    <div className="bg-white rounded-lg shadow-sm p-6">
                      <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <Clock className="w-5 h-5 mr-2 text-blue-600" />
                        Detail Pesanan
                      </h2>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Waktu Pengiriman
                          </label>
                          <input
                            type="time"
                            value={orderForm.deliveryTime}
                            onChange={(e) =>
                              setOrderForm({
                                ...orderForm,
                                deliveryTime: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                          <p className="text-xs text-gray-500 mt-1">
                            Kosongkan untuk pengiriman secepatnya
                          </p>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Catatan
                          </label>
                          <textarea
                            value={orderForm.specialRequest}
                            onChange={(e) =>
                              setOrderForm({
                                ...orderForm,
                                specialRequest: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            rows="3"
                            placeholder="Contoh: Tidak pedas, extra sambal, dll"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Cart Summary */}
                  <div className="bg-white rounded-lg shadow-sm p-6">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center justify-between">
                      <span className="flex items-center">
                        <ShoppingCart className="w-5 h-5 mr-2 text-blue-600" />
                        Pesanan ({cartItems.length})
                      </span>
                      <span className="text-xl font-bold text-blue-600">
                        {formatCurrency(getTotalPrice())}
                      </span>
                    </h2>

                    {cartItems.length === 0 ? (
                      <p className="text-gray-500 text-center py-8">
                        Belum ada menu dipilih
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {cartItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                          >
                            <div className="flex-1">
                              <h4 className="font-medium text-sm">
                                {item.name}
                              </h4>
                              <p className="text-xs text-gray-600">
                                {formatCurrency(item.price)} x {item.quantity}
                              </p>
                            </div>
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => updateQuantity(item.id, -1)}
                                className="w-6 h-6 bg-red-100 text-red-600 rounded-full flex items-center justify-center hover:bg-red-200"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center font-medium">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.id, 1)}
                                className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center hover:bg-green-200"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                              <button
                                onClick={() => removeFromCart(item.id)}
                                className="w-6 h-6 bg-gray-100 text-red-500 rounded-full flex items-center justify-center hover:bg-gray-200 ml-2"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      onClick={handleConfirmOrder}
                      disabled={
                        !selectedGuest ||
                        cartItems.length === 0 ||
                        isCreatingOrder
                      }
                      className="w-full mt-4 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-medium transition-colors flex items-center justify-center space-x-2"
                    >
                      {isCreatingOrder ? (
                        <>
                          <Loader className="w-5 h-5 animate-spin" />
                          <span>Membuat Pesanan...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-5 h-5" />
                          <span>Konfirmasi Pesanan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Menu Items */}
                <div className="lg:col-span-2">
                  <div className="bg-white rounded-lg shadow-sm p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-lg font-semibold text-gray-800">
                        Menu Restaurant
                      </h2>
                      <button
                        onClick={fetchMenuItems}
                        className="text-sm text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                      >
                        <span>Refresh Menu</span>
                      </button>
                    </div>

                    {/* Filter Controls */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Kategori Menu
                        </label>
                        <select
                          value={selectedCategory}
                          onChange={(e) => setSelectedCategory(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="all">Semua Kategori</option>
                          <option value="reguler">Reguler</option>
                          <option value="paket">Paket</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Jenis Menu
                        </label>
                        <select
                          value={selectedType}
                          onChange={(e) => setSelectedType(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                          <option value="all">Semua Jenis</option>
                          <option value="makanan">Makanan</option>
                          <option value="minuman">Minuman</option>
                        </select>
                      </div>
                    </div>

                    {isLoadingMenu ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className="border border-gray-200 rounded-lg overflow-hidden animate-pulse"
                          >
                            <div className="w-full h-32 bg-gray-200"></div>
                            <div className="p-4">
                              <div className="h-4 bg-gray-200 rounded mb-2"></div>
                              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : filteredMenuItems.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <p>Tidak ada menu yang tersedia</p>
                        <button
                          onClick={fetchMenuItems}
                          className="mt-2 text-blue-600 hover:text-blue-800"
                        >
                          Muat Ulang
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {filteredMenuItems.map((item) => (
                          <div
                            key={item.id}
                            className="border border-gray-200 rounded-lg overflow-hidden hover:shadow-md transition-shadow"
                          >
                            <img
                              src={`${process.env.REACT_APP_API_URL}${item.image}`}
                              alt={item.name}
                              className="w-full h-32 object-cover"
                              // onError={(e) => {
                              //   e.target.src = '/api/placeholder/150/120';
                              // }}
                            />
                            <div className="p-4">
                              <div className="flex justify-between items-start mb-2">
                                <h3 className="font-medium text-gray-800">
                                  {item.name}
                                </h3>
                                <div className="flex space-x-1">
                                  <span
                                    className={`text-xs px-2 py-1 rounded-full ${
                                      item.category === "paket"
                                        ? "bg-green-100 text-green-600"
                                        : "bg-blue-100 text-blue-600"
                                    }`}
                                  >
                                    {item.category === "paket"
                                      ? "Paket"
                                      : "Reguler"}
                                  </span>
                                  <span
                                    className={`text-xs px-2 py-1 rounded-full ${
                                      item.type === "makanan"
                                        ? "bg-orange-100 text-orange-600"
                                        : "bg-purple-100 text-purple-600"
                                    }`}
                                  >
                                    {item.type === "makanan"
                                      ? "Makanan"
                                      : "Minuman"}
                                  </span>
                                </div>
                              </div>
                              {item.description && (
                                <p className="text-xs text-gray-600 mb-2">
                                  {item.description}
                                </p>
                              )}
                              <div className="flex justify-between items-center">
                                <span className="text-lg font-bold text-blue-600">
                                  {formatCurrency(item.price)}
                                </span>
                                <button
                                  onClick={() => addToCart(item)}
                                  disabled={!selectedGuest}
                                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors text-sm font-medium"
                                >
                                  Tambah
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Step 2: Confirmation
  if (currentStep === "confirm") {
    return (
      <div className="flex h-screen bg-gray-100 text-sm">
        <SidebarResepsionis />
        <div className="flex-1 flex flex-col overflow-hidden h-screen">
          <Header />
          <main className="flex-1 overflow-y-auto p-6 space-y-6 mt-16">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center space-x-3 mb-6">
                <button
                  onClick={() => setCurrentStep("order")}
                  className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <h1 className="text-2xl font-bold text-gray-800">
                  Detail Pesanan
                </h1>
              </div>

              <div className="bg-white rounded-lg shadow-sm p-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-6">
                  Konfirmasi Pesanan
                </h2>

                {/* Auto Billing Alert */}
                <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div>
                      <h3 className="font-semibold text-green-800">
                        Pesanan Berhasil Dibuat
                      </h3>
                      <p className="text-green-700 text-sm">
                        Pesanan telah otomatis ditambahkan ke tagihan hotel.
                        Pembayaran akan dilakukan saat checkout bersama dengan
                        tagihan kamar.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="grid grid-cols-2 gap-6 mb-6">
                  <div>
                    <h3 className="font-semibold text-gray-700 mb-3">
                      Data Pelanggan
                    </h3>
                    <div className="space-y-2 text-sm">
                      <p>
                        <span className="text-gray-600">ID Check-in:</span>{" "}
                        {selectedGuest?.id}
                      </p>
                      <p>
                        <span className="text-gray-600">Nama:</span>{" "}
                        {selectedGuest?.name}
                      </p>
                      <p>
                        <span className="text-gray-600">No. Kamar:</span>{" "}
                        {selectedGuest?.roomNumber}
                      </p>
                      <p>
                        <span className="text-gray-600">Telepon:</span>{" "}
                        {selectedGuest?.phone}
                      </p>
                      <p>
                        <span className="text-gray-600">Waktu Kirim:</span>{" "}
                        {orderForm.deliveryTime || "Secepatnya"}
                      </p>
                      {orderForm.specialRequest && (
                        <p>
                          <span className="text-gray-600">Catatan:</span>{" "}
                          {orderForm.specialRequest}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-semibold text-gray-700 mb-3">
                      Detail Pesanan
                    </h3>
                    <div className="space-y-2 text-sm">
                      <p>
                        <span className="text-gray-600">Tanggal:</span>{" "}
                        {new Date().toLocaleDateString("id-ID")}
                      </p>
                      <p>
                        <span className="text-gray-600">No. Pesanan:</span>{" "}
                        {orderId || generateOrderNumber()}
                      </p>
                      <p>
                        <span className="text-gray-600">Jenis:</span> Room
                        Service
                      </p>
                      <p>
                        <span className="text-gray-600">Total Item:</span>{" "}
                        {cartItems.reduce(
                          (sum, item) => sum + item.quantity,
                          0
                        )}
                      </p>
                      <p>
                        <span className="text-gray-600">Status Tagihan:</span>{" "}
                        <span className="text-green-600 font-medium">
                          Sudah masuk ke tagihan hotel
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Order Items */}
                <div className="mb-6">
                  <h3 className="font-semibold text-gray-700 mb-3">
                    Item Pesanan
                  </h3>
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    {cartItems.map((item, index) => (
                      <div
                        key={item.id}
                        className={`p-4 flex justify-between items-center ${
                          index !== cartItems.length - 1
                            ? "border-b border-gray-200"
                            : ""
                        }`}
                      >
                        <div className="flex-1">
                          <h4 className="font-medium">{item.name}</h4>
                          <div className="flex space-x-2 mt-1">
                            <span
                              className={`text-xs px-2 py-1 rounded-full ${
                                item.category === "paket"
                                  ? "bg-green-100 text-green-600"
                                  : "bg-blue-100 text-blue-600"
                              }`}
                            >
                              {item.category === "paket" ? "Paket" : "Reguler"}
                            </span>
                            <span
                              className={`text-xs px-2 py-1 rounded-full ${
                                item.type === "makanan"
                                  ? "bg-orange-100 text-orange-600"
                                  : "bg-purple-100 text-purple-600"
                              }`}
                            >
                              {item.type === "makanan" ? "Makanan" : "Minuman"}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">
                            {item.quantity} x {formatCurrency(item.price)}
                          </p>
                          <p className="text-lg font-bold text-blue-600">
                            {formatCurrency(item.price * item.quantity)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Total */}
                <div className="border-t pt-4 mb-6">
                  <div className="flex justify-between items-center text-xl font-bold">
                    <span>Total Pembayaran:</span>
                    <span className="text-blue-600">
                      {formatCurrency(getTotalPrice())}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">
                    * Akan dibayar bersamaan dengan tagihan kamar saat checkout
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-4">
                  <button
                    onClick={() => setCurrentStep("order")}
                    className="flex-1 bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 font-medium transition-colors flex items-center justify-center space-x-2"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    <span>Kembali Edit</span>
                  </button>
                  <button
                    onClick={handleProceedToPayment}
                    className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 font-medium transition-colors flex items-center justify-center space-x-2"
                  >
                    <span>Lihat Tagihan Hotel</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  // Return null for other steps (they're handled by redirect)
  return null;
};

export default PesananRestoHotel;
