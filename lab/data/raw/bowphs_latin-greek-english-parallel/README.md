---
dataset_info:
  features:
  - name: english
    dtype: string
  - name: non_english
    dtype: string
  - name: source_language
    dtype: string
  - name: source
    dtype: string
  splits:
  - name: train
    num_bytes: 98917091
    num_examples: 196958
  download_size: 58891570
  dataset_size: 98917091
configs:
- config_name: default
  data_files:
  - split: train
    path: data/train-*
---
