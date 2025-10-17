import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

const NavbarOperatorDapur = () => {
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
      "/dapur/resto/pesanan/masuk": "Pesanan Masuk",
      "/dapur/resto/pesanan/riwayat": "Riwayat Pesanan",
    };
    return menuTitles[path] || "Operator Dapur";
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="w-full p-3 bg-white border-b border-gray-200 flex items-center px-8 justify-between shadow-sm">
      <h1 className="text-xl font-bold text-gray-800">{pageTitle}</h1>
      <div className="flex flex-col items-end text-gray-800 leading-tight text-sm">
        <span className="font-semibold text-gray-800">Operator Dapur</span>
        <span className="text-xs">{currentDate}</span>
      </div>
    </div>
  );
};

export default NavbarOperatorDapur;
