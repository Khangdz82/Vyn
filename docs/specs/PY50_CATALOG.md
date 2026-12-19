# Vyn `std::py::*` — 50-Library Python & AI High-Performance Ecosystem (`v1.2.7`)

**Implementation:** **50 Pure-Vyn libraries** (`std/py/*.vyn`), **zero Python/C/CRT fallbacks**, Perceus 0-GC deterministic memory safety, `--shield` overflow-hardened, hardware AVX2+FMA3 (`VFMADD231PD` / `avx_gemm_f32`), zero symbol collisions across all 50 `std/py/*.vyn` libraries and 168 core `std/*.vyn` modules (`218` modules total).

## Complete 50-Library Index

### Tier 1 — Core Python Foundations & Data Structures (Libs 1–8)
1. [`std/py/collections_ext.vyn`](../../std/py/collections_ext.vyn) (`col_`) — `collections`: `PyCounter` (`most_common`, `+`/`-`/`&`/`|`), O(1) `PyOrderedDict`, bounded `PyDeque` (`maxlen`, `rotate`), `PyChainMap`
2. [`std/py/more_itertools.vyn`](../../std/py/more_itertools.vyn) (`mit_`) — `itertools` + `more-itertools`: exact CPython lexicographic `permutations`/`combinations`/`combinations_with_replacement`/`product`, `unique_everseen`, `groupby_runs`, `windowed`, `pairwise`, `zip_longest`
3. [`std/py/heapq_bisect.vyn`](../../std/py/heapq_bisect.vyn) (`hq_`, `bis_`) — `heapq` + `bisect`: Floyd $O(N)$ `heapify`, `heappush`/`heappop`/`heappushpop`/`heapreplace`, $O(N\log k)$ `nlargest`/`nsmallest`, k-way `merge`, `HqF64Heap`, `bisect_left`/`right`/`insort`
4. [`std/py/functools_lru.vyn`](../../std/py/functools_lru.vyn) (`ft_`) — `functools` + `cachetools`: zero-tombstone backward-shift O(1) `FtLruCache`, `FtLfuCache`, monotonic-clock `FtTtlCache`, `reduce`, Timsort-grade stable mergesort
5. [`std/py/fractions_math.vyn`](../../std/py/fractions_math.vyn) (`frac_`) — `fractions` + `math`: exact auto-reduced `PyFraction`, CPython continued-fraction `limit_denominator`, Shewchuk exact compensated `fsum`, `comb`, `perm`, `isclose`, `dist`, `hypot`
6. [`std/py/textwrap_string.vyn`](../../std/py/textwrap_string.vyn) (`tw_`, `shlex_`) — `textwrap` + `shlex` + `string.Template`: `dedent`, `indent`, `wrap`, `fill`, `shorten`, POSIX `shlex.split`/`quote`, `Template.substitute`, `capwords`
7. [`std/py/pathlib_ipaddr.vyn`](../../std/py/pathlib_ipaddr.vyn) (`pp_`, `ip4_`) — `pathlib` + `ipaddress`: `PurePosixPath` normalization/properties + RFC 4632 `IPv4Address`/`IPv4Network` CIDR subnetting
8. [`std/py/packaging_semver.vyn`](../../std/py/packaging_semver.vyn) (`pkgv_`) — `packaging`: exact PEP 440 version parser, total ordering, and `SpecifierSet` (`==`, `!=`, `>=`, `<=`, `>`, `<`, `~=`, `.*`)

