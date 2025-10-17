import express from "express";

// umum
import {
  loginPetugasResto,
  loginPetugasWisata,
  loginPetugasHotel,
  logoutPetugas,
  refreshToken,
} from "../controller/pengguna/authPetugasController.js";

import { verifyToken } from "../Middleware/verifyToken.js";

import {
  getAllHakAkses,
  getHakAksesById,
  createHakAkses,
  updateHakAkses,
  deleteHakAkses,
} from "../controller/pengguna/hakAksesController.js";

import {
  getAllPetugas,
  getPetugasById,
  createPetugas,
  updatePetugas,
  deletePetugas,
  getAllPetugasWisata,
  getAllPetugasResto,
  getAllPetugasHotel,
} from "../controller/pengguna/petugasController.js";

import {
  getAllPelanggan,
  getPelangganById,
  createPelanggan,
  updatePelanggan,
  deletePelanggan,
  getPelangganResto,
  registerPelanggan,
  getRiwayatPesananByIdPelanggan,
  getNotifikasiByIdPelanggan,
  addPlgResto,
  getAllCariDataPelangganResto,
} from "../controller/pengguna/pelangganController.js";

import {
  loginPelanggan,
  logoutPelanggan,
  refreshTokenPelanggan,
} from "../controller/pengguna/authPelangganController.js";

// wisata
import {
  getWisata,
  getWisataById,
  searchWisata,
  createWisata,
  updateWisata,
  deleteWisata,
  updateStokTiket,
} from "../controller/wisata/wisataController.js";

import { getHotelAndReservasiNotifications } from "../controller/wisata/notifikasiWisataController.js";

import { updateStokKamar } from "../controller/wisata/updateStokKamarController.js";

//resto
import {
  getMeja,
  getMejaById,
  createMeja,
  updateMeja,
  deleteMeja,
  pelayanUpdateMeja,
} from "../controller/resto/mejaController.js";

import {
  getMenu,
  getMenuById,
  searchMenuByName,
  createMenu,
  updateMenu,
  deleteMenu,
} from "../controller/resto/menuController.js";

//hotel

import {
  getAllTypeKamar,
  getTypeKamarById,
  createTypeKamar,
  updateTypeKamar,
  deleteTypeKamar,
} from "../controller/hotel/typeKamarController.js";

import {
  getAllKamar,
  getAllKamarPelanggan,
  getKamarById,
  createKamar,
  updateKamar,
  deleteKamar,
} from "../controller/hotel/kamarController.js";

import {
  createPesananWisata,
  getAllPesananWisata,
  getPesananWisataById,
  updatePesananWisata,
  deletePesananWisata,
} from "../controller/wisata/pesananWisataController.js";

import {
  createPesananRestoPelayan,
  getAllPesananResto,
  getPesananRestoById,
  updatePesananResto,
  deletePesananResto,
  createPesananResto,
} from "../controller/resto/pesananRestoController.js";

import {
  addPembayaran,
  getAllPembayaran,
  getPembayaranById,
  getPembayaranByPesananWisata,
  addDetailPembayaran,
  updatePembayaran,
  getDetailPembayaranByIdPembayaran,
  getPembayaranRestoById,
  getPembayaranHotelById,
  // checkExpiredPayments,
  // checkPaymentStatus,
  // checkExpiredPaymentsEndpoint
  checkExistingPayment,
  logPaymentEvent,
  checkPendingPayment,
  cancelPaymentTracking,
  cekStatusPembayaran,
  getRiwayatPesananPelanggan,
  getPembayaranByBooking,
  getPembayaranRestoByIdHotel,
  deletePembayaran,
  updatePembayaranHotel,
  getPesananRestoByBooking,
  addPembayaranHotel,
} from "../controller/pembayaran/pembayaranController.js";

import {
  getAllBooking,
  getBookingById,
  createBooking,
  updateBooking,
  deleteBooking,
} from "../controller/hotel/bookingController.js";

import {
  getDataCardWisata,
  getDataGrafikWisata,
  getDataGrafikPemasukan,
  getDataPieWisataTerlaris,
  getJenisPesanan,
  getOrderList,
} from "../controller/wisata/dashboardWisataController.js";

import {
  getDetailPesananByKode,
  updateVerifyTiket,
  getUnverifiedOrders,
  getDetailPesananById,
  getVerifiedOrders,
} from "../controller/wisata/pintuMasukController.js";

