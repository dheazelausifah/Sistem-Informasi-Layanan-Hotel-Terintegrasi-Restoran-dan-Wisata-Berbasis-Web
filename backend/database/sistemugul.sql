-- phpMyAdmin SQL Dump
-- version 5.2.1deb3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Waktu pembuatan: 09 Jun 2025 pada 14.21
-- Versi server: 8.0.42-0ubuntu0.24.04.1
-- Versi PHP: 8.3.6

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+07:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `sistemugul`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `booking`
--

CREATE TABLE `booking` (
  `idBooking` varchar(25) NOT NULL,
  `idPelanggan` varchar(25) NOT NULL,
  `idPetugas` varchar(25) NOT NULL,
  `tanggalBooking` datetime NOT NULL,
  `tanggalCheckin` datetime NOT NULL,
  `tanggalCheckout` datetime NOT NULL,
  `jumlahTamu` int NOT NULL,
  `asalBooking` varchar(255) DEFAULT NULL,
  `totalBayar` decimal(10,2) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `statusBooking` varchar(11) DEFAULT NULL,
  `idPemesan` varchar(25) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `booking`
--


--
-- Struktur dari tabel `Checkin`
--

CREATE TABLE `Checkin` (
  `idCheckIn` varchar(25) NOT NULL,
  `idKamar` varchar(25) NOT NULL,
  `idBooking` varchar(25) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `Checkin`
--


-- --------------------------------------------------------

--
-- Struktur dari tabel `detailBooking`
--

CREATE TABLE `detailBooking` (
  `idDetailBooking` varchar(25) NOT NULL,
  `idBooking` varchar(25) NOT NULL,
  `idTypeKamar` varchar(25) NOT NULL,
  `jumlahPesanKamar` int NOT NULL,
  `hargaPerUnitKamar` decimal(10,2) NOT NULL,
  `subtotal` decimal(10,2) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `detailBooking`
--
-- --------------------------------------------------------

--
-- Struktur dari tabel `detailPembayaran`
--

CREATE TABLE `detailPembayaran` (
  `idDetailPembayaran` varchar(25) NOT NULL,
  `idPembayaran` varchar(25) NOT NULL,
  `metodePembayaran` enum('Cash','QRIS','TransferBank') DEFAULT NULL,
  `nominalBayar` decimal(10,2) NOT NULL,
  `statusBayar` enum('lunas','belum lunas') NOT NULL DEFAULT 'belum lunas',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `detailPembayaran`
--


-- --------------------------------------------------------

--
-- Struktur dari tabel `detailPesananResto`
--

CREATE TABLE `detailPesananResto` (
  `idDetailPesanan` varchar(25) NOT NULL,
  `idPesananResto` varchar(25) DEFAULT NULL,
  `idMenu` varchar(25) DEFAULT NULL,
  `hargaPermenu` decimal(10,2) NOT NULL,
  `jumlahItemPesan` int NOT NULL,
  `subtotalBayar` decimal(10,2) NOT NULL,
  `statusMakanan` enum('menunggu','di proses','selesai') DEFAULT 'menunggu',
  `catatanPesanan` text,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `detailPesananResto`
--


-- --------------------------------------------------------

--
-- Struktur dari tabel `detailPesananWisata`
--

CREATE TABLE `detailPesananWisata` (
  `idDetailPesanan` varchar(25) NOT NULL,
  `idPesananWisata` varchar(25) NOT NULL,
  `idWisata` varchar(25) NOT NULL,
  `hargaPertiket` decimal(10,2) NOT NULL,
  `jumlahTiket` int NOT NULL,
  `verifyTiket` int DEFAULT NULL,
  `status` varchar(11) DEFAULT NULL,
  `tanggalVerifikasi` datetime DEFAULT NULL,
  `terakhirDiupdate` date DEFAULT NULL,
  `subtotalBayar` decimal(10,2) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `detailPesananWisata`
--


-- --------------------------------------------------------

--
-- Struktur dari tabel `hakAkses`
--

CREATE TABLE `hakAkses` (
  `idHakAkses` varchar(25) NOT NULL,
  `role` varchar(50) NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `hakAkses`
--

INSERT INTO `hakAkses` (`idHakAkses`, `role`, `createdAt`, `updatedAt`) VALUES
('HA01', 'Pelanggan', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA02', 'Admin Wisata', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA03', 'Admin Hotel', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA04', 'Admin Resto', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA05', 'Loket Wisata', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA06', 'Repsepsionis Hotel', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA07', 'Pelayan Resto', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA08', 'Kasir Resto', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA09', 'Oprator Dapur Resto', '2025-02-17 16:52:35', '2025-02-17 16:52:35'),
('HA10', 'Petugas Pintu Masuk Wahana', '2025-05-08 15:22:50', '2025-05-08 15:22:50');

-- --------------------------------------------------------

--
-- Struktur dari tabel `kamar`
--

CREATE TABLE `kamar` (
  `idKamar` varchar(25) NOT NULL,
  `idTypeKamar` varchar(25) NOT NULL,
  `nomorKamar` int NOT NULL,
  `statusKamar` enum('tersedia','tidak tersedia') NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `kamar`
--

INSERT INTO `kamar` (`idKamar`, `idTypeKamar`, `nomorKamar`, `statusKamar`, `createdAt`, `updatedAt`) VALUES
('KMR001', 'TK001', 4, 'tersedia', '2025-04-30 14:55:04', '2025-06-08 02:46:14'),
('KMR002', 'TK002', 1, 'tidak tersedia', '2025-05-10 12:15:16', '2025-06-07 19:32:12');

-- --------------------------------------------------------

--
-- Struktur dari tabel `meja`
--

CREATE TABLE `meja` (
  `idMeja` varchar(25) NOT NULL,
  `nomorMeja` varchar(50) NOT NULL,
  `statusMeja` enum('tersedia','terpakai','nonaktif') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `meja`
--

INSERT INTO `meja` (`idMeja`, `nomorMeja`, `statusMeja`, `createdAt`, `updatedAt`) VALUES
('MJ001', 'MEJA 1', 'tersedia', '2025-04-28 20:49:35', '2025-06-03 19:07:54'),
('MJ002', 'MEJA 2', 'terpakai', '2025-04-28 20:49:46', '2025-06-03 21:31:47'),
('MJ003', 'MEJA 3', 'terpakai', '2025-05-31 15:52:22', '2025-06-03 18:04:40');

-- --------------------------------------------------------

--
-- Struktur dari tabel `menu`
--

CREATE TABLE `menu` (
  `idMenu` varchar(25) NOT NULL,
  `namaMenu` varchar(100) NOT NULL,
  `kategoriMenu` varchar(50) DEFAULT NULL,
  `jenisMenu` varchar(50) DEFAULT NULL,
  `hargaMenu` decimal(10,2) NOT NULL,
  `deskripsiMenu` text,
  `statusKetersediaan` enum('tersedia','tidak tersedia','nonaktif') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `fotoMenu` varchar(255) DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `menu`
--

INSERT INTO `menu` (`idMenu`, `namaMenu`, `kategoriMenu`, `jenisMenu`, `hargaMenu`, `deskripsiMenu`, `statusKetersediaan`, `fotoMenu`, `createdAt`, `updatedAt`) VALUES
('MN001', 'nasi ayam bakar', 'Reguler', 'Makanan', 23000.00, 'ddas', 'tersedia', '/uploads/1746622735182.jpg', '2025-02-27 08:16:54', '2025-05-07 19:58:55'),
('MN0010', 'nasi ayam sambal kemangi', 'Reguler', 'Makanan', 15000.00, 'nasi dengan ayam dan sambal kemangi', 'tersedia', '/uploads/1748520192467.jpg', '2025-05-29 19:03:12', '2025-05-29 19:03:12'),
('MN002', 'Nasi Goreng bakwan', 'Reguler', 'Makanan', 23000.00, 'nasi goreng+bakwan', 'tersedia', '/uploads/1745841508367.jpeg', '2025-04-28 18:58:28', '2025-04-28 18:58:28'),
('MN003', 'Nasi Ayam Goreng', 'Reguler', 'Makanan', 23000.00, 'nasi, ayam goreng, lalapan dan sambal', 'tersedia', '/uploads/1746727880248.jpg', '2025-05-09 01:11:20', '2025-05-09 01:11:20'),
('MNM001', 'Jus Jambu', 'Reguler', 'Minuman', 10000.00, 'Jus Jambu Gula Asli', 'tersedia', '/uploads/1746727743434.jpg', '2025-05-09 01:09:03', '2025-05-09 01:09:03'),
('MNM002', 'Es Teh', 'Reguler', 'Minuman', 5000.00, 'Es Teh Manis bisa juga Tawar', 'tersedia', '/uploads/1746727809744.jpg', '2025-05-09 01:10:09', '2025-05-09 01:10:09');

-- --------------------------------------------------------

--
-- Struktur dari tabel `pelanggan`
--

CREATE TABLE `pelanggan` (
  `idPelanggan` varchar(25) NOT NULL,
  `idHakAkses` varchar(25) NOT NULL DEFAULT 'HA01',
  `namaPelanggan` varchar(100) NOT NULL,
  `nomorTelepon` varchar(15) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `password` varchar(255) DEFAULT NULL,
  `refreshToken` text
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `pelanggan`
--

INSERT INTO `pelanggan` (`idPelanggan`, `idHakAkses`, `namaPelanggan`, `nomorTelepon`, `email`, `password`, `refreshToken`) VALUES
('PLG-01062025144245', 'HA01', 'dini', '0895363495800', 'dinodini@gmail.com', NULL, NULL),
('PLG-01062025163703', 'HA01', 'Julia', '085852869948', 'juliaaa@gmail.com', NULL, NULL),
('PLG-01062025192614', 'HA01', 'llia', '09826325', 'llia@gmail.com', NULL, NULL),
('PLG-07062025190203', 'HA01', 'lio', '083742974149', 'lioo@gmail.com', NULL, NULL),
('PLG-29052025191858', 'HA01', 'asa', NULL, NULL, NULL, NULL),
('PLG007', 'HA01', 'Bagus Santoso', NULL, NULL, NULL, NULL),
('PLG008', 'HA01', 'cika', NULL, NULL, NULL, NULL),
('PLG023', 'HA01', 'Andi Wijaya', NULL, NULL, NULL, NULL),
('PLG047', 'HA01', 'ria', NULL, NULL, NULL, NULL),
('PLG051', 'HA01', 'ladlk', NULL, NULL, NULL, NULL),
('PLG053', 'HA01', 'Sari Lestari', NULL, NULL, NULL, NULL),
('PLG054', 'HA01', 'jka', NULL, NULL, NULL, NULL),
('PLG063', 'HA01', 'J', NULL, NULL, NULL, NULL),
('PLG077', 'HA01', 'kiya', NULL, NULL, NULL, NULL),
('PLG087', 'HA01', 'Bagus Santoso', NULL, NULL, NULL, NULL),
('PLG092', 'HA01', 'Andi Saputra', '081234567891', 'andi@example.com', 'andi123', NULL),
('PLG155', 'HA01', 'As', NULL, NULL, NULL, NULL),
('PLG165', 'HA01', 'kll', NULL, NULL, NULL, NULL),
('PLG200', 'HA01', 'jk', NULL, NULL, NULL, NULL),
('PLG232', 'HA01', 'KJ', NULL, NULL, NULL, NULL),
('PLG266', 'HA01', 'kiki', NULL, NULL, NULL, NULL),
('PLG294', 'HA01', 'kiki', NULL, NULL, NULL, NULL),
('PLG360', 'HA01', 'kinan', NULL, NULL, NULL, NULL),
('PLG365', 'HA01', 'kj', NULL, NULL, NULL, NULL),
('PLG420', 'HA01', 'R', NULL, NULL, NULL, NULL),
('PLG430', 'HA01', 'vita', NULL, NULL, NULL, NULL),
('PLG434', 'HA01', 'kiki', NULL, NULL, NULL, NULL),
('PLG437', 'HA01', 'via', NULL, NULL, NULL, NULL),
('PLG477', 'HA01', 'ans', NULL, NULL, NULL, NULL),
('PLG524', 'HA01', 'snd', NULL, NULL, NULL, NULL),
('PLG525', 'HA01', 'pio', NULL, NULL, NULL, NULL),
('PLG540', 'HA01', 'igj', NULL, NULL, NULL, NULL),
('PLG543', 'HA01', 'aldina', NULL, NULL, NULL, NULL),
('PLG560', 'HA01', 'citra', NULL, NULL, NULL, NULL),
('PLG563', 'HA01', 'sssad', NULL, NULL, NULL, NULL),
('PLG587', 'HA01', 'jia', NULL, NULL, NULL, NULL),
('PLG634', 'HA01', 'pioo', NULL, NULL, NULL, NULL),
('PLG641', 'HA01', 'citra', NULL, NULL, NULL, NULL),
('PLG643', 'HA01', 'jis', NULL, NULL, NULL, NULL),
('PLG648', 'HA01', 'kila', NULL, NULL, NULL, NULL),
('PLG663', 'HA01', 'j', NULL, NULL, NULL, NULL),
('PLG677', 'HA01', 'HIIH', NULL, NULL, NULL, NULL),
('PLG704', 'HA01', 'jiloo', NULL, NULL, NULL, NULL),
('PLG706', 'HA01', 'lia', NULL, NULL, NULL, NULL),
('PLG753', 'HA01', 'cika', NULL, NULL, NULL, NULL),
('PLG754', 'HA01', 'kjs', NULL, NULL, NULL, NULL),
('PLG759', 'HA01', 'hiju', NULL, NULL, NULL, NULL),
('PLG760', 'HA01', 'kiya', NULL, NULL, NULL, NULL),
('PLG762', 'HA01', 'asd', NULL, NULL, NULL, NULL),
('PLG801', 'HA01', 'sea', NULL, NULL, NULL, NULL),
('PLG820', 'HA01', 'ans', NULL, NULL, NULL, NULL),
('PLG856', 'HA01', 'jiki', NULL, NULL, NULL, NULL),
('PLG890', 'HA01', 'hagia', NULL, NULL, NULL, NULL),
('PLG943', 'HA01', 'kiya', NULL, NULL, NULL, NULL),
('PLG979', 'HA01', 'anis', '64724', 'anisfitri@gmail.com', '$2b$10$p3THtVCoyjoigglH4rDBcOFFE0KcigKU4O2nLNJuZ4IEbIldXXw46', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZFBlbGFuZ2dhbiI6IlBMRzk3OSIsImVtYWlsIjoiYW5pc2ZpdHJpQGdtYWlsLmNvbSIsInR5cGUiOiJyZWZyZXNoIiwiaWF0IjoxNzQ5Mzk1MzUzLCJleHAiOjE3NTAwMDAxNTN9.zWz7vTpn3TSx4fKJSCUcE21Th9KzNTpX-BEfiVsGI-8'),
('PLG980', 'HA01', 'sugus', '092832842', 'sugus@gmail.com', '$2b$10$JMCmIQec9eHmNwdN9HJJweHivpMo.niXPs9QFXOPm1q3Y/ZYVOA0q', NULL),
('PLG986', 'HA01', 'hih', NULL, NULL, NULL, NULL),
('PLG987', 'HA01', 'sita', NULL, NULL, NULL, NULL),
('PLG988', 'HA01', 'lisa', NULL, NULL, NULL, NULL),
('PLG989', 'HA01', 'gjj', NULL, NULL, NULL, NULL);

-- --------------------------------------------------------

--
-- Struktur dari tabel `pembayaran`
--

CREATE TABLE `pembayaran` (
  `idPembayaran` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `idPesananWisata` varchar(25) DEFAULT NULL,
  `idBooking` varchar(25) DEFAULT NULL,
  `idPesananResto` varchar(25) DEFAULT NULL,
  `jenisTransaksi` enum('wisata','hotel','resto','layanan tambahan') NOT NULL,
  `tanggalPembayaran` datetime NOT NULL,
  `jenisPembayaran` enum('penuh','DP') DEFAULT NULL,
  `totalTagihan` decimal(10,2) NOT NULL,
  `sisaBayar` decimal(10,2) DEFAULT NULL,
  `statusPembayaran` enum('pending','berjalan','selesai','dibatalkan') DEFAULT 'pending',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `pembayaran`
--


-- --------------------------------------------------------

--
-- Struktur dari tabel `pemesan`
--

CREATE TABLE `pemesan` (
  `idPemesan` varchar(25) NOT NULL,
  `namaPemesan` varchar(100) NOT NULL,
  `nomorTelepon` varchar(20) NOT NULL,
  `email` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- --------------------------------------------------------

--
-- Struktur dari tabel `pesananResto`
--

CREATE TABLE `pesananResto` (
  `idPesananResto` varchar(25) NOT NULL,
  `idPelanggan` varchar(25) DEFAULT NULL,
  `idPetugas` varchar(25) DEFAULT NULL,
  `idMeja` varchar(25) DEFAULT NULL,
  `jenisPesanan` enum('Dine in','Take away','Prasmanan','layanan wisata (Take away)','layanan wisata (Dine in)','layanan hotel (Room service)','layanan hotel (Dine in)') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `tanggalPesanResto` datetime DEFAULT NULL,
  `tanggalKehadiran` datetime NOT NULL,
  `jumlahPesan` int NOT NULL,
  `totalBayar` decimal(10,2) NOT NULL,
  `statusPesananResto` enum('menunggu konfirmasi','dijadwalkan','menunggu','sedang dibuat','komplit','diantar') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `pesananResto`
--


-- --------------------------------------------------------

--
-- Struktur dari tabel `pesananWisata`
--

CREATE TABLE `pesananWisata` (
  `idPesananWisata` varchar(25) NOT NULL,
  `idPelanggan` varchar(25) NOT NULL,
  `idPetugas` varchar(25) NOT NULL,
  `tanggalPesan` date NOT NULL,
  `tanggalKunjungan` date NOT NULL,
  `jamMulaiKunjungan` time NOT NULL,
  `jamSelesaiKunjungan` time NOT NULL,
  `totalTiketKeseluruhan` int NOT NULL,
  `totalBayar` decimal(10,2) NOT NULL,
  `jenisPesanan` enum('loket','reservasi','hotel') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `pesananWisata`
--


-- --------------------------------------------------------

--
-- Struktur dari tabel `petugas`
--

CREATE TABLE `petugas` (
  `idPetugas` varchar(25) NOT NULL,
  `idHakAkses` varchar(25) DEFAULT NULL,
  `namaPetugas` varchar(100) NOT NULL,
  `nomorTelepon` varchar(15) DEFAULT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `refreshToken` text,
  `jenisPetugas` enum('hotel','resto','wisata') NOT NULL,
  `statusPetugas` enum('Aktif','Nonaktif') NOT NULL DEFAULT 'Aktif',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `petugas`
--

INSERT INTO `petugas` (`idPetugas`, `idHakAkses`, `namaPetugas`, `nomorTelepon`, `email`, `password`, `refreshToken`, `jenisPetugas`, `statusPetugas`, `createdAt`, `updatedAt`) VALUES
('PT08', 'HA04', 'fattha', '081234567892', 'admin@gmail.com', '$2b$10$t/jDUwH3Ll6UDhp/wI.3beSLY5d3stRHl6TWw/tuQJnpcPNE9pbUS', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZFBldHVnYXMiOiJQVDA4IiwiaWF0IjoxNzQ5Mjk0NzcxLCJleHAiOjE3NDk4OTk1NzF9.0UHUUjXciTfRAshvH5uKcLSRWE2IIV43IxMLAsyHBds', 'resto', 'Aktif', '2025-05-29 18:34:28', '2025-06-07 18:12:51'),
('PTG02', 'HA05', 'Cutri', '089345827462', 'aaaa@example.com', '$2b$10$T/HpsnkTgkqIKW6WMTCyFOkJKVhHuIlogMV9y/Iu2MSGoIqttJ2SC', NULL, 'wisata', 'Aktif', '2025-02-26 15:23:49', '2025-06-08 16:13:49'),
('PTG03', 'HA10', 'Agis', '091238983', 'Agis@gmail.com', '$2b$10$xZ3M/Ihrkr0dzpT4tl11D.jkXKxpv7vfJe49BgeL5zgrj4xJteyea', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZFBldHVnYXMiOiJQVEcwMyIsImVtYWlsIjoiQWdpc0BnbWFpbC5jb20iLCJpZEhha0Frc2VzIjoiSEExMCIsImlhdCI6MTc0ODI2NjY5MCwiZXhwIjoxNzQ4ODcxNDkwfQ.ZN1soGeyAJnfYiWJIBlOOJ5voo5Y2gAfp_AJ7MNEx2Y', 'wisata', 'Aktif', '2025-05-08 22:26:33', '2025-05-26 20:38:10'),
('PTG07', 'HA07', 'Hasan', '089345827461', 'hassan@gmail.com', '$2b$10$lSa3fGDwF1Ta2Q0uy3CT3OhQEEWg7FeD89yNdikbtlycwW3/18ldy', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZFBldHVnYXMiOiJQVEcwNyIsImlhdCI6MTc0OTI5NzY1MywiZXhwIjoxNzQ5OTAyNDUzfQ.dXQFMV9WLG3TcpyaS2cSXC8F9NTgz019BsTUx9yjKT0', 'resto', 'Aktif', '2025-05-29 18:58:35', '2025-06-07 19:00:53'),
('PTG08', 'HA02', 'Kirana', '0962332738139', 'kirana@gmail.com', '$2b$10$f2CGqLwD7aBZMMbRBFlaWu/ocSiw1VMc5DtiHv4vVXWjtyhAWP8qG', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZFBldHVnYXMiOiJQVEcwOCIsImVtYWlsIjoia2lyYW5hQGdtYWlsLmNvbSIsImlkSGFrQWtzZXMiOiJIQTAyIiwiaWF0IjoxNzQ5MzYyOTY5LCJleHAiOjE3NDk5Njc3Njl9.bKKbBZ8LjJBjVfItI6Bgu3q9cJrkPgwabT_qN5ouqpU', 'wisata', 'Aktif', '2025-03-04 15:46:28', '2025-06-08 13:09:29'),
('PTG15', 'HA08', 'Coki', '089345827461', 'cokacoki@gmail.com', '$2b$10$YF5KW6nBj7bcsRQgqEmB4u79rmW8qNpSsIzRcTeV5sMbscVryODaC', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZFBldHVnYXMiOiJQVEcxNSIsImlhdCI6MTc0OTI5NjEwNSwiZXhwIjoxNzQ5OTAwOTA1fQ.3IA5EIH6F_iCLrZMqTR_10UAV7ifUXStMM7fmVuHYGw', 'resto', 'Aktif', '2025-06-01 14:44:51', '2025-06-07 18:35:05'),
('PTG19', 'HA06', 'cimi', '081234567895', 'cimi@gmail.com', '$2b$10$68ZRZEdzlGUOISq81o7x/uuV/GM5EFEd4686uFuLEvwLQbxP0NYDa', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZFBldHVnYXMiOiJQVEcxOSIsImlhdCI6MTc0OTI5NDk3NSwiZXhwIjoxNzQ5ODk5Nzc1fQ.5CTmmCQGdE4c8TcVO4l4AOH584u31wzxq48SWgiaay8', 'hotel', 'Aktif', '2025-06-03 22:00:09', '2025-06-07 18:16:15'),
('PTG20', 'HA09', 'rudi', '089345827462', 'rudi@gmail.com', '$2b$10$alHvMVuD1h6SqBUm4QXFI./OYLwyDvRDVjIMFan6ICvQRqXZJa5uS', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZFBldHVnYXMiOiJQVEcyMCIsImlhdCI6MTc0ODg0MDg2NSwiZXhwIjoxNzQ5NDQ1NjY1fQ.1Oy6h6m1W9zjoplNy7VYBTO6ig-HLesryVR0dB7keXU', 'resto', 'Aktif', '2025-06-02 12:07:24', '2025-06-02 12:07:45');

-- --------------------------------------------------------

--
-- Struktur dari tabel `typeKamar`
--

CREATE TABLE `typeKamar` (
  `idTypeKamar` varchar(25) NOT NULL,
  `namaTypeKamar` varchar(50) NOT NULL,
  `imageTypeKamar` varchar(255) DEFAULT NULL,
  `fasilitasKamar` varchar(255) DEFAULT NULL,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `hargaKamar` decimal(10,2) DEFAULT NULL,
  `kapasitasKamar` int DEFAULT NULL,
  `jumlahKamarTersedia` int DEFAULT NULL,
  `updatedAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `typeKamar`
--

INSERT INTO `typeKamar` (`idTypeKamar`, `namaTypeKamar`, `imageTypeKamar`, `fasilitasKamar`, `createdAt`, `hargaKamar`, `kapasitasKamar`, `jumlahKamarTersedia`, `updatedAt`) VALUES
('TK001', 'Suite Superior', '/uploads/suite superior.jpg', 'Ukuran kamar: 16 m²/172 ft²\r\nWiFi gratis di semua kamar\r\nTaman\r\nAC\r\nLayanan kamar\r\nTaman\r\nRestoran\r\nResepsionis 24 jam', '2025-04-30 07:48:17', 137236.00, 3, 1, '2025-05-24 00:06:58'),
('TK002', 'Suite Triple', '/uploads/suite triple.jpg\r\n', 'Ukuran kamar: 16 m²/172 ft²\r\nBalkon/teras\r\nBebas asap rokok\r\nCermin\r\nHanduk\r\nKamar mandi pribadi\r\nTelepon\r\nTV satelit/kabel\r\nKipas angin', '2025-04-30 09:01:55', 161871.00, 3, 3, '2025-05-23 15:06:26'),
('TK003', 'Standart Double', '/uploads/strandar double.jpg', 'Ukuran kamar: 12 m²/129 ft²\r\nBalkon/teras\r\nBebas asap rokok\r\nCermin\r\nHanduk\r\nKamar mandi pribadi\r\nTelepon\r\nKipas angin\r\nLemari pakaian\r\nTV satelit/kabel\r\nWiFi gratis di semua kamar', '2025-05-08 18:03:46', 137236.00, 2, 2, '2025-05-08 17:57:12'),
('TK004', 'Suite Premium', '/uploads/1748870547708.png', 'dasada2', '2025-06-02 13:22:27', 200000.00, 2, 3, '2025-06-02 20:22:27');

-- --------------------------------------------------------

--
-- Struktur dari tabel `wisata`
--

CREATE TABLE `wisata` (
  `idWisata` varchar(25) NOT NULL,
  `namaWisata` varchar(100) NOT NULL,
  `jenisWisata` varchar(50) DEFAULT NULL,
  `deskripsiWisata` text,
  `hargaWisata` decimal(10,2) NOT NULL,
  `fotoWisata` varchar(255) DEFAULT NULL,
  `statusKetersediaan` enum('Tersedia','Tidak tersedia','Nonaktif') CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci NOT NULL,
  `jumlahKetersediaan` int NOT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data untuk tabel `wisata`
--

INSERT INTO `wisata` (`idWisata`, `namaWisata`, `jenisWisata`, `deskripsiWisata`, `hargaWisata`, `fotoWisata`, `statusKetersediaan`, `jumlahKetersediaan`, `createdAt`, `updatedAt`) VALUES
('W001', 'Dino Dokar', 'Reguler', 'Wahana seru naik dinosaurus keliling area wisata. ⏱️ 20 menit', 10000.00, '/uploads/1746621152300.jpeg', 'Tersedia', 16, '2025-03-03 21:47:28', '2025-06-08 02:46:14'),
('W002', 'Dino Train', 'Reguler', 'Kereta dinosaurus seru khusus anak-anak, berkeliling selama 10 menit. 💸 Rp10.000/anak | ⏱️ Durasi 10 menit', 10000.00, '/uploads/1746728166440.png', 'Tersedia', 41, '2025-03-06 13:12:33', '2025-06-08 02:45:52'),
('W003', 'Flaying fox', 'Reguler', 'Wahana menantang adrenalin meluncur di ketinggian dengan pemandangan alam. 🔁 2x bolak-balik', 25000.00, '/uploads/1746621331673.png', 'Tersedia', 39, '2025-02-25 18:57:20', '2025-06-07 18:40:03'),
('W004', 'Dino Ride', 'Reguler', 'Naik dinosaurus lucu keliling area selama 10 menit, seru untuk anak maupun orang dewasa\r\n💸 Rp10.000/orang | ⏱️ Durasi 10 menit', 10000.00, '/uploads/1746621601652.png', 'Tersedia', 50, '2025-05-07 19:40:01', '2025-06-02 10:03:31'),
('W005', 'bebek kayuh air', 'Reguler', 'Kayuh serunya bebek air di danau sambil menikmati pemandangan alam.\r\n💸 Rp20.000/orang | ⏱️ Durasi 20 menit', 20000.00, '/uploads/1746621743047.png', 'Tersedia', 10, '2025-05-07 19:42:23', '2025-06-02 10:03:52'),
('W006', 'Becak Kayuh Air', 'Reguler', 'Serunya mengayuh becak air di atas danau sambil menikmati suasana sejuk.\r\n💸 Rp20.000/orang | ⏱️ Durasi 20 menit', 20000.00, '/uploads/1746622080495.png', 'Tersedia', 10, '2025-05-07 19:46:26', '2025-06-02 10:04:03'),
('W007', 'Telur Dino', 'Reguler', 'Masuk ke dalam telur dinosaurus raksasa dan berfoto sepuasnya dengan latar belakang dinosaurus besar! 🦖📸💸 Rp10.000/orang', 10000.00, '/uploads/1746622337796.png', 'Tersedia', 10, '2025-05-07 19:52:17', '2025-06-02 10:04:14'),
('W008', 'Jeep 1', 'Paket', ' berbagai rute pilihan dengan durasi -+ 1,5 jam', 400000.00, '/uploads/1747668802298.png', 'Tersedia', 2, '2025-05-19 22:32:56', '2025-06-02 00:25:51'),
('W009', 'Jeep 2', 'Paket', 'berbagaia rute dengan durasi waktu -+ 2 jam ', 500000.00, '/uploads/1747668863728.png', 'Tersedia', 1, '2025-05-19 22:34:23', '2025-05-19 22:34:23'),
('W010', 'Jeep 3', 'Paket', 'pilihan rute yang banyak dengan durasi -+2.5 jam', 600000.00, '/uploads/1747669087609.png', 'Tersedia', 1, '2025-05-19 22:38:07', '2025-05-19 22:38:07'),
('W011', 'Jeep 4', 'Paket', 'pilihan rute yang beragam dengan waktu -+3 jam', 700000.00, '/uploads/1747669039111.png', 'Tersedia', 1, '2025-05-19 22:37:19', '2025-05-19 22:37:19'),
('W012', 'Ugul-Ugul Fun Game 1', 'Paket', 'Paket Ugul-Ugul Fun Game sudah termasuk pendamping atau trainer, kegiatan fun game dan ice breaking di lapangan, perlengkapan fun game, serta fasilitas air mineral 600ml dan snack untuk setiap peserta.\r\n1 orang/65k', 65000.00, '/uploads/1748834205059.png', 'Tersedia', 100, '2025-06-02 10:16:45', '2025-06-02 10:16:45'),
('W013', 'Ugul-Ugul Fun Game 2', 'Paket', 'Paket Ugul-Ugul Fun Game + Dino Park mencakup pendamping atau trainer, kegiatan fun game dan ice breaking seru di lapangan, air mineral 600ml, perlengkapan fun game, serta akses masuk kawasan Dino Park Ugul-Ugul.\r\nBiaya paket ini sebesar Rp45.000 per orang.', 45000.00, '/uploads/1748834347881.png', 'Tersedia', 100, '2025-06-02 10:19:07', '2025-06-02 10:19:07'),
('W014', 'Ugul-Ugul Fun Game 3', 'Paket', 'Paket ini mencakup profesional trainer, makan prasmanan, snack dan welcome drink, penggunaan tempat atau lapangan, kegiatan fun game dan ice breaking, sesi character building, serta aktivitas teamwork goal dengan harga Rp120.000 per orang.', 120000.00, '/uploads/1748834476510.png', 'Tersedia', 100, '2025-06-02 10:21:16', '2025-06-02 10:21:16'),
('W015', 'Sewa Lapangan (Senam)', 'Paket', 'Penyewaan tempat atau lapangan untuk kegiatan senam tersedia sudah termasuk penggunaan area selama sesi senam dan fasilitas dasar yang mendukung kenyamanan peserta.', 250000.00, '/uploads/1748834585501.png', 'Tersedia', 5, '2025-06-02 10:23:05', '2025-06-02 10:23:05'),
('W016', 'Sewa Lapangan (Outbound Anak-Anak)', 'Paket', 'Penyewaan tempat atau lapangan untuk kegiatan outbound anak-anak sudah termasuk penggunaan area yang aman dan nyaman selama kegiatan berlangsung, cocok untuk berbagai aktivitas edukatif dan permainan luar ruangan.', 350000.00, '/uploads/1748834696150.png', 'Tersedia', 5, '2025-06-02 10:24:56', '2025-06-02 10:24:56'),
('W017', 'Sewa Lapangan (Outbound Dewasa)', 'Paket', 'Sewa tempat untuk kegiatan outbound dewasa dikenakan biaya Rp10.000 per orang, dengan fasilitas area yang mendukung aktivitas outbound secara efektif dan nyaman.', 10000.00, '/uploads/1748834794313.png', 'Tersedia', 100, '2025-06-02 10:26:34', '2025-06-02 10:26:34'),
('W018', 'Gathering Outdoor Dewasa', 'Paket', 'Paket gathering outdoor lengkap dengan penyewaan tempat dan fasilitas pendukung, cocok untuk acara perusahaan, komunitas, atau kelompok dengan berbagai aktivitas seru dan menyenangkan.', 900000.00, '/uploads/1748834889793.png', 'Tersedia', 5, '2025-06-02 10:28:09', '2025-06-02 10:28:09'),
('W019', 'Paket Basic Camping', 'Paket', 'Paket Basic Camping sudah termasuk tenda dan matras, dengan kapasitas maksimal 5 orang per tenda. Cocok untuk pengalaman bermalam yang praktis dan nyaman di alam terbuka.', 250000.00, '/uploads/1748835915397.png', 'Tersedia', 5, '2025-06-02 10:45:15', '2025-06-02 10:45:15'),
('W020', 'Paket Happy Camping', 'Paket', 'Paket Happy Camp minimal pemesanan 2 paket, dengan kapasitas maksimal 5 orang per paket. Paket ini sudah termasuk tenda, matras, dan paket BBQ untuk pengalaman camping yang menyenangkan dan lengkap.', 450000.00, '/uploads/1748836007045.png', 'Tersedia', 5, '2025-06-02 10:46:47', '2025-06-02 10:46:47'),
('W021', 'Paket Barbaque', 'Paket', 'Paket Barbeque menyediakan hidangan bakar lezat yang lengkap dan siap dinikmati, cocok untuk menemani kegiatan outdoor dan berkumpul bersama keluarga atau teman.', 150000.00, '/uploads/1748836060903.png', 'Tersedia', 5, '2025-06-02 10:47:40', '2025-06-02 10:47:40'),
('W022', 'Persewaan Tenda', 'Paket', 'Persewaan tenda dengan kapasitas maksimal 3 orang tersedia dengan harga Rp90.000, cocok untuk kebutuhan berkemah atau acara outdoor secara praktis dan nyaman.', 90000.00, '/uploads/1748836132950.png', 'Tersedia', 5, '2025-06-02 10:48:52', '2025-06-02 10:48:52'),
('W023', 'Set Cooking Camp', 'Paket', 'Persewaan cooking set camping tersedia dengan harga Rp50.000, lengkap untuk kebutuhan memasak selama berkemah agar pengalaman camping Anda lebih praktis dan menyenangkan.', 50000.00, '/uploads/1748836204320.png', 'Tersedia', 5, '2025-06-02 10:50:04', '2025-06-02 10:50:04'),
('W024', 'Camping Ground', 'Paket', 'Camping ground kami menyediakan area luas dan nyaman untuk berkemah dengan fasilitas pendukung yang memadai, cocok untuk menikmati suasana alam terbuka bersama keluarga atau teman.', 15000.00, '/uploads/1748836268673.png', 'Tersedia', 10, '2025-06-02 10:51:08', '2025-06-02 10:51:08');

--
-- Indexes for dumped tables
--

--
-- Indeks untuk tabel `booking`
--
ALTER TABLE `booking`
  ADD PRIMARY KEY (`idBooking`),
  ADD KEY `idPelanggan` (`idPelanggan`),
  ADD KEY `idPetugas` (`idPetugas`),
  ADD KEY `booking_ibfk_3` (`idPemesan`);

--
-- Indeks untuk tabel `Checkin`
--
ALTER TABLE `Checkin`
  ADD PRIMARY KEY (`idCheckIn`),
  ADD KEY `idKamar` (`idKamar`),
  ADD KEY `idBooking` (`idBooking`);

--
-- Indeks untuk tabel `detailBooking`
--
ALTER TABLE `detailBooking`
  ADD PRIMARY KEY (`idDetailBooking`),
  ADD KEY `idBooking` (`idBooking`),
  ADD KEY `idTypeKamar` (`idTypeKamar`);

--
-- Indeks untuk tabel `detailPembayaran`
--
ALTER TABLE `detailPembayaran`
  ADD PRIMARY KEY (`idDetailPembayaran`),
  ADD KEY `idPembayaran` (`idPembayaran`);

--
-- Indeks untuk tabel `detailPesananResto`
--
ALTER TABLE `detailPesananResto`
  ADD PRIMARY KEY (`idDetailPesanan`),
  ADD KEY `idPesananResto` (`idPesananResto`),
  ADD KEY `idMenu` (`idMenu`);

--
-- Indeks untuk tabel `detailPesananWisata`
--
ALTER TABLE `detailPesananWisata`
  ADD PRIMARY KEY (`idDetailPesanan`),
  ADD KEY `idPesananWisata` (`idPesananWisata`),
  ADD KEY `idWisata` (`idWisata`);

--
-- Indeks untuk tabel `hakAkses`
--
ALTER TABLE `hakAkses`
  ADD PRIMARY KEY (`idHakAkses`);

--
-- Indeks untuk tabel `kamar`
--
ALTER TABLE `kamar`
  ADD PRIMARY KEY (`idKamar`),
  ADD KEY `idTypeKamar` (`idTypeKamar`);

--
-- Indeks untuk tabel `meja`
--
ALTER TABLE `meja`
  ADD PRIMARY KEY (`idMeja`);

--
-- Indeks untuk tabel `menu`
--
ALTER TABLE `menu`
  ADD PRIMARY KEY (`idMenu`);

--
-- Indeks untuk tabel `pelanggan`
--
ALTER TABLE `pelanggan`
  ADD PRIMARY KEY (`idPelanggan`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idHakAkses` (`idHakAkses`);

--
-- Indeks untuk tabel `pembayaran`
--
ALTER TABLE `pembayaran`
  ADD PRIMARY KEY (`idPembayaran`),
  ADD KEY `idPesananWisata` (`idPesananWisata`),
  ADD KEY `idBooking` (`idBooking`),
  ADD KEY `idPesananResto` (`idPesananResto`);

--
-- Indeks untuk tabel `pemesan`
--
ALTER TABLE `pemesan`
  ADD PRIMARY KEY (`idPemesan`);

--
-- Indeks untuk tabel `pesananResto`
--
ALTER TABLE `pesananResto`
  ADD PRIMARY KEY (`idPesananResto`),
  ADD KEY `idPelanggan` (`idPelanggan`),
  ADD KEY `idPetugas` (`idPetugas`),
  ADD KEY `idMeja` (`idMeja`);

--
-- Indeks untuk tabel `pesananWisata`
--
ALTER TABLE `pesananWisata`
  ADD PRIMARY KEY (`idPesananWisata`),
  ADD KEY `idPelanggan` (`idPelanggan`),
  ADD KEY `idPetugas` (`idPetugas`);

--
-- Indeks untuk tabel `petugas`
--
ALTER TABLE `petugas`
  ADD PRIMARY KEY (`idPetugas`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `idHakAkses` (`idHakAkses`);

--
-- Indeks untuk tabel `typeKamar`
--
ALTER TABLE `typeKamar`
  ADD PRIMARY KEY (`idTypeKamar`);

--
-- Indeks untuk tabel `wisata`
--
ALTER TABLE `wisata`
  ADD PRIMARY KEY (`idWisata`);

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `booking`
--
ALTER TABLE `booking`
  ADD CONSTRAINT `booking_ibfk_1` FOREIGN KEY (`idPelanggan`) REFERENCES `pelanggan` (`idPelanggan`) ON UPDATE CASCADE,
  ADD CONSTRAINT `booking_ibfk_2` FOREIGN KEY (`idPetugas`) REFERENCES `petugas` (`idPetugas`) ON UPDATE CASCADE,
  ADD CONSTRAINT `booking_ibfk_3` FOREIGN KEY (`idPemesan`) REFERENCES `pemesan` (`idPemesan`) ON DELETE RESTRICT ON UPDATE RESTRICT;

--
-- Ketidakleluasaan untuk tabel `Checkin`
--
ALTER TABLE `Checkin`
  ADD CONSTRAINT `Checkin_ibfk_1` FOREIGN KEY (`idKamar`) REFERENCES `kamar` (`idKamar`) ON UPDATE CASCADE,
  ADD CONSTRAINT `Checkin_ibfk_2` FOREIGN KEY (`idBooking`) REFERENCES `booking` (`idBooking`) ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `detailBooking`
--
ALTER TABLE `detailBooking`
  ADD CONSTRAINT `detailBooking_ibfk_1` FOREIGN KEY (`idBooking`) REFERENCES `booking` (`idBooking`) ON UPDATE CASCADE,
  ADD CONSTRAINT `detailBooking_ibfk_2` FOREIGN KEY (`idTypeKamar`) REFERENCES `typeKamar` (`idTypeKamar`) ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `detailPembayaran`
--
ALTER TABLE `detailPembayaran`
  ADD CONSTRAINT `detailPembayaran_ibfk_1` FOREIGN KEY (`idPembayaran`) REFERENCES `pembayaran` (`idPembayaran`) ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `detailPesananResto`
--
ALTER TABLE `detailPesananResto`
  ADD CONSTRAINT `detailPesananResto_ibfk_1` FOREIGN KEY (`idPesananResto`) REFERENCES `pesananResto` (`idPesananResto`) ON UPDATE CASCADE,
  ADD CONSTRAINT `detailPesananResto_ibfk_2` FOREIGN KEY (`idMenu`) REFERENCES `menu` (`idMenu`) ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `detailPesananWisata`
--
ALTER TABLE `detailPesananWisata`
  ADD CONSTRAINT `detailPesananWisata_ibfk_1` FOREIGN KEY (`idPesananWisata`) REFERENCES `pesananWisata` (`idPesananWisata`) ON UPDATE CASCADE,
  ADD CONSTRAINT `detailPesananWisata_ibfk_2` FOREIGN KEY (`idWisata`) REFERENCES `wisata` (`idWisata`) ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `kamar`
--
ALTER TABLE `kamar`
  ADD CONSTRAINT `kamar_ibfk_1` FOREIGN KEY (`idTypeKamar`) REFERENCES `typeKamar` (`idTypeKamar`) ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pelanggan`
--
ALTER TABLE `pelanggan`
  ADD CONSTRAINT `pelanggan_ibfk_1` FOREIGN KEY (`idHakAkses`) REFERENCES `hakAkses` (`idHakAkses`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pembayaran`
--
ALTER TABLE `pembayaran`
  ADD CONSTRAINT `pembayaran_ibfk_1` FOREIGN KEY (`idPesananWisata`) REFERENCES `pesananWisata` (`idPesananWisata`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `pembayaran_ibfk_2` FOREIGN KEY (`idBooking`) REFERENCES `booking` (`idBooking`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `pembayaran_ibfk_3` FOREIGN KEY (`idPesananResto`) REFERENCES `pesananResto` (`idPesananResto`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pesananResto`
--
ALTER TABLE `pesananResto`
  ADD CONSTRAINT `pesananResto_ibfk_1` FOREIGN KEY (`idPelanggan`) REFERENCES `pelanggan` (`idPelanggan`) ON UPDATE CASCADE,
  ADD CONSTRAINT `pesananResto_ibfk_2` FOREIGN KEY (`idPetugas`) REFERENCES `petugas` (`idPetugas`) ON UPDATE CASCADE,
  ADD CONSTRAINT `pesananResto_ibfk_3` FOREIGN KEY (`idMeja`) REFERENCES `meja` (`idMeja`) ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `pesananWisata`
--
ALTER TABLE `pesananWisata`
  ADD CONSTRAINT `pesananWisata_ibfk_1` FOREIGN KEY (`idPelanggan`) REFERENCES `pelanggan` (`idPelanggan`) ON UPDATE CASCADE,
  ADD CONSTRAINT `pesananWisata_ibfk_2` FOREIGN KEY (`idPetugas`) REFERENCES `petugas` (`idPetugas`) ON UPDATE CASCADE;

--
-- Ketidakleluasaan untuk tabel `petugas`
--
ALTER TABLE `petugas`
  ADD CONSTRAINT `petugas_ibfk_1` FOREIGN KEY (`idHakAkses`) REFERENCES `hakAkses` (`idHakAkses`) ON DELETE SET NULL ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
