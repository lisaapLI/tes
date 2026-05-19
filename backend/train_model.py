"""
train_model.py
==============
Script untuk melatih model K-Means Clustering
Sistem Rekomendasi Belajar Mahasiswa
"""

import numpy as np
import pandas as pd
import pickle
import json
import os
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

# ── Konfigurasi ────────────────────────────────────────────────
DATASET_PATH = os.path.join(os.path.dirname(__file__), '..', 'dataset', 'dataset.csv')
MODEL_PATH    = os.path.join(os.path.dirname(__file__), 'model.pkl')
N_CLUSTERS    = 3
RANDOM_STATE  = 42

FEATURES = [
    "Struktur_Aljabar",
    "Metode_Numerik",
    "Geometri_Analitik",
    "Algoritma_Pemrograman",
    "Persamaan_Diferensial",
    "Statistika",
    "Kalkulus"
]

# ── Load Dataset ────────────────────────────────────────────────
print("=" * 55)
print("  TRAINING MODEL K-MEANS CLUSTERING")
print("=" * 55)

df = pd.read_csv(DATASET_PATH)
print(f"\n✅ Dataset dimuat: {df.shape[0]} baris × {df.shape[1]} kolom")

X = df[FEATURES].values
print(f"   Fitur: {FEATURES}")

# ── Normalisasi ─────────────────────────────────────────────────
scaler = StandardScaler()
X_scaled = scaler.fit_transform(X)
print(f"\n✅ Normalisasi (StandardScaler) selesai")

# ── Training K-Means ────────────────────────────────────────────
kmeans = KMeans(
    n_clusters=N_CLUSTERS,
    init='k-means++',
    n_init=20,
    max_iter=500,
    random_state=RANDOM_STATE
)
labels = kmeans.fit_predict(X_scaled)

# ── Evaluasi ────────────────────────────────────────────────────
inertia   = kmeans.inertia_
sil_score = silhouette_score(X_scaled, labels)
print(f"\n✅ Training selesai")
print(f"   Inertia        : {inertia:.4f}")
print(f"   Silhouette Score: {sil_score:.4f}  (skala -1 s/d 1, makin tinggi makin baik)")

# ── Mapping Cluster → Kategori ──────────────────────────────────
df['cluster'] = labels
cluster_means = df.groupby('cluster')[FEATURES].mean()
cluster_avg   = cluster_means.mean(axis=1).sort_values()

rank_to_label = {
    0: ("Dasar",  "🔴",
        "Fokus pada pemahaman konsep dasar. Perbanyak latihan soal fundamental, "
        "manfaatkan modul belajar remedial, dan aktif bertanya pada dosen/tutor."),
    1: ("Cukup",  "🟡",
        "Tingkatkan pemahaman pada materi yang masih lemah. Lakukan latihan soal "
        "level menengah dan bergabung dalam kelompok belajar."),
    2: ("Lanjut", "🟢",
        "Pertahankan prestasi dan tantang diri dengan soal-soal kompetitif. "
        "Eksplorasi topik lanjutan, riset, dan bantu teman sekelas.")
}

cluster_map   = {}   # cluster_id → label info
cluster_label = {}   # cluster_id → nama kategori

for rank, original_cluster in enumerate(cluster_avg.index):
    label_name, emoji, rekomendasi = rank_to_label[rank]
    avg_val = cluster_avg.iloc[rank]
    cluster_map[int(original_cluster)] = {
        "kategori"    : label_name,
        "emoji"       : emoji,
        "rekomendasi" : rekomendasi,
        "rata_rata"   : round(float(avg_val), 2)
    }
    cluster_label[int(original_cluster)] = label_name

print(f"\n✅ Mapping cluster:")
for cid, info in sorted(cluster_map.items()):
    print(f"   Cluster {cid} → {info['emoji']} {info['kategori']:6s}  (avg: {info['rata_rata']})")

# ── Simpan Model ────────────────────────────────────────────────
model_bundle = {
    "kmeans"      : kmeans,
    "scaler"      : scaler,
    "features"    : FEATURES,
    "cluster_map" : cluster_map,
    "n_clusters"  : N_CLUSTERS,
    "metrics"     : {
        "inertia"        : round(inertia, 4),
        "silhouette_score": round(sil_score, 4)
    }
}

with open(MODEL_PATH, 'wb') as f:
    pickle.dump(model_bundle, f)

print(f"\n✅ Model disimpan → {MODEL_PATH}")
print(f"\n{'=' * 55}")
print("  TRAINING SELESAI ✔")
print(f"{'=' * 55}\n")
