# 🎓 EduCluster — Sistem Rekomendasi Belajar Mahasiswa
### K-Means Clustering • Scikit-learn • Flask • Vanilla JS

---

## 📁 Struktur Project

```
project/
├── backend/
│   ├── app.py            ← Flask API server
│   ├── train_model.py    ← Script training K-Means
│   └── model.pkl         ← Model tersimpan (auto-generated)
│
├── frontend/
│   ├── index.html        ← Halaman utama
│   ├── style.css         ← Styling premium
│   └── script.js         ← Logic frontend
│
├── dataset/
│   ├── dataset.csv       ← Dataset training (240 baris, 7 fitur)
│   └── generate_dataset.py ← Generator dataset
│
└── README.md
```

---

## ⚙️ Cara Menjalankan

### 1. Install Dependencies

```bash
pip install flask flask-cors scikit-learn numpy pandas
```

### 2. Generate Dataset (opsional — sudah ada)

```bash
cd dataset/
python generate_dataset.py
```

### 3. Training Model

```bash
cd backend/
python train_model.py
```

Output yang diharapkan:
```
✅ Dataset dimuat: 240 baris × 7 kolom
✅ Normalisasi (StandardScaler) selesai
✅ Training selesai
   Inertia        : 183.1167
   Silhouette Score: 0.6165
✅ Mapping cluster:
   Cluster 0 → 🟢 Lanjut  (avg: 88.42)
   Cluster 1 → 🔴 Dasar   (avg: 51.87)
   Cluster 2 → 🟡 Cukup   (avg: 72.47)
✅ Model disimpan → model.pkl
```

### 4. Jalankan Backend Flask

```bash
cd backend/
python app.py
```

Server berjalan di: **http://localhost:5000**

### 5. Buka Website

Buka browser → **http://localhost:5000**

---

## 🌐 API Reference

### POST /predict

Input nilai mahasiswa dan dapatkan hasil clustering.

**Request:**
```bash
curl -X POST http://localhost:5000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "Struktur_Aljabar": 55,
    "Metode_Numerik": 60,
    "Geometri_Analitik": 50,
    "Algoritma_Pemrograman": 65,
    "Persamaan_Diferensial": 58,
    "Statistika": 62,
    "Kalkulus": 57
  }'
```

**Response (sukses):**
```json
{
  "success": true,
  "cluster": 1,
  "kategori": "Dasar",
  "emoji": "🔴",
  "rekomendasi": "Fokus pada pemahaman konsep dasar...",
  "rata_rata": 58.14,
  "nilai_input": {
    "Struktur_Aljabar": 55.0,
    "Metode_Numerik": 60.0,
    ...
  },
  "analisis": {
    "terlemah": [
      {"matkul": "Geometri Analitik", "nilai": 50.0},
      {"matkul": "Struktur Aljabar",  "nilai": 55.0}
    ],
    "terkuat": [
      {"matkul": "Statistika",              "nilai": 62.0},
      {"matkul": "Algoritma Pemrograman",   "nilai": 65.0}
    ]
  },
  "cluster_info": {
    "rata_rata_cluster": 51.87
  }
}
```

### GET /health

```bash
curl http://localhost:5000/health
```

```json
{"status": "ok", "model": "loaded", "metrics": {"inertia": 183.1167, "silhouette_score": 0.6165}}
```

### GET /model-info

```bash
curl http://localhost:5000/model-info
```

---

## 🧠 Penjelasan Singkat

### K-Means Clustering
Algoritma unsupervised learning yang mengelompokkan data ke dalam **K cluster** berdasarkan kedekatan (jarak Euclidean) dengan centroid.

### Alur Sistem
```
Input Nilai → StandardScaler → K-Means Predict → Mapping Cluster → Rekomendasi
```

### Mapping Cluster
| Rata-rata Nilai | Kategori | Rekomendasi |
|-----------------|----------|-------------|
| 40 – 65         | 🔴 Dasar  | Perkuat konsep fundamental |
| 65 – 80         | 🟡 Cukup  | Tingkatkan dengan latihan menengah |
| 80 – 100        | 🟢 Lanjut | Eksplorasi topik lanjutan |

### Metrik Model
- **Silhouette Score: 0.6165** → Clustering berkualitas baik (range -1 s/d 1)
- **Inertia: 183.1167** → Kerapatan dalam cluster

---

## 🔧 Teknologi

| Layer     | Teknologi                        |
|-----------|----------------------------------|
| Backend   | Python, Flask, Flask-CORS        |
| ML        | Scikit-learn (KMeans, StandardScaler) |
| Frontend  | HTML5, CSS3, Vanilla JavaScript  |
| Font      | Sora, JetBrains Mono (Google Fonts) |