import { getWisataLoket } from "../controller/wisata/menuWisataController.js";

import {
  getJumlahPengunjungLoket,
  getJumlahPesananWisataSelesai,
  getPendapatanHarianWisata,
  getPesananBaruWisataHariIni,
} from "../controller/wisata/dashboardLoketController.js";

import {
  getDashboardRestoData,
  getPemasukanChart,
  getMetodePemesananResto,
  getKalenderPesanan,
  getGrafikPesananResto,
  getRestoOrderList,
  getMenuFavoritDashboard,
} from "../controller/resto/dashboardRestoController.js";
import {
  getLaporanPesananResto,
  getLaporanPesananRestoById,
  getLaporanMenuFavorit,
} from "../controller/resto/laporanRestoController.js";

import {
  getPelayanDaftarPesanan,
  getPelayanDaftarPesananById,
  konfirmasiPesananDiantar,
  getPelayanDaftarPesananDiantar,
} from "../controller/resto/pelayanDaftarPesanController.js";

import {
  getDaftarPesananKasir,
  getDetailPembayaranUntukPelunasan,
  getKasirRiwayatTransaksi,
  getListOrderBelumLunas,
  getListOrderResto,
  getListOrderRestoById,
  getListPaidTourismHotelOrders,
  getPaidTourismHotelOrderById,
  getStrukPelunasanResto,
  getStrukPembayaranResto,
  lunaskanPembayaran,
} from "../controller/resto/kasirRestoController.js";

import {
  sseNotifLayananPrasmanan,
  sseNotifLayananTambahan,
  sseNotifRoomServiceResto,
  ssePesananBaru,
} from "../controller/resto/sseKasirController.js";

import {
  ssePesananSiap,
  broadcastPesananSiap,
  ssenotifikasiDapur,
} from "../controller/resto/sseDapurController.js";

import { addPembayaranResto } from "../controller/pembayaran/pembayaranRestoController.js";

import {
  getDaftarPesananDapur,
  getDaftarPesananKomplit,
  updateStatusMakanan,
  confirmOrderComplete,
  getRiwayatPesanan,
} from "../controller/resto/dapurRestoController.js";
import {
  confirmOrder,
  getNotificationsAllLayanan,
  getOrderDetailNotif,
} from "../controller/resto/notificationRestoControllers.js";

import {
  sseNotifPeringatanPesanan,
  startSchedulerPeringatanPesanan,
  testBroadcastPeringatan,
} from "../controller/resto/sseNotifPeringatan.js";

import {
  createBookingOTA,
  getAllBookingOTA,
  getBookingOTAById,
  updateBookingOTA,
  deleteBookingOTA,
  getMetodePembayaran,
  getTypeKamarWithPrice,
} from "../controller/hotel/PesananOTAController.js";

import {
  importBookingOTA,
  uploadBookingOTA,
} from "../controller/hotel/ImportOTAController.js";

import {
  getRevenueGrowth,
  getBookingSource,
  getRoomTypePopularity,
  getHotelDashboardStats,
  getAvailableRoomDetails,
  getTodayOrders,
  getThisMonthOrders,
  getTotalRevenueByPeriod,
  getThisMonthRevenue,
  getFullDashboardStats,
} from "../controller/hotel/DashboardAdminHotelController.js";

import { getLaporanPesanan } from "../controller/hotel/laporanHotelController.js";

import {
  getBookingStatus,
  updateBookingStatus,
  // searchBooking,
  // getBookingDetails,
  // getAvailableRoomsBooking
} from "../controller/hotel/bookingStatusController.js";

import {
  getDataTypeKamarChekin,
  createBookingByResepsionis, // Changed from createCheckin to createBooking
  getAllBookings,
  getBookingByIdResepsionis,
  //menu
  getAllMenusbyHotel,
  getMenusByCategory,
  getMenusByType,
  getFilteredMenus,
  getMenuCategories,
  getMenuTypes,
  addIncludeResto,
  getIncludeRestoByPelanggan,
} from "../controller/hotel/PesananResepsionisController.js";

import {
  getAllRiwayatPesanan,
  getMetodePembayaranRiwayat,
} from "../controller/hotel/RiwayatPesananHotelController.js";