### Tier 2 — Serialization, Validation, Config & Templating (Libs 9–15)
9. [`std/py/pydantic.vyn`](../../std/py/pydantic.vyn) (`pyd_`) — `pydantic` v2: typed schema validation, strict/lax coercion, numeric/length/enum constraints, `forbid_extra`, structured errors
10. [`std/py/jsonschema.vyn`](../../std/py/jsonschema.vyn) (`jsch_`) — `jsonschema` Draft 2020-12: recursive validator (`type`, `required`, `properties`, `additionalProperties`, `items`, `uniqueItems`, numeric/string bounds, `enum`/`const`, `allOf`/`anyOf`/`oneOf`/`not`)
11. [`std/py/pyyaml.vyn`](../../std/py/pyyaml.vyn) (`yml_`) — `PyYAML`: indentation-scoped maps/sequences, flow `{}`/`[]`, block scalars `|`/`>`, anchors `&a` & aliases `*a`, `safe_load`/`safe_dump`
12. [`std/py/msgpack.vyn`](../../std/py/msgpack.vyn) (`mpk_`) — `msgpack`: full MessagePack binary spec (fixint, uint8-64, int8-64, IEEE-754 big-endian float64, fixstr/str8-32, bin8-32, array/map)
13. [`std/py/jinja2.vyn`](../../std/py/jinja2.vyn) (`j2_`) — `Jinja2`: `{{ expr | filters }}`, `{% if/elif/else/endif %}`, `{% for %}` (`loop.index/first/last`), `{# comments #}`, HTML autoescape
14. [`std/py/toml_parser.vyn`](../../std/py/toml_parser.vyn) (`tml_`) — `tomllib` TOML v1.0.0: dotted keys, `[tables]`, `[[array_of_tables]]`, inline tables, multiline strings, hex/oct/bin/underscored ints
15. [`std/py/jmespath.vyn`](../../std/py/jmespath.vyn) (`jmes_`) — `jmespath`: dotted paths, negative indexing, slices, `[*]` wildcards, `[?cond]` filter projections, pipes `|`, `length`/`keys`/`reverse`/`min`/`max`

### Tier 3 — Scientific Computing & Computer Algebra (Libs 16–23)
16. [`std/py/scipy_signal.vyn`](../../std/py/scipy_signal.vyn) (`sig_`) — `scipy.signal`: `convolve`/`correlate`, Direct Form II Transposed `lfilter`, zero-phase `filtfilt`, 2nd-order Butterworth `butter2`, Savitzky-Golay, `find_peaks`, `medfilt`, Welch PSD
17. [`std/py/scipy_spatial.vyn`](../../std/py/scipy_spatial.vyn) (`sp_`) — `scipy.spatial`: balanced median-split `KDTree` (1-NN & ball query), `cdist` (5 metrics), Andrew's monotone-chain 2D `ConvexHull` + Shoelace area
18. [`std/py/scipy_sparse.vyn`](../../std/py/scipy_sparse.vyn) (`ssp_`) — `scipy.sparse`: `COO`→`CSR` (duplicate-summing), `CSR` transpose, Gustavson SpGEMM `csr_matmul`, Restarted `GMRES(m)`, symmetric Lanczos `eigsh`
19. [`std/py/scipy_optimize.vyn`](../../std/py/scipy_optimize.vyn) (`opt_`) — `scipy.optimize`: exact $O(N^3)$ Hungarian `linear_sum_assignment`, reverse-comm `Nelder-Mead` simplex, Levenberg-Marquardt damped Gauss-Newton, BFGS inverse-Hessian update
20. [`std/py/scipy_interpolate.vyn`](../../std/py/scipy_interpolate.vyn) (`itp_`) — `scipy.interpolate`: `interp1d`, Fritsch-Carlson monotone `PchipInterpolator`, `Akima1DInterpolator`, Barycentric Lagrange, Cox-de Boor `BSpline`, 2D bilinear grid
21. [`std/py/scipy_ndimage.vyn`](../../std/py/scipy_ndimage.vyn) (`ndi_`) — `scipy.ndimage`: separable Gaussian 2D, Sobel, Laplace, binary morphology, Union-Find 4/8-connected `label`, exact $O(HW)$ Felzenszwalb-Huttenlocher `distance_transform_edt`
22. [`std/py/scipy_special.vyn`](../../std/py/scipy_special.vyn) (`spec_`) — `scipy.special`: `erf`/`erfc`/`erfinv`, `gamma`/`gammaln`/`digamma`, `betainc`/`gammainc`, Bessel `j0`/`j1`/`jn`/`i0`/`i1`, `expit`/`logit`/`logsumexp`/`softmax`, Halley `lambertw0`
23. [`std/py/sympy_core.vyn`](../../std/py/sympy_core.vyn) (`sym_`) — `sympy`: flat-arena symbolic expression DAG, exact symbolic `diff`, algebraic `simplify`, `subs`, `eval`, Taylor series expansion

