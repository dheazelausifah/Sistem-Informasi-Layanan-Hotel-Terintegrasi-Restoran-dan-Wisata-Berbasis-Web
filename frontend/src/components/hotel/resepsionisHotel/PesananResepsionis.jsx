import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  FaTrash,
  FaPlus,
  FaMinus,
  FaClock,
  FaUtensils,
  FaBed,
  FaUserFriends,
  FaShoppingCart,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import Header from "./HeaderResepsionis";
import SidebarResepsionis from "./SidebarResepsionis";
import CustomAlert from "./CustomAlert";

// Format currency in Indonesian Rupiah format
const formatRupiah = (amount) => {
  if (!amount) return "Rp 0";
  return `Rp ${parseFloat(amount).toLocaleString("id-ID")}`;
};

const PesananResepsionis = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(1);
  const [typeKamarOptions, setTypeKamarOptions] = useState([]);
  const [availableRooms, setAvailableRooms] = useState({});
  const [selectedTypeKamar, setSelectedTypeKamar] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [isBookingForOthers, setIsBookingForOthers] = useState(false);
  const [menus, setMenus] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [bookingComplete, setBookingComplete] = useState(false);
  const [bookingNumber, setBookingNumber] = useState("");
  const [daftarPesanan, setDaftarPesanan] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [breakfastItems, setBreakfastItems] = useState([]);
  const [dinnerItems, setDinnerItems] = useState([]);
  const [includeOptions, setIncludeOptions] = useState({
    includeBreakfast: false,
    includeDinner: false,
    pesanMenuLainResto: false,
    sendToRestaurant: false,
  });
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [formErrors, setFormErrors] = useState({});

  // TAMBAHKAN STATE YANG HILANG:
  const [filteredMenus, setFilteredMenus] = useState([]);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    // Tamu data
    namaTamu: "",
    nomorTeleponTamu: "",
    emailTamu: "",

    // Pemesan data
    namaPemesan: "",
    nomorTeleponPemesan: "",
    emailPemesan: "",

    // Booking details
    tanggalCheckin: "",
    tanggalCheckout: "",
    jumlahTamu: 1,
    asalBooking: "Resepsionis",
    jamKedatangan: "",
    catatanTambahan: "",

    // Payment details
    nominalBayar: 0,

    // Menu - PERBAIKAN: Ubah jumlahItemPesan menjadi jumlahItem untuk konsistensi
    paketSarapan: "",
    catatanSarapan: "",
    waktuMakanMalam: "",
    paketMakanMalam: "",
    catatanMakanMalam: "",
    kategoriMenu: "",
    jenisMenu: "",
    pilihMenu: "",
    jumlahItem: 1, // PERBAIKAN: konsisten dengan handleTambahKePesanan
    jamKehadiran: "",
    catatanPesanan: "",
    jumlahPesanKamar: "",
  });

  // Alert state
  const [alertState, setAlertState] = useState({
    isOpen: false,
    title: "",
    message: "",
    icon: "info",
    onConfirm: null,
  });

  // Show alert helper function
  const showAlert = (title, message, icon = "info", onConfirm = null) => {
    setAlertState({
      isOpen: true,
      title,
      message,
      icon,
      onConfirm,
    });
  };

  const fetchMenus = async () => {
    try {
      console.log("Starting fetchMenus...");
      setIsLoading(true);
      setError(""); // Reset error

      // Fetch all menus
      const res = await axios.get(`${process.env.REACT_APP_API_URL}/menu`);
      console.log("API Response:", res);
      console.log("Response data:", res.data);
      console.log("Response status:", res.status);

      if (res.data.success && Array.isArray(res.data.data)) {
        const menuData = res.data.data;
        console.log("Menu data received:", menuData);
        console.log("Menu data length:", menuData.length);

        // PERBAIKAN: Pastikan data menu tidak kosong
        if (menuData.length === 0) {
          console.warn("Menu data is empty from API");
          setError("Data menu kosong");
          // Tampilkan alert ke user
          showAlert(
            "Peringatan",
            "Data menu tidak tersedia. Silakan hubungi administrator.",
            "warning"
          );
          return;
        }

        setMenus(menuData);
        // PERBAIKAN: Set filteredMenus dengan semua menu sebagai default
        setFilteredMenus(menuData);

        // Debug: Tampilkan semua kategori yang ada
        const allCategories = [
          ...new Set(menuData.map((menu) => menu.kategoriMenu)),
        ];
        console.log("All available categories:", allCategories);

        // Filter breakfast items - lebih fleksibel dalam pengecekan
        const breakfast = menuData.filter((menu) => {
          const kategori = menu.kategoriMenu
            ? menu.kategoriMenu.toLowerCase()
            : "";
          console.log(
            "Checking breakfast menu:",
            menu.namaMenu,
            "kategori:",
            kategori
          );

          return (
            kategori.includes("sarapan") ||
            kategori.includes("breakfast") ||
            kategori.includes("pagi") ||
            kategori.includes("morning")
          );
        });

        // Filter dinner items
        const dinner = menuData.filter((menu) => {
          const kategori = menu.kategoriMenu
            ? menu.kategoriMenu.toLowerCase()
            : "";
          console.log(
            "Checking dinner menu:",
            menu.namaMenu,
            "kategori:",
            kategori
          );

          return (
            kategori.includes("malam") ||
            kategori.includes("dinner") ||
            kategori.includes("sore") ||
            kategori.includes("evening") ||
            kategori.includes("makan malam")
          );
        });

        console.log("Filtered breakfast items:", breakfast);
        console.log("Breakfast items count:", breakfast.length);
        console.log("Filtered dinner items:", dinner);
        console.log("Dinner items count:", dinner.length);

        setBreakfastItems(breakfast);
        setDinnerItems(dinner);

        // Alternative filtering jika tidak ada hasil
        if (breakfast.length === 0) {
          console.warn("No breakfast items found with standard filters");
          const alternativeBreakfast = menuData.filter((menu) => {
            const namaMenu = menu.namaMenu ? menu.namaMenu.toLowerCase() : "";
            return (
              namaMenu.includes("sarapan") ||
              namaMenu.includes("breakfast") ||
              namaMenu.includes("roti") ||
              namaMenu.includes("kopi") ||
              namaMenu.includes("teh")
            );
          });

          if (alternativeBreakfast.length > 0) {
            setBreakfastItems(alternativeBreakfast);
          }
        }

        if (dinner.length === 0) {
          console.warn("No dinner items found with standard filters");
          const alternativeDinner = menuData.filter((menu) => {
            const namaMenu = menu.namaMenu ? menu.namaMenu.toLowerCase() : "";
            const kategori = menu.kategoriMenu
              ? menu.kategoriMenu.toLowerCase()
              : "";

            return (
              namaMenu.includes("malam") ||
              namaMenu.includes("dinner") ||
              namaMenu.includes("sore") ||
              namaMenu.includes("nasi") ||
              namaMenu.includes("ayam") ||
              namaMenu.includes("ikan") ||
              namaMenu.includes("daging") ||
              kategori.includes("paket") ||
              kategori.includes("makanan")
            );
          });

          if (alternativeDinner.length > 0) {
            setDinnerItems(alternativeDinner);
          } else {
            // Jika masih tidak ada, ambil semua menu yang bukan breakfast
            const nonBreakfastMenus = menuData.filter((menu) => {
              const kategori = menu.kategoriMenu
                ? menu.kategoriMenu.toLowerCase()
                : "";
              const namaMenu = menu.namaMenu ? menu.namaMenu.toLowerCase() : "";

              return (
                !kategori.includes("sarapan") &&
                !kategori.includes("breakfast") &&
                !kategori.includes("pagi") &&
                !namaMenu.includes("sarapan") &&
                !namaMenu.includes("breakfast")
              );
            });

            if (nonBreakfastMenus.length > 0) {
              setDinnerItems(nonBreakfastMenus);
            }
          }
        }
      } else {
        console.error("Invalid response format or success=false:", res.data);
        const errorMsg =
          "Format data tidak sesuai atau API mengembalikan error";
        setError(errorMsg);
        showAlert("Error", errorMsg, "error");
      }
    } catch (err) {
      console.error("Error in fetchMenus:", err);
      console.error("Error response:", err.response);
      console.error("Error message:", err.message);

      const errorMessage =
        err.response?.data?.message ||
        err.message ||
        "Gagal mengambil data menu";
      setError(errorMessage);

      // PERBAIKAN: Tampilkan alert error ke user
      showAlert("Error", `Gagal memuat menu: ${errorMessage}`, "error");
    } finally {
      console.log("fetchMenus completed");
      setIsLoading(false);
    }
  };

  useEffect(() => {
    console.log("Component mounted, calling fetchMenus...");
    fetchMenus();
  }, []);

  // Fungsi untuk mendapatkan harga menu
  const getMenuPrice = (menuName) => {
    console.log("getMenuPrice called with:", menuName);

    // Cari di breakfast items
    const breakfastItem = breakfastItems.find(
      (item) => item.namaMenu === menuName
    );
    if (breakfastItem) {
      console.log("Found breakfast item:", breakfastItem);
      console.log("Breakfast item hargaMenu:", breakfastItem.hargaMenu);
      return breakfastItem.hargaMenu;
    }

    // Cari di dinner items
    const dinnerItem = dinnerItems.find((item) => item.namaMenu === menuName);
    if (dinnerItem) {
      console.log("Found dinner item:", dinnerItem);
      console.log("Dinner item hargaMenu:", dinnerItem.hargaMenu);
      return dinnerItem.hargaMenu;
    }

    // Cari di semua menus
    const menuItem = menus.find((item) => item.namaMenu === menuName);
    if (menuItem) {
      console.log("Found menu item:", menuItem);
      console.log("Menu item hargaMenu:", menuItem.hargaMenu);
      return menuItem.hargaMenu;
    }

    console.log("Menu not found:", menuName);
    return 0;
  };

  // Function to handle category/type change and fetch filtered menus
  const handleMenuFilterChange = (e) => {
    const { name, value } = e.target;
    console.log(`Filter changed: ${name} = ${value}`);

    setFormData((prev) => {
      const newData = {
        ...prev,
        [name]: value,
      };

      // Reset pilihan menu ketika filter berubah
      if (name === "kategoriMenu" || name === "jenisMenu") {
        newData.pilihMenu = "";
      }

      // Reset jenis menu ketika kategori berubah
      if (name === "kategoriMenu") {
        newData.jenisMenu = "";
      }

      return newData;
    });

    // PERBAIKAN: Gunakan setTimeout untuk memastikan state sudah terupdate
    setTimeout(() => {
      const newKategori =
        name === "kategoriMenu" ? value : formData.kategoriMenu;
      const newJenis =
        name === "jenisMenu"
          ? value
          : name === "kategoriMenu"
          ? ""
          : formData.jenisMenu;

      updateFilteredMenus(newKategori, newJenis);
    }, 0);
  };

  // Fungsi untuk update filtered menus - disesuaikan dengan struktur database
  const updateFilteredMenus = (selectedKategori, selectedJenis) => {
    console.log("Updating filtered menus:", {
      selectedKategori,
      selectedJenis,
    });
    console.log("All menus:", menus);

    // PERBAIKAN: Pastikan menus tidak kosong
    if (!menus || menus.length === 0) {
      console.warn("Menus array is empty, cannot filter");
      setFilteredMenus([]);
      return;
    }

    let filtered = [...menus];

    // Filter berdasarkan kategori
    if (selectedKategori) {
      filtered = filtered.filter((menu) => {
        const kategoriMenu = menu.kategoriMenu ? menu.kategoriMenu.trim() : "";
        const selectedKat = selectedKategori.trim();

        console.log(
          `Checking kategori: ${menu.namaMenu} - "${kategoriMenu}" === "${selectedKat}"?`
        );

        const isMatch =
          kategoriMenu.toLowerCase() === selectedKat.toLowerCase();
        console.log(`Match result: ${isMatch}`);

        return isMatch;
      });
      console.log(
        "After kategori filter:",
        filtered.map((m) => ({ nama: m.namaMenu, kategori: m.kategoriMenu }))
      );
    }

    // Filter berdasarkan jenis menu
    if (selectedJenis) {
      filtered = filtered.filter((menu) => {
        const jenisMenu = menu.jenisMenu
          ? menu.jenisMenu.toLowerCase().trim()
          : "";
        const namaMenu = menu.namaMenu
          ? menu.namaMenu.toLowerCase().trim()
          : "";
        const selectedJen = selectedJenis.toLowerCase().trim();

        console.log(
          `Checking jenis: ${menu.namaMenu} - jenis: "${jenisMenu}", nama: "${namaMenu}"`
        );

        let isMatch = false;

        if (selectedJen === "makanan") {
          isMatch =
            jenisMenu === "makanan" ||
            jenisMenu.includes("makanan") ||
            (jenisMenu === "" &&
              (namaMenu.includes("nasi") ||
                namaMenu.includes("ayam") ||
                namaMenu.includes("ikan") ||
                namaMenu.includes("daging") ||
                namaMenu.includes("soto") ||
                namaMenu.includes("gado") ||
                namaMenu.includes("bakso") ||
                namaMenu.includes("mie") ||
                namaMenu.includes("pizza") ||
                namaMenu.includes("burger") ||
                namaMenu.includes("gudeg") ||
                namaMenu.includes("pancake") ||
                namaMenu.includes("bubur") ||
                namaMenu.includes("goreng") ||
                namaMenu.includes("sate") ||
                namaMenu.includes("rendang") ||
                namaMenu.includes("sayur")));
        } else if (selectedJen === "minuman") {
          isMatch =
            jenisMenu === "minuman" ||
            jenisMenu.includes("minuman") ||
            (jenisMenu === "" &&
              (namaMenu.includes("kopi") ||
                namaMenu.includes("teh") ||
                namaMenu.includes("jus") ||
                namaMenu.includes("air") ||
                namaMenu.includes("soda") ||
                namaMenu.includes("cola") ||
                namaMenu.includes("coffee") ||
                namaMenu.includes("tea") ||
                namaMenu.includes("juice") ||
                namaMenu.includes("drink") ||
                namaMenu.includes("lemon") ||
                namaMenu.includes("susu") ||
                namaMenu.includes("milk")));
        } else if (
          selectedJen === "makananminuman" ||
          selectedJen === "makanan & minuman"
        ) {
          isMatch =
            (jenisMenu.includes("makanan") && jenisMenu.includes("minuman")) ||
            jenisMenu.includes("paket") ||
            jenisMenu.includes("combo") ||
            jenisMenu.includes("set") ||
            namaMenu.includes("paket") ||
            namaMenu.includes("set") ||
            namaMenu.includes("combo");
        } else {
          isMatch = jenisMenu === selectedJen;
        }

        console.log(`Jenis match result for ${menu.namaMenu}: ${isMatch}`);
        return isMatch;
      });
      console.log(
        "After jenis filter:",
        filtered.map((m) => ({ nama: m.namaMenu, jenis: m.jenisMenu }))
      );
    }

    setFilteredMenus(filtered);
    console.log(
      "Final filtered menus:",
      filtered.map((m) => ({
        nama: m.namaMenu,
        kategori: m.kategoriMenu,
        jenis: m.jenisMenu,
      }))
    );
  };

  // Fungsi untuk mendapatkan jenis menu yang tersedia berdasarkan kategori
  const getAvailableJenisMenu = (selectedKategori) => {
    if (!menus || menus.length === 0 || !selectedKategori) return [];

    const filteredByKategori = menus.filter((menu) => {
      const kategoriMenu = menu.kategoriMenu ? menu.kategoriMenu.trim() : "";
      const selectedKat = selectedKategori.trim();

      return kategoriMenu.toLowerCase() === selectedKat.toLowerCase();
    });

    console.log(
      "Filtered by kategori for jenis detection:",
      filteredByKategori.map((m) => ({
        nama: m.namaMenu,
        kategori: m.kategoriMenu,
      }))
    );

    const jenisSet = new Set();

    filteredByKategori.forEach((menu) => {
      const jenisMenu = menu.jenisMenu
        ? menu.jenisMenu.toLowerCase().trim()
        : "";
      const namaMenu = menu.namaMenu ? menu.namaMenu.toLowerCase().trim() : "";

      if (jenisMenu) {
        if (jenisMenu === "makanan" || jenisMenu.includes("makanan")) {
          jenisSet.add("makanan");
        }
        if (jenisMenu === "minuman" || jenisMenu.includes("minuman")) {
          jenisSet.add("minuman");
        }
        if (
          jenisMenu.includes("paket") ||
          jenisMenu.includes("combo") ||
          jenisMenu.includes("set") ||
          (jenisMenu.includes("makanan") && jenisMenu.includes("minuman"))
        ) {
          jenisSet.add("makananMinuman");
        }
      } else {
        if (
          namaMenu.includes("kopi") ||
          namaMenu.includes("teh") ||
          namaMenu.includes("jus") ||
          namaMenu.includes("juice") ||
          namaMenu.includes("drink") ||
          namaMenu.includes("air") ||
          namaMenu.includes("soda") ||
          namaMenu.includes("cola") ||
          namaMenu.includes("susu")
        ) {
          jenisSet.add("minuman");
        } else if (
          namaMenu.includes("paket") ||
          namaMenu.includes("set") ||
          namaMenu.includes("combo")
        ) {
          jenisSet.add("makananMinuman");
        } else {
          jenisSet.add("makanan");
        }
      }
    });

    const availableJenis = Array.from(jenisSet);
    console.log(
      "Available jenis for kategori",
      selectedKategori,
      ":",
      availableJenis
    );

    return availableJenis;
  };

  // Fungsi untuk handle tambah ke pesanan - DIPERBAIKI
  const handleTambahKePesanan = () => {
    console.log("=== DEBUG TAMBAH KE PESANAN ===");
    console.log("formData.pilihMenu:", formData.pilihMenu);
    console.log("formData.jumlahItemPesan:", formData.jumlahItemPesan); // Sesuaikan nama field
    console.log("All menus length:", menus?.length || 0);
    console.log("Filtered menus length:", filteredMenus?.length || 0);

    // PERBAIKAN: Validasi data menus terlebih dahulu
    if (!menus || menus.length === 0) {
      console.error("Data menu tidak tersedia");
      alert("Error: Data menu tidak tersedia. Silakan refresh halaman.");
      return;
    }

    // Validasi input
    if (!formData.pilihMenu) {
      alert("Pilih menu terlebih dahulu");
      return;
    }

    if (!formData.jumlahItemPesan || formData.jumlahItemPesan < 1) {
      alert("Jumlah item harus minimal 1");
      return;
    }

    // PERBAIKAN: Cari menu dengan berbagai cara
    let selectedMenu = null;

    // Cara 1: Cari di filteredMenus terlebih dahulu (karena ini yang ditampilkan ke user)
    if (filteredMenus && filteredMenus.length > 0) {
      selectedMenu = filteredMenus.find(
        (menu) => menu.namaMenu === formData.pilihMenu
      );
      console.log("Search in filteredMenus (exact match):", selectedMenu);
    }

    // Cara 2: Jika tidak ditemukan di filteredMenus, cari di semua menus
    if (!selectedMenu) {
      selectedMenu = menus.find((menu) => menu.namaMenu === formData.pilihMenu);
      console.log("Search in all menus (exact match):", selectedMenu);
    }

    // Cara 3: Case-insensitive search
    if (!selectedMenu) {
      selectedMenu = menus.find(
        (menu) =>
          menu.namaMenu?.toLowerCase() === formData.pilihMenu?.toLowerCase()
      );
      console.log("Search result (case-insensitive):", selectedMenu);
    }

    // Cara 4: Search dengan trim
    if (!selectedMenu) {
      selectedMenu = menus.find(
        (menu) =>
          menu.namaMenu?.trim().toLowerCase() ===
          formData.pilihMenu?.trim().toLowerCase()
      );
      console.log("Search result (with trim):", selectedMenu);
    }

    if (!selectedMenu) {
      console.error("Menu tidak ditemukan!");
      console.error("Pencarian untuk:", formData.pilihMenu);
      console.error(
        "Available menus:",
        menus.map((m) => m.namaMenu)
      );
      console.error(
        "Filtered menus:",
        filteredMenus.map((m) => m.namaMenu)
      );

      const errorMsg = `Menu "${formData.pilihMenu}" tidak ditemukan!\n\nSilakan:\n1. Refresh halaman\n2. Pilih ulang kategori dan jenis menu\n3. Pilih menu dari daftar yang tersedia`;

      alert(errorMsg);

      // Reset form menu ketika error
      setFormData((prev) => ({
        ...prev,
        kategoriMenu: "",
        jenisMenu: "",
        pilihMenu: "",
      }));

      if (setFilteredMenus) {
        setFilteredMenus(menus); // Reset ke semua menu
      }
      return;
    }

    console.log("Selected menu found:", selectedMenu);

    // Buat item pesanan baru
    const newItem = {
      id: Date.now(),
      idMenu: selectedMenu.idMenu || selectedMenu.id,
      namaMenu: selectedMenu.namaMenu,
      hargaMenu: selectedMenu.hargaMenu || 0,
      kategoriMenu: selectedMenu.kategoriMenu,
      jenisMenu: selectedMenu.jenisMenu,
      jumlah: parseInt(formData.jumlahItemPesan),
      subtotal:
        (selectedMenu.hargaMenu || 0) * parseInt(formData.jumlahItemPesan),
      catatan: formData.catatanPesanan || "",
      jamKehadiran: formData.jamKehadiran || "",
    };

    console.log("New item to add:", newItem);

    // Tambahkan ke daftar pesanan
    setDaftarPesanan((prev) => {
      const existing = prev.find(
        (item) =>
          item.idMenu === newItem.idMenu && item.catatan === newItem.catatan
      );

      if (existing) {
        return prev.map((item) =>
          item.idMenu === newItem.idMenu && item.catatan === newItem.catatan
            ? {
                ...item,
                jumlah: item.jumlah + newItem.jumlah,
                subtotal: (item.jumlah + newItem.jumlah) * item.hargaMenu,
              }
            : item
        );
      } else {
        return [...prev, newItem];
      }
    });

    // Reset form
    setFormData((prev) => ({
      ...prev,
      pilihMenu: "",
      jumlahItemPesan: 1,
      catatanPesanan: "",
      jamKehadiran: "",
    }));

    console.log("Item berhasil ditambahkan ke pesanan");
    alert(`${newItem.namaMenu} berhasil ditambahkan ke pesanan!`);
  };

  // Updated renderMenuOptions function
  const renderMenuOptions = (menuList) => {
    console.log(
      "renderMenuOptions called with:",
      menuList ? menuList.length : 0,
      "menus"
    );

    if (!menuList || menuList.length === 0) {
      if (formData.kategoriMenu && formData.jenisMenu) {
        return <option value="">Tidak ada menu yang sesuai filter</option>;
      }
      return (
        <option value="">Pilih kategori dan jenis menu terlebih dahulu</option>
      );
    }

    return menuList.map((menu) => {
      console.log("Rendering menu option:", {
        nama: menu.namaMenu,
        kategori: menu.kategoriMenu,
        jenis: menu.jenisMenu,
        id: menu.idMenu || menu.id,
      });

      // PERBAIKAN: Gunakan nama menu sebagai value (konsisten dengan pencarian)
      return (
        <option key={menu.idMenu || menu.id} value={menu.namaMenu}>
          {menu.namaMenu} - {formatRupiah(menu.hargaMenu || 0)}
        </option>
      );
    });
  };

  const validateMenuData = () => {
    console.log("=== VALIDASI DATA MENU ===");

    if (!menus || menus.length === 0) {
      console.error("Data menus kosong atau tidak tersedia");
      return false;
    }

    // Cek struktur data menu
    const sampleMenu = menus[0];
    console.log("Sample menu structure:", sampleMenu);

    const requiredFields = ["namaMenu", "hargaMenu"];
    const missingFields = requiredFields.filter(
      (field) => !sampleMenu.hasOwnProperty(field)
    );

    if (missingFields.length > 0) {
      console.error("Missing required fields in menu data:", missingFields);
      return false;
    }

    // Cek duplikasi nama menu
    const menuNames = menus.map((m) => m.namaMenu);
    const duplicates = menuNames.filter(
      (name, index) => menuNames.indexOf(name) !== index
    );

    if (duplicates.length > 0) {
      console.warn("Duplicate menu names found:", duplicates);
    }

    console.log("Menu data validation passed");
    return true;
  };

  const debugTambahPesanan = () => {
    console.log("=== DEBUG TAMBAH PESANAN ===");
    console.log("Current form data:", formData);
    console.log(
      "Available menus:",
      menus?.map((m) => ({
        id: m.idMenu || m.id,
        nama: m.namaMenu,
        harga: m.hargaMenu,
      }))
    );
    console.log(
      "Filtered menus:",
      filteredMenus?.map((m) => ({
        id: m.idMenu || m.id,
        nama: m.namaMenu,
        harga: m.hargaMenu,
      }))
    );
    console.log("Current pesanan:", daftarPesanan);

    // Panggil validasi atau fungsi lain jika ada
    if (typeof validateMenuData === "function") {
      validateMenuData();
    }
  };

  // Effect untuk update filtered menus ketika formData berubah
  useEffect(() => {
    if (menus.length > 0) {
      updateFilteredMenus(formData.kategoriMenu, formData.jenisMenu);
    }
  }, [menus, formData.kategoriMenu, formData.jenisMenu]);
  // Effect untuk update filtered menus ketika formData berubah
  useEffect(() => {
    if (menus.length > 0) {
      updateFilteredMenus(formData.kategoriMenu, formData.jenisMenu);
    }
  }, [menus, formData.kategoriMenu, formData.jenisMenu]);

  // Perbaikan bagian select untuk paket sarapan
  const renderBreakfastOptions = () => {
    console.log("renderBreakfastOptions called");
    console.log("breakfastItems:", breakfastItems);
    console.log("breakfastItems length:", breakfastItems.length);

    if (!breakfastItems || breakfastItems.length === 0) {
      console.log("No breakfast items to render");
      return null;
    }

    return breakfastItems.map((item) => {
      console.log("Rendering breakfast item:", item);
      console.log("Item hargaMenu:", item.hargaMenu);
      return (
        <option key={item.id} value={item.namaMenu}>
          {item.namaMenu} - {formatRupiah(item.hargaMenu)}
        </option>
      );
    });
  };

  // Fungsi untuk render dinner options - DIPERBAIKI dengan hargaMenu
  const renderDinnerOptions = () => {
    console.log("=== RENDER DINNER OPTIONS ===");
    console.log("dinnerItems:", dinnerItems);
    console.log(
      "dinnerItems length:",
      dinnerItems ? dinnerItems.length : "undefined"
    );

    if (!dinnerItems || dinnerItems.length === 0) {
      console.log("No dinner items available");
      return <option value="">Tidak ada menu dinner tersedia</option>;
    }

    return dinnerItems.map((item) => {
      console.log("Rendering dinner item:", item);
      return (
        <option key={item.id} value={item.namaMenu}>
          {item.namaMenu} - {formatRupiah(item.hargaMenu || 0)}
        </option>
      );
    });
  };

  // TAMBAHKAN useEffect untuk memanggil fetchMenus saat komponen dimount
  useEffect(() => {
    fetchMenus();
  }, []);

  // Close alert helper function
  const closeAlert = () => {
    setAlertState((prev) => ({ ...prev, isOpen: false }));
  };

  // Load cart items from localStorage on component mount
  useEffect(() => {
    const savedCartItems = localStorage.getItem("bookingCart");
    if (savedCartItems) {
      setCartItems(JSON.parse(savedCartItems));
    }

    // Fetch type kamar data
    fetchTypeKamarData();
  }, []);

  // Update available rooms whenever cart changes
  useEffect(() => {
    updateAvailableRooms();
    localStorage.setItem("bookingCart", JSON.stringify(cartItems));
  }, [cartItems]);

  // Calculate total amount function
  const calculateTotalAmount = () => {
    if (!formData.tanggalCheckin || !formData.tanggalCheckout) {
      return 0;
    }

    const checkin = new Date(formData.tanggalCheckin);
    const checkout = new Date(formData.tanggalCheckout);

    // Calculate number of nights
    const timeDiff = checkout.getTime() - checkin.getTime();
    const nights = Math.ceil(timeDiff / (1000 * 3600 * 24));

    if (nights <= 0) {
      return 0;
    }

    // Calculate room costs
    let totalAmount = 0;
    cartItems.forEach((item) => {
      if (item.type === "room") {
        totalAmount += item.hargaKamar * item.quantity * nights;
      } else {
        // For menu items
        totalAmount += item.harga * item.quantity;
      }
    });

    return totalAmount;
  };

  // Update payment amount when total amount changes
  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      nominalBayar: calculateTotalAmount(),
    }));
  }, [formData.tanggalCheckin, formData.tanggalCheckout, cartItems]);

  // Update available rooms count
  const updateAvailableRooms = () => {
    const updatedAvailable = {};

    // Initialize with original counts from API
    typeKamarOptions.forEach((type) => {
      updatedAvailable[type.idTypeKamar] = type.jumlahKamarTersedia;
    });

    // Subtract items in cart
    cartItems.forEach((item) => {
      if (updatedAvailable[item.idTypeKamar] !== undefined) {
        updatedAvailable[item.idTypeKamar] -= item.quantity;
      }
    });

    setAvailableRooms(updatedAvailable);
  };

  const fetchTypeKamarData = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/checkin/typeKamar`
      );
      console.log("Type kamar data fetched:", response.data);

      // Debug: lihat struktur data setiap item
      response.data.forEach((item, index) => {
        console.log(`Item ${index}:`, {
          id: item.idTypeKamar,
          nama: item.namaTypeKamar,
          fasilitas: item.fasilitas,
          fasilitasKamar: item.fasilitasKamar,
          kapasitas: item.kapasitas,
          kapasitasKamar: item.kapasitasKamar,
        });
      });

      setTypeKamarOptions(response.data);

      // Initialize available rooms
      const initialAvailable = {};
      response.data.forEach((type) => {
        initialAvailable[type.idTypeKamar] = type.jumlahKamarTersedia;
      });
      setAvailableRooms(initialAvailable);
    } catch (error) {
      console.error("Error fetching type kamar data:", error);
      showAlert(
        "Gagal Memuat Data",
        "Gagal mengambil data tipe kamar",
        "error"
      );
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleIncludeOptionChange = (e) => {
    const { name, checked } = e.target;
    setIncludeOptions((prev) => ({
      ...prev,
      [name]: checked,
    }));
  };

  const handleBookingForOthersChange = (e) => {
    const newValue = e.target.checked;

    // If turning off, reset pemesan fields
    if (!newValue) {
      setFormData((prev) => ({
        ...prev,
        namaPemesan: "",
        nomorTeleponPemesan: "",
        emailPemesan: "",
      }));

      // Clear pemesan-related errors
      setFormErrors((prev) => ({
        ...prev,
        namaPemesan: undefined,
        nomorTeleponPemesan: undefined,
        emailPemesan: undefined,
      }));
    }

    setIsBookingForOthers(newValue);
  };

  const handleTypeKamarChange = (e) => {
    const typeKamarId = e.target.value;
    if (typeKamarId) {
      const selected = typeKamarOptions.find(
        (type) => type.idTypeKamar === typeKamarId
      );
      setSelectedTypeKamar(selected || null);
    } else {
      setSelectedTypeKamar(null);
    }
  };

  // Add room to cart
  const addToCart = () => {
    // Validasi input
    if (!formData.pilihMenu) {
      setFormErrors((prev) => ({
        ...prev,
        pilihMenu: "Pilih menu terlebih dahulu",
      }));
      return;
    }

    if (!formData.jumlahItemPesan || formData.jumlahItemPesan <= 0) {
      setFormErrors((prev) => ({
        ...prev,
        jumlahItemPesan: "Jumlah item harus lebih dari 0",
      }));
      return;
    }

    if (!formData.jamKehadiran) {
      setFormErrors((prev) => ({
        ...prev,
        jamKehadiran: "Jam kehadiran harus diisi",
      }));
      return;
    }

    // Clear errors
    setFormErrors((prev) => ({
      ...prev,
      pilihMenu: "",
      jumlahItemPesan: "",
      jamKehadiran: "",
    }));

    // Cari data menu
    const selectedMenu = menus.find((m) => m.idMenu === formData.pilihMenu);

    if (!selectedMenu) {
      showAlert("Error", "Menu tidak ditemukan!", "error");
      return;
    }

    // Buat item baru
    const newItem = {
      menuId: selectedMenu.idMenu,
      menuName: selectedMenu.namaMenu,
      category: selectedMenu.kategoriMenu,
      type: selectedMenu.jenisMenu,
      price: parseFloat(selectedMenu.hargaMenu),
      quantity: parseInt(formData.jumlahItemPesan),
      jamKehadiran: formData.jamKehadiran,
      catatan: formData.catatanPesanan || "",
      total:
        parseFloat(selectedMenu.hargaMenu) * parseInt(formData.jumlahItemPesan),
    };

    // Tambahkan ke cart
    setMenuItems((prev) => [...prev, newItem]);

    // Reset form
    setFormData((prev) => ({
      ...prev,
      pilihMenu: "",
      jumlahItemPesan: 1,
      jamKehadiran: "",
      catatanPesanan: "",
    }));

    console.log("Item added to cart:", newItem);
  };

  // Add menu to cart
  const addMenuCart = () => {
    // Validasi form
    const errors = {};

    if (!formData.pilihMenu) {
      errors.pilihMenu = "Pilih menu terlebih dahulu";
    }

    if (!formData.jumlahItemPesan || formData.jumlahItemPesan < 1) {
      errors.jumlahItemPesan = "Jumlah item harus minimal 1";
    }

    if (!formData.jamKehadiran) {
      errors.jamKehadiran = "Jam kehadiran harus diisi";
    }

    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      return;
    }

    // Ambil data menu yang dipilih
    const selectedMenu = menus.find(
      (menu) => menu.idMenu === formData.pilihMenu
    );

    if (!selectedMenu) {
      alert("Menu tidak ditemukan!");
      return;
    }

    // Buat item untuk ditambahkan ke cart
    const newItem = {
      menuId: selectedMenu.idMenu,
      menuName: selectedMenu.namaMenu,
      quantity: parseInt(formData.jumlahItemPesan),
      price:
        parseFloat(selectedMenu.hargaMenu) * parseInt(formData.jumlahItemPesan),
      jamKehadiran: formData.jamKehadiran,
      catatan: formData.catatanPesanan || "",
    };

    // Tambahkan ke menuItems array
    setMenuItems((prevItems) => [...prevItems, newItem]);

    // Reset form setelah menambah ke cart
    setFormData((prev) => ({
      ...prev,
      pilihMenu: "",
      jumlahItemPesan: "",
      jamKehadiran: "",
      catatanPesanan: "",
      kategoriMenu: "",
      jenisMenu: "",
    }));

    // Clear form errors
    setFormErrors((prev) => ({
      ...prev,
      pilihMenu: "",
      jumlahItemPesan: "",
      jamKehadiran: "",
    }));

    showAlert("Menu berhasil ditambahkan ke pesanan!");
  };

  const handlePaymentMethodChange = (e) => {
    setPaymentMethod(e.target.value);
  };

  // Fungsi untuk menghitung total sarapan
  const calculateBreakfastTotal = (breakfastItems = []) => {
    return breakfastItems.reduce(
      (total, item) => total + item.harga * item.jumlah,
      0
    );
  };

  // Fungsi untuk menghitung total makan malam
  const calculateDinnerTotal = (dinnerItems = []) => {
    return dinnerItems.reduce(
      (total, item) => total + item.harga * item.jumlah,
      0
    );
  };

  // Fungsi untuk menghitung total menu
  const calculateMenuTotal = (items) => {
    const total = items.reduce((sum, item) => sum + item.total, 0);
    return total.toLocaleString("id-ID");
  };

  //Tambahkan handler untuk update jumlah kamar
  const handleJumlahKamarChange = (e) => {
    const value = e.target.value;
    setFormData((prev) => ({
      ...prev,
      jumlahPesanKamar: value,
    }));
  };

  // PERBAIKAN: useEffect yang benar - tanpa infinite loop
  useEffect(() => {
    if (formData.jumlahTamu > 0) {
      // Hitung kamar di dalam useEffect untuk menghindari stale closure
      const calculateKamar = Math.ceil(formData.jumlahTamu / 2);
      setFormData((prev) => ({
        ...prev,
        jumlahPesanKamar: calculateKamar.toString(),
      }));
    }
  }, [formData.jumlahTamu]); // Ini OK karena kita tidak pakai formData.jumlahTamu di tempat lain dalam useEffect

  useEffect(() => {
    // Reset jam kehadiran jika tidak ada include services
    if (!includeOptions.includeBreakfast && !includeOptions.includeDinner) {
      setFormData((prev) => ({
        ...prev,
        jamKedatangan: "", // Reset jam kehadiran
        waktuMakanMalam: "", // Reset waktu makan malam juga
      }));
    }
  }, [includeOptions.includeBreakfast, includeOptions.includeDinner]);
  // Fungsi perhitungan sarapan - TIDAK BERUBAH
  const calculateBreakfastPrice = () => {
    if (
      !formData.paketSarapan ||
      !formData.jumlahPesanKamar ||
      formData.jumlahPesanKamar === ""
    ) {
      return 0; // Return number
    }

    const hargaPerKamar = getMenuPrice(formData.paketSarapan);
    const jumlahKamar = parseInt(formData.jumlahPesanKamar) || 0;

    const total = hargaPerKamar * jumlahKamar;

    console.log("calculateBreakfastPrice:", {
      paketSarapan: formData.paketSarapan,
      hargaPerKamar: hargaPerKamar,
      jumlahKamar: jumlahKamar,
      total: total,
    });

    return total;
  };

  // Fungsi perhitungan dinner - TIDAK BERUBAH
  const calculateDinnerPrice = () => {
    if (
      !formData.paketMakanMalam ||
      !formData.jumlahPesanKamar ||
      formData.jumlahPesanKamar === ""
    ) {
      return 0; // Return number
    }

    const hargaPerKamar = getMenuPrice(formData.paketMakanMalam);
    const jumlahKamar = parseInt(formData.jumlahPesanKamar) || 0;

    const total = hargaPerKamar * jumlahKamar;

    console.log("calculateDinnerPrice:", {
      paketMakanMalam: formData.paketMakanMalam,
      hargaPerKamar: hargaPerKamar,
      jumlahKamar: jumlahKamar,
      total: total,
    });

    return total;
  };

  // PERBAIKAN 2: calculateAdditionalServicesTotal - HAPUS .replace()
  const calculateAdditionalServicesTotal = () => {
    let total = 0;

    // Breakfast - LANGSUNG pakai number, jangan .replace()
    if (
      includeOptions.includeBreakfast &&
      formData.paketSarapan &&
      formData.jumlahPesanKamar
    ) {
      total += calculateBreakfastPrice(); // sudah return number
    }

    // Dinner - LANGSUNG pakai number, jangan .replace()
    if (
      includeOptions.includeDinner &&
      formData.paketMakanMalam &&
      formData.jumlahPesanKamar
    ) {
      total += calculateDinnerPrice(); // sudah return number
    }

    // Menu items
    if (menuItems && menuItems.length > 0) {
      total += calculateMenuTotal(menuItems);
    }

    return total;
  };

  // Format currency helper (alternative implementation)
  const formatCurrency = (amount) => {
    return `Rp ${amount.toLocaleString("id-ID")}`;
  };

  // Fungsi untuk menghitung grand total
  const calculateGrandTotal = () => {
    let total = 0;

    console.log("=== DEBUGGING GRAND TOTAL ===");
    console.log("includeOptions:", includeOptions);
    console.log("formData.paketSarapan:", formData.paketSarapan);
    console.log("formData.jumlahTamu:", formData.jumlahTamu);

    // 1. Hitung total dari cartItems (kamar + menu yang sudah ada di cart)
    if (cartItems && cartItems.length > 0) {
      cartItems.forEach((item) => {
        if (item.type === "room") {
          // Calculate nights untuk kamar
          if (formData.tanggalCheckin && formData.tanggalCheckout) {
            const checkin = new Date(formData.tanggalCheckin);
            const checkout = new Date(formData.tanggalCheckout);
            const nights = Math.ceil(
              (checkout - checkin) / (1000 * 60 * 60 * 24)
            );
            if (nights > 0) {
              const roomTotal = item.hargaKamar * item.quantity * nights;
              total += roomTotal;
              console.log(
                `Room: ${item.hargaKamar} x ${item.quantity} x ${nights} = ${roomTotal}`
              );
            }
          }
        } else if (item.type === "menu") {
          // PERBAIKAN: Pastikan konversi harga yang benar
          let priceNum = 0;
          if (typeof item.price === "string") {
            // Remove semua karakter non-digit dan convert ke number
            priceNum = parseInt(item.price.replace(/[^\d]/g, "")) || 0;
          } else if (typeof item.price === "number") {
            priceNum = item.price;
          } else if (item.harga) {
            priceNum =
              typeof item.harga === "string"
                ? parseInt(item.harga.replace(/[^\d]/g, "")) || 0
                : item.harga;
          }

          // PERBAIKAN: Pastikan quantity tidak undefined
          const quantity = item.quantity || 1;
          const menuTotal = priceNum * quantity;
          total += menuTotal;
          console.log(
            `Menu ${
              item.name || item.namaMenu
            }: ${priceNum} x ${quantity} = ${menuTotal}`
          );
        }
      });
    }

    console.log("Total setelah kamar dan cart menu:", total);

    // PERBAIKAN UTAMA: JANGAN TAMBAHKAN LAGI JIKA SUDAH ADA DI CART
    // Hanya tambahkan sarapan/makan malam jika TIDAK ada di cartItems

    // 2. Tambahkan biaya sarapan HANYA jika belum ada di cart
    if (
      includeOptions?.includeBreakfast &&
      formData.paketSarapan &&
      formData.jumlahPesanKamar
    ) {
      console.log("Mengecek sarapan...");

      // Cek apakah sarapan sudah ada di cart
      const breakfastInCart = cartItems?.some(
        (item) =>
          item.type === "menu" &&
          (item.idMenu === formData.paketSarapan ||
            item.id === formData.paketSarapan ||
            (item.namaMenu && item.namaMenu.toLowerCase().includes("sarapan")))
      );

      console.log("Sarapan sudah di cart?", breakfastInCart);

      if (!breakfastInCart) {
        // PERBAIKAN: Gunakan logika yang benar
        // Harga per kamar × jumlah kamar yang dipesan
        // Dari UI: "Sarapan (Continental Breakfast) x 4 porsi" = 80.000
        // Logika: harga per kamar (40.000) × jumlah kamar (2) = 80.000

        const hargaPerKamar = getMenuPrice(formData.paketSarapan);
        const jumlahKamar = parseInt(formData.jumlahPesanKamar) || 0;

        const breakfastTotal = hargaPerKamar * jumlahKamar;
        total += breakfastTotal;

        console.log("Detail sarapan:", {
          paketSarapan: formData.paketSarapan,
          hargaPerKamar: hargaPerKamar,
          jumlahKamar: jumlahKamar,
          breakfastTotal: breakfastTotal,
        });

        console.log(
          `Menambahkan sarapan: ${hargaPerKamar} x ${jumlahKamar} = ${breakfastTotal}`
        );
      } else {
        console.log("Sarapan sudah ada di cart, tidak ditambahkan lagi");
      }
    }

    // 3. Tambahkan biaya makan malam HANYA jika belum ada di cart
    if (
      includeOptions?.includeDinner &&
      formData.paketMakanMalam &&
      formData.jumlahPesanKamar
    ) {
      console.log("Mengecek makan malam...");

      // Cek apakah makan malam sudah ada di cart
      const dinnerInCart = cartItems?.some(
        (item) =>
          item.type === "menu" &&
          (item.idMenu === formData.paketMakanMalam ||
            item.id === formData.paketMakanMalam ||
            (item.namaMenu &&
              item.namaMenu.toLowerCase().includes("makan malam")))
      );

      console.log("Makan malam sudah di cart?", dinnerInCart);

      if (!dinnerInCart) {
        // PERBAIKAN: Gunakan logika yang benar
        // Harga per kamar × jumlah kamar yang dipesan
        // Dari UI: "Makan Malam (Premium Dinner) x 4 porsi" = 100.000
        // Logika: harga per kamar (50.000) × jumlah kamar (2) = 100.000

        const hargaPerKamar = getMenuPrice(formData.paketMakanMalam);
        const jumlahKamar = parseInt(formData.jumlahPesanKamar) || 0;

        const dinnerTotal = hargaPerKamar * jumlahKamar;
        total += dinnerTotal;

        console.log("Detail makan malam:", {
          paketMakanMalam: formData.paketMakanMalam,
          hargaPerKamar: hargaPerKamar,
          jumlahKamar: jumlahKamar,
          dinnerTotal: dinnerTotal,
        });

        console.log(
          `Menambahkan makan malam: ${hargaPerKamar} x ${jumlahKamar} = ${dinnerTotal}`
        );
      } else {
        console.log("Makan malam sudah ada di cart, tidak ditambahkan lagi");
      }
    }

    console.log(`=== GRAND TOTAL FINAL: ${total} ===`);

    return formatRupiah(total);
  };

  // Fungsi helper untuk menghitung jumlah malam
  const calculateNights = () => {
    const checkIn = new Date(formData.checkIn);
    const checkOut = new Date(formData.checkOut);
    const diffTime = Math.abs(checkOut - checkIn);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Fungsi untuk menghitung total cart
  const calculateCartTotal = () => {
    if (!cartItems || cartItems.length === 0) return "Rp 0";

    let total = 0;

    cartItems.forEach((item) => {
      if (item.type === "room") {
        // Calculate nights
        if (formData.tanggalCheckin && formData.tanggalCheckout) {
          const checkin = new Date(formData.tanggalCheckin);
          const checkout = new Date(formData.tanggalCheckout);
          const nights = Math.ceil(
            (checkout - checkin) / (1000 * 60 * 60 * 24)
          );
          if (nights > 0) {
            total += item.hargaKamar * item.quantity * nights;
          }
        }
      } else if (item.type === "menu") {
        const priceNum =
          typeof item.price === "string"
            ? parseInt(item.price.replace(/[^\d]/g, ""))
            : item.price || item.harga;
        total += priceNum * item.quantity;
      }
    });

    return formatRupiah(total);
  };

  const incrementRoomQuantity = (index) => {
    const item = cartItems[index];
    // Check if there are still available rooms
    if (item.type === "room" && availableRooms[item.idTypeKamar] > 0) {
      const updatedCart = [...cartItems];
      updatedCart[index].quantity += 1;
      setCartItems(updatedCart);
    } else if (item.type === "menu") {
      // For menu items, no availability check needed
      const updatedCart = [...cartItems];
      updatedCart[index].quantity += 1;
      setCartItems(updatedCart);
    } else {
      showAlert(
        "Kamar Tidak Tersedia",
        "Tidak ada kamar tambahan tersedia untuk tipe ini",
        "warning"
      );
    }
  };

  const decrementRoomQuantity = (index) => {
    const updatedCart = [...cartItems];
    if (updatedCart[index].quantity > 1) {
      updatedCart[index].quantity -= 1;
      setCartItems(updatedCart);
    } else {
      // If quantity would become 0, remove the item completely
      removeFromCart(index);
    }
  };

  // FUNGSI HAPUS ITEM (ROOM & MENU)
  const removeFromCart = (index) => {
    const item = cartItems[index];
    const isMenu = item?.type === "menu";
    const message = isMenu ? "Yakin hapus menu ini?" : "Yakin hapus kamar ini?";

    if (window.confirm(message)) {
      if (isMenu) {
        setMenuItems((prev) => prev.filter((_, i) => i !== index));
      } else {
        setCartItems((prev) => prev.filter((_, i) => i !== index));
      }
      showAlert("Berhasil", "Item berhasil dihapus!", "success");
    }
  };

  // 11. Update useEffect untuk fetch menus saat component mount
  useEffect(() => {
    fetchMenus();
  }, []);

  const nextStep = () => {
    // Validate current step
    const isValid = validateStep(activeStep);
    if (!isValid) return;

    setActiveStep((prev) => prev + 1);
    window.scrollTo(0, 0);
  };

  const prevStep = () => {
    setActiveStep((prev) => prev - 1);
    window.scrollTo(0, 0);
  };

  const validateStep = (step) => {
    const errors = {};
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const phoneRegex = /^[0-9]{6,15}$/;

    if (step === 1) {
      // Validasi data tamu (selalu diperlukan)
      if (!formData.namaTamu.trim()) {
        errors.namaTamu = "Nama tamu wajib diisi";
      }

      if (!formData.nomorTeleponTamu.trim()) {
        errors.nomorTeleponTamu = "Nomor telepon tamu wajib diisi";
      } else if (!phoneRegex.test(formData.nomorTeleponTamu)) {
        errors.nomorTeleponTamu = "Nomor telepon tidak valid (6-15 digit)";
      }

      // Check email tamu format only if provided
      if (formData.emailTamu.trim() && !emailRegex.test(formData.emailTamu)) {
        errors.emailTamu = "Format email tamu tidak valid";
      }

      // Validasi data pemesan (hanya jika booking untuk orang lain)
      if (isBookingForOthers) {
        if (!formData.namaPemesan.trim()) {
          errors.namaPemesan = "Nama pemesan wajib diisi";
        }

        if (!formData.nomorTeleponPemesan.trim()) {
          errors.nomorTeleponPemesan = "Nomor telepon pemesan wajib diisi";
        } else if (!phoneRegex.test(formData.nomorTeleponPemesan)) {
          errors.nomorTeleponPemesan =
            "Nomor telepon pemesan tidak valid (6-15 digit)";
        }

        // Check email pemesan format only if provided
        if (
          formData.emailPemesan.trim() &&
          !emailRegex.test(formData.emailPemesan)
        ) {
          errors.emailPemesan = "Format email pemesan tidak valid";
        }
      }

      // Validasi tanggal check-in dan check-out
      if (!formData.tanggalCheckin) {
        errors.tanggalCheckin = "Tanggal check-in wajib diisi";
      }

      if (!formData.tanggalCheckout) {
        errors.tanggalCheckout = "Tanggal check-out wajib diisi";
      } else if (formData.tanggalCheckin && formData.tanggalCheckout) {
        // Also check that checkout is after checkin
        const checkin = new Date(formData.tanggalCheckin);
        const checkout = new Date(formData.tanggalCheckout);

        if (checkout <= checkin) {
          errors.tanggalCheckout =
            "Tanggal check-out harus setelah tanggal check-in";
        }
      }

      // Validasi jumlah tamu
      if (!formData.jumlahTamu) {
        errors.jumlahTamu = "Jumlah tamu wajib diisi";
      } else if (
        isNaN(parseInt(formData.jumlahTamu)) ||
        parseInt(formData.jumlahTamu) <= 0
      ) {
        errors.jumlahTamu = "Jumlah tamu harus angka positif";
      }
    } else if (step === 2) {
      // Validasi cart items
      if (!cartItems || cartItems.length === 0) {
        showAlert("Peringatan", "Belum ada kamar yang dipilih", "warning");
        return false;
      }
    } else if (step === 3) {
      // Validasi jam kedatangan jika include options diaktifkan
      if (includeOptions.includeBreakfast && !formData.jamKedatangan) {
        errors.jamKedatangan =
          "Jam kedatangan wajib diisi jika include sarapan";
      }

      if (includeOptions.includeBreakfast && !formData.paketSarapan) {
        errors.paketSarapan = "Paket sarapan wajib dipilih";
      }

      // if (includeOptions.includeDinner && !formData.waktuMakanMalam) {
      //   errors.waktuMakanMalam = 'Waktu makan malam wajib diisi';
      // }

      if (includeOptions.includeDinner && !formData.paketMakanMalam) {
        errors.paketMakanMalam = "Paket makan malam wajib dipilih";
      }
    } else if (step === 4) {
      // Validasi pembayaran
      if (calculateTotalAmount() > 0 && formData.nominalBayar <= 0) {
        errors.nominalBayar = "Nominal pembayaran wajib diisi";
      }
    }

    // Jika ada error, tampilkan dan kembalikan false
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);

      // Ambil pesan error pertama untuk ditampilkan
      const firstError = Object.values(errors)[0];
      showAlert("Validasi Gagal", firstError, "error");

      return false;
    }

    // Jika tidak ada error, hapus semua error dan kembalikan true
    setFormErrors({});
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate final step
    if (!validateStep(activeStep)) {
      return;
    }

    // Calculate total rooms
    const totalRooms = cartItems
      .filter((item) => item.type === "room")
      .reduce((total, item) => total + item.quantity, 0);

    // Show loading alert
    showAlert("Memproses", "Sedang menyimpan data pemesanan...", "info");

    // Calculate nights for restaurant services
    const nights = calculateNights() || 1;
    const jumlahKamar = parseInt(formData.jumlahPesanKamar) || 1; // PERBAIKAN: Gunakan jumlah kamar, bukan tamu

    // Prepare restaurant services data if any
    let pesananRestoData = [];
    let restaurantTotal = 0;

    const hasRestaurantServices =
      includeOptions.includeBreakfast ||
      includeOptions.includeDinner ||
      (menuItems && menuItems.length > 0);

    if (hasRestaurantServices) {
      // Add breakfast if selected
      if (includeOptions.includeBreakfast && formData.paketSarapan) {
        const hargaPerKamar = getMenuPrice(formData.paketSarapan);
        // PERBAIKAN: Gunakan jumlah kamar untuk quantity, bukan guests * nights
        const totalQuantity = jumlahKamar * nights; // Kamar × malam (untuk semua malam menginap)
        const subtotal = hargaPerKamar * jumlahKamar; // Harga per kamar × jumlah kamar

        pesananRestoData.push({
          namaMenu: formData.paketSarapan,
          quantity: totalQuantity, // Total porsi untuk database
          harga: hargaPerKamar, // Harga per kamar/porsi
          subtotal: subtotal, // Total harga = harga per kamar × jumlah kamar
          tipeLayanan: "breakfast",
          jamPelayanan: formData.jamKedatangan || null,
          catatan: formData.catatanSarapan || null,
        });

        restaurantTotal += subtotal;

        console.log("Breakfast calculation:", {
          hargaPerKamar,
          jumlahKamar,
          nights,
          totalQuantity,
          subtotal,
        });
      }

      // Add dinner if selected
      if (includeOptions.includeDinner && formData.paketMakanMalam) {
        const hargaPerKamar = getMenuPrice(formData.paketMakanMalam);
        // PERBAIKAN: Gunakan jumlah kamar untuk quantity, bukan guests * nights
        const totalQuantity = jumlahKamar * nights; // Kamar × malam (untuk semua malam menginap)
        const subtotal = hargaPerKamar * jumlahKamar; // Harga per kamar × jumlah kamar

        pesananRestoData.push({
          namaMenu: formData.paketMakanMalam,
          quantity: totalQuantity, // Total porsi untuk database
          harga: hargaPerKamar, // Harga per kamar/porsi
          subtotal: subtotal, // Total harga = harga per kamar × jumlah kamar
          tipeLayanan: "dinner",
          jamPelayanan: formData.waktuMakanMalam || null,
          catatan: formData.catatanMakanMalam || null,
        });

        restaurantTotal += subtotal;

        console.log("Dinner calculation:", {
          hargaPerKamar,
          jumlahKamar,
          nights,
          totalQuantity,
          subtotal,
        });
      }

      // Add additional menu items if any
      if (menuItems && menuItems.length > 0) {
        menuItems.forEach((item) => {
          const subtotal = parseFloat(item.price) || 0;
          pesananRestoData.push({
            namaMenu: item.menuName,
            quantity: parseInt(item.quantity) || 1,
            harga: subtotal / (parseInt(item.quantity) || 1),
            subtotal: subtotal,
            tipeLayanan: "additional",
            jamPelayanan: item.jamKehadiran || "12:00",
            catatan: item.catatan || null,
          });

          restaurantTotal += subtotal;
        });
      }
    }

    // Calculate hotel room total correctly
    const hotelTotal = cartItems
      .filter((item) => item.type === "room")
      .reduce((total, item) => {
        return (
          total + parseFloat(item.hargaKamar) * parseInt(item.quantity) * nights
        );
      }, 0);

    // DEBUGGING: Log all calculations
    console.log("=== SUBMISSION CALCULATIONS ===");
    console.log("Hotel Total:", hotelTotal);
    console.log("Restaurant Total:", restaurantTotal);
    console.log("Grand Total:", hotelTotal + restaurantTotal);
    console.log("Restaurant Data:", pesananRestoData);

    // Create the unified submission data structure
    const submissionData = {
      tamuData: {
        namaTamu: formData.namaTamu.trim(),
        nomorTeleponTamu: formData.nomorTeleponTamu.trim().replace(/\s+/g, ""),
        emailTamu:
          formData.emailTamu && formData.emailTamu.trim() !== ""
            ? formData.emailTamu.trim()
            : null,
      },
      pemesanData: isBookingForOthers
        ? {
            namaPemesan: formData.namaPemesan
              ? formData.namaPemesan.trim()
              : "",
            nomorTelepon: formData.nomorTeleponPemesan
              ? formData.nomorTeleponPemesan.trim().replace(/\s+/g, "")
              : "",
            email:
              formData.emailPemesan && formData.emailPemesan.trim() !== ""
                ? formData.emailPemesan.trim()
                : null,
          }
        : null,
      bookingData: {
        tanggalCheckin: formatDateForBackend(formData.tanggalCheckin),
        tanggalCheckout: formatDateForBackend(formData.tanggalCheckout),
        jumlahTamu: parseInt(formData.jumlahTamu, 10) || 1,
        jumlahPesanKamar: totalRooms,
        asalBooking: "Resepsionis",
        jamKedatangan: formData.jamKedatangan || null,
        catatanTambahan: formData.catatanTambahan || "",
      },
      kamarData: cartItems
        .filter((item) => item.type === "room")
        .map((item) => ({
          idTypeKamar: item.idTypeKamar,
          quantity: parseInt(item.quantity, 10) || 0,
          hargaKamar: parseFloat(item.hargaKamar) || 0,
        })),
      // Include restaurant data only if there are services
      pesananRestoData: pesananRestoData.length > 0 ? pesananRestoData : null,
    };

    try {
      console.log("Submitting unified booking data:", submissionData);

      // Send unified booking request
      const response = await axios({
        method: "post",
        url: `${process.env.REACT_APP_API_URL}/add/checkin`,
        data: submissionData,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        timeout: 30000,
      });

      if (response.data && response.data.success) {
        console.log("Unified booking successful:", response.data);

        const successMessage = hasRestaurantServices
          ? "Pemesanan kamar dan layanan restoran berhasil dibuat (menunggu konfirmasi)"
          : "Pemesanan kamar berhasil dibuat (menunggu konfirmasi)";

        showAlert("Berhasil", successMessage, "success", () => {
          // Clear cart
          localStorage.removeItem("bookingCart");
          setCartItems([]);

          // Navigate to booking status
          navigate("/resepsionis/hotel/booking-status", {
            state: {
              bookingId: response.data.data.idBooking,
              hasRestaurant: hasRestaurantServices,
              pesananRestoId: response.data.data.idPesananResto || null,
              totalHotel: response.data.data.totalHotel,
              totalResto: response.data.data.totalResto,
              totalBayar: response.data.data.totalBayar,
            },
          });
        });
      } else {
        throw new Error(response.data?.msg || "Invalid response from server");
      }
    } catch (error) {
      console.error("Error submitting unified booking:", error);

      if (error.response) {
        console.error("Error response data:", error.response.data);
        console.error("Error response status:", error.response.status);
      }

      const errorMsg =
        error.response?.data?.msg ||
        error.response?.data?.message ||
        error.message ||
        "Terjadi kesalahan saat menyimpan data";

      showAlert("Gagal", `Gagal membuat pemesanan: ${errorMsg}`, "error");
    }
  };

  // Helper function to ensure date is in the format expected by backend (YYYY-MM-DD)
  const formatDateForBackend = (dateValue, timeValue = "00:00") => {
    if (!dateValue) return null;

    try {
      const [hours, minutes] = timeValue.split(":");
      const date = new Date(dateValue);

      if (isNaN(date.getTime())) return null;

      date.setHours(parseInt(hours, 10));
      date.setMinutes(parseInt(minutes, 10));
      date.setSeconds(0);

      // Format as YYYY-MM-DDTHH:mm:ss
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const dd = String(date.getDate()).padStart(2, "0");
      const hh = String(date.getHours()).padStart(2, "0");
      const min = String(date.getMinutes()).padStart(2, "0");
      const ss = String(date.getSeconds()).padStart(2, "0");

      return `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}`;
    } catch (error) {
      console.error("Error formatting date-time:", error);
      return null;
    }
  };

  // Fungsi untuk mendapatkan harga menu
  // const getMenuPrice = (menuId) => {
  //   const menu = menus.find(m => m.idMenu === menuId);
  //   return menu ? parseFloat(menu.hargaMenu) : 0;
  // };

  const getMenuName = (menuId) => {
    const menu = menus.find((m) => m.idMenu === menuId);
    return menu ? menu.namaMenu : "";
  };

  // FRONTEND - Perbaikan fungsi fetchFilteredMenus
  const fetchFilteredMenus = async (kategori, jenis) => {
    try {
      const params = new URLSearchParams();
      if (kategori) params.append("kategori", kategori);
      if (jenis) params.append("jenis", jenis);

      // PERBAIKAN: Gunakan params yang sudah dibuat
      const url = `${
        process.env.REACT_APP_API_URL
      }/menu/filtered?${params.toString()}`;
      console.log("🔗 Calling URL:", url); // Untuk debugging

      const res = await axios.get(url);

      if (res.data.success && Array.isArray(res.data.data)) {
        console.log("✅ Filtered menus received:", res.data.data.length);
        return res.data.data;
      }
      return [];
    } catch (err) {
      console.error("❌ Error fetching filtered menus:", err);
      return [];
    }
  };

  // ALTERNATIF - Cara yang lebih bersih
  const fetchFilteredMenusAlt = async (kategori, jenis) => {
    try {
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/menu/filtered`,
        {
          params: {
            kategori: kategori,
            jenis: jenis,
          },
        }
      );

      if (res.data.success && Array.isArray(res.data.data)) {
        console.log("✅ Filtered menus received:", res.data.data.length);
        return res.data.data;
      }
      return [];
    } catch (err) {
      console.error("❌ Error fetching filtered menus:", err);
      return [];
    }
  };

  // Render step indicator
  const renderStepIndicator = () => {
    const steps = [
      { num: 1, title: "Data Tamu" },
      { num: 2, title: "Pilih Kamar" },
      { num: 3, title: "Layanan Tambahan" },
      { num: 4, title: "Ringkasan Booking" },
    ];

    return (
      <div className="w-full mb-8">
        <div className="flex items-center justify-between relative">
          {steps.map((step, index) => (
            <div key={step.num} className="flex flex-col items-center z-10">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  activeStep >= step.num
                    ? "bg-blue-600 text-white"
                    : "bg-gray-300 text-gray-600"
                }`}
              >
                {step.num}
              </div>
              <div
                className={`text-sm mt-2 ${
                  activeStep >= step.num
                    ? "text-blue-600 font-medium"
                    : "text-gray-500"
                }`}
              >
                {step.title}
              </div>
            </div>
          ))}

          {/* Progress Line */}
          <div className="absolute h-1 top-5 w-full bg-gray-300 -z-10"></div>
          <div
            className="absolute h-1 top-5 bg-blue-600 -z-10 transition-all duration-300"
            style={{ width: `${((activeStep - 1) / 3) * 100}%` }}
          ></div>
        </div>
      </div>
    );
  };

  // Render steps content
  const renderStepContent = () => {
    switch (activeStep) {
      case 1:
        return renderDataTamuStep();
      case 2:
        return renderPilihKamarStep();
      case 3:
        return renderLayananTambahanStep();
      case 4:
        return renderPembayaranStep();
      default:
        return null;
    }
  };

  // Step 1: Data Tamu & Detail Pesanan
  const renderDataTamuStep = () => {
    return (
      <>
        {/* Data Tamu Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center">
              <FaUserFriends className="text-blue-600 mr-2" size={20} />
              <h2 className="text-xl font-semibold">Data Tamu</h2>
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="bookForOthers"
                checked={isBookingForOthers}
                onChange={handleBookingForOthersChange}
                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
              />
              <label
                htmlFor="bookForOthers"
                className="ml-2 text-sm font-medium text-gray-700"
              >
                Pemesanan untuk orang lain
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 mb-2">
                Nama Tamu <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="namaTamu"
                value={formData.namaTamu}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md ${
                  formErrors.namaTamu ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="Masukkan nama tamu"
              />
              {formErrors.namaTamu && (
                <p className="text-red-500 text-sm mt-1">
                  {formErrors.namaTamu}
                </p>
              )}
            </div>
            <div>
              <label className="block text-gray-700 mb-2">
                Nomor Telepon <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="nomorTeleponTamu"
                value={formData.nomorTeleponTamu}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md ${
                  formErrors.nomorTeleponTamu
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
                placeholder="Masukkan nomor telepon tamu"
              />
              {formErrors.nomorTeleponTamu && (
                <p className="text-red-500 text-sm mt-1">
                  {formErrors.nomorTeleponTamu}
                </p>
              )}
            </div>
            <div>
              <label className="block text-gray-700 mb-2">Email</label>
              <input
                type="email"
                name="emailTamu"
                value={formData.emailTamu}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md ${
                  formErrors.emailTamu ? "border-red-500" : "border-gray-300"
                }`}
                placeholder="Masukkan email tamu (opsional)"
              />
              {formErrors.emailTamu && (
                <p className="text-red-500 text-sm mt-1">
                  {formErrors.emailTamu}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Data Pemesan Section - Only visible when booking for others */}
        {isBookingForOthers && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex items-center mb-4">
              <FaUserFriends className="text-green-600 mr-2" size={20} />
              <h2 className="text-xl font-semibold">Data Pemesan</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-gray-700 mb-2">
                  Nama Pemesan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="namaPemesan"
                  value={formData.namaPemesan}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-md ${
                    formErrors.namaPemesan
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                  placeholder="Masukkan nama pemesan"
                />
                {formErrors.namaPemesan && (
                  <p className="text-red-500 text-sm mt-1">
                    {formErrors.namaPemesan}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-gray-700 mb-2">
                  Nomor Telepon <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="nomorTeleponPemesan"
                  value={formData.nomorTeleponPemesan}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-md ${
                    formErrors.nomorTeleponPemesan
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                  placeholder="Masukkan nomor telepon pemesan"
                />
                {formErrors.nomorTeleponPemesan && (
                  <p className="text-red-500 text-sm mt-1">
                    {formErrors.nomorTeleponPemesan}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-gray-700 mb-2">Email</label>
                <input
                  type="email"
                  name="emailPemesan"
                  value={formData.emailPemesan}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-md ${
                    formErrors.emailPemesan
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                  placeholder="Masukkan email pemesan (opsional)"
                />
                {formErrors.emailPemesan && (
                  <p className="text-red-500 text-sm mt-1">
                    {formErrors.emailPemesan}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Detail Booking Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center mb-4">
            <FaBed className="text-blue-600 mr-2" size={20} />
            <h2 className="text-xl font-semibold">Detail Booking</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 mb-2">
                Tanggal Check-in <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="tanggalCheckin"
                value={formData.tanggalCheckin}
                onChange={handleChange}
                min={new Date().toISOString().split("T")[0]}
                className={`w-full px-3 py-2 border rounded-md ${
                  formErrors.tanggalCheckin
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
              />
              {formErrors.tanggalCheckin && (
                <p className="text-red-500 text-sm mt-1">
                  {formErrors.tanggalCheckin}
                </p>
              )}
            </div>
            <div>
              <label className="block text-gray-700 mb-2">
                Tanggal Check-out <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                name="tanggalCheckout"
                value={formData.tanggalCheckout}
                onChange={handleChange}
                min={
                  formData.tanggalCheckin ||
                  new Date().toISOString().split("T")[0]
                }
                className={`w-full px-3 py-2 border rounded-md ${
                  formErrors.tanggalCheckout
                    ? "border-red-500"
                    : "border-gray-300"
                }`}
              />
              {formErrors.tanggalCheckout && (
                <p className="text-red-500 text-sm mt-1">
                  {formErrors.tanggalCheckout}
                </p>
              )}
            </div>
            <div>
              <label className="block text-gray-700 mb-2">
                Jumlah Tamu <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="jumlahTamu"
                value={formData.jumlahTamu}
                onChange={handleChange}
                min="1"
                className={`w-full px-3 py-2 border rounded-md ${
                  formErrors.jumlahTamu ? "border-red-500" : "border-gray-300"
                }`}
              />
              {formErrors.jumlahTamu && (
                <p className="text-red-500 text-sm mt-1">
                  {formErrors.jumlahTamu}
                </p>
              )}
            </div>
            {/* HAPUS input jam kedatangan dari sini - tidak perlu lagi */}
          </div>
        </div>
      </>
    );
  };

  // Step 2: Pilih Kamar
  const renderPilihKamarStep = () => {
    // Fungsi untuk menghitung harga berdasarkan paket
    const calculatePackagePrice = (
      includeBreakfast = false,
      includeDinner = false
    ) => {
      if (!selectedTypeKamar) return 0;

      let totalPrice = selectedTypeKamar.hargaKamar;

      if (includeBreakfast) {
        totalPrice +=
          (getMenuPrice("breakfast_paket1") || 25000) *
          (formData.jumlahTamu || 1);
      }

      if (includeDinner) {
        totalPrice +=
          (getMenuPrice("dinner_paket1") || 35000) * (formData.jumlahTamu || 1);
      }

      return totalPrice;
    };

    // Fungsi untuk menambah ke cart dengan paket yang dipilih
    const addToCartWithPackage = () => {
      // Validasi input
      if (!selectedTypeKamar) {
        showAlert("Peringatan", "Pilih tipe kamar terlebih dahulu", "warning");
        return;
      }

      // Validasi ketersediaan kamar
      if (availableRooms[selectedTypeKamar.idTypeKamar] <= 0) {
        showAlert(
          "Peringatan",
          "Kamar tidak tersedia untuk tipe ini",
          "warning"
        );
        return;
      }

      // Validasi tanggal check-in dan check-out
      if (!formData.tanggalCheckin || !formData.tanggalCheckout) {
        showAlert(
          "Peringatan",
          "Tanggal check-in dan check-out harus diisi",
          "warning"
        );
        return;
      }

      // Check if room type already exists in cart
      const existingRoomIndex = cartItems.findIndex(
        (item) =>
          item.type === "room" &&
          item.idTypeKamar === selectedTypeKamar.idTypeKamar
      );

      if (existingRoomIndex >= 0) {
        // If room type exists, increment quantity
        if (availableRooms[selectedTypeKamar.idTypeKamar] > 0) {
          const updatedCart = [...cartItems];
          updatedCart[existingRoomIndex].quantity += 1;
          setCartItems(updatedCart);
          showAlert(
            "Berhasil",
            "Kamar berhasil ditambahkan ke keranjang!",
            "success"
          );
        } else {
          showAlert(
            "Peringatan",
            "Tidak ada kamar tambahan tersedia untuk tipe ini",
            "warning"
          );
        }
      } else {
        // Add new room type to cart
        const newRoomItem = {
          type: "room",
          idTypeKamar: selectedTypeKamar.idTypeKamar,
          namaTypeKamar: selectedTypeKamar.namaTypeKamar,
          hargaKamar: selectedTypeKamar.hargaKamar,
          quantity: 1,
          // Perbaiki mapping fasilitas - sesuaikan dengan struktur data dari API
          fasilitasKamar:
            selectedTypeKamar.fasilitas ||
            selectedTypeKamar.fasilitasKamar ||
            "-",
          kapasitasKamar:
            selectedTypeKamar.kapasitas ||
            selectedTypeKamar.kapasitasKamar ||
            "0",
        };

        setCartItems((prevItems) => [...prevItems, newRoomItem]);
        showAlert(
          "Berhasil",
          "Kamar berhasil ditambahkan ke keranjang!",
          "success"
        );
      }

      // Reset selected room type
      setSelectedTypeKamar(null);
      // Reset dropdown
      const dropdown = document.querySelector('select[name="typeKamar"]');
      if (dropdown) {
        dropdown.value = "";
      }
    };

    return (
      <>
        {/* 1. CARD INFORMASI PAKET - Update otomatis tapi gak bisa diklik */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">
            Informasi Paket & Harga
          </h2>

          {selectedTypeKamar ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Kamar Saja */}
              <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="font-bold text-lg mb-2 text-gray-800">
                  Kamar Saja
                </div>
                <div className="text-gray-600 mb-3 text-sm">
                  <p className="mb-1">• Hanya kamar</p>
                  <p className="mb-1">• Tanpa makanan</p>
                </div>
                <div className="font-bold text-blue-600 text-xl">
                  {formatRupiah(calculatePackagePrice(false, false))}
                </div>
              </div>

              {/* Kamar + Sarapan */}
              <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="font-bold text-lg mb-2 text-gray-800">
                  Kamar + Sarapan
                </div>
                <div className="text-gray-600 mb-3 text-sm">
                  <p className="mb-1">• Kamar standar</p>
                  <p className="mb-1">
                    • Sarapan untuk {formData.jumlahTamu || 1} orang
                  </p>
                </div>
                <div className="text-xs text-gray-500 mb-2">
                  Sarapan:{" "}
                  {formatRupiah(
                    (getMenuPrice("breakfast_paket1") || 20000) *
                      (formData.jumlahTamu || 1)
                  )}
                </div>
                <div className="font-bold text-blue-600 text-xl">
                  {formatRupiah(calculatePackagePrice(true, false))}
                </div>
              </div>

              {/* Kamar + Makan Malam */}
              <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="font-bold text-lg mb-2 text-gray-800">
                  Kamar + Makan Malam
                </div>
                <div className="text-gray-600 mb-3 text-sm">
                  <p className="mb-1">• Kamar standar</p>
                  <p className="mb-1">
                    • Makan malam untuk {formData.jumlahTamu || 1} orang
                  </p>
                </div>
                <div className="text-xs text-gray-500 mb-2">
                  Makan Malam:{" "}
                  {formatRupiah(
                    (getMenuPrice("dinner_paket1") || 35000) *
                      (formData.jumlahTamu || 1)
                  )}
                </div>
                <div className="font-bold text-blue-600 text-xl">
                  {formatRupiah(calculatePackagePrice(false, true))}
                </div>
              </div>

              {/* Paket Lengkap */}
              <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="font-bold text-lg mb-2 text-gray-800">
                  Paket Lengkap
                </div>
                <div className="text-gray-600 mb-3 text-sm">
                  <p className="mb-1">• Kamar standar</p>
                  <p className="mb-1">• Sarapan & makan malam</p>
                  <p className="mb-1">
                    • Untuk {formData.jumlahTamu || 1} orang
                  </p>
                </div>
                <div className="text-xs text-gray-500 mb-2">
                  Sarapan:{" "}
                  {formatRupiah(
                    (getMenuPrice("breakfast_paket1") || 25000) *
                      (formData.jumlahTamu || 1)
                  )}
                  <br />
                  Makan Malam:{" "}
                  {formatRupiah(
                    (getMenuPrice("dinner_paket1") || 35000) *
                      (formData.jumlahTamu || 1)
                  )}
                </div>
                <div className="font-bold text-blue-600 text-xl">
                  {formatRupiah(calculatePackagePrice(true, true))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 text-center">
              <p className="text-yellow-800">
                ⚠️ Silakan pilih tipe kamar untuk melihat harga paket
              </p>
            </div>
          )}
        </div>

        {/* 2. PILIH TIPE KAMAR + TOMBOL TAMBAH */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Pilih Tipe Kamar</h2>

          <div className="flex gap-3 items-end">
            <div className="flex-grow">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipe Kamar
              </label>
              <select
                name="typeKamar"
                value={formData.typeKamar || ""}
                onChange={handleTypeKamarChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">-- Pilih Tipe Kamar --</option>
                {typeKamarOptions &&
                  typeKamarOptions.map((type) => (
                    <option
                      key={type.idTypeKamar}
                      value={type.idTypeKamar}
                      disabled={
                        availableRooms && availableRooms[type.idTypeKamar] <= 0
                      }
                    >
                      {type.namaTypeKamar} - {formatRupiah(type.hargaKamar)} -
                      Tersedia:{" "}
                      {availableRooms ? availableRooms[type.idTypeKamar] : 0}
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="button"
              className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded disabled:opacity-50 disabled:cursor-not-allowed"
              onClick={addToCartWithPackage}
              disabled={
                !selectedTypeKamar ||
                availableRooms[selectedTypeKamar?.idTypeKamar] <= 0
              }
            >
              + Tambah Kamar
            </button>
          </div>

          {/* Info kamar yang dipilih */}
          {selectedTypeKamar && (
            <div className="mt-4 p-4 bg-blue-50 rounded-md border border-blue-200">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold text-blue-800 mb-2">
                    {selectedTypeKamar.namaTypeKamar}
                  </h3>
                  <p className="text-sm text-blue-700">
                    <strong>Harga:</strong>{" "}
                    {formatRupiah(selectedTypeKamar.hargaKamar)}
                  </p>
                  <p className="text-sm text-blue-700">
                    <strong>Kapasitas:</strong>{" "}
                    {selectedTypeKamar.kapasitasKamar}
                  </p>
                  <p className="text-sm text-blue-700">
                    <strong>Tersedia:</strong>{" "}
                    {availableRooms
                      ? availableRooms[selectedTypeKamar.idTypeKamar]
                      : 0}{" "}
                    kamar
                  </p>
                </div>
                {selectedTypeKamar.fasilitasKamar && (
                  <div>
                    <h4 className="font-semibold text-blue-800 mb-2">
                      Fasilitas:
                    </h4>
                    <p className="text-sm text-blue-700">
                      {selectedTypeKamar.fasilitasKamar}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 3. TABEL KAMAR YANG DIPILIH */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center mb-4">
            <FaBed className="text-green-600 mr-2" size={18} />
            <h2 className="text-lg font-semibold">Kamar yang Dipilih</h2>
            {cartItems && cartItems.length > 0 && (
              <span className="ml-2 bg-green-100 text-green-800 text-xs px-2 py-1 rounded-full">
                {cartItems.reduce(
                  (total, item) => total + (item.quantity || 1),
                  0
                )}{" "}
                kamar
              </span>
            )}
          </div>

          {!cartItems || cartItems.length === 0 ? (
            <div className="bg-gray-100 p-4 rounded-md text-gray-500 text-center">
              <p className="font-medium">Belum ada kamar yang dipilih</p>
              <p className="text-sm mt-1">
                Pilih tipe kamar dan klik "Tambah Kamar" untuk menambahkan
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Tipe Kamar
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Fasilitas
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Kapasitas
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Harga
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Jumlah
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                      Subtotal
                    </th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {cartItems.map((item, index) => (
                    <tr key={index}>
                      <td className="px-4 py-4">
                        <div className="font-medium text-sm text-gray-900">
                          {item.namaTypeKamar}
                        </div>
                        {item.packageType && (
                          <div className="text-xs text-blue-600 font-medium">
                            {item.packageType}
                          </div>
                        )}
                        {(item.includeBreakfast || item.includeDinner) && (
                          <div className="text-xs text-green-600 mt-1">
                            {item.includeBreakfast && (
                              <span>
                                ✓ Sarapan ({item.jumlahTamu || 1} org)
                              </span>
                            )}
                            {item.includeBreakfast && item.includeDinner && (
                              <span> | </span>
                            )}
                            {item.includeDinner && (
                              <span>
                                ✓ Makan malam ({item.jumlahTamu || 1} org)
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-500">
                        {item.fasilitasKamar || item.fasilitas || "-"}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {item.kapasitasKamar}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {formatRupiah(item.totalPrice || item.hargaKamar)}
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center">
                          <button
                            onClick={() => decrementRoomQuantity(index)}
                            className="text-gray-600 hover:text-red-600 p-1 disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={(item.quantity || 1) <= 1}
                          >
                            <FaMinus size={12} />
                          </button>
                          <span className="mx-3 w-8 text-center text-sm">
                            {item.quantity || 1}
                          </span>
                          <button
                            onClick={() => incrementRoomQuantity(index)}
                            className="text-gray-600 hover:text-green-600 p-1"
                          >
                            <FaPlus size={12} />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold">
                        {formatRupiah(
                          (item.totalPrice || item.hargaKamar) *
                            (item.quantity || 1)
                        )}
                      </td>
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => removeFromCart(index)}
                          className="text-red-600 hover:text-red-800 p-1"
                        >
                          <FaTrash size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                {formData.tanggalCheckin &&
                  formData.tanggalCheckout &&
                  cartItems.length > 0 && (
                    <tfoot>
                      <tr className="bg-gray-50 font-medium">
                        <td colSpan={5} className="px-4 py-3 text-right">
                          Total Harga (
                          {cartItems.reduce(
                            (total, item) => total + (item.quantity || 1),
                            0
                          )}{" "}
                          kamar):
                        </td>
                        <td
                          colSpan={2}
                          className="px-4 py-3 font-bold text-blue-600"
                        >
                          {formatRupiah(calculateTotalAmount())}
                        </td>
                      </tr>
                    </tfoot>
                  )}
              </table>
            </div>
          )}
        </div>
      </>
    );
  }; 

  // Step 3: Layanan Tambahan
  const renderLayananTambahanStep = () => {
    // Function untuk mendapatkan jenis menu yang tersedia - DIPERBAIKI
    const getAvailableJenisMenu = (kategori) => {
      if (!kategori) return [];

      // Return standard jenis menu options
      return ["makanan", "minuman"];
    };

    // Handle perubahan filter menu - DIPERBAIKI
    const handleMenuFilterChange = async (e) => {
      const { name, value } = e.target;

      // Update form data
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        // Reset dependent fields
        ...(name === "kategoriMenu" && { jenisMenu: "", pilihMenu: "" }),
        ...(name === "jenisMenu" && { pilihMenu: "" }),
      }));

      // Fetch filtered menus when both kategori and jenis are selected
      if (name === "jenisMenu" && value && formData.kategoriMenu) {
        await fetchFilteredMenus(formData.kategoriMenu, value);
      } else if (name === "kategoriMenu" && value) {
        // Reset filtered menus when kategori changes
        setFilteredMenus([]);
      }
    };

    // Function untuk menambah item ke keranjang - DIPERBAIKI
    const handleTambahKePesanan = () => {
      if (!formData.pilihMenu || !formData.jumlahItemPesan) {
        alert("Silakan pilih menu dan jumlah item terlebih dahulu");
        return;
      }

      // Cari menu yang dipilih untuk mendapatkan harga
      const selectedMenu = filteredMenus.find(
        (menu) => menu.id === parseInt(formData.pilihMenu)
      );
      if (!selectedMenu) {
        alert("Menu tidak ditemukan");
        return;
      }

      // Buat item pesanan baru
      const newItem = {
        id: Date.now(), // Simple ID generation
        menuId: selectedMenu.id,
        menuName: selectedMenu.nama,
        quantity: parseInt(formData.jumlahItemPesan),
        price: selectedMenu.harga * parseInt(formData.jumlahItemPesan),
        unitPrice: selectedMenu.harga,
        jamKehadiran: formData.jamKehadiran || "-",
        catatan: formData.catatanPesanan || "",
        kategori: formData.kategoriMenu,
        jenis: formData.jenisMenu,
      };

      // Tambah ke array menuItems
      setMenuItems((prev) => [...prev, newItem]);

      // Reset form fields untuk pesanan menu
      setFormData((prev) => ({
        ...prev,
        pilihMenu: "",
        jumlahItemPesan: "",
        jamKehadiran: "",
        catatanPesanan: "",
      }));

      // Show success message
      alert("Menu berhasil ditambahkan ke pesanan!");
    };

    // Function untuk menghapus item dari keranjang
    const removeFromCart = (index) => {
      if (window.confirm("Yakin ingin menghapus item ini dari pesanan?")) {
        setMenuItems((prev) => prev.filter((_, i) => i !== index));
      }
    };

    return (
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center mb-4">
          <FaUtensils className="text-blue-600 mr-2" size={20} />
          <h2 className="text-xl font-semibold">Layanan Tambahan</h2>
        </div>

        <div className="mb-6">
          {/* INPUT JAM KEHADIRAN - Tampil jika ada include services */}
          {(includeOptions.includeBreakfast ||
            includeOptions.includeDinner) && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">
                  <FaClock className="inline mr-2" />
                  Jam Kehadiran untuk Layanan Resto{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="time"
                  name="jamKedatangan"
                  value={formData.jamKedatangan}
                  onChange={handleChange}
                  className={`w-full md:w-1/3 px-3 py-2 border rounded-md ${
                    formErrors.jamKedatangan
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                />
                {formErrors.jamKedatangan && (
                  <p className="text-red-500 text-sm mt-1">
                    {formErrors.jamKedatangan}
                  </p>
                )}
                <p className="text-sm text-blue-600 mt-1">
                  Jam ini akan digunakan untuk semua layanan restoran yang
                  dipilih
                </p>
              </div>
            </div>
          )}

          {/* Include Breakfast Option */}
          <div className="flex items-center mb-4">
            <input
              type="checkbox"
              id="includeBreakfast"
              name="includeBreakfast"
              checked={includeOptions.includeBreakfast}
              onChange={handleIncludeOptionChange}
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
            />
            <label
              htmlFor="includeBreakfast"
              className="ml-2 text-sm font-medium text-gray-700"
            >
              Include Breakfast ({formData.jumlahTamu} porsi)
            </label>
          </div>

          {includeOptions.includeBreakfast && (
            <div className="ml-6 p-4 bg-gray-50 rounded-md mb-4 border border-gray-200">
              {/* HAPUS input jam kedatangan dari sini - sudah ada di atas */}

              <div className="mb-4">
                <label className="block text-gray-700 mb-2">
                  Paket Sarapan <span className="text-red-500">*</span>
                </label>
                <select
                  name="paketSarapan"
                  value={formData.paketSarapan}
                  onChange={handleChange}
                  className={`w-full md:w-1/2 px-3 py-2 border rounded-md ${
                    formErrors.paketSarapan
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                  disabled={isLoading}
                >
                  <option value="">
                    {isLoading ? "Memuat menu..." : "Pilih Paket"}
                  </option>
                  {!isLoading && renderDinnerOptions()}
                </select>
                {formErrors.paketSarapan && (
                  <p className="text-red-500 text-sm mt-1">
                    {formErrors.paketSarapan}
                  </p>
                )}
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 mb-2">
                  Catatan Sarapan
                </label>
                <textarea
                  name="catatanSarapan"
                  value={formData.catatanSarapan}
                  onChange={handleChange}
                  placeholder="Contoh: Alergi kacang, tidak makan daging babi, dll."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows="2"
                />
              </div>

              {formData.paketSarapan && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span>Harga per Kamar:</span>
                    <span>
                      {formatRupiah(getMenuPrice(formData.paketSarapan))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span>Jumlah Kamar:</span>
                    <span>{formData.jumlahPesanKamar} kamar</span>
                  </div>
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span>Jam Pelayanan:</span>
                    <span>{formData.jamKedatangan || "Belum diisi"}</span>
                  </div>
                  <div className="border-t border-blue-300 pt-2 flex justify-between items-center font-semibold text-blue-600">
                    <span>Total Sarapan:</span>
                    <span>{formatRupiah(calculateBreakfastPrice())}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Include Dinner Option */}
          <div className="flex items-center mb-4">
            <input
              type="checkbox"
              id="includeDinner"
              name="includeDinner"
              checked={includeOptions.includeDinner}
              onChange={handleIncludeOptionChange}
              className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
            />
            <label
              htmlFor="includeDinner"
              className="ml-2 text-sm font-medium text-gray-700"
            >
              Include Dinner ({formData.jumlahTamu} porsi)
            </label>
          </div>

          {includeOptions.includeDinner && (
            <div className="ml-6 p-4 bg-gray-50 rounded-md mb-4 border border-gray-200">
              {/* HAPUS input waktu makan malam - gunakan jam kehadiran yang sama */}

              <div className="mb-4">
                <label className="block text-gray-700 mb-2">
                  Paket Makan Malam <span className="text-red-500">*</span>
                </label>
                <select
                  name="paketMakanMalam"
                  value={formData.paketMakanMalam}
                  onChange={handleChange}
                  className={`w-full md:w-1/2 px-3 py-2 border rounded-md ${
                    formErrors.paketMakanMalam
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                  disabled={isLoading}
                >
                  <option value="">
                    {isLoading ? "Memuat menu..." : "Pilih Paket"}
                  </option>
                  {!isLoading && renderDinnerOptions()}
                </select>
                {formErrors.paketMakanMalam && (
                  <p className="text-red-500 text-sm mt-1">
                    {formErrors.paketMakanMalam}
                  </p>
                )}
              </div>

              <div className="mb-4">
                <label className="block text-gray-700 mb-2">
                  Catatan Makan Malam
                </label>
                <textarea
                  name="catatanMakanMalam"
                  value={formData.catatanMakanMalam}
                  onChange={handleChange}
                  placeholder="Contoh: Alergi seafood, vegetarian, dll."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows="2"
                />
              </div>

              {formData.paketMakanMalam && (
                <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span>Harga per Kamar:</span>
                    <span>
                      {formatRupiah(getMenuPrice(formData.paketMakanMalam))}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span>Jumlah Kamar:</span>
                    <span>{formData.jumlahPesanKamar} kamar</span>
                  </div>
                  <div className="flex justify-between items-center text-sm mb-2">
                    <span>Jam Pelayanan:</span>
                    <span>{formData.jamKedatangan || "Belum diisi"}</span>
                  </div>
                  <div className="border-t border-blue-300 pt-2 flex justify-between items-center font-semibold text-blue-600">
                    <span>Total Makan Malam:</span>
                    <span>{formatRupiah(calculateDinnerPrice())}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-md p-4 text-blue-700 text-sm">
          <p className="flex items-center">
            <FaClock className="mr-2" />
            <span>
              <strong>Catatan:</strong> Untuk pesanan akan dikirimkan ke kamar
              tamu sesuai dengan waktu yang ditentukan.
            </span>
          </p>
        </div>

        {/* Grand Total */}
        <div className="mt-6 p-4 bg-gray-100 rounded-md">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-lg">Grand Total:</h3>
            <div className="text-xl font-bold text-blue-700">
              {calculateGrandTotal()}
            </div>
          </div>
          {menuItems.length > 0 && (
            <div className="mt-2 text-sm text-gray-600">
              Termasuk {menuItems.length} item menu tambahan
            </div>
          )}
        </div>
      </div>
    );
  };

  // Step 4: Pembayaran
  const renderPembayaranStep = () => {
    return (
      <>
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="flex items-center mb-4">
            <FaClock className="text-blue-600 mr-2" size={20} />
            <h2 className="text-xl font-semibold">Ringkasan Booking</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <h3 className="font-medium text-gray-700 mb-2">Detail Tamu</h3>
              <div className="bg-gray-50 p-3 rounded-md">
                <p>
                  <span className="font-medium">Nama:</span> {formData.namaTamu}
                </p>
                <p>
                  <span className="font-medium">No. Telepon:</span>{" "}
                  {formData.nomorTeleponTamu}
                </p>
                {formData.emailTamu && (
                  <p>
                    <span className="font-medium">Email:</span>{" "}
                    {formData.emailTamu}
                  </p>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-medium text-gray-700 mb-2">Detail Booking</h3>
              <div className="bg-gray-50 p-3 rounded-md">
                <p>
                  <span className="font-medium">Check-in:</span>{" "}
                  {formData.tanggalCheckin}
                </p>
                <p>
                  <span className="font-medium">Check-out:</span>{" "}
                  {formData.tanggalCheckout}
                </p>
                <p>
                  <span className="font-medium">Jumlah Tamu:</span>{" "}
                  {formData.jumlahTamu} orang
                </p>
                <p>
                  <span className="font-medium">Jumlah Kamar:</span>{" "}
                  {cartItems.reduce((total, item) => total + item.quantity, 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="mb-4">
            <h3 className="font-medium text-gray-700 mb-2">
              Kamar yang Dipesan
            </h3>
            <div className="bg-gray-50 p-3 rounded-md">
              <div className="flex flex-col">
                {cartItems.map((item, index) => (
                  <div key={index} className="flex justify-between py-1">
                    <span>
                      {item.namaTypeKamar} x {item.quantity}
                    </span>
                    <span>{formatRupiah(item.hargaKamar * item.quantity)}</span>
                  </div>
                ))}
                <div className="border-t border-gray-300 mt-2 pt-2 flex justify-between font-bold">
                  <span>Subtotal Kamar</span>
                  <span className="text-blue-600">
                    {formatRupiah(calculateTotalAmount())}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Ringkasan Layanan Tambahan */}
          {(includeOptions.includeBreakfast ||
            includeOptions.includeDinner ||
            menuItems.length > 0) && (
            <div className="mb-4">
              <h3 className="font-medium text-gray-700 mb-2">
                Layanan Tambahan
              </h3>
              <div className="bg-gray-50 p-3 rounded-md">
                <div className="flex flex-col">
                  {/* Breakfast */}
                  {includeOptions.includeBreakfast && formData.paketSarapan && (
                    <div className="flex justify-between py-1">
                      <span>
                        Sarapan (
                        {formData.paketSarapan === "indonesian"
                          ? "Indonesian Breakfast"
                          : formData.paketSarapan === "american"
                          ? "American Breakfast"
                          : "Continental Breakfast"}
                        ) x {formData.jumlahTamu} porsi -{" "}
                        {formData.jamKedatangan}
                      </span>
                      <span>{calculateBreakfastPrice()}</span>
                    </div>
                  )}

                  {/* Dinner */}
                  {includeOptions.includeDinner && formData.paketMakanMalam && (
                    <div className="flex justify-between py-1">
                      <span>
                        Makan Malam (
                        {formData.paketMakanMalam === "regular"
                          ? "Regular Dinner"
                          : formData.paketMakanMalam === "executive"
                          ? "Executive Dinner"
                          : "Premium Dinner"}
                        ) x {formData.jumlahTamu} porsi -{" "}
                        {formData.waktuMakanMalam}
                      </span>
                      <span>{calculateDinnerPrice()}</span>
                    </div>
                  )}

                  {/* Menu Items dari Restoran */}
                  {menuItems.length > 0 && (
                    <>
                      <div className="border-t border-gray-300 mt-2 pt-2">
                        <p className="font-medium text-sm text-gray-600 mb-2">
                          Menu Restoran:
                        </p>
                        {menuItems.map((item, index) => (
                          <div
                            key={index}
                            className="flex justify-between py-1 text-sm"
                          >
                            <span>
                              {item.menuName} x {item.quantity} -{" "}
                              {item.jamKehadiran}
                            </span>
                            <span>{formatRupiah(item.price)}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {/* Total Layanan Tambahan */}
                  {(includeOptions.includeBreakfast ||
                    includeOptions.includeDinner ||
                    menuItems.length > 0) && (
                    <div className="border-t border-gray-300 mt-2 pt-2 flex justify-between font-bold">
                      <span>Subtotal Layanan Tambahan</span>
                      <span className="text-blue-600">
                        {formatRupiah(calculateAdditionalServicesTotal())}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Grand Total */}
          <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-lg">Grand Total:</h3>
              <div className="text-xl font-bold text-blue-700">
                {calculateGrandTotal()}
              </div>
            </div>
          </div>

          {/* Catatan Khusus jika ada */}
          {((includeOptions.includeBreakfast && formData.catatanSarapan) ||
            (includeOptions.includeDinner && formData.catatanMakanMalam) ||
            menuItems.some((item) => item.catatan)) && (
            <div className="mt-4">
              <h3 className="font-medium text-gray-700 mb-2">Catatan Khusus</h3>
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                {includeOptions.includeBreakfast && formData.catatanSarapan && (
                  <p className="text-sm mb-2">
                    <span className="font-medium">Sarapan:</span>{" "}
                    {formData.catatanSarapan}
                  </p>
                )}
                {includeOptions.includeDinner && formData.catatanMakanMalam && (
                  <p className="text-sm mb-2">
                    <span className="font-medium">Makan Malam:</span>{" "}
                    {formData.catatanMakanMalam}
                  </p>
                )}
                {menuItems
                  .filter((item) => item.catatan)
                  .map((item, index) => (
                    <p key={index} className="text-sm mb-2">
                      <span className="font-medium">{item.menuName}:</span>{" "}
                      {item.catatan}
                    </p>
                  ))}
              </div>
            </div>
          )}

          {/* Status Pengiriman ke Restoran */}
          {includeOptions.sendToRestaurant && (
            <div className="mt-4 bg-green-50 border border-green-200 rounded-md p-3">
              <p className="text-sm text-green-700 flex items-center">
                <FaUtensils className="mr-2" />
                <span>
                  Pesanan akan dikirim ke restoran setelah check-in selesai
                </span>
              </p>
            </div>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="flex h-screen text-xs md:text-sm">
      <SidebarResepsionis />
      <div className="flex-1 overflow-auto px-4 py-4 mt-0">
        <Header />
        <div className="flex-1 overflow-auto p-4 mt-0">
          <h1 className="text-2xl font-bold mb-6">Pemesanan Kamar Baru</h1>

          {/* Step Indicator */}
          {renderStepIndicator()}

          {/* Form Container */}
          <div className="mb-6">{renderStepContent()}</div>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            {activeStep > 1 && (
              <button
                type="button"
                onClick={prevStep}
                className="bg-gray-500 text-white px-6 py-2 rounded-md hover:bg-gray-600"
              >
                Kembali
              </button>
            )}

            {activeStep < 4 ? (
              <button
                type="button"
                onClick={nextStep}
                className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 ml-auto"
              >
                Lanjut
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 ml-auto"
              >
                Pesan Sekarang
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Custom Alert Component */}
      {alertState.isOpen && (
        <CustomAlert
          isOpen={alertState.isOpen}
          title={alertState.title}
          message={alertState.message}
          icon={alertState.icon}
          onClose={closeAlert}
          onConfirm={alertState.onConfirm}
        />
      )}
    </div>
  );
};

export default PesananResepsionis;