import {
  getAllCheckouts,
  getBillingDetails,
  processCheckout,
  sendWhatsAppReminder,
  getCheckoutStats,
  processPaymentCheckout,
  updatePembayaranRestaurant,
  processPaymentWithRestaurant,
  getRestaurantBillDetails,
  getCheckoutData,
  findPaymentByBooking,
  getBillingDetailsByBooking,
  getAllRestaurantBillsByBooking,

  // tagihan
  refreshBillingData,
  updateLatePenaltyForBooking,
} from "../controller/hotel/checkoutController.js";

import {
  getStatusCheckIn,
  updateStatusCheckIn,
  getAvailableRooms,
  //edit
  calculateExtensionCost,
  confirmExtendStay,
} from "../controller/hotel/checkinStatusController.js";

import {
  getStatusCheckOut,
  getCheckoutById,
  updatePaymentStatus,
  updateCheckoutData,
  processPayment,
} from "../controller/hotel/checkoutStatusController.js";

import {
  searchBookingValidation,
  getBookingDetailsValidation,
  getAvailableRoomsValidation,
  // processPaymentValidation,
  processCheckInValidation,
  generateReceiptValidation,
} from "../controller/hotel/bookingValidationController.js";

import {
  createPesananWisatabyHotel,
  getAllPesananWisatabyHotel,
  getPesananWisataByIdHotel,
} from "../controller/hotel/PesananWisataHotelController.js";

import {
  getCheckedInGuests,
  getCheckedInGuestById,
  searchCheckedInGuests,
  getAvailableRoom,
  getAllMenuForHotelOrder,
  // Fungsi untuk pesanan resto hotel
  createPesananRestoHotel,
  getPesananRestoHotelById,
  getAllPesananRestoHotel,
  updateStatusPesananRestoHotel,
  deletePesananRestoHotel,
  updateStatusPesananRestoHotelWithPayment,
  findBookingIdByRestaurantOrder,
  getPesananRestoHotelByIdWithBooking,
  verifyHotelBillUpdate,
} from "../controller/hotel/pesananrestoHotelController.js";

import {
  getDashboardData,
  getDashboardStatistics,
  getRoomDetails,
} from "../controller/hotel/DashboardResepsionisController.js";

import {
  getNotifikasiBookingResepsionis,
  // getHotelBookingNotifications,
  // createBookingNotification,
  // confirmBooking,
  // rejectBooking,
} from "../controller/hotel/NotificationController.js";

import {
  getNotaTagihan,
  getNotaByBooking,
} from "../controller/hotel/notaTagihanHotelController.js";

const router = express.Router();

router.post("/login/petugas/resto", loginPetugasResto);
router.post("/login/petugas/wisata", loginPetugasWisata);
router.post("/login/petugas/hotel", loginPetugasHotel);
router.delete("/logout/petugas", logoutPetugas);
router.get("/refresh-token", refreshToken);
router.get("/token", refreshToken);

// petugas
router.get("/allPetugas", getAllPetugas);
router.get("/petugas/:id", getPetugasById);
router.post("/addPetugas", createPetugas);
router.put("/update/:id", updatePetugas);
router.delete("/delete/:id", deletePetugas);
router.get("/allpetugas/wisata", getAllPetugasWisata);
router.get("/allPetugas/resto", getAllPetugasResto);
router.get("/allPetugas/hotel", getAllPetugasHotel);

router.get("/all-hak-akses", getAllHakAkses);
router.get("/hak-akses/:id", getHakAksesById);
router.post("/add-hak-akses", createHakAkses);
router.put("/update-hak-akses/:id", updateHakAkses);
router.delete("/delete-hak-akses/:id", deleteHakAkses);

// pelanggan
router.get("/allPelanggan", getAllPelanggan);
router.get("/pelanggan/:id", getPelangganById);
router.post("/addPelanggan", createPelanggan);
router.put("/updatePelanggan/:id", updatePelanggan);
router.delete("/deletePelanggan/:id", deletePelanggan);
router.post("/loginPelanggan", loginPelanggan);
router.delete("/logoutPelanggan", logoutPelanggan);
router.get("/refresh-token", refreshTokenPelanggan);
router.post("/addPlgResto", addPlgResto);
router.get("/resto/Plg", getPelangganResto);
router.post("/registerpelanggan", registerPelanggan);
router.get(
  "/riwayat/pesanan/pelanggan/:idPelanggan",
  getRiwayatPesananByIdPelanggan
);
router.get("/notifikasipelanggan/:idPelanggan", getNotifikasiByIdPelanggan);

