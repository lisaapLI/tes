import numpy as np
import pandas as pd

np.random.seed(42)

n_per_cluster = 80

# Cluster Dasar (nilai rendah: 40-65)
dasar = np.random.normal(loc=52, scale=7, size=(n_per_cluster, 7)).clip(40, 65)

# Cluster Cukup (nilai sedang: 65-80)
cukup = np.random.normal(loc=72, scale=5, size=(n_per_cluster, 7)).clip(65, 80)

# Cluster Lanjut (nilai tinggi: 80-100)
lanjut = np.random.normal(loc=88, scale=5, size=(n_per_cluster, 7)).clip(80, 100)

data = np.vstack([dasar, cukup, lanjut])
np.random.shuffle(data)

columns = [
    "Struktur_Aljabar",
    "Metode_Numerik",
    "Geometri_Analitik",
    "Algoritma_Pemrograman",
    "Persamaan_Diferensial",
    "Statistika",
    "Kalkulus"
]

df = pd.DataFrame(data, columns=columns)
df = df.round(2)
df.to_csv("dataset.csv", index=False)
print(f"Dataset dibuat: {len(df)} baris, {len(columns)} fitur")
print(df.describe().round(2))