### Tier 4 — Classical ML, Gradient Boosting & Text Features (Libs 24–30)
24. [`std/py/xgboost.vyn`](../../std/py/xgboost.vyn) (`xgb_`) — `xgboost`: exact 2nd-order Newton GBDT ($g_i, h_i$), exact gain formula, L1/L2 leaf weights, one-shot pre-binned histograms, gain feature importance
25. [`std/py/lightgbm.vyn`](../../std/py/lightgbm.vyn) (`lgb_`) — `lightgbm`: exact leaf-wise best-first splitting (`num_leaves`), pre-binned histogram splits, `min_data_in_leaf`, regression & binary
26. [`std/py/sklearn_svm.vyn`](../../std/py/sklearn_svm.vyn) (`svm_`) — `sklearn.svm`: exact Platt SMO kernel SVC (Linear, RBF, Polynomial) with KKT working-set heuristic
27. [`std/py/sklearn_decomp.vyn`](../../std/py/sklearn_decomp.vyn) (`decmp_`) — `sklearn.decomposition` & `manifold`: Halko-Martinsson-Tropp Randomized `TruncatedSVD`, Lee-Seung `NMF`, exact `t-SNE`
28. [`std/py/sklearn_cluster.vyn`](../../std/py/sklearn_cluster.vyn) (`clu_`) — `sklearn.cluster` & `mixture`: `GaussianMixture` EM + BIC/AIC, `AgglomerativeClustering` (Single/Complete/Average/Ward), `silhouette_score`, `adjusted_rand_score`
29. [`std/py/sklearn_ensemble.vyn`](../../std/py/sklearn_ensemble.vyn) (`ens_`) — `sklearn.ensemble` & `isotonic`: `AdaBoost`, Liu-Ting-Zhou `IsolationForest`, $O(N)$ PAVA `IsotonicRegression`
30. [`std/py/sklearn_text.vyn`](../../std/py/sklearn_text.vyn) (`skt_`) — `sklearn.feature_extraction.text`: `TfidfVectorizer` (n-grams, `smooth_idf`, `sublinear_tf`, L2 norm), signed `HashingVectorizer`

### Tier 5 — Deep Learning, Tensor Algebra, Optimizers & Quantization (Libs 31–36)
31. [`std/py/einops.vyn`](../../std/py/einops.vyn) (`eino_`) — `einops` + `np.einsum`: full pattern parser for `rearrange`, `reduce` (sum/mean/max/min/prod), `repeat`, general `einsum2`
32. [`std/py/torch_nn.vyn`](../../std/py/torch_nn.vyn) (`tnn_`) — `torch.nn`: `Conv2d` (fast `im2col` + hardware `avx_gemm_f32`), `MaxPool2d`/`AvgPool2d`, `BatchNorm2d`, `GroupNorm`, exact `LSTMCell`/`GRUCell`, `FocalLoss`/`SmoothL1Loss`/`LabelSmoothCE`
33. [`std/py/torch_optim.vyn`](../../std/py/torch_optim.vyn) (`topt_`) — `torch.optim` & schedulers: exact `SGD`+Nesterov, `Adam`, `AdamW`, `RMSprop`, `Adagrad`, `Lion`, grad norm/value clip, `StepLR`/`CosineAnnealing`/`WarmupCosine`/`OneCycleLR`
34. [`std/py/autograd_tape.vyn`](../../std/py/autograd_tape.vyn) (`ag_`) — `torch.autograd` / `micrograd`: dynamic reverse-mode matrix DAG tape with exact VJP backprop
35. [`std/py/bitsandbytes.vyn`](../../std/py/bitsandbytes.vyn) (`bnb_`) — `bitsandbytes`: exact 16-level NF4 quantization + Double Quantization of absmax scales, fused NF4 GEMV, `LLM.int8()` mixed-precision outlier linear
36. [`std/py/peft_lora.vyn`](../../std/py/peft_lora.vyn) (`peft_`) — `peft`: `LoRA` (forward/merge/unmerge), `DoRA` weight decomposition, `LoHa` Hadamard adaptation, `IA3` rescaling