//wisata
router.get("/allwisata", getWisata);
router.get("/wisata/:id", getWisataById);
router.get("/wisata/search", searchWisata);
router.post("/addwisata", createWisata);
router.put("/updateWisata/:id", updateWisata);
router.delete("/deleteWisata/:id", deleteWisata);
router.put("/updateStokTiket", updateStokTiket);

//resto
router.get("/allmeja", getMeja);
router.get("/meja/:id", getMejaById);
router.post("/addMeja", createMeja);
router.put("/updateMeja/:id", updateMeja);
router.put("/pelayanUpdateMeja/:id", pelayanUpdateMeja);
router.delete("/deleteMeja/:id", deleteMeja);
router.get("/pesananlistresto", getRestoOrderList);
//menu
router.get("/allMenu", getMenu);
router.get("/menu/:id", getMenuById);
router.get("/searchMenu", searchMenuByName);
router.post("/addMenu", createMenu);
router.put("/updateMenu/:id", updateMenu);
router.delete("/deleteMenu/:id", deleteMenu);

// hotel
// type kamar
router.get("/allTypeKamar", getAllTypeKamar);
router.get("/TypeKamar/:id", getTypeKamarById);
router.post("/addTypeKamar", createTypeKamar);
router.put("/updateTypeKamar/:id", updateTypeKamar);
router.delete("/deleteTypeKamar/:id", deleteTypeKamar);
//kamar
router.get("/allKamar", getAllKamar);
router.get("/allKamarPelanggan", getAllKamarPelanggan);
router.get("/Kamar/:id", getKamarById);
router.post("/addKamar", createKamar);
router.put("/updateKamar/:id", updateKamar);
router.delete("/deleteKamar/:id", deleteKamar);

//Pesanan Wisata
router.post("/addPesananWisata", createPesananWisata);
router.get("/allPesananWisata", getAllPesananWisata);
router.get("/pesananWisata/:id", getPesananWisataById);
router.put("/update/pesananWisata/:id", updatePesananWisata);
router.delete("/deletePesananWisata/:id", deletePesananWisata);

router.get("/notifikasiwisata", getHotelAndReservasiNotifications);

//booking hotel
router.get("/allbooking", getAllBooking);
router.get("/booking/:id", getBookingById);
router.post("/addbooking", createBooking);
router.put("/updatebooking/:id", updateBooking);
router.delete("/deletebooking/:id", deleteBooking);

//pesanan Resto
router.post("/addPesananRestoPelayan", createPesananRestoPelayan);
router.get("/allPesananResto", getAllPesananResto);
router.get("/pesananResto/:id", getPesananRestoById);
router.put("/updatePesananResto/:id", updatePesananResto);
router.delete("/deleteResto/:id", deletePesananResto);
router.get("/laporan/resto", getLaporanPesananResto);
router.get("/laporan/resto/:idPesananResto", getLaporanPesananRestoById);
router.get("/laporan/menu/favorit", getLaporanMenuFavorit);

//pembayaran
router.post("/pembayaran/pesanan/resto", addPembayaranResto);
router.post("/pembayaranPesanan", addPembayaran);
router.get("/allPembayaran", getAllPembayaran);
// Dalam file router
router.get("/pembayaranPesanan/:id", getPembayaranById);
router.get("/pembayaran/wisata/:idPesananWisata", getPembayaranByPesananWisata);
router.post("/detailPembayaran", addDetailPembayaran);
router.put("/updatePembayaran/:id", updatePembayaran);
router.get(
  "/detailpembayaran/:idPembayaran",
  getDetailPembayaranByIdPembayaran
);
router.get("/pembayaran/pesananresto/:idPesananResto", getPembayaranRestoById);
router.get("/pembayaran/pesananhotel/:idBooking", getPembayaranHotelById);
router.get("/checkExistingPayment"), checkExistingPayment;
router.get("logPaymentEvent", logPaymentEvent);
router.get("/checkPendingPayment", checkPendingPayment);
router.get("/cancelPayment", cancelPaymentTracking);
router.get("/cekStatusPembayaran/:idPembayaran", cekStatusPembayaran);

