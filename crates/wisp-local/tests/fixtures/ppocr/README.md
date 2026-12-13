# PP-OCRv6 黄金样例

本目录维护本地 PP-OCRv6 产线的参考输出，同时服务于两项测试：

- **官方产线一致性比对（`ocr_live`）**：将本地 PP-OCRv6（`oar-ocr` + ONNX Runtime，经 ORT 工作进程运行）的识别结果与官方 Python 产线输出做逐行比对（同一张图、同一档模型，比较文字与文本框）。严格指标为「文字一致且框的 IoU ≥ 0.9」，同时汇报四顶点完全相同的行数、「文字一致且 IoU ≥ 0.5」、检测召回与多检。预处理与后处理已逐步对齐官方产线（见 `parity/` 与 `ocr_opencv_parity`），同一像素输入下两者的文字与框完全一致。
- **文本拼装输入（`tests/assemble_golden.rs`）**：这些 JSON（包含低分行）同时作为文本拼装黄金测试的输入（输出在 `../assemble/`）。重新生成 JSON 后，需连同 `assemble/` 的差异一并审阅，确认无误再运行 `UPDATE_GOLDEN=1 cargo test -p wisp-local --test assemble_golden` 更新黄金输出。

## 文件

| 文件 | 内容 |
| --- | --- |
| `<图片名>.<tiny\|small>.json` | 官方产线参考输出：`lines[].{box, text, score}`（`box` 为四顶点整数坐标），`generator` 记录生成版本，`params` 记录产线参数 |
| `general_ocr_002.jpg` | PaddleOCR 仓库 v3.7.0 的 iOS 演示样例图（`deploy/ios_demo/PaddleOCRDemo/Resources/SampleImages/general_ocr_002.jpg`，Apache-2.0，sha256 `4425af33dd163cf73bdff502bd35ee527e9bdd5725501db1da78bfdae9f538f4`） |
| `generate.py` | 黄金样例生成脚本 |
| `parity/parity.json`、`parity/generate.py` | 逐像素 / 逐框对齐单测（`tests/ocr_opencv_parity.rs`）的参考数据与生成脚本：基于固定种子的小尺寸合成图与概率图，经官方产线所用的同一批函数（`cv2.resize`、`DetResizeForTest`、`OCRReisizeNormImg`、`cv2.minAreaRect` / `cv2.boxPoints`、`DBPostProcess.unclip`、`CropByPolys`、`DBPostProcess`）计算生成 |

其余五张测试图片直接复用仓库的界面截图 `docs/images/*.png`（`translate-light`、`ocr-dark`、`settings-providers-light`、`clipboard-light`、`dictionary-dark`）。

**关于 `general_ocr_002` 的像素输入**：测试使用 Rust `image` crate 解码 JPEG，其结果与 OpenCV（`libjpeg-turbo`）存在轻微灰度差异（9% 的像素相差不超过 4 个灰度级），该差异与识别产线无关。因此生成黄金样例前，需先通过 `export_decoded_inputs_for_the_generator` 将测试实际解码出的像素导出为 PNG 再送入官方产线（JSON 中的 `source` 字段因此记录为 `general_ocr_002.png`）。

## 参数

生成脚本的参数与 Wisp 本地识别保持完全一致：

- **检测**：`limit_side_len 64` / `limit_type min`、`thresh 0.3` / `box_thresh 0.6` / `unclip_ratio 1.5`；
- **识别**：逐行推理（batch 1），不过滤低分行；
- **关闭项**：不启用文档方向分类、文档矫正与文本行方向分类；
- **模型文件**：官方 ONNX 模型（`PaddlePaddle/PP-OCRv6_{tiny,small}_{det,rec}_onnx`）。

## 重新生成

```bash
python3 -m venv /tmp/ppocr-venv
/tmp/ppocr-venv/bin/pip install "paddleocr==3.7.0" "paddlex==3.7.2" "onnxruntime==1.28.0"   # 带 opencv-contrib-python 4.10.0.84
export ORT_DISABLE_TELEMETRY=1 PADDLE_PDX_CACHE_HOME=/tmp/ppocr-cache
# general_ocr_002：先导出 image 解码的像素
mkdir -p /tmp/ppocr-input
WISP_PPOCR_EXPORT_DIR=/tmp/ppocr-input cargo test -p wisp-local --features ort --test ocr_live -- --ignored export_decoded
# <models> 下是官方仓库的目录：PP-OCRv6_tiny_det_onnx/{inference.onnx,inference.yml} 等
/tmp/ppocr-venv/bin/python -I generate.py <models> tiny . /tmp/ppocr-input/general_ocr_002.png ../../../../../docs/images/translate-light.png …
/tmp/ppocr-venv/bin/python -I generate.py <models> small . …
# 对齐单测的参考数据（不需要模型）
/tmp/ppocr-venv/bin/python -I parity/generate.py parity
# 生成的 JSON 交给 prettier 统一格式（仓库的 format:check 会检查）
pnpm exec prettier --write .
```
