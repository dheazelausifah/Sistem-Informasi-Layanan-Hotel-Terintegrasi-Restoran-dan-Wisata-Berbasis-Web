import { BrowserRouter, Route, Routes } from "react-router-dom";
//landingpage
import LandingPage from "./components/pages/LandingPage";

// wisata
import LoginWisata from "./components/pages/LoginWisata";
//admin wisata
import Dashboard from "./components/wisata/adminWisata/DashboardWisata";
import KelolaWisata from "./components/wisata/adminWisata/kelolaWisata";
import KelolaUsers from "./components/wisata/adminWisata/kelolaUsers";
import LaporanWisata from "./components/wisata/adminWisata/laporanWisata";
import TambahWisata from "./components/wisata/adminWisata/tambahWisata";
import TambahUser from "./components/wisata/adminWisata/tambahUsers";
import ViewLaporan from "./components/wisata/adminWisata/viewLaporan";
//loket wisata
import DashboardLoket from "./components/wisata/loketWisata/DashboardLoket";
import PesananWisata from "./components/wisata/loketWisata/PesananWisata";
import Menuwisata from "./components/wisata/loketWisata/menuwisata";
import DataPesananWisata from "./components/wisata/loketWisata/DataPesananWisata";
import RincianPesanan from "./components/wisata/loketWisata/RincianPesanan";
import UbahDataPesanan from "./components/wisata/loketWisata/UbahDataPesanan";
import Pembayaranwisata from "./components/wisata/loketWisata/Pembayaranwisata";
import TransaksiPesanan from "./components/wisata/loketWisata/TransaksiPesanan";
import CetakTiket from "./components/wisata/loketWisata/CetakTiket";
import Reservasi from "./components/wisata/loketWisata/reservasi";
import PelunasanPembayaran from "./components/wisata/loketWisata/PelunasanPembayaran";
import DataPesananResto from "./components/wisata/loketWisata/DataPesananResto";
import UbahPesananResto from "./components/wisata/loketWisata/UbahPesananResto";
import MenuHotelWisata from "./components/wisata/loketWisata/menuhotelwisata";
import DataPesananHotel from "./components/wisata/loketWisata/DataPesananHotel";
// import notifikasiwisata from "./components/wisata/loketWisata/notifikasiwisata";
import NotifikasiWisata from "./components/wisata/loketWisata/notifikasiwisata";
import UbahPesananHotel from "./components/wisata/loketWisata/UbahPesananHotel";
import RiwayatPesanan from "./components/wisata/loketWisata/riwayatPesanan";
import ViewRiwayat from "./components/wisata/loketWisata/viewRiwayat";
import MenuRestoWisata from "./components/wisata/loketWisata/menurestowisata";

//pintu masuk
import PintuMasuk from "./components/wisata/pintumasukWisata/PintuMasuk";

//hotel
// import Notifikasi from "./components/hotel/resepsionisHotel/Notifikasi";
import LoginHotel from "./components/pages/LoginHotel";
//admin hotel
import SidebarHotel from "./components/hotel/adminHotel/SidebarHotel";
import HeaderHotel from "./components/hotel/adminHotel/HeaderHotel";