//dashboardwisata
router.get("/dashboard/wisata/card", getDataCardWisata);
router.get("/dashboard/wisata/grafik", getDataGrafikWisata);
router.get("/dashboard/wisata/grafikPemasukan", getDataGrafikPemasukan);
router.get("/dashboard/wisata/pieWisataTerlaris", getDataPieWisataTerlaris);
router.get("/dashboard/wisata/chartJenisPesanan", getJenisPesanan);
router.get("/dashboard/wisata/orderListWisata", getOrderList);

//loketwisata
router.get("/menuwisata", getWisataLoket);
router.get("/detail/:id", getDetailPesananById);
router.get("/kode/:kode", getDetailPesananByKode);
router.put("/verify/:id", updateVerifyTiket);
router.get("/unverified", getUnverifiedOrders);
router.get("/verified", getVerifiedOrders);
router.post("/addPesananResto", createPesananResto);
router.get("/booking/wisatahotel/:id", getBookingById);
//updatekamarwisata
router.put("/updatekamarwisata", updateStokKamar);

//dahboardloket
router.get("/pengunjung-loket", getJumlahPengunjungLoket);
router.get("/pesanan-wisata-selesai", getJumlahPesananWisataSelesai);
router.get("/pendapatan-harian-wisata", getPendapatanHarianWisata);
router.get("/pesanan-baru-wisata", getPesananBaruWisataHariIni);
// Rute Pembayaran Umum
router.post("/pembayaran", addPembayaranHotel);
router.get("/pembayaran", getAllPembayaran);
router.get("/pembayaran/:idBooking", getPembayaranHotelById);
router.delete("/pembayaran/:id", deletePembayaran);
router.put("/pembayaranhotel/:id", updatePembayaranHotel);
router.get("/pesanan-resto/by-booking/:idBooking", getPesananRestoByBooking);
// Rute Detail Pembayaran
router.post("/detail-pembayaran", addDetailPembayaran);
router.get(
  "/detail-pembayaran/:idPembayaran",
  getDetailPembayaranByIdPembayaran
);

// Rute Pembayaran Hotel
router.get("/pembayaran/hotel/:idBooking", getPembayaranByBooking);
// Rute Pembayaran Resto
router.get("/pembayaran/resto/:id", getPembayaranRestoByIdHotel);

//Pesanan OTA
router.post("/addbookingOTA", createBookingOTA);
router.get("/allbookingOTA", getAllBookingOTA);
router.get("/booking/:id", getBookingOTAById);
router.put("/updatebookingOTA/:id", updateBookingOTA);
router.delete("/deletebookingOTA/:id", deleteBookingOTA);
router.get("/pesanan/metodepembayaran", getMetodePembayaran);
router.get("/typeKamarWithPrice", getTypeKamarWithPrice);

//Import Excel OTA
router.post("/import-ota", uploadBookingOTA.single("file"), importBookingOTA);

// Dashboard admin hotel
router.get("/revenue-growth", getRevenueGrowth);
router.get("/booking-source", getBookingSource);
router.get("/room-type-popularity", getRoomTypePopularity);
// Main dashboard stats (periode bulan ini)
router.get("/stats", getHotelDashboardStats);
router.get("/full-stats", getFullDashboardStats);
router.get("/available-rooms", getAvailableRoomDetails);
router.get("/today-orders", getTodayOrders); // Pesanan hari ini
router.get("/month-orders", getThisMonthOrders); // Pesanan bulan ini
router.get("/total-revenue", getTotalRevenueByPeriod); // Revenue dengan periode custom
router.get("/month-revenue", getThisMonthRevenue); // Revenue bulan ini
//laporan admin hotel
router.get("/laporan", getLaporanPesanan);

//status booking
router.get("/status/booking", getBookingStatus);
router.put("/Update/status/booking/:id", updateBookingStatus);

// router.get('/booking/search', searchBooking);
// router.get('/status/booking/:idBooking', getBookingDetails);
// router.get('/available', getAvailableRoomsBooking);

//booking by resepsionis
router.post("/add/checkin", createBookingByResepsionis);
router.get("/checkin/typeKamar", getDataTypeKamarChekin);
router.get("/bookings", getAllBookings);
router.get("/booking/:id", getBookingByIdResepsionis);
//menu
// Get all menus with optional filters
router.get("/menu", getAllMenusbyHotel);
// Get menus by category (breakfast, dinner, etc)
router.get("/menu/category/:kategori", getMenusByCategory);
router.get("/menu/type/:jenis", getMenusByType);
router.get("/menu/filtered", getFilteredMenus);
router.get("/menu/categories", getMenuCategories);
router.get("/menu/types", getMenuTypes);
router.post("/add/includeResto", addIncludeResto);
router.get("/include/resto/:id", getIncludeRestoByPelanggan);

