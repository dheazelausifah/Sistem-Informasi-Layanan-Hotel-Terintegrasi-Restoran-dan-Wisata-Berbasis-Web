import React, { useEffect, useState } from "react";
import {
  FaUtensils,
  FaUsers,
  FaClipboardList,
  FaMoneyBillWave,
} from "react-icons/fa";
import Sidebar from "../sidebarResto/sidebarResto";
import GrafikPendapatanResto from "./GrafikPemasukanResto";
import PieChartLayananResto from "./PieChartLayananResto";
import KalenderPengingatResto from "./KalenderPengingatResto";
import GrafikPesananResto from "./GrafikPesananResto";
import OrderListPesananResto from "./OrderListPesananResto";
import MenuFavoritTable from "./MenuFavoritTable";
import { useNavigate } from "react-router-dom";

const DashboardResto = () => {
  const navigate = useNavigate(); // ✅ Deklarasikan navigate di dalam komponen

  // ✅ Cek autentikasi
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      navigate("/login/resto");
    }
  }, [navigate]);

  const [data, setData] = useState({
    totalMenu: 0,
    totalPemasukan: 0,
    totalPesanan: 0,
    totalPelanggan: 0,
  });

  // Fetch dashboard data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch(
          `${process.env.REACT_APP_API_URL}/dashboard/resto`
        );
        const result = await response.json();
        setData(result);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };

    fetchData();
  }, []);

  const cards = [
    {
      id: "menu",
      title: "Total Menu",
      value: data.totalMenu,
      icon: <FaUtensils className="text-2xl text-blue-500" />,
      bgColor: "bg-blue-50",
    },
    {
      id: "customers",
      title: "Total Pelanggan",
      value: data.totalPelanggan,
      icon: <FaUsers className="text-2xl text-red-500" />,
      bgColor: "bg-red-50",
    },
    {
      id: "orders",
      title: "Total Pesanan",
      value: data.totalPesanan,
      icon: <FaClipboardList className="text-2xl text-purple-500" />,
      bgColor: "bg-purple-50",
    },
    {
      id: "revenue",
      title: "Total Pendapatan",
      value: `Rp ${data.totalPemasukan?.toLocaleString("id-ID") || 0}`,
      icon: <FaMoneyBillWave className="text-2xl text-green-500" />,
      bgColor: "bg-green-50",
    },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar className="h-screen" />
      <div className="flex-1 p-6 overflow-x-auto h-screen">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Dashboard Resto
        </h1>

        {/* Cards Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {cards.map((card) => (
            <div
              key={card.id}
              className={`rounded-lg shadow-md p-4 ${card.bgColor} flex flex-row items-center justify-between w-full h-20 transition-all hover:shadow-xl`}
            >
              <div className="flex items-center">
                <div className="p-2 bg-white rounded-full shadow-md mr-4">
                  {card.icon}
                </div>
                <div>
                  <p className="text-gray-700 text-sm">{card.title}</p>
                  <h2 className="text-lg font-bold">{card.value}</h2>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Row 1: Grafik Pendapatan & Pie Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <GrafikPendapatanResto />
          </div>
          <div className="lg:col-span-1">
            <PieChartLayananResto />
          </div>
        </div>

        {/* Row 2: Kalender - Full Width */}
        <div className="mb-6">
          <KalenderPengingatResto />
        </div>

        {/* Row 3: Grafik Pesanan & Menu Favorit - Grid Kiri Kanan */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Grafik Pesanan - Kiri */}
          <div>
            <GrafikPesananResto />
          </div>

          {/* Menu Favorit - Kanan */}
          <div>
            <MenuFavoritTable />
          </div>
        </div>

        {/* Row 4: Order List - Full Width */}
        <div>
          <OrderListPesananResto />
        </div>
      </div>
    </div>
  );
};

export default DashboardResto;
