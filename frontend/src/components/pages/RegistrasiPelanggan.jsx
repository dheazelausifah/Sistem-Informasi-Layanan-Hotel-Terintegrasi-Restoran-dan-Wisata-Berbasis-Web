import { useState, useRef, useEffect } from "react";
import { Eye, EyeOff, User, Phone, Mail, Lock, ArrowRight } from "lucide-react";

const RegistrasiPelanggan = () => {
  const [namaPelanggan, setNamaPelanggan] = useState("");
  const [nomorTelepon, setNomorTelepon] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [animation, setAnimation] = useState(false);
  const namaInputRef = useRef(null);

  // Efek animasi saat komponen dimuat
  useEffect(() => {
    setAnimation(true);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      // Validasi input
      if (!namaPelanggan || !email || !password) {
        throw new Error("Nama, email, dan password wajib diisi");
      }

      // Data untuk dikirim ke API
      const userData = {
        namaPelanggan,
        nomorTelepon,
        email,
        password,
      };

      console.log("Mengirim data registrasi:", userData);

      // Implementasi fetch API sebenarnya - menggunakan URL endpoint yang benar
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/registerpelanggan`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(userData),
        }
      );

      const data = await response.json();
      console.log("Respon dari server:", data);

      if (!response.ok) {
        throw new Error(data.message || "Terjadi kesalahan saat registrasi");
      }

      // Tampilkan ID Pelanggan yang dibuat
      console.log("Registrasi berhasil! ID Pelanggan:", data.idPelanggan);

      // Reset form setelah berhasil dan menampilkan ID yang dibuat oleh buatIdPelangganBaru
      setSuccess(`Registrasi berhasil!`);
      setNamaPelanggan("");
      setNomorTelepon("");
      setEmail("");
      setPassword("");

      // Tampilkan notifikasi ID baru
      console.log(
        "ID Pelanggan baru dari buatIdPelangganBaru:",
        data.idPelanggan
      );
    } catch (err) {
      console.error("Error saat registrasi:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-8 px-4">
      <div
        className={`flex flex-col w-full max-w-md mx-auto transition-all duration-700 transform ${
          animation ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
        }`}
      >
        {/* Header Section */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-8 rounded-t-xl shadow-lg">
          <div className="flex items-center justify-center mb-4">
            <div className="h-16 w-16 rounded-full bg-white/20 flex items-center justify-center">
              <User size={32} className="text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold mb-2 text-center">
            Selamat datang
          </h1>
          <p className="text-lg text-center">di The ugul-ugul kepurun!</p>
          <p className="mt-2 text-center text-blue-100">
            Daftar sekarang untuk pengalaman seru dan tak terlupakan.
          </p>
        </div>

        {/* Form Section */}
        <div className="bg-white p-8 rounded-b-xl shadow-lg">
          <div className="space-y-5">
            {error && (
              <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded animate-pulse">
                <div className="flex items-center">
                  <svg
                    className="h-5 w-5 mr-2"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <p>{error}</p>
                </div>
              </div>
            )}

            {success && (
              <div className="bg-green-100 border-l-4 border-green-500 text-green-700 p-4 rounded animate-pulse">
                <div className="flex items-center">
                  <svg
                    className="h-5 w-5 mr-2"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <p>{success}</p>
                </div>
              </div>
            )}

            <div className="group">
              <label
                className="block text-gray-700 font-medium mb-2 transition-all"
                htmlFor="namaPelanggan"
              >
                Nama
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User
                    size={18}
                    className="text-gray-400 group-hover:text-blue-500 transition-colors duration-200"
                  />
                </div>
                <input
                  id="namaPelanggan"
                  type="text"
                  ref={namaInputRef}
                  placeholder="Masukkan Nama Anda"
                  value={namaPelanggan}
                  onChange={(e) => setNamaPelanggan(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                />
              </div>
            </div>

            <div className="group">
              <label
                className="block text-gray-700 font-medium mb-2"
                htmlFor="nomorTelepon"
              >
                No. Telepon
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Phone
                    size={18}
                    className="text-gray-400 group-hover:text-blue-500 transition-colors duration-200"
                  />
                </div>
                <input
                  id="nomorTelepon"
                  type="tel"
                  placeholder="Masukkan No. Telepon Anda"
                  value={nomorTelepon}
                  onChange={(e) => setNomorTelepon(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                />
              </div>
            </div>

            <div className="group">
              <label
                className="block text-gray-700 font-medium mb-2"
                htmlFor="email"
              >
                Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail
                    size={18}
                    className="text-gray-400 group-hover:text-blue-500 transition-colors duration-200"
                  />
                </div>
                <input
                  id="email"
                  type="email"
                  placeholder="Masukkan Email Anda"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                />
              </div>
            </div>

            <div className="group">
              <label
                className="block text-gray-700 font-medium mb-2"
                htmlFor="password"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock
                    size={18}
                    className="text-gray-400 group-hover:text-blue-500 transition-colors duration-200"
                  />
                </div>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan Kata Sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-blue-500 transition-colors duration-200"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white py-3 px-6 rounded-lg font-medium transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <svg
                    className="animate-spin h-5 w-5 text-white"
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
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <span>Daftar</span>
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </div>

          <div className="text-center mt-6">
            <p className="text-gray-600">
              Sudah Punya Akun?
              <a
                href="/loginPelanggan"
                className="text-blue-600 hover:text-blue-800 font-medium ml-1 hover:underline transition-all duration-200"
              >
                Buka disini
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegistrasiPelanggan;
