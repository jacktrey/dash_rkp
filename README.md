# Dash RKP

Aplikasi monitoring RKP (Rencana Kerja Pemeriksaan) dengan frontend React + Vite dan backend Node.js + Express.

## Struktur proyek

- `backend/` - Express API server
- `backend/migrations/schema.sql` - skema tabel database
- `frontend/` - aplikasi React Vite untuk dashboard

## Database

Database yang digunakan: `dash_rkp`

### Tabel yang disiapkan

- `entities`
- `risk_assessments`
- `activities`

### Membuat tabel

Jalankan SQL dari `backend/migrations/schema.sql` ke database `dash_rkp`.

## Setup backend

1. Buka folder `backend`
2. Salin `backend/.env.example` menjadi `backend/.env`
3. Atur koneksi database di `backend/.env`
4. Install dependency:

```bash
cd backend
npm install
```

5. Buat tabel di database (jalankan migrasi):

```bash
cd backend
npm run migrate
```

5. Jalankan backend:

```bash
npm run dev
```

## Setup frontend

1. Buka folder `frontend`
2. Install dependency:

```bash
cd frontend
npm install
```

3. Jalankan frontend:

```bash
npm run dev
```

Frontend akan membuka aplikasi di http://localhost:5173 dan mem-proxy request `/api` ke `http://localhost:4000`.

## Fitur awal

- Daftar entitas RKP
- Daftar risiko dan perhitungan `man`, `days`, `mandays`
- Struktur data yang bisa diperluas untuk menambahkan rincian RAB, biaya, dan penilaian risiko
 - Import tabel risiko via upload Excel (lihat sidebar Upload di UI)

## Catatan

Untuk membuat perhitungan `mandays` otomatis, data pada `risk_assessments` menggunakan atribut `man` dan `days`.
