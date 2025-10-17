import React, { useState, useEffect } from "react";
import RevenueChart from "./RevenueHotelChart";
import BookingSourceChart from "./BookingSourceHotelChart";
import RoomTypeChart from "./RoomTypeHotelChart";
import SidebarHotel from "./SidebarHotel";
import HeaderHotel from "./HeaderHotel";
import { IoBed } from "react-icons/io5";
import { FaUsers, FaFileAlt } from "react-icons/fa";
import { HiArrowCircleRight } from "react-icons/hi";
import { useNavigate } from "react-router-dom";

export default function DashboardAdminHotel() {
  const [dashboardStats, setDashboardStats] = useState({
    availableRooms: 0,
    totalOrders: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // Function untuk fetch data statistik dashboard
  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      console.log("=== FRONTEND DEBUG ===");
      console.log("Fetching from: http://localhost:5000/stats");

      const response = await fetch(`${process.env.REACT_APP_API_URL}/stats`);
      console.log("Response status:", response.status);
      console.log("Response ok:", response.ok);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log("Full response:", result);

      if (result.success) {
        console.log("Dashboard stats received:", result.data);

        // Debug each field
        console.log("Available Rooms:", result.data.availableRooms);
        console.log("Total Orders:", result.data.totalOrders);
        console.log("Total Revenue:", result.data.totalRevenue);

        // Check if debug info is available
        if (result.debug) {
          console.log("Debug info:", result.debug);
        }

        setDashboardStats(result.data);
      } else {
        throw new Error(result.message || "Failed to fetch dashboard stats");
      }
    } catch (err) {
      console.error("Error fetching dashboard stats:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Function untuk fetch detail kamar tersedia
  const fetchAvailableRoomDetails = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/available-rooms`
      );
      const result = await response.json();

      if (result.success) {
        console.log("Available rooms details:", result.data);
        // Anda bisa menggunakan data ini untuk modal atau detail view
      }
    } catch (err) {
      console.error("Error fetching available rooms:", err);
    }
  };

  // Function untuk fetch pesanan bulan ini
  const fetchThisMonthOrders = async () => {
    try {
      console.log("=== TESTING MONTH-ORDERS ENDPOINT ===");
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/month-orders`
      );
      const result = await response.json();

      console.log("Month orders response:", result);

      if (result.success) {
        console.log("Orders found:", result.total);
        console.log("Period:", result.period);
        console.log("Sample data:", result.data.slice(0, 3)); // Show first 3 orders
      }
    } catch (err) {
      console.error("Error testing month orders:", err);
    }
  };

  // Function untuk fetch revenue bulan ini
  const fetchThisMonthRevenue = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/month-revenue`
      );
      const result = await response.json();

      if (result.success) {
        console.log("This month revenue:", result.data);
        console.log("Total transactions:", result.data.transactionCount);
        console.log("Period:", result.data.period);
        // Anda bisa menggunakan data ini untuk laporan detail
      }
    } catch (err) {
      console.error("Error fetching this month revenue:", err);
    }
  };

  // UseEffect untuk load data saat komponen dimount
  useEffect(() => {
    fetchDashboardStats();

    // Set interval untuk refresh data setiap 5 menit
    const interval = setInterval(fetchDashboardStats, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  // Handler untuk tombol More Info
  const handleMoreInfo = (type) => {
    switch (type) {
      case "rooms":
        navigate("/admin/hotel/kelola-kamar");
        break;
      case "orders":
      case "revenue":
        navigate("/admin/hotel/laporan-pesanan");
        break;
      default:
        break;
    }
  };

  // Format currency untuk tampilan
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex h-screen text-xs md:text-sm bg-gray-100">
        <SidebarHotel />
        <div className="flex-1 overflow-auto px-6 py-6">
          <HeaderHotel />
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
            <span className="ml-3 text-gray-600">
              Loading dashboard data...
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen text-xs md:text-sm bg-gray-100">
        <SidebarHotel />
        <div className="flex-1 overflow-auto px-6 py-6">
          <HeaderHotel />
          <div className="flex justify-center items-center h-64">
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error}</span>
              <button
                onClick={fetchDashboardStats}
                className="mt-2 bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen text-xs md:text-sm bg-gray-100">
      <SidebarHotel />
      <div className="flex-1 overflow-auto px-6 py-6">
        <HeaderHotel />

        {/* Kotak Statistik - Data dari Backend (Periode Bulan Ini) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6 mt-20">
          {/* Available Room */}
          <div className="bg-[#10834E] text-white p-5 rounded-lg shadow relative h-auto pb-12">
            <div className="flex items-center justify-between">
              <h2 className="text-4xl font-bold leading-tight -mt-3">
                {dashboardStats.availableRooms}
              </h2>
              <IoBed className="text-black text-8xl opacity-50" />
            </div>
            <p className="text-lg leading-tight -mt-5">Available Room</p>
            <div className="absolute bottom-0 left-0 w-full bg-[#0C6B3D] py-2 rounded-b-lg flex justify-center">
              <button
                onClick={() => handleMoreInfo("rooms")}
                className="text-sm font-bold flex items-center hover:text-gray-200"
              >
                More Info <HiArrowCircleRight className="ml-2 text-lg" />
              </button>
            </div>
          </div>

          {/* Total Orders This Month */}
          <div className="bg-[#347AB6] text-white p-5 rounded-lg shadow relative h-auto pb-12">
            <div className="flex items-center justify-between">
              <h2 className="text-4xl font-bold leading-tight -mt-3">
                {dashboardStats.totalOrders}
              </h2>
              <FaUsers className="text-black text-8xl opacity-50" />
            </div>
            <p className="text-lg leading-tight -mt-5">Orders This Month</p>
            <div className="absolute bottom-0 left-0 w-full bg-[#286091] py-2 rounded-b-lg flex justify-center">
              <button
                onClick={() => handleMoreInfo("orders")}
                className="text-sm font-bold flex items-center hover:text-gray-200"
              >
                More Info <HiArrowCircleRight className="ml-2 text-lg" />
              </button>
            </div>
          </div>

          {/* Monthly Revenue */}
          <div className="bg-[#EC8721] text-white p-5 rounded-lg shadow relative h-auto pb-12">
            <div className="flex items-center justify-between">
              <div className="flex flex-col">
                <h2 className="text-2xl font-bold leading-tight -mt-3">
                  {formatCurrency(dashboardStats.totalRevenue)}
                </h2>
              </div>
              <FaFileAlt className="text-black text-7xl opacity-50" />
            </div>
            <p className="text-lg leading-tight -mt-1">Monthly Revenue</p>
            <div className="absolute bottom-0 left-0 w-full bg-[#C86C19] py-2 rounded-b-lg flex justify-center">
              <button
                onClick={() => handleMoreInfo("revenue")}
                className="text-sm font-bold flex items-center hover:text-gray-200"
              >
                More Info <HiArrowCircleRight className="ml-2 text-lg" />
              </button>
            </div>
          </div>
        </div>

        {/* Grafik */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <RevenueChart />
          <BookingSourceChart />
        </div>
        <div className="mt-6">
          <RoomTypeChart />
        </div>
      </div>
    </div>
  );
}
