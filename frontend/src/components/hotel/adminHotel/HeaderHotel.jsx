import { useState, useEffect } from "react";
import { FaUserCircle } from "react-icons/fa";
import logo from "../../../assets/img/logo.png";


const HeaderHotel = () => {
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    const formatDate = (date) => {
        return new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            day: "2-digit",
            month: "long",
            year: "numeric",
        }).format(date);
    };

    return (
        <div className="fixed top-0 left-0 w-full bg-[#A3C3E1] shadow-md flex items-center justify-between px-6 h-16 z-50">
            {/* Logo dan Nama Hotel */}
            <div className="flex items-center space-x-4">
                <img src={logo} alt="Hotel Logo" className="h-14 w-14" /> {/* Logo diperbesar */}
                <h1 className="text-2xl text-gray-800 font-bold" style={{ fontFamily: "'Abril Fatface', serif" }}>
                    HOTEL UGUL-UGUL
                </h1>
            </div>


            {/* Profil User */}
            <div className="flex items-center space-x-3">
                <div className="text-right">
                    <p className="font-bold text-gray-700">Admin</p>
                    <p className="text-sm text-gray-500">{formatDate(currentTime)}</p>
                </div>
                <FaUserCircle className="text-4xl text-gray-700" />
            </div>
        </div>
    );
};

export default HeaderHotel;
