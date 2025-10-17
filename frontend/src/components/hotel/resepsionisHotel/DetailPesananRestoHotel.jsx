import React, { useState, useEffect } from "react";
import {
  Clock,
  User,
  MapPin,
  Phone,
  CheckCircle,
  FileText,
  DollarSign,
  Calendar,
  ArrowLeft,
  ArrowRight,
  Loader,
  Package,
  ChefHat,
  Home,
  CreditCard,
  AlertCircle,
  Receipt,
} from "lucide-react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";

const DetailPesananRestoHotel = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [orderData, setOrderData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Fetch order details
  const fetchOrderDetails = async () => {
    try {
      setIsLoading(true);
      const baseUrl = `${process.env.REACT_APP_API_URL}`;
      const response = await fetch(`${baseUrl}/hotel-orders/${orderId}`);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        setOrderData(result.data);
      } else {
        throw new Error(result.message || "Gagal mengambil data pesanan");
      }
    } catch (error) {
      console.error("Error fetching order details:", error);
      alert("Gagal mengambil data pesanan: " + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Update order status
  const updateOrderStatus = async (newStatus) => {
    try {
      setIsUpdatingStatus(true);
      const baseUrl = `${process.env.REACT_APP_API_URL}`;
      const response = await fetch(
        `${baseUrl}/hotel-orders/${orderId}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (result.success) {
        await fetchOrderDetails();
        alert("Status pesanan berhasil diupdate");
      } else {
        throw new Error(result.message || "Gagal mengupdate status");
      }
    } catch (error) {
      console.error("Error updating order status:", error);
      alert("Gagal mengupdate status: " + error.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // FIXED: Navigate to checkout page with proper booking ID search
  const navigateToTagihan = () => {
    if (orderData?.customer?.bookingId) {
      // Redirect to checkout page with booking ID as search parameter
      navigate(
        `/resepsionis/hotel/checkout?search=${orderData.customer.bookingId}`
      );
    } else {
      alert("ID Booking tidak ditemukan. Silakan cek data customer.");
    }
  };

  useEffect(() => {
    if (orderId) {
      fetchOrderDetails();
    }
  }, [orderId]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
    }).format(amount);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "menunggu konfirmasi":
        return "bg-yellow-100 text-yellow-800";
      case "menunggu":
        return "bg-blue-100 text-blue-800";
      case "sedang dibuat":
        return "bg-orange-100 text-orange-800";
      case "komplit":
        return "bg-green-100 text-green-800";
      case "diantar":
        return "bg-purple-100 text-purple-800";
      case "ditagihkan":
        return "bg-indigo-100 text-indigo-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getNextStatus = (currentStatus) => {
    switch (currentStatus) {
      case "menunggu konfirmasi":
        return "menunggu";
      case "menunggu":
        return "sedang dibuat";
      case "sedang dibuat":
        return "komplit";
      case "komplit":
        return "diantar";
      default:
        return null;
    }
  };

  const getStatusAction = (currentStatus) => {
    switch (currentStatus) {
      case "menunggu konfirmasi":
        return "Konfirmasi Pesanan";
      case "menunggu":
        return "Mulai Masak";
      case "sedang dibuat":
        return "Selesai Masak";
      case "komplit":
        return "Antar ke Kamar";
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-screen text-xs md:text-sm">
        <SidebarResepsionis />
        <div className="flex-1 overflow-auto px-4 py-4 mt-16">
          <Header />
          <div className="flex-1 overflow-auto p-4 mt-4">
            <div className="max-w-4xl mx-auto">
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <Loader className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                  <p className="text-gray-600">Memuat data pesanan...</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="flex h-screen text-xs md:text-sm">
        <SidebarResepsionis />
        <div className="flex-1 overflow-auto px-4 py-4 mt-16">
          <Header />
          <div className="flex-1 overflow-auto p-4 mt-4">
            <div className="max-w-4xl mx-auto">
              <div className="text-center py-8">
                <p className="text-gray-600">Pesanan tidak ditemukan</p>
                <button
                  onClick={() =>
                    navigate("/resepsionis/restaurant/pesanan-hotel")
                  }
                  className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                  Kembali ke Pesanan
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen text-xs md:text-sm">
      <SidebarResepsionis />
      <div className="flex-1 overflow-auto px-4 py-4 mt-16">
        <Header />
        <div className="flex-1 overflow-auto p-4 mt-4">
          <div className="max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex items-center space-x-3 mb-6">
              <button
                onClick={() =>
                  navigate("/resepsionis/restaurant/pesanan-hotel")
                }
                className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">
                  Detail Pesanan Restaurant
                </h1>
                <p className="text-gray-600">ID: {orderData.id}</p>
              </div>
              <div className="ml-auto">
                <span
                  className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(
                    orderData.status
                  )}`}
                >
                  {orderData.status?.replace(/\b\w/g, (l) => l.toUpperCase())}
                </span>
              </div>
            </div>

            {/* Payment Status Alert - Updated messaging */}
            <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <CreditCard className="w-5 h-5 text-blue-600" />
                <div>
                  <h3 className="font-semibold text-blue-800">
                    Status Pembayaran
                  </h3>
                  <p className="text-blue-700 text-sm">
                    Pesanan telah masuk ke tagihan hotel sebesar{" "}
                    <strong>{formatCurrency(orderData.totalAmount)}</strong>
                    dan akan dibayar saat checkout bersamaan dengan tagihan
                    kamar.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Order Summary */}
              <div className="lg:col-span-2 space-y-6">
                {/* Customer Information */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <User className="w-5 h-5 mr-2 text-blue-600" />
                    Informasi Pelanggan
                  </h2>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Nama Pelanggan</p>
                      <p className="font-medium">{orderData.customer.name}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">No. Kamar</p>
                      <p className="font-medium">
                        {orderData.customer.roomNumber || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">No. Telepon</p>
                      <p className="font-medium">
                        {orderData.customer.phone || "-"}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">ID Booking</p>
                      <p className="font-medium">
                        {orderData.customer.bookingId || "-"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Order Details */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <Package className="w-5 h-5 mr-2 text-blue-600" />
                    Detail Pesanan
                  </h2>

                  <div className="grid grid-cols-2 gap-4 text-sm mb-6">
                    <div>
                      <p className="text-gray-600">Jenis Pesanan</p>
                      <p className="font-medium">Room Service</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Tanggal Pesanan</p>
                      <p className="font-medium">
                        {new Date(orderData.orderDate).toLocaleDateString(
                          "id-ID"
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Waktu Pengiriman</p>
                      <p className="font-medium">
                        {new Date(orderData.deliveryDate).toLocaleString(
                          "id-ID"
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">Total Item</p>
                      <p className="font-medium">{orderData.totalItems} item</p>
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                      <h3 className="font-medium text-gray-800">
                        Item Pesanan
                      </h3>
                    </div>

                    <div className="divide-y divide-gray-200">
                      {orderData.items.map((item, index) => (
                        <div
                          key={item.id}
                          className="p-4 flex items-center space-x-4"
                        >
                          <img
                            src={item.image || "/api/placeholder/60/60"}
                            alt={item.menuName}
                            className="w-12 h-12 object-cover rounded-lg"
                          />
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-800">
                              {item.menuName}
                            </h4>
                            <div className="flex space-x-2 mt-1">
                              <span
                                className={`text-xs px-2 py-1 rounded-full ${
                                  item.category === "paket_menu"
                                    ? "bg-green-100 text-green-600"
                                    : "bg-blue-100 text-blue-600"
                                }`}
                              >
                                {item.category === "paket_menu"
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
                            {item.notes && (
                              <p className="text-xs text-gray-500 mt-1">
                                Catatan: {item.notes}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-medium">
                              {item.quantity} x {formatCurrency(item.price)}
                            </p>
                            <p className="text-lg font-bold text-blue-600">
                              {formatCurrency(item.subtotal)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="bg-gray-50 px-4 py-3 border-t border-gray-200">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-gray-800">
                          Total Pembayaran:
                        </span>
                        <span className="text-xl font-bold text-blue-600">
                          {formatCurrency(orderData.totalAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status and Actions */}
              <div className="space-y-6">
                {/* Status Timeline */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <Clock className="w-5 h-5 mr-2 text-blue-600" />
                    Status Pesanan
                  </h2>

                  <div className="space-y-4">
                    {[
                      {
                        status: "menunggu konfirmasi",
                        label: "Menunggu Konfirmasi",
                        icon: FileText,
                      },
                      {
                        status: "menunggu",
                        label: "Menunggu Diproses",
                        icon: Clock,
                      },
                      {
                        status: "sedang dibuat",
                        label: "Sedang Dibuat",
                        icon: ChefHat,
                      },
                      {
                        status: "komplit",
                        label: "Selesai Dibuat",
                        icon: CheckCircle,
                      },
                      {
                        status: "diantar",
                        label: "Diantar ke Kamar",
                        icon: Home,
                      },
                    ].map((step, index) => {
                      const isActive = orderData.status === step.status;
                      const isPassed =
                        [
                          "menunggu konfirmasi",
                          "menunggu",
                          "sedang dibuat",
                          "komplit",
                          "diantar",
                        ].indexOf(orderData.status) >= index;

                      return (
                        <div
                          key={step.status}
                          className="flex items-center space-x-3"
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              isActive
                                ? "bg-blue-600 text-white"
                                : isPassed
                                ? "bg-green-600 text-white"
                                : "bg-gray-200 text-gray-400"
                            }`}
                          >
                            <step.icon className="w-4 h-4" />
                          </div>
                          <div className="flex-1">
                            <p
                              className={`font-medium ${
                                isActive
                                  ? "text-blue-600"
                                  : isPassed
                                  ? "text-green-600"
                                  : "text-gray-400"
                              }`}
                            >
                              {step.label}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Payment Status - Updated */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-indigo-600">
                          Sudah Masuk Tagihan Hotel
                        </p>
                        <p className="text-xs text-gray-500">
                          Dibayar saat checkout
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4">
                    Aksi
                  </h2>

                  <div className="space-y-3">
                    {getNextStatus(orderData.status) && (
                      <button
                        onClick={() =>
                          updateOrderStatus(getNextStatus(orderData.status))
                        }
                        disabled={isUpdatingStatus}
                        className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 transition-colors flex items-center justify-center space-x-2"
                      >
                        {isUpdatingStatus ? (
                          <>
                            <Loader className="w-4 h-4 animate-spin" />
                            <span>Mengupdate...</span>
                          </>
                        ) : (
                          <>
                            <ArrowRight className="w-4 h-4" />
                            <span>{getStatusAction(orderData.status)}</span>
                          </>
                        )}
                      </button>
                    )}

                    {/* Tombol Lihat Tagihan - Available for all orders */}
                    {orderData.customer.bookingId && (
                      <button
                        onClick={navigateToTagihan}
                        className="w-full bg-indigo-600 text-white py-3 px-4 rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center space-x-2"
                      >
                        <Receipt className="w-4 h-4" />
                        <span>Lihat Tagihan Hotel</span>
                      </button>
                    )}

                    <button
                      onClick={() => window.print()}
                      className="w-full bg-gray-200 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors flex items-center justify-center space-x-2"
                    >
                      <FileText className="w-4 h-4" />
                      <span>Cetak Pesanan</span>
                    </button>

                    <button
                      onClick={() =>
                        navigate("/resepsionis/restaurant/pesanan-hotel")
                      }
                      className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center space-x-2"
                    >
                      <Package className="w-4 h-4" />
                      <span>Kembali ke Pesanan</span>
                    </button>
                  </div>
                </div>

                {/* Payment Information */}
                <div className="bg-white rounded-lg shadow-sm p-6">
                  <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                    <DollarSign className="w-5 h-5 mr-2 text-blue-600" />
                    Informasi Pembayaran
                  </h2>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Status Pembayaran:</span>
                      <span className="font-medium px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">
                        Sudah Masuk Tagihan Hotel
                      </span>
                    </div>

                    <div className="flex justify-between border-t pt-2">
                      <span className="text-gray-600">Total Tagihan:</span>
                      <span className="font-bold text-blue-600">
                        {formatCurrency(orderData.totalAmount)}
                      </span>
                    </div>

                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                      <div className="flex items-center space-x-2 text-blue-800">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-xs font-medium">
                          Catatan Pembayaran
                        </span>
                      </div>
                      <p className="text-xs text-blue-700 mt-1">
                        Tagihan restaurant telah otomatis ditambahkan ke bill
                        hotel dan akan dibayar bersamaan dengan pembayaran kamar
                        saat checkout.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DetailPesananRestoHotel;