// Impor komponen hotel
import DashboardResepsionis from "./components/hotel/resepsionisHotel/DashboardResepsionis";
import BookingStatus from "./components/hotel/resepsionisHotel/BookingStatus";
import InputPesananOTA from "./components/hotel/resepsionisHotel/InputPesananOTA";
import ImportPesananOTA from "./components/hotel/resepsionisHotel/ImportPesananOTA";
import DetailPesananHotel from "./components/hotel/resepsionisHotel/DetailBooking";
import BayarPesananHotel from "./components/hotel/resepsionisHotel/BayarPesananHotel";
import PesananResepsionis from "./components/hotel/resepsionisHotel/PesananResepsionis";
import CheckInStatus from "./components/hotel/resepsionisHotel/CheckInStatus";
import CheckoutStatus from "./components/hotel/resepsionisHotel/CheckoutStatus";
import RiwayatPesananHotel from "./components/hotel/resepsionisHotel/RiwayatPesananHotel";
import NotaHotel from "./components/hotel/resepsionisHotel/NotaHotel";
import CheckoutKamar from "./components/hotel/resepsionisHotel/CheckoutKamar";
import BookingValidation from "./components/hotel/resepsionisHotel/BookingValidation";
import BookingDetailValidation from "./components/hotel/resepsionisHotel/BookingDetailValidation";
import PesananTiketbyHotel from "./components/hotel/resepsionisHotel/PesananTiketbyHotel";
import DashboardAdminHotel from "./components/hotel/adminHotel/DashboardAdminHotel";
import KelolaKamar from "./components/hotel/adminHotel/KelolaKamarHotel";
import TambahKamar from "./components/hotel/adminHotel/TambahKamar";
import TypeKamar from "./components/hotel/adminHotel/KelolaTypeKamar";
import TambahTypeKamar from "./components/hotel/adminHotel/TambahTypeKamar";
import KelolaUsersHotel from "./components/hotel/adminHotel/KelolaUserHotel";
import LaporanPesananHotel from "./components/hotel/adminHotel/LaporanPesananHotel";
import PesananRestoHotel from "./components/hotel/resepsionisHotel/PesananRestoHotel";
import DetailPesananWisata from "./components/hotel/resepsionisHotel/DetailPesananWisata";
import NotifikasiPesananHotel from "./components/hotel/resepsionisHotel/NotifikasiPesananHotel";
import CetakWisataHotel from "./components/hotel/resepsionisHotel/CetakWisataHotel";
import DetailPesananResto from "./components/hotel/resepsionisHotel/PesananRestoHotel";

//pelanggan
import RegistrasiPelanggan from "./components/pages/RegistrasiPelanggan";
import LoginPelanggan from "./components/pages/LoginPelanggan";
import MenuWisataPelanggan from "./components/pages/Pelanggan/MenuWisataPelanggan";
import PesanWisataPelanggan from "./components/pages/Pelanggan/PesanWisataPelanggan";
import KeranjangPelanggan from "./components/pages/Pelanggan/keranjangPelanggan";
import MenuRestoPelanggan from "./components/pages/Pelanggan/MenuRestoPelanggan";
import EditPesananResto from "./components/pages/Pelanggan/editPesananResto";
import EditPesananWisata from "./components/pages/Pelanggan/editPesananWisata";
import MenuHotelPelanggan from "./components/pages/Pelanggan/MenuHotelPelanggan";
import PesanHotelPelanggan from "./components/pages/Pelanggan/PesanHotelPelanggan";
import RincianPelanggan from "./components/pages/Pelanggan/RincianPelanggan";
import PembayaranPelanggan from "./components/pages/Pelanggan/PembayaranPelanggan";
import RiwayatPesananPelanggan from "./components/pages/Pelanggan/RiwayatPesananPelanggan";
import NotifikasiPelanggan from "./components/pages/Pelanggan/NotifikasiPelanggan";
import DashboardPelanggan from "./components/pages/Pelanggan/DashboardPelanggan";
import PesanRestoPelanggan from "./components/pages/Pelanggan/PesanRestoPelanggan";
import EditPesananHotel from "./components/pages/Pelanggan/editPesananHotel";

// resto
import LoginResto from "./components/pages/LoginResto";
//admin resto
import Menu from "./components/resto/adminResto/Menu";
import DashboardResto from "./components/resto/adminResto/DashboardResto";
import Meja from "./components/resto/adminResto/Meja";
import PelangganResto from "./components/resto/adminResto/PelangganResto";
import PetugasResto from "./components/resto/adminResto/PetugasResto";
import LaporanResto from "./components/resto/adminResto/LaporanResto/LaporanResto";
import ViewLaporanResto from "./components/resto/adminResto/LaporanResto/ViewLaporanResto";
import LaporanMenuFavorit from "./components/resto/adminResto/LaporanResto/LaporanMenuFav";

//pelayan resto
import DashboardPalayanResto from "./components/resto/pelayanResto/DashboardPelayan";
import PelayanDaftarPesanan from "./components/resto/pelayanResto/PelayanDaftarPesanan";
import DaftarMenuPelayan from "./components/resto/pelayanResto/DaftarMenu";
import PelayanDaftarMeja from "./components/resto/pelayanResto/PelayanDaftarMeja";

