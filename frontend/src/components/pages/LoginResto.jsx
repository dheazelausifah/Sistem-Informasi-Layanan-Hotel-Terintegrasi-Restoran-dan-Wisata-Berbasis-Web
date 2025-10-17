import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { FaEnvelope, FaLock, FaUtensils, FaArrowLeft } from "react-icons/fa";
// import secIlus from '../../assets/img/secIlus.png';
// import logoUgul from '../../assets/img/logo_ugul.png';
const LoginResto = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const emailInputRef = useRef(null);

  // Autofocus saat halaman dimuat
  useEffect(() => {
    emailInputRef.current?.focus();
  }, []);

  // Cek remembered email
  useEffect(() => {
    const rememberedEmail = localStorage.getItem("rememberedEmail");
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  // Fungsi redirect dibungkus dengan useCallback agar tidak kena warning
  const redirectToDashboard = useCallback(
    (role) => {
      switch (role) {
        case "Admin Resto":
          navigate("/admin/resto/dashboard");
          break;
        case "Kasir Resto":
          navigate("/kasir/resto/pesanan/masuk");
          break;
        case "Pelayan Resto":
          navigate("/pelayan/resto/dashboard");
          break;
        case "Operator Dapur Resto":
          navigate("/dapur/resto/pesanan/masuk");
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
        `${process.env.REACT_APP_API_URL}/login/petugas/resto`,
        { email, password },
        { withCredentials: true }
      );

      const { accessToken, userData } = res.data;

      if (accessToken && userData) {
        // Simpan token di cookie (simulasi)
        document.cookie = `accessToken=${accessToken}; path=/; Secure; SameSite=Strict;`;
        document.cookie = `refreshToken=${res.data.refreshToken}; path=/; Secure; SameSite=Strict;`;
        sessionStorage.setItem("accessToken", accessToken);
        sessionStorage.setItem("userId", userData.idPetugas);
        sessionStorage.setItem("userRole", userData.role);
        sessionStorage.setItem("userEmail", userData.email);
        sessionStorage.setItem("userName", userData.namaPetugas);

        if (rememberMe) {
          localStorage.setItem("rememberedEmail", email);
        } else {
          localStorage.removeItem("rememberedEmail");
        }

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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-cyan-100 flex items-center justify-center p-2 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-10 left-10 w-40 h-40 bg-gradient-to-r from-blue-200/30 to-cyan-200/30 rounded-full blur-2xl animate-pulse"></div>
        <div className="absolute bottom-10 right-10 w-48 h-48 bg-gradient-to-r from-indigo-200/30 to-blue-200/30 rounded-full blur-2xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-gradient-to-r from-blue-100/20 to-indigo-100/20 rounded-full blur-2xl animate-pulse delay-500"></div>
      </div>

      <div className="relative w-full max-w-4xl mx-auto">
        <div className="bg-white/90 backdrop-blur-2xl rounded-2xl shadow-xl overflow-hidden border border-white/30">
          <div className="flex flex-col md:flex-row min-h-[500px]">
            {/* Left Side - Branding */}
            <div className="md:w-1/2 bg-gradient-to-br from-blue-700 via-indigo-600 to-cyan-700 p-10 flex flex-col justify-center items-center text-white relative">
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-10 translate-x-10"></div>
              <div className="absolute bottom-0 left-0 w-20 h-20 bg-white/10 rounded-full translate-y-10 -translate-x-10"></div>

              {/* Logo */}
              <div className="text-center mb-10 z-10">
                <div className="bg-white/20 p-4 rounded-full mb-4 mx-auto w-20 h-20 flex items-center justify-center">
                  <FaUtensils className="text-3xl text-white" />
                </div>
                <h1 className="text-2xl font-bold mb-1">Sistem Restoran</h1>
                <p className="text-sm text-white/80">The Ugul-Ugul Kepurun</p>
              </div>

              {/* Welcome Text */}
              <div className="text-center z-10 mb-6">
                <h2 className="text-3xl font-bold mb-3">
                  Selamat <span className="text-cyan-200">Datang!</span>
                </h2>
                <p className="text-sm text-white/90 max-w-xs">
                  Pelayan, Kasir, dan Dapur, Terhubung dalam satu platform
                </p>
              </div>
            </div>

            {/* Right Side - Login Form */}
            <div className="md:w-1/2 p-8 flex flex-col justify-center bg-white/50 backdrop-blur-sm">
              <div className="max-w-sm mx-auto w-full">
                {/* Header */}
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-800">
                    Login Sistem
                  </h3>
                  <p className="text-sm text-gray-600">
                    Masukkan Email & Password Anda
                  </p>
                  <div className="w-12 h-1 bg-gradient-to-r from-blue-500 to-cyan-500 mx-auto mt-2 rounded-full"></div>
                </div>

                {/* Error Alert */}
                {error && (
                  <div className="bg-red-100 border-l-4 border-red-500 p-3 mb-5 rounded shadow-sm text-sm text-red-700">
                    {error}
                  </div>
                )}

                {/* Login Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="group">
                    <label
                      htmlFor="email"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Email
                    </label>
                    <div className="relative">
                      <FaEnvelope className="absolute left-3 top-3 text-gray-400" />
                      <input
                        ref={emailInputRef}
                        type="email"
                        id="email"
                        className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-300 bg-white/70 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
                        placeholder="nama@restaurant.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <div className="group">
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-gray-700 mb-1"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <FaLock className="absolute left-3 top-3 text-gray-400" />
                      <input
                        type="password"
                        id="password"
                        className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-300 bg-white/70 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
                        placeholder="Masukkan password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="off"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-2 rounded-lg font-semibold text-white text-sm transition-transform ${
                      loading
                        ? "bg-gray-400 cursor-not-allowed scale-95"
                        : "bg-gradient-to-r from-blue-600 via-indigo-500 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 hover:shadow-md hover:scale-105 active:scale-95"
                    }`}
                  >
                    {loading ? (
                      <div className="flex justify-center items-center">
                        <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                        Loading...
                      </div>
                    ) : (
                      "Masuk ke Sistem"
                    )}
                  </button>

                  <div className="text-center mt-4">
                    <button
                      type="button"
                      onClick={handleBack}
                      className="text-sm text-gray-600 hover:text-blue-600 flex items-center justify-center"
                    >
                      <FaArrowLeft className="mr-2 text-xs" />
                      Kembali ke Halaman Utama
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginResto;