//status pesanan hotel
router.get("/status/checkin", getStatusCheckIn);
router.put("/Update/status/checkin/:idBooking", updateStatusCheckIn);
router.get("/available-rooms", getAvailableRooms);
// Routes untuk perpanjangan masa menginap
router.post(
  "/pembayaran/:idPembayaran/hitung-perpanjangan",
  calculateExtensionCost
);
router.post(
  "/pembayaran/:idPembayaran/konfirmasi-perpanjangan",
  confirmExtendStay
);

// Get all check-out data
router.get("/checkout", getAllCheckouts);
router.get("/checkout/stats", getCheckoutStats);
router.get("/checkout/restaurant-bills/:id", getBillingDetails);
router.post("/checkout/:id/reminder", sendWhatsAppReminder);
router.post("/checkout/:idBooking", processCheckout);
router.post("/checkout/:id/proses-pembayaran", processPaymentCheckout);
router.put("/checkout/update-payment/:idBooking", updatePembayaranRestaurant);
router.post(
  "/checkout/:id/payment-with-restaurant",
  processPaymentWithRestaurant
);
router.get("/checkout/billing-resto/:idBooking", getRestaurantBillDetails);
router.get("/checkout/test/:id", getCheckoutData);
router.get("/checkout/find-payment/:id", findPaymentByBooking);
router.get("/checkout/billing-by-booking/:id", getBillingDetailsByBooking);
router.put(
  "/checkout/update-late-penalty/:idBooking",
  updateLatePenaltyForBooking
);
router.get("/checkout/refresh-billing/:id", refreshBillingData);

//detail pesanan
router.get("/riwayatPesanan", getAllRiwayatPesanan);
router.get("/metodePembayaran", getMetodePembayaranRiwayat);

//checkout status
router.get("/status/checkout", getStatusCheckOut);
router.get("/checkout/:id", getCheckoutById);
router.put("/checkout/:id/status-pembayaran", updatePaymentStatus);
router.put("/checkout/:id", updateCheckoutData);
router.post("/checkout/:id/proses-pembayaran", processPayment);

//booking validation
router.get("/resepsionis/hotel/search", searchBookingValidation);
router.get("/booking/details/:idBooking", getBookingDetailsValidation);
router.get("/availablerooms", getAvailableRoomsValidation);
router.get("/rooms/available", getAvailableRoomsValidation);

// router.post('/payment', processPaymentValidation);

router.post("/hotel/proses/checkin", processCheckInValidation);
router.get("/receipt/:idBooking", generateReceiptValidation);

//pesanan wisata by hotel
router.post("/create/pesananwisata", createPesananWisatabyHotel);
router.get("/get/pesananwisata", getAllPesananWisatabyHotel);
router.get("/pesananWisata/:id", getPesananWisataByIdHotel);

//search resto by hotel
router.get("/checkin-guests", getCheckedInGuests);
router.get("/checkin-guests/search", searchCheckedInGuests);
router.get("/checkin-guests/:idCheckin", getCheckedInGuestById);
router.get("/available-rooms", getAvailableRoom);
router.get("/hotel-orders/menu", getAllMenuForHotelOrder);
// Routes untuk pesanan resto hotel
router.post("/add/hotel-orders", createPesananRestoHotel);
router.get("/hotel-orders", getAllPesananRestoHotel);
router.get("/hotel-orders/:id", getPesananRestoHotelById);
router.put("/hotel-orders/:id/status", updateStatusPesananRestoHotel);
router.delete("/hotel-orders/:id", deletePesananRestoHotel);
router.put(
  "/hotel-orders/:id/status-with-payment",
  updateStatusPesananRestoHotelWithPayment
);
router.get(
  "/hotel-orders/:id/findBookingResto",
  findBookingIdByRestaurantOrder
);
router.get(
  "/hotel-orders/:id/with-booking",
  getPesananRestoHotelByIdWithBooking
);
router.put("/hotel-bills/verify/:idBooking", verifyHotelBillUpdate);
router.get("/restaurant/all-bills/:bookingId", getAllRestaurantBillsByBooking);