//kasir resto
import DaftarPesananMasuk from "./components/resto/kasirResto/DaftarPesananMasuk";
import RiwayatPesananPelayan from "./components/resto/pelayanResto/RiwayatPesananPelayan";
import PelunasanPesanan from "./components/resto/kasirResto/PelunasanPesanan";
import DaftarPesananKasir from "./components/resto/kasirResto/DaftarPesananKasir";

//dapur resto
import DapurPesananMasuk from "./components/resto/dapurResto/DapurPesanMasuk";
import RiwayatPesananDapur from "./components/resto/dapurResto/RiwayatPesananDapur";

import RiwayatTransaksiKasir from "./components/resto/kasirResto/RiwayatTransaksiKasir";

import OrderListPesananResto from "./components/resto/adminResto/OrderListPesananResto";
import MenuFavoritTable from "./components/resto/adminResto/MenuFavoritTable";
import CheckinTest from "./components/hotel/resepsionisHotel/ChekinTest";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPelanggan />} />
        <Route path="/landingpage" element={<LandingPage />} />
        {/* login */}
        <Route exact path="/loginwisata" element={<LoginWisata />} />
        <Route exact path="/login/resto" element={<LoginResto />} />
        <Route exact path="/login/hotel" element={<LoginHotel />} />
        {/* wisata admin*/}
        <Route exact path="/admin/wisata/dashboard" element={<Dashboard />} />
        <Route exact path="/admin/kelolawisata" element={<KelolaWisata />} />
        <Route exact path="/admin/kelolausers" element={<KelolaUsers />} />
        <Route exact path="/admin/laporanwisata" element={<LaporanWisata />} />
        <Route
          exact
          path="/admin/kelolawisata/tambahwisata"
          element={<TambahWisata />}
        />
        <Route
          exact
          path="/admin/laporanwisata/viewlaporan/:id"
          element={<ViewLaporan />}
        />
        {/* wisata loket */}
        <Route exact path="/loket/dashboard" element={<DashboardLoket />} />
        <Route exact path="/loket/pesananwisata" element={<PesananWisata />} />
        <Route exact path="/loket/menuwisata" element={<Menuwisata />} />
        <Route
          exact
          path="/loket/datapesananwisata/:id"
          element={<DataPesananWisata />}
        />
        <Route
          exact
          path="/loket/rincianpesanan"
          element={<RincianPesanan />}
        />
        <Route
          exact
          path="/loket/ubahdatapesanan"
          element={<UbahDataPesanan />}
        />
        <Route
          exact
          path="/loket/pembayaranwisata"
          element={<Pembayaranwisata />}
        />
        <Route
          exact
          path="/loket/transaksipesanan"
          element={<TransaksiPesanan />}
        />
        <Route exact path="/loket/cetaktiket" element={<CetakTiket />} />
        <Route exact path="/loket/reservasi" element={<Reservasi />} />
        <Route
          exact
          path="/loket/pelunasanpembayaran/:id"
          element={<PelunasanPembayaran />}
        />
        <Route
          exact
          path="/loket/menurestowisata"
          element={<MenuRestoWisata />}
        />
        <Route
          exact
          path="/loket/datapesananresto/:id"
          element={<DataPesananResto />}
        />
        <Route
          exact
          path="/loket/ubahpesananresto"
          element={<UbahPesananResto />}
        />
        <Route
          exact
          path="/loket/menuhotelwisata"
          element={<MenuHotelWisata />}
        />
        <Route
          exact
          path="/loket/datapesananhotel/:id"
          element={<DataPesananHotel />}
        />
        <Route
          exact
          path="/loket/notifikasiwisata"
          element={<NotifikasiWisata />}
        />
        <Route
          exact
          path="/loket/ubahpesananhotel"
          element={<UbahPesananHotel />}
        />
        <Route
          exact
          path="/loket/riwayatpesanan"
          element={<RiwayatPesanan />}
        />
        <Route exact path="/loket/viewriwayat/:id" element={<ViewRiwayat />} />

        {/* wisata pintumasuk */}
        <Route exact path="/pintumasuk" element={<PintuMasuk />} />

        {/* resto admin*/}
        <Route
          exact
          path="/admin/kelolausers/tambahusers"
          element={<TambahUser />}
        />
        <Route exact path="/admin/resto/menu" element={<Menu />} />
        <Route
          exact
          path="/admin/resto/dashboard"
          element={<DashboardResto />}
        />
        <Route exact path="/admin/resto/menu" element={<Menu />} />
        <Route exact path="/admin/resto/meja" element={<Meja />} />
        <Route
          exact
          path="/admin/resto/pelanggan"
          element={<PelangganResto />}
        />
        <Route exact path="/admin/resto/petugas" element={<PetugasResto />} />
        <Route exact path="/admin/resto/laporan" element={<LaporanResto />} />
        <Route
          exact
          path="/admin/resto/laporan/view/:idPesananResto"
          element={<ViewLaporanResto />}
        />
        <Route
          exact
          path="/admin/resto/laporan/menu/favorit"
          element={<LaporanMenuFavorit />}
        />
        <Route
          exact
          path="/admin/resto/pesananlistresto"
          element={<OrderListPesananResto />}
        />
        <Route
          exact
          path="/admin/resto/menufavorit"
          element={<MenuFavoritTable />}
        />

        {/* resto pelayan*/}
        <Route
          exact
          path="/pelayan/resto/dashboard"
          element={<DashboardPalayanResto />}
        />
        <Route
          exact
          path="/pelayan/resto/daftar/pesanan"
          element={<PelayanDaftarPesanan />}
        />
        <Route
          exact
          path="/pelayan/resto/riwayat/pesanan"
          element={<RiwayatPesananPelayan />}
        />
        <Route
          exact
          path="/pelayan/resto/daftar/menu"
          element={<DaftarMenuPelayan />}
        />
        <Route
          exact
          path="/pelayan/resto/daftar/meja"
          element={<PelayanDaftarMeja />}
        />

        {/* resto kasir */}
        <Route
          exact
          path="/kasir/resto/pesanan/masuk"
          element={<DaftarPesananMasuk />}
        />
        <Route
          exact
          path="/kasir/resto/pelunasan/pesanan"
          element={<PelunasanPesanan />}
        />
        <Route
          exact
          path="/kasir/resto/daftar/pesanan"
          element={<DaftarPesananKasir />}
        />
        <Route
          exact
          path="/kasir/resto/riwayan/pesanan"
          element={<RiwayatTransaksiKasir />}
        />

        {/* resto dapur */}
        <Route
          exact
          path="/dapur/resto/pesanan/masuk"
          element={<DapurPesananMasuk />}
        />
        <Route
          exact
          path="/dapur/resto/pesanan/riwayat"
          element={<RiwayatPesananDapur />}
        />
        <Route
          exact
          path="/resepsionis/hotel/dashboard"
          element={<DashboardResepsionis />}
        />

        {/* hotel */}

        <Route exact path="/input-pesanan-ota" element={<InputPesananOTA />} />
        {/* admin hotel */}

        <Route exact path="/sidebar/hotel" element={<SidebarHotel />} />
        <Route exact path="/checkin/test" element={<CheckinTest />} />
        <Route path="/checkin/test/:idBooking" element={<CheckinTest />} />

        <Route exact path="/header/hotel" element={<HeaderHotel />} />
        <Route
          exact
          path="/resepsionis/hotel/dashboard"
          element={<DashboardResepsionis />}
        />
        <Route
          exact
          path="/resepsionis/hotel/booking-status"
          element={<BookingStatus />}
        />
        <Route exact path="/input-pesanan-ota" element={<InputPesananOTA />} />
        <Route exact path="/import-ota" element={<ImportPesananOTA />} />
        <Route
          exact
          path="/resepsionis/hotel/booking-validasi"
          element={<BookingValidation />}
        />
        <Route
          exact
          path="/resepsionis/hotel/detail-booking"
          element={<DetailPesananHotel />}
        />
        <Route exact path="/bayar-pesanan" element={<BayarPesananHotel />} />
        <Route
          exact
          path="/bayar-pesanan/:idBooking"
          element={<BayarPesananHotel />}
        />
        <Route
          exact
          path="/resepsionis/hotel/pesananResepsionis"
          element={<PesananResepsionis />}
        />
        <Route
          exact
          path="/resepsionis/hotel/checkin-status"
          element={<CheckInStatus />}
        />
        <Route
          exact
          path="/resepsionis/hotel/checkout-status"
          element={<CheckoutStatus />}
        />
        <Route
          exact
          path="/resepsionis/hotel/riwayat-pesanan"
          element={<RiwayatPesananHotel />}
        />
        <Route
          exact
          path="/resepsionis/hotel/cetak-nota"
          element={<NotaHotel />}
        />
        <Route
          exact
          path="/resepsionis/hotel/checkout"
          element={<CheckoutKamar />}
        />
        <Route
          exact
          path="/resepsionis/hotel/tiket-wisata"
          element={<PesananTiketbyHotel />}
        />
        <Route
          exact
          path="/booking-detail-validation/:idBooking"
          element={<BookingDetailValidation />}
        />
        <Route
          excact
          path="/resepsionis/hotel/restoran"
          element={<PesananRestoHotel />}
        />
        <Route
          excact
          path="/resepsionis/hotel/detail-pesanan-wisata"
          element={<DetailPesananWisata />}
        />
        <Route
          excact
          path="/resepsionis/cetak-wisata-hotel"
          element={<CetakWisataHotel />}
        />
        <Route
          excact
          path="/detail-pesanan-resto-hotel/idPesananResto"
          element={<DetailPesananResto />}
        />
        <Route
          exact
          path="/admin/hotel/dashboard"
          element={<DashboardAdminHotel />}
        />
        <Route
          exact
          path="/admin/hotel/kelola-kamar"
          element={<KelolaKamar />}
        />
        <Route
          exact
          path="/admin/hotel/tambah-kamar"
          element={<TambahKamar />}
        />
        <Route
          exact
          path="/admin/hotel/kelola-type-kamar"
          element={<TypeKamar />}
        />
        <Route
          exact
          path="/admin/hotel/tambah-type-kamar"
          element={<TambahTypeKamar />}
        />
        <Route
          exact
          path="/admin/hotel/kelola-users"
          element={<KelolaUsersHotel />}
        />
        <Route
          exact
          path="/admin/hotel/laporan-pesanan"
          element={<LaporanPesananHotel />}
        />
        <Route
          exact
          path="/resepsionis/hotel/notifikasi"
          element={<NotifikasiPesananHotel />}
        />

        {/* pelanggan */}
        <Route path="/registerPelanggan" element={<RegistrasiPelanggan />} />
        <Route path="/loginPelanggan" element={<LoginPelanggan />} />
        <Route path="/menuWisataPelanggan" element={<MenuWisataPelanggan />} />
        <Route
          path="/pesanWisataPelanggan/:id"
          element={<PesanWisataPelanggan />}
        />
        <Route path="/keranjangPelanggan" element={<KeranjangPelanggan />} />
        <Route path="/menuRestoPelanggan" element={<MenuRestoPelanggan />} />
        <Route path="/editPesananResto/:index" element={<EditPesananResto />} />
        <Route
          path="/editPesananWisata/:id/:index"
          element={<EditPesananWisata />}
        />
        <Route path="/menuHotelPelanggan" element={<MenuHotelPelanggan />} />
        <Route
          path="/pesanHotelPelanggan/:idTypeKamar"
          element={<PesanHotelPelanggan />}
        />
        <Route path="/rincianPelanggan" element={<RincianPelanggan />} />
        <Route path="/pembayaranPelanggan" element={<PembayaranPelanggan />} />
        <Route
          path="/riwayatPesananPelanggan/:idPelanggan"
          element={<RiwayatPesananPelanggan />}
        />
        <Route
          path="/notifikasiPelanggan/:idPelanggan"
          element={<NotifikasiPelanggan />}
        />
        <Route path="/dashboardPelanggan/" element={<DashboardPelanggan />} />
        <Route
          path="/pesanRestoPelanggan/:id"
          element={<PesanRestoPelanggan />}
        />
        <Route
          path="/editPesananHotel/:id/:index"
          element={<EditPesananHotel />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
