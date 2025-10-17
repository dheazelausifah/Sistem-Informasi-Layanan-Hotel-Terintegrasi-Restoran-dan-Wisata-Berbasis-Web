import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  AlertCircle,
  CheckCircle,
  Clock,
  Utensils,
  Wifi,
  Car,
  Building2,
  Star,
  Shield,
  Coffee,
} from "lucide-react";

export default function HotelLoginPage() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Navigation function untuk redirect
  const navigate = (path) => {
    console.log(`Redirecting to: ${path}`);
    window.location.href = path; // Redirect nyata
  };

  const emailInputRef = useRef(null);

  // Autofocus saat halaman dimuat
  useEffect(() => {
    emailInputRef.current?.focus();
  }, []);

  // Cek remembered email
  useEffect(() => {
    try {
      const rememberedEmail = localStorage.getItem("rememberedEmailHotel");
      if (rememberedEmail) {
        setFormData((prev) => ({
          ...prev,
          email: rememberedEmail,
          rememberMe: true,
        }));
      }
    } catch (error) {
      console.log("LocalStorage not available:", error.message);
    }
  }, []);

  // Fungsi redirect berdasarkan role
  const redirectToDashboard = useCallback((role) => {
    switch (role) {
      case "Admin Hotel":
        navigate("http://sistemugul.my.id/admin/hotel/dashboard");
        break;
      case "Resepsionis Hotel":
        navigate("http://sistemugul.my.id/resepsionis/hotel/dashboard");
        break;
      default:
        navigate("/");
    }
  }, []);

  // Cek token & redirect kalau sudah login
  useEffect(() => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const role = sessionStorage.getItem("userRole");
      if (token && role) {
        console.log("User already logged in, redirecting...");
        redirectToDashboard(role);
      }
    } catch (error) {
      console.log("SessionStorage not available:", error.message);
    }
  }, [redirectToDashboard]);

  const validateEmail = (email) => /\S+@\S+\.\S+/.test(email);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    console.log("Login attempt started", { email: formData.email });

    setError("");
    setSuccess("");
    setLoading(true);

    if (!formData.email || !formData.password) {
      setError("Email dan password diperlukan.");
      setLoading(false);
      return;
    }

    if (!validateEmail(formData.email)) {
      setError("Format email tidak valid.");
      setLoading(false);
      return;
    }

    try {
      console.log(
        "Sending request to:",
        `${process.env.REACT_APP_API_URL}/login/petugas/hotel`
      );

      // Simulasi API call - dalam implementasi nyata gunakan axios
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/login/petugas/hotel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
          }),
        }
      );

      console.log("Response status:", response.status);

      const res = await response.json();
      console.log("Response data:", res);

      if (!response.ok) {
        throw new Error(res.msg || `HTTP Error: ${response.status}`);
      }

      const { accessToken, userData } = res;

      if (accessToken && userData) {
        console.log("Login successful:", userData);

        // Simpan token di cookie (simulasi)
        document.cookie = `accessToken=${accessToken}; path=/; Secure; SameSite=Strict;`;
        if (res.refreshToken) {
          document.cookie = `refreshToken=${res.refreshToken}; path=/; Secure; SameSite=Strict;`;
        }

        // Note: sessionStorage tidak tersedia di Claude artifacts, tapi bisa digunakan di environment nyata
        try {
          sessionStorage.setItem("accessToken", accessToken);
          sessionStorage.setItem("userId", userData.idPetugas);
          sessionStorage.setItem("userRole", userData.role);
          sessionStorage.setItem("userEmail", userData.email);
          sessionStorage.setItem("userName", userData.nama);
          console.log("Data saved to sessionStorage");
        } catch (error) {
          console.log("SessionStorage not available:", error.message);
        }

        if (formData.rememberMe) {
          try {
            localStorage.setItem("rememberedEmailHotel", formData.email);
          } catch (error) {
            console.log("LocalStorage not available:", error.message);
          }
        } else {
          try {
            localStorage.removeItem("rememberedEmailHotel");
          } catch (error) {
            console.log("LocalStorage not available:", error.message);
          }
        }

        setSuccess("Login berhasil! Mengalihkan ke dashboard...");
        setTimeout(() => {
          redirectToDashboard(userData.role);
        }, 1500);
      } else {
        setError("Login gagal. Data tidak valid dari server.");
      }
    } catch (err) {
      console.error("Login error:", err);

      // Handle specific errors
      if (err.name === "TypeError" && err.message.includes("fetch")) {
        setError(
          "Tidak dapat terhubung ke server. Pastikan server berjalan di localhost:5000"
        );
      } else if (err.message.includes("HTTP Error: 401")) {
        setError("Email atau password salah.");
      } else if (err.message.includes("HTTP Error: 500")) {
        setError("Server error. Silakan coba lagi nanti.");
      } else {
        setError(err.message || "Gagal login. Coba lagi.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    navigate("/landingpage");
  };

  return (
    <div className="min-h-screen bg-[#A3C3E1] flex items-center justify-center p-4">
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-32 h-32 bg-gradient-to-r from-blue-400 to-blue-300 opacity-15 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-24 h-24 bg-gradient-to-r from-indigo-400 to-purple-400 opacity-20 rounded-full blur-2xl"></div>
        <div className="absolute top-1/2 left-1/6 w-16 h-16 bg-white opacity-10 rounded-full blur-xl"></div>
        <div className="absolute bottom-1/3 right-1/6 w-20 h-20 bg-gradient-to-r from-blue-300 to-indigo-300 opacity-15 rounded-full blur-2xl animate-pulse"></div>
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-3xl mx-auto bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl overflow-hidden border border-white/20">
        <div className="flex flex-col lg:flex-row min-h-[500px]">
          {/* Left Side - Hotel Branding */}
          <div className="lg:w-1/2 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 lg:p-8 flex flex-col justify-center relative overflow-hidden">
            {/* Floating Background Elements */}
            <div className="absolute inset-0">
              <div className="absolute top-16 right-16 w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <Building2 size={20} className="text-white/60" />
              </div>
              <div className="absolute bottom-20 left-16 w-10 h-10 bg-white/15 rounded-xl flex items-center justify-center backdrop-blur-sm">
                <Star size={16} className="text-white/50" />
              </div>
              <div className="absolute top-1/3 right-8 w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center backdrop-blur-sm">
                <Shield size={14} className="text-white/40" />
              </div>
            </div>

            <div className="relative z-10 text-white">
              {/* Hotel Logo */}
              <div className="mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-3xl flex items-center justify-center mb-4 shadow-xl relative">
                  <Building2 size={28} className="text-white" />
                  <div className="absolute -top-1 -right-1 w-5 h-5 bg-gradient-to-br from-yellow-400 to-amber-400 rounded-full flex items-center justify-center">
                    <Star size={10} className="text-white" />
                  </div>
                </div>

                <h1 className="text-3xl font-bold mb-2 tracking-tight">
                  Sistem Hotel
                </h1>
                <h2 className="text-xl font-semibold text-blue-200 mb-4">
                  The Ugul-Ugul
                </h2>

                <div className="space-y-2">
                  <p className="text-lg text-blue-100 font-medium">
                    Penginapan Kepurun Pawana Indonesia
                  </p>
                  <p className="text-sm text-blue-200 opacity-90 leading-relaxed">
                    Pengalaman menginap terbaik dengan layanan berkualitas
                    tinggi dan fasilitas modern
                  </p>
                </div>
              </div>

              {/* Features Grid */}
              <div className="grid grid-cols-2 gap-2">
                <div className="flex items-center bg-white/15 rounded-xl p-2.5 backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all">
                  <div className="w-8 h-8 bg-blue-400/30 rounded-lg flex items-center justify-center mr-2">
                    <Clock className="w-4 h-4 text-blue-200" />
                  </div>
                  <div>
                    <div className="font-semibold text-xs">
                      Resepsionis 24 Jam
                    </div>
                    <div className="text-xs opacity-80">
                      Layanan sepanjang waktu
                    </div>
                  </div>
                </div>

                <div className="flex items-center bg-white/15 rounded-xl p-2.5 backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all">
                  <div className="w-8 h-8 bg-blue-400/30 rounded-lg flex items-center justify-center mr-2">
                    <Coffee className="w-4 h-4 text-blue-200" />
                  </div>
                  <div>
                    <div className="font-semibold text-xs">Room Service</div>
                    <div className="text-xs opacity-80">
                      Layanan kamar premium
                    </div>
                  </div>
                </div>

                <div className="flex items-center bg-white/15 rounded-xl p-2.5 backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all">
                  <div className="w-8 h-8 bg-blue-400/30 rounded-lg flex items-center justify-center mr-2">
                    <Wifi className="w-4 h-4 text-blue-200" />
                  </div>
                  <div>
                    <div className="font-semibold text-xs">WiFi Gratis</div>
                    <div className="text-xs opacity-80">
                      Internet cepat & stabil
                    </div>
                  </div>
                </div>

                <div className="flex items-center bg-white/15 rounded-xl p-2.5 backdrop-blur-sm border border-white/20 hover:bg-white/20 transition-all">
                  <div className="w-8 h-8 bg-blue-400/30 rounded-lg flex items-center justify-center mr-2">
                    <Car className="w-4 h-4 text-blue-200" />
                  </div>
                  <div>
                    <div className="font-semibold text-xs">Parkir Gratis</div>
                    <div className="text-xs opacity-80">Area parkir luas</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Login Form */}
          <div className="lg:w-1/2 p-6 lg:p-8 flex items-center justify-center">
            <div className="w-full max-w-sm">
              {/* Header Section */}
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl mb-4 shadow-lg">
                  <User className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  Selamat Datang
                </h2>
              </div>

              {/* Alert Messages */}
              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
                  <div className="flex items-center">
                    <AlertCircle className="w-4 h-4 text-red-500 mr-2" />
                    <span className="text-red-700 text-sm font-medium">
                      {error}
                    </span>
                  </div>
                </div>
              )}

              {success && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-xl">
                  <div className="flex items-center">
                    <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
                    <span className="text-green-700 text-sm font-medium">
                      {success}
                    </span>
                  </div>
                </div>
              )}

              {/* Login Form */}
              <div className="space-y-4">
                {/* Email Input */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-gray-700">
                    Email Address
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Mail className="h-4 w-4 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    </div>
                    <input
                      ref={emailInputRef}
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-3 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 text-gray-900 placeholder-gray-500 text-sm"
                      placeholder="admin@theugulugul.com"
                      disabled={loading}
                      autoComplete="off"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-gray-700">
                    Password
                  </label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 text-gray-900 placeholder-gray-500 text-sm"
                      placeholder="Masukkan password Anda"
                      disabled={loading}
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-gray-400 hover:text-indigo-500 transition-colors" />
                      ) : (
                        <Eye className="h-4 w-4 text-gray-400 hover:text-indigo-500 transition-colors" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Remember Me */}
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    id="rememberMe"
                    checked={formData.rememberMe}
                    onChange={handleInputChange}
                    className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                    disabled={loading}
                  />
                  <label
                    htmlFor="rememberMe"
                    className="ml-2 block text-sm text-gray-700"
                  >
                    Ingat email saya
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-bold py-3 px-4 rounded-xl transition-all duration-200 transform hover:scale-[1.02] hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center text-sm"
                >
                  {loading ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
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
                      Memproses...
                    </>
                  ) : (
                    "Masuk"
                  )}
                </button>

                {/* Back Button */}
                <button
                  type="button"
                  className="w-full flex items-center justify-center text-gray-500 hover:text-indigo-600 py-2 transition-colors text-sm font-medium rounded-xl hover:bg-gray-50"
                  onClick={handleBack}
                >
                  <ArrowLeft className="w-3 h-3 mr-1" />
                  Kembali ke halaman utama
                </button>
              </div>

              {/* Footer */}
              <div className="mt-6 text-center">
                <p className="text-xs text-gray-500">
                  Hotel Management System v3.0 • Secure & Reliable
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
