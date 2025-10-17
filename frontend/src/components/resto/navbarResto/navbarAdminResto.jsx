// components/NavbarAdmin.jsx
import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const NavbarAdminResto = () => {
  const [currentDate, setCurrentDate] = useState("");
  const location = useLocation();

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatted = now.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }) + " | " + now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      setCurrentDate(formatted);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Judul dinamis berdasarkan pathname
  const getPageTitle = (path) => {
    const menuTitles = {
      "/admin/resto/menu": "Data Menu Resto",
      "/admin/resto/meja": "Data Meja Resto",
      "/admin/laporan/penjualan": "Laporan Penjualan",
      "/admin/resto/petugas": "Data Petugas Resto",
      "/admin/resto/pelanggan": "Data Pelanggan Resto",
      "/admin/dashboard": "Dashboard Admin",
      "/admin/resto/laporan": "Laporan Transaksi",
      "/admin/resto/laporan/menu/favorit": "Menu Favorit",
    };
    return menuTitles[path] || "Admin Resto";
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="w-full px-6 py-4 bg-white border-b border-gray-200 flex items-center justify-between shadow-sm">
      <div className="flex items-center">
        <h1 className="text-2xl font-bold text-gray-800">{pageTitle}</h1>
      </div>
      
      {/* Info Admin dan Waktu */}
      <div className="flex items-center space-x-4">        
        {/* Info Admin */}
        <div className="flex flex-col items-end text-gray-800 leading-tight">
          <span className="text-sm font-semibold text-gray-800">Admin Resto</span>
          <span className="text-xs text-gray-500">{currentDate}</span>
        </div>
        
        {/* Avatar Admin (Optional) */}
        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center">
          <span className="text-white font-semibold text-sm">A</span>
        </div>
      </div>
    </div>
  );
};

export default NavbarAdminResto;