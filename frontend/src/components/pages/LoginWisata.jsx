import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import logoUgul from "../../assets/img/logo_ugul.png";
import axios from "axios";
import {
  FaEnvelope,
  FaLock,
  FaArrowLeft,
  FaUmbrellaBeach,
  FaMountain,
  FaWater,
} from "react-icons/fa";

const LoginWisata = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [animation, setAnimation] = useState(false);
  const navigate = useNavigate();
  const emailInputRef = useRef(null);

  // Animation effect on mount
  useEffect(() => {
    setAnimation(true);
  }, []);

  // Autofocus pada email field saat halaman dimuat
  useEffect(() => {
    emailInputRef.current?.focus();
  }, []);

  // Cek email yang disimpan
  useEffect(() => {
    const rememberedEmail = sessionStorage.getItem("rememberedEmail");
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  // Fungsi redirect dibungkus dengan useCallback
  const redirectToDashboard = useCallback(
    (role) => {
      switch (role) {
        case "Admin Wisata":
          navigate("/admin/wisata/dashboard");
          break;
        case "Loket Wisata":
          navigate("/loket/dashboard");
          break;
        case "Petugas Pintu Masuk Wahana":
          navigate("/pintumasuk");
          break;
        default:
          navigate("/");
      }
    },
    [navigate]
  );

  // Cek token & redirect kalau sudah login
  useEffect(() => {
    const token = sessionStorage.getItem("accessToken");
    const role = sessionStorage.getItem("userRole");
    if (token && role) {
      redirectToDashboard(role);
    }
  }, [redirectToDashboard]);

  const validateEmail = (email) => /\S+@\S+\.\S+/.test(email);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!email || !password) {
      setError("Email dan password diperlukan.");
      setLoading(false);
      return;
    }

    if (!validateEmail(email)) {
      setError("Format email tidak valid.");
      setLoading(false);
      return;
    }

    try {
      const res = await axios.post(
        `${process.env.REACT_APP_API_URL}/login/petugas/wisata`,
        { email, password },
        { withCredentials: true }
      );

      const { accessToken, userData } = res.data;

      if (accessToken && userData) {
        // Simpan token di cookie
        document.cookie = `accessToken=${accessToken}; path=/; Secure; SameSite=Strict;`;
        document.cookie = `refreshToken=${res.data.refreshToken}; path=/; Secure; SameSite=Strict;`;

        // Simpan data user di localStorage
        sessionStorage.setItem("accessToken", accessToken);
        sessionStorage.setItem("userId", userData.idPetugas);
        sessionStorage.setItem("userRole", userData.role);
        sessionStorage.setItem("userEmail", userData.email);
        sessionStorage.setItem("userName", userData.namaPetugas);

        // Handle remember me
        if (rememberMe) {
          sessionStorage.setItem("rememberedEmail", email);
        } else {
          sessionStorage.removeItem("rememberedEmail");
        }

        // Trigger storage event manually for other components to detect the change
        window.dispatchEvent(new Event("storage"));

        redirectToDashboard(userData.role);
      } else {
        setError("Login gagal. Data tidak valid.");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err.response?.data?.msg || "Gagal login. Coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/landingpage");
  };

  return (
    <div className="flex h-screen bg-gradient-to-br from-blue-400 to-sky-600 overflow-hidden">
      {/* Left panel - decorative elements */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center">
        <div
          className={`absolute inset-0 flex flex-col items-center justify-center transform transition-all duration-1000 ${
            animation ? "translate-y-0 opacity-100" : "translate-y-10 opacity-0"
          }`}
        >
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Glass morphism background */}
            <div className="absolute left-1/2 top-1/2 transform -translate-x-1/2 -translate-y-1/2 w-4/5 h-4/5 bg-white bg-opacity-10 backdrop-filter backdrop-blur-lg rounded-3xl border border-white border-opacity-20 shadow-2xl"></div>

            {/* Animated shapes */}
            <div className="absolute -top-10 -left-10 w-60 h-60 bg-sky-300 rounded-full opacity-20 animate-blob animation-delay-2000"></div>
            <div className="absolute top-1/2 -right-20 w-80 h-80 bg-blue-300 rounded-full opacity-20 animate-blob animation-delay-4000"></div>
            <div className="absolute -bottom-20 left-1/4 w-72 h-72 bg-indigo-300 rounded-full opacity-20 animate-blob"></div>

            {/* Main content */}
            <div className="relative z-10 p-10 text-center">
              <div className="mb-8 flex justify-center">
                <div className="p-4 bg-white bg-opacity-20 backdrop-filter backdrop-blur-sm rounded-full shadow-xl">
                  <img
                    src={logoUgul}
                    alt="The Ugul Ugul Kepurun"
                    className="h-28 w-auto object-contain"
                  />
                </div>
              </div>
              <h1 className="text-5xl font-bold text-white mb-3 text-shadow">
                The Ugul-Ugul
              </h1>
              <h2 className="text-3xl font-semibold text-white mb-6 text-shadow">
                Kepurun
              </h2>
              <p className="text-xl text-white opacity-90 max-w-md mx-auto">
                Destinasi wisata alam yang menyajikan keindahan dan petualangan
                di tengah sejuknya pegunungan.
              </p>

              {/* Features */}
              <div className="mt-12 grid grid-cols-3 gap-6 text-white">
                <div className="p-5 bg-white bg-opacity-15 backdrop-filter backdrop-blur-sm rounded-xl shadow-lg border border-white border-opacity-20 transform hover:scale-105 transition-all">
                  <FaUmbrellaBeach className="mx-auto text-4xl mb-3" />
                  <p className="font-medium text-lg">Wisata Alam</p>
                </div>
                <div className="p-5 bg-white bg-opacity-15 backdrop-filter backdrop-blur-sm rounded-xl shadow-lg border border-white border-opacity-20 transform hover:scale-105 transition-all">
                  <FaMountain className="mx-auto text-4xl mb-3" />
                  <p className="font-medium text-lg">Pemandangan Indah</p>
                </div>
                <div className="p-5 bg-white bg-opacity-15 backdrop-filter backdrop-blur-sm rounded-xl shadow-lg border border-white border-opacity-20 transform hover:scale-105 transition-all">
                  <FaWater className="mx-auto text-4xl mb-3" />
                  <p className="font-medium text-lg">Suasana Sejuk</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - login form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6">
        <div
          className={`bg-white bg-opacity-95 backdrop-filter backdrop-blur-md rounded-3xl shadow-2xl p-10 w-full max-w-md transition-all duration-700 ${
            animation ? "translate-x-0 opacity-100" : "translate-x-10 opacity-0"
          }`}
        >
          <div className="flex items-center mb-8">
            <button
              onClick={handleBack}
              className="p-2 mr-4 rounded-full hover:bg-blue-50 transition-colors"
            >
              <FaArrowLeft className="text-blue-500" />
            </button>

            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg mr-3">
                <img
                  src={logoUgul}
                  alt="The Ugul Ugul Kepurun"
                  className="h-10 w-auto"
                />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-blue-800">
                  The Ugul-Ugul
                </h2>
                <p className="text-sm text-blue-600">Wisata Kepurun</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 text-sm border border-red-100 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 flex-shrink-0"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                  clipRule="evenodd"
                />
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label
                className="block text-gray-700 font-medium mb-2"
                htmlFor="email"
              >
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FaEnvelope className="text-blue-500" />
                </div>
                <input
                  id="email"
                  type="email"
                  ref={emailInputRef}
                  className="w-full pl-11 pr-4 py-3.5 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm"
                  placeholder="email@contoh.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label
                className="block text-gray-700 font-medium mb-2"
                htmlFor="password"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <FaLock className="text-blue-500" />
                </div>
                <input
                  id="password"
                  type="password"
                  className="w-full pl-11 pr-4 py-3.5 border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all shadow-sm"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-lg text-white bg-gradient-to-r from-blue-500 to-sky-600 hover:from-blue-600 hover:to-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all transform hover:scale-[1.02] ${
                loading ? "opacity-70 cursor-not-allowed" : ""
              }`}
            >
              {loading ? (
                <svg
                  className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          {/* Divider with text */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-xs text-center text-gray-500">
              © 2025 The Ugul-Ugul Kepurun. All rights reserved.
            </p>
          </div>
        </div>
      </div>

      {/* Add some CSS for animations */}
      <style jsx>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        .text-shadow {
          text-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
      `}</style>
    </div>
  );
};

export default LoginWisata;