//Dashboard Resepsionis
router.get("/dashboard", getDashboardData);
router.get("/dashboard/statistics", getDashboardStatistics);
router.get("/dashboard/rooms", getRoomDetails);

// Route untuk resepsionis (notifikasi)
router.get("/notifikasi/resepsionis", getNotifikasiBookingResepsionis);

// dashboard resto controllers
router.get("/dashboard/resto", getDashboardRestoData);
router.get("/dashboard/resto/chart", getPemasukanChart);
router.get("/dashboard/resto/pie/metode/pesanan", getMetodePemesananResto);
router.get("/kalender/pesanan/:tahun/:bulan", getKalenderPesanan);
router.get("/dashboard/resto/grafik/pesanan", getGrafikPesananResto);
router.get("/dashboard/resto/adminmenu/favorit", getMenuFavoritDashboard);

// SSE Kasir resto
router.get("/stream/pesanan/baru", ssePesananBaru);
router.get("/stream/notifikasi/layanan/tambahan", sseNotifLayananTambahan);
router.get("/stream/notifikasi/layanan/prasmanan", sseNotifLayananPrasmanan);
router.get("/stream/notifikasi/room/service", sseNotifRoomServiceResto);
router.get('/stream/notifikasi/dapur/resto', ssenotifikasiDapur);
// Route untuk SSE notifikasi peringatan
router.get("/stream/notifikasi/peringatan", sseNotifPeringatanPesanan);
// Route untuk testing (opsional - bisa dihapus di production)
router.get("/test/peringatan", (req, res) => {
  testBroadcastPeringatan();
  res.json({ message: "Test notification sent" });
});
// pelayan
//daftar pesanan pelayan
router.get("/pelayan/daftar/pesanan", getPelayanDaftarPesanan);
router.get("/pelayan/daftar/pesanan/diantar", getPelayanDaftarPesananDiantar);
router.get(
  "/pelayan/daftar/pesanan/:idPesananResto",
  getPelayanDaftarPesananById
);
router.put("/pelayan/konfirmasi/antar/:idPesanan", konfirmasiPesananDiantar);
// kasir resto controllers
router.get("/resto/riwayat/:idPelanggan", getRiwayatPesananPelanggan);
router.get("/resto/order/list", getListOrderResto);
router.get("/resto/order/list/:id", getListOrderRestoById);
router.get("/resto/struk/:idPesanan", getStrukPembayaranResto);
router.get("/resto/struk/pelunasan/:idPesanan", getStrukPelunasanResto);
router.get("/resto/order/paid", getListPaidTourismHotelOrders);
router.get("/resto/order/list/paid/:idPesanan", getPaidTourismHotelOrderById);
router.get("/resto/order/belum/lunas", getListOrderBelumLunas);
router.get(
  "/resto/order/belum/lunas/:idPembayaran",
  getDetailPembayaranUntukPelunasan
);
router.post("/resto/pembayaran/lunaskan", lunaskanPembayaran);
router.get("/resto/riwayat/transaksi/kasir", getKasirRiwayatTransaksi);

router.get("/resto/daftar/pesanan/kasir", getDaftarPesananKasir);
router.get("/resto/notifikasi/all/layanan", getNotificationsAllLayanan);
router.get("/resto/pesanan/detail/:orderId", getOrderDetailNotif);
router.put("/resto/pesanan/konfirmasi/:orderId", confirmOrder);

//dapur
router.get("/dapur/resto/pesanan/masuk", getDaftarPesananDapur);
router.get("/dapur/resto/pesanan/komplit", getDaftarPesananKomplit);
router.put(
  "/dapur/resto/update/status/makanan/:idDetailPesanan",
  updateStatusMakanan
);
router.put(
  "/dapur/resto/update/status/pesanan/:idPesananResto",
  confirmOrderComplete
);
router.get("/dapur/resto/riwayat", getRiwayatPesanan);

//ssedapur
router.get("/stream/pesanan/siap", ssePesananSiap);

// Route untuk mendapatkan data nota berdasarkan ID Pembayaran
router.get("/nota/:idPembayaran", getNotaTagihan);
// Route untuk mendapatkan nota berdasarkan ID Booking
router.get("/nota/booking/:idBooking", getNotaByBooking);
router.get('/cari/data/pelanggan/resto', getAllCariDataPelangganResto);

export default router; // Pastikan ini ada
