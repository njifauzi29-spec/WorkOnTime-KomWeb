# work_on_time

Aplikasi web manajemen tugas (*full-stack*) berbasis papan Kanban dengan fitur **buffer deadline**, pengurutan prioritas otomatis mendekati tenggat, filter kategori & prioritas, *drag-and-drop*, serta hapus massal tugas berstatus **Done**.

## Tim Pengembang
* **Rachmad Fauzi** (NIM: `2025071017`) — S1 Informatika, Universitas Pembangunan Jaya
* **Adhityawan**
* **Muhammad Zuffar Abdul Ghaffar**

## Fitur Utama
* **Papan Kanban 3 Kolom:** `To Do`, `In Progress`, dan `Done` dengan *drag-and-drop* serta ubah status langsung di kartu.
* **Buffer Deadline & Prioritas Otomatis:** Mengurutkan tugas berdasarkan kedekatan `buffer_date` (atau `due_date` jika kosong) ke posisi teratas, lengkap dengan penanda visual urgensi dan panel *spotlight* tenggat terdekat.
* **Filter & Reset:** Penyaringan tugas berdasarkan kategori dan prioritas.
* **CRUD Lengkap + Hapus Massal Done:** Tambah, edit, hapus satu tugas, serta tombol **Hapus Semua** di kolom `Done`.
* **Persistensi PostgreSQL:** Penyimpanan data tugas dan kategori menggunakan REST API Express + PostgreSQL.

## Tech Stack
* **Frontend:** HTML5, CSS3, Vanilla JavaScript (VS Code Live Server)
* **Backend:** Node.js, Express, `pg`, `cors`, `dotenv`
* **Database:** PostgreSQL (`pgAdmin 4`)

## Struktur Folder
```text
work_on_time/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── categoryController.js
│   │   └── taskController.js
│   ├── middlewares/
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── categoryRoutes.js
│   │   └── taskRoutes.js
│   ├── package.json
│   ├── schema.sql
│   ├── server.js
│   └── .env
└── frontend/
    ├── css/
    │   └── style.css
    ├── js/
    │   ├── api.js
    │   └── app.js
    └── index.html