### Tier 6 — NLP, Tokenizers, Vector Search, RAG & LLM Eval (Libs 37–43)
37. [`std/py/tokenizers_hf.vyn`](../../std/py/tokenizers_hf.vyn) (`hft_`) — HuggingFace `tokenizers`: BERT `WordPiece` (`##`), `BPE` trainer & encoder, `Unigram`/SentencePiece Viterbi segmentation
38. [`std/py/rank_bm25.vyn`](../../std/py/rank_bm25.vyn) (`bm25_`) — `rank-bm25` + Hybrid RAG: `BM25Okapi`/`BM25L`/`BM25Plus` inverted postings index, Reciprocal Rank Fusion (`RRF`), Maximal Marginal Relevance (`MMR`)
39. [`std/py/hnswlib.vyn`](../../std/py/hnswlib.vyn) (`hnsw_`) — `hnswlib`: Malkov-Yashunin multi-layer HNSW graph with O(1) generation-stamped visited array and single-slab heaps
40. [`std/py/nltk_nlp.vyn`](../../std/py/nltk_nlp.vyn) (`nltk_`) — `nltk`: full 5-step Porter Stemmer, Damerau-Levenshtein (OSA), Jaro-Winkler
41. [`std/py/sacrebleu_rouge.vyn`](../../std/py/sacrebleu_rouge.vyn) (`sbl_`) — `sacrebleu` + `rouge-score` + `jiwer`: BLEU-1..4 with brevity penalty & smoothing, ROUGE-1/2/L (LCS), WER, NDCG@k
42. [`std/py/langchain_split.vyn`](../../std/py/langchain_split.vyn) (`lc_`) — `langchain-text-splitters`: exact `RecursiveCharacterTextSplitter` with `chunk_size`/`chunk_overlap`, `SemanticChunker`
43. [`std/py/rapidfuzz.vyn`](../../std/py/rapidfuzz.vyn) (`rfz_`) — `rapidfuzz`: Myers (1999) 64-bit bit-parallel $O(N)$ Levenshtein, Indel, `ratio`, `partial_ratio`, `token_sort_ratio`, `hamming`, `extractOne`

### Tier 7 — Vision, Audio DSP, Graphs, RL, HPO, Time Series & Graph Compiler (Libs 44–50)
44. [`std/py/pillow_cv.vyn`](../../std/py/pillow_cv.vyn) (`pil_`) — `Pillow` + `OpenCV`: 24-bit BMP codec, Nearest/Bilinear/Bicubic Catmull-Rom resize, BT.601 grayscale, 2D integral image, 4-stage Canny edge detector
45. [`std/py/librosa_audio.vyn`](../../std/py/librosa_audio.vyn) (`liba_`) — `librosa`: Slaney & HTK Mel scale + area-normalized triangular Mel filterbank, STFT power spectrogram, orthonormal DCT-II MFCC, ZCR, RMS, DTW
46. [`std/py/networkx.vyn`](../../std/py/networkx.vyn) (`nx_`) — `networkx`: Dijkstra, PageRank (with dangling redistribution), Tarjan $O(V+E)$ SCC, Brandes $O(VE)$ Betweenness Centrality, Kruskal MST, Dinic Max-Flow
47. [`std/py/gymnasium_rl.vyn`](../../std/py/gymnasium_rl.vyn) (`gym_`) — `gymnasium` + `SB3`: exact `CartPole-v1` & `MountainCar-v0` physics, Bellman Value Iteration, GAE ($\gamma,\lambda$), PPO Clipped Surrogate, UCB1
48. [`std/py/optuna_hpo.vyn`](../../std/py/optuna_hpo.vyn) (`optu_`) — `optuna`: exact TPE (1D Gaussian KDE ratio $l(x)/g(x)$), `MedianPruner`, 2D Non-Dominated Pareto Front
49. [`std/py/statsmodels_ts.vyn`](../../std/py/statsmodels_ts.vyn) (`smts_`) — `statsmodels`: ACF, Levinson-Durbin $O(p^2)$ Yule-Walker AR($p$) & PACF, `ARIMA(p,d,0)` forecasting, ADF unit-root test, N-D Kalman Filter
50. [`std/py/onnx_graph_opt.vyn`](../../std/py/onnx_graph_opt.vyn) (`og_`) — `onnx` / `torch.fx` / `tvm`: DAG IR, operator fusion (`MatMul+Add+ReLU`), DCE, liveness-based buffer-reuse memory planner, native `avx_gemm_f32` inference executor

See [`PY50_BENCHMARK_REPORT.md`](PY50_BENCHMARK_REPORT.md) for measured Python 3.11 vs Vyn `-O3` parity and speedup benchmarks.
