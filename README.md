# Dashboard Gempa Bumi Indonesia 2021-2025

Dashboard satu halaman untuk tugas proyek mata kuliah Visualisasi Data (CAK4XBB3), Telkom University Purwokerto. Isinya data gempa bumi magnitudo 4,5 ke atas di Indonesia dari 1 Januari 2021 sampai 20 Desember 2025, totalnya 3.691 kejadian.

Pembuat: Ibnu Rizal Mutaqim (2311102067)
Link deployment: https://visdat.ibnurizal.my.id/

![Tampilan dashboard](screenshots/desktop-top.png?v=3)

## Tujuan

Datasetnya saya pilih sendiri sesuai ketentuan tugas. Saya ambil data gempa karena datanya terbuka, jumlahnya cukup banyak, dan ada koordinat episenternya sehingga bisa sekalian ditampilkan di peta. Dari dashboard ini bisa dilihat wilayah mana yang paling sering gempa, jumlahnya naik turun seperti apa tiap bulan, kedalamannya kebanyakan berapa, dan gempa terbesarnya yang mana saja. Semua grafiknya bisa difilter, dan data yang sedang terfilter bisa diunduh sebagai CSV.

## Sumber dan Deskripsi Dataset

Data diambil dari [USGS Earthquake Catalog](https://earthquake.usgs.gov/fdsnws/event/1/) lewat FDSN Event Web Service, diunduh tanggal 20 Desember 2025. USGS ini lembaga geologi Amerika Serikat dan katalog gempanya terbuka untuk umum.

Waktu mengambil data, batasannya seperti ini:

- Kotak koordinat 95-141 derajat BT dan 11 derajat LS sampai 6 derajat LU, kira-kira wilayah Indonesia dan sekitarnya
- Magnitudo 4,5 ke atas, karena gempa yang lebih kecil dari itu tidak semuanya tercatat di katalog USGS untuk wilayah Indonesia
- Tanggal 1 Januari 2021 sampai 20 Desember 2025, jadi data Desember 2025 belum genap satu bulan

Hasilnya ada 4.367 kejadian. Dari jumlah itu, 676 kejadian ternyata lokasinya di Filipina, Timor Leste, dan Papua Nugini, jadi saya keluarkan. Dataset yang dipakai akhirnya 3.691 kejadian di wilayah Indonesia, termasuk yang di Laut Banda, Laut Maluku, Laut Flores, Laut Arafura, dan Laut Sawu. Tiap kejadian ada waktu, magnitudo, kedalaman dalam km, koordinat episenter, dan nama lokasinya menurut USGS. Data hasil olahannya disimpan di `data/events.json` dan skrip pengolahannya ada di `process_data.py`.

Wilayahnya saya kelompokkan sendiri dari koordinat episenter pakai zona geografis sederhana (Sumatra, Jawa, Bali dan Nusa Tenggara, Kalimantan, Sulawesi, Maluku, Laut Banda, Papua, dan Lainnya), bukan batas administrasi resmi. Kategori kedalamannya mengikuti BMKG: dangkal di bawah 60 km, menengah 60-300 km, dalam di atas 300 km.

## Penjelasan Visualisasi

Semua grafik dibuat pakai [Chart.js](https://www.chartjs.org/) versi 4.4.7, file-nya disertakan langsung di folder `js/` supaya dashboard tetap jalan walaupun tidak bisa mengakses CDN. Garis seismogram di header dibuat dari jumlah gempa per bulan; lonjakan tertingginya Januari 2023 dengan 156 kejadian.

Peta episenter. Tiap gempa digambar sebagai titik di koordinat episenternya pada peta Leaflet dengan tile OpenStreetMap dari CARTO, bisa digeser dan di-zoom. Ukuran titik mengikuti magnitudo, warnanya kategori kedalaman. Titik bisa diklik untuk melihat rincian dan tautan ke katalog USGS, dan ada tombol putar ulang waktu untuk melihat titiknya muncul bulan demi bulan dari 2021 sampai 2025.

Tren jumlah gempa per bulan (line chart). Garis terakota jumlah kejadian tiap bulan selama 60 bulan, garis arang putus-putus magnitudo terbesar di bulan yang sama. Paling tinggi Januari 2023 karena gempa susulan M7,6 Tanimbar. Grafiknya bisa diseret untuk memilih rentang bulan.

Jumlah gempa per wilayah (bar chart). Paling banyak Maluku 852 kejadian dan Laut Banda 668 kejadian, bersama 41,2% dari total. Kalimantan paling sedikit, cuma 6 kejadian dalam lima tahun. Batangnya bisa diklik untuk memfilter ke wilayah itu.

Komposisi kedalaman (pie chart). Yang dangkal paling banyak, 2.524 kejadian atau 68,4%. Menengah 1.086 kejadian (29,4%), yang dalam 81 kejadian (2,2%). Warnanya merah untuk dangkal, oranye untuk menengah, hijau lumut untuk dalam. Irisannya bisa diklik untuk memfilter berdasarkan kedalaman.

Kedalaman terhadap magnitudo (bubble chart). Grafik tambahan di luar tiga grafik wajib. Satu titik satu kejadian, ukurannya mengikuti magnitudo, sumbu kedalamannya dibalik supaya gempa dangkal ada di atas.

Tabel sepuluh gempa terbesar, sesuai filter yang aktif. Barisnya bisa diklik untuk menyorot episenternya di peta.

Filter tahun dan magnitudo minimum ada di bar yang selalu terlihat saat halaman digulir, lengkap dengan ringkasan hasil filternya dan tombol unduh CSV. Filter wilayah, kedalaman, dan rentang bulan didapat dari klik pada grafik. Semua filter mengubah ringkasan, peta, grafik, dan tabel sekaligus.

## Teknologi

- HTML, CSS, JavaScript biasa tanpa framework
- Chart.js 4.4.7 untuk grafiknya, Leaflet untuk petanya (tile OpenStreetMap/CARTO)
- Python untuk mengolah data dari USGS menjadi `data/events.json`
- GitHub untuk menyimpan source code, Vercel untuk deployment

## Menjalankan Secara Lokal

Ini situs statis, jadi cukup jalankan server lokal dari folder proyek:

```bash
python -m http.server 8000
```

lalu buka `http://localhost:8000` di browser. Kalau `index.html` dibuka langsung dari file, datanya tidak akan termuat karena browser memblokir permintaan file lokal.
