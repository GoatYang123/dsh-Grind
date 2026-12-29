# 声音工坊：本机 Qwen3-TTS 音色克隆与阿里云入口

声音工坊是白板「谁来讲」里的一块新面板。它把两条独立的路线放在一起：

- **本地克隆**：导入一段 3–15 秒的 MP3（也收 WAV、M4A、FLAC、OGG），在本机用 Qwen3-TTS-12Hz-1.7B-Base 和 CUDA 版 PyTorch 提炼音色、生成试听，然后在白板上用 `local:<id>` 朗读。音频、文本和试听都只在这台电脑上。
- **阿里云复刻**：一个只放官方入口的页面，提供**登录阿里云**、进入百炼「音色复刻」、**去充值 / 查看余额与账单**的链接，全部在新标签页打开阿里云官网。

「谁来讲」里还保留着原有的 **云端音色（按量付费）→ 甜心少女 · 百炼声音复刻**：由本机 `127.0.0.1:59765` 网关转发到阿里云百炼，按实际用量从阿里云账户扣费，不占本机显卡。它和本地克隆（`local:<id>`）是两条独立路线；旧版保存的 `local:sweetheart` 选择在新版里对应本地克隆的「甜心少女」，如果要继续用原云端音色，请在「谁来讲」里重新选一次「甜心少女 · 百炼声音复刻」。

> 这里的「本地训练」指在本机建立一份音色档案：清洗并转成 24 kHz 单声道参考 WAV、识别或使用手填的参考文本、提取音色嵌入、生成 Qwen3-TTS 的克隆提示（prompt）并合成试听。**它不改动基础模型权重，不是梯度微调（SFT）。** 官方仓库另有单说话人 SFT 脚本；本功能没有接入那条流程。

> 本地克隆与阿里云云端复刻是两套独立服务：本地用开源 Qwen3-TTS Base；阿里云百炼「音色复刻」当前官方支持模型列表**不包含**开源 Qwen3-TTS，云端音色也不会自动出现在本地列表里。

## 界面预览

以下为真实组件与样式的界面预览（使用虚构示例数据，仅用于说明界面）：

![云端音色管理与一键导入入口](images/voice-studio/cloud-voice-management.png)

![一键导入：连接百炼](images/voice-studio/quick-import-connect.png)

![一键导入：确认信息并试听](images/voice-studio/quick-import-guide.png)

## 怎么用

1. 打开一节白板，点右下角的「声音、语速和字体」（滑块图标）。
2. 在「谁来讲」里点 **声音工坊**；也可以在开讲前的「换个声音」里打开。
3. 在「本地克隆」里拖入或选择一段 MP3，填一个音色名称；参考文本留空时，有 Whisper 就会自动识别。
4. 点 **开始在本地训练**。面板会依次显示「读取音频 → 识别文本 → 加载模型 → 提取音色 → 合成试听 → 完成」。
5. 完成后点 **试听**；想用它讲课，点 **设为声音**。也可以随时 **删除**（两步确认），正在用的音色删掉后会自动退回电脑自带的声音。
6. 在「阿里云复刻」里，按三步走：登录阿里云 → 进入音色复刻 → 去充值或查看余额。插件不接收账号密码、支付信息或 API Key。

## 本机环境

本功能需要一台带 NVIDIA 显卡、能运行 CUDA 版 PyTorch 的电脑。已在下面这套环境实测：

| 组件 | 实测版本 / 说明 |
| --- | --- |
| Python | 3.12.14 |
| PyTorch | 2.11.0+cu128（CUDA 12.8） |
| GPU | NVIDIA GeForce RTX 5070 Ti Laptop GPU，12 GB 显存；模型载入后约占用 4.0 GB 显存 |
| Qwen3-TTS | `Qwen3-TTS-12Hz-1.7B-Base`，`qwen_tts` 0.1.1 |
| 模型体积 | 主权重 3.86 GB + 语音分词器 0.68 GB，共约 4.54 GB（十进制）/ 4.23 GiB，也就是常说的「约 4.3 GB」 |
| 其他 Python 包 | `numpy`、`soundfile`、`librosa`、`faster-whisper`（可选，用于自动识别参考文本）、`av`（解码 MP3/M4A） |

### 复用已有的 `sweetheart` 本地实现（推荐）

插件会自动读取下面这个已有目录（默认在 `%USERPROFILE%\.dsh\local-voices\sweetheart`）：

```text
<DSH_HOME>/local-voices/sweetheart/
  .venv/                                   Python 环境，里面装了 CUDA PyTorch 和 qwen_tts
  models/Qwen3-TTS-12Hz-1.7B-Base/         Qwen3-TTS 权重
  models/faster-whisper-small/             可选的参考文本识别模型
  assets/tianxin_reference.wav             原实现的参考音频
  config.json                              display_name / reference_text 等
```

打开声音工坊时，如果音色库里还没有 `sweetheart`，插件会**只读**识别旧目录，把参考 WAV 复制到 `<DSH_HOME>/local-voices/voices/sweetheart/`，并把旧配置里的名称和参考文本带过来；原目录不会被修改。删掉音色工坊里的「甜心少女」也只删音色库里的副本。

### 放到别的位置

`<DSH_HOME>` 默认是 `%USERPROFILE%\.dsh`（DSH 启动时通常已经设置了 `DSH_HOME`）。扫描顺序：

- **Python**：`DSH_VOICE_PYTHON` → `voice-studio.json` 的 `python` → 当前 `VIRTUAL_ENV` → `<数据目录>/.venv` → `<数据目录>/sweetheart/.venv`
- **模型**：`DSH_VOICE_MODEL_DIR` → `voice-studio.json` 的 `modelDir` → `<数据目录>/models/Qwen3-TTS-12Hz-1.7B-Base` → `<数据目录>/sweetheart/models/Qwen3-TTS-12Hz-1.7B-Base`（也会找 `0.6B-Base` 和 `Qwen3-TTS-*Base` 目录）
- **Whisper**：`DSH_VOICE_WHISPER_DIR` → `voice-studio.json` 的 `whisperDir` → `<数据目录>/models/faster-whisper-small` → `<数据目录>/sweetheart/models/faster-whisper-small`

数据目录默认是 `<DSH_HOME>/local-voices`，可以用 `DSH_VOICE_STUDIO_DIR` 改。也可以在该目录放一个 `voice-studio.json`：

```json
{
  "python": "D:/envs/qwen-tts/Scripts/python.exe",
  "modelDir": "D:/models/Qwen3-TTS-12Hz-1.7B-Base",
  "whisperDir": "D:/models/faster-whisper-small"
}
```

准备好环境后，在声音工坊顶部点 **重新检测**。界面会把缺少的部分写在橙色提示里（`python-not-found`、`model-not-found`、`cuda-unavailable`、`qwen-tts-missing`、`model-incomplete` 等）。工作进程使用 `HF_HUB_OFFLINE=1` / `TRANSFORMERS_OFFLINE=1`，不会自己去下载模型。

### 关闭 / 开启本地克隆

本地克隆在声音工坊顶部有总开关：

- 点 **关闭本地克隆**：立刻结束 Python 工作进程并释放显存，把 `{"localEnabled": false}` 写进 `<数据目录>/voice-studio.json`；之后打开白板、刷新界面或重启 DSH 都不会自动探测或启动 Qwen3-TTS。已训练的音色文件仍留在 `voices/` 里，不会删除。
- 关闭期间，「谁来讲」的本地克隆分组显示「本地克隆已关闭」，不会列出本地音色；原来的云端音色、DeepSeek 语音和电脑自带语音照常可用。
- 再点 **开启本地克隆**：重新探测环境并恢复本地音色。
- 本地训练进行中不能关闭；等它完成或失败后再关。

## 本地训练做了什么

| 阶段 | 发生的事情 |
| --- | --- |
| 读取音频 | 用 PyAV（失败时退回 soundfile / librosa）解码 MP3 等音频；裁掉首尾静音，保留约 0.12 秒余量，峰值归一到 0.9 左右，保存为 24 kHz 单声道 16 位 `reference.wav`。有效时长需在 1.2–60 秒之间。 |
| 识别文本 | 没填参考文本且找到 faster-whisper 模型时，在本机 CPU 上转写；否则只保存音色嵌入。也可以随时手填参考文本。 |
| 加载模型 | 在本机 CUDA 上以 bfloat16 载入 Qwen3-TTS Base（`sdpa`）。工作进程常驻，模型只在第一次训练或合成时加载；空闲 30 分钟后自动释放显存（`DSH_VOICE_IDLE_MINUTES` 可调）。 |
| 提取音色 | 调 `create_voice_clone_prompt`：有参考文本走 ICL（上下文克隆），没有就走 `x_vector_only_mode`（只用说话人嵌入）。音色嵌入另存为 `speaker_embedding.npy`。 |
| 合成试听 | 用克隆提示合成一句试听，保存为 `preview.wav`；再用说话人嵌入计算参考音频与试听的余弦相似度，显示为「音色相似度」。 |

之后白板上的每句话都会经 `/diagnostic-tutor/voice/speak` 转到常驻工作进程，用同一个音色提示合成 WAV；浏览器端按句缓存、预取后两句，一次只播放一句。本机第一次合成需要等模型载入，界面会等最多 60 秒再考虑换回系统语音；合成失败只影响那一句。

## 数据放在哪里

```text
<数据目录>/                      默认 <DSH_HOME>/local-voices
  voices/<id>/
    voice.json                   音色名称、状态、时长、语言、参考文本、克隆模式、相似度、错误等
    source.mp3                   用户导入的原始文件（扩展名随实际格式）
    reference.wav                清洗后的 24 kHz 单声道参考音频
    preview.wav                  训练完成时的试听样音
    training.json                最近一次提炼的报告（引擎信息、指标、原始转写等）
    speaker_embedding.npy        参考音频的说话人嵌入
    sample-*.wav                 声音工坊里按句试听的缓存
  logs/voice-worker.log          Python 工作进程的 stderr 和错误；不含 API Key（本地路径本来也没有）
  sweetheart/                    已有的旧实现，原样保留
```

- 导入文件上限 24 MB，音色库最多 24 个音色；音频或文本不会发到任何远端。
- 单个音色的参考音频不会超过 60 秒；推荐 3–15 秒、单人、无背景音乐。
- 删除音色会删掉上面 `voices/<id>/` 整个文件夹；原始导入文件若还留在别处，不会被碰。
- 一键导入的云端音色另存为 `<数据目录>/cloud-voices.json`；本次新填的 API Key 单独存在 `cloud-secrets.json`（Unix 上尽量 0600；不回传浏览器、不进日志、不写进 `cloud-voices.json`）；合成句子缓存在 `cloud-cache/imported-<id>-*.wav`。留空复用网关 Key 时不会复制 Key，只记 `keySource: "gateway"`。
- 本地音色没有账号、没有联网调用，不产生 DeepSeek 或阿里云费用。只消耗本机 CPU、内存和显存。

## 阿里云音色复刻（官方入口）

以下地址在 2026-12-29 只读核对过；登录后的控制台内容以阿里云实际页面为准：

| 用途 | 官方地址 |
| --- | --- |
| 登录阿里云 | <https://account.aliyun.com/login/login.htm> |
| 百炼「音色复刻」页面（华北 2 · 北京） | <https://bailian.console.aliyun.com/cn-beijing/model/experience/voice/sound-cloning> |
| 百炼控制台首页 | <https://bailian.console.aliyun.com/> |
| 充值 | <https://billing-cost.console.aliyun.com/fortune/fund-management/recharge> |
| 费用与成本（余额、账单） | <https://billing-cost.console.aliyun.com/home> |
| 音色复刻用户指南 | <https://help.aliyun.com/zh/model-studio/voice-cloning-user-guide> |
| 百炼计费说明 | <https://help.aliyun.com/zh/model-studio/bill-query-and-cost-management> |
| 语音合成支持模型 | <https://help.aliyun.com/zh/model-studio/tts-model> |
| Qwen3-TTS 开源项目 | <https://github.com/QwenLM/Qwen3-TTS> |

插件**不实现**阿里云登录表单、支付表单，也不保存阿里云账号、密码、余额或 API Key。按钮只是用 `target="_blank" rel="noopener noreferrer"` 打开上表里的官网页面；登录和充值都在新标签页里由阿里云完成。界面上的提示也写明：百炼托管版的「音色复刻」和本地开源 Qwen3-TTS 是两套服务，目前官方支持模型列表不包含开源 Qwen3-TTS，云端音色不会同步进本地音色库。

## 原有的云端音色（甜心少女 · 百炼声音复刻）

- 入口在「谁来讲 → 云端音色（按量付费）」，选择值是 `bailian:sweetheart`；宿主端 `/diagnostic-tutor/voice/speak` 把文本 POST 给本机网关 `http://127.0.0.1:59765/speak`，由它转发百炼并缓存已合成的句子。
- 「阿里云复刻」页新增 **云端音色管理** 卡片：显示网关在线状态（provider / 合成模型）、网关 `/voices` 暴露的云端音色（名称、模型、云端音色 ID、是否可用）；支持每条音色 **试听**（调用 `bailian:<id>` 路由并播放 WAV）、**设为声音**、**刷新状态**；网关离线时显示 **启动本机网关**（宿主执行原 `sweetheart/scripts/start_voice.ps1`，Windows 以外的平台尝试启动 `.venv/bin/python server.py`，随后轮询上线并刷新列表）。宿主只允许访问回环网关；创建、删除云端音色和用量查询仍在阿里云控制台。
- **一键导入云端音色** 向导（云端音色管理卡片里的按钮）：
  1. **连接百炼**：百炼 API Key 可留空——若 `<数据目录>/sweetheart/secrets/bailian.json` 已有 Key 和 API 地址，就直接复用；填新 Key 时单独保存。API 地址可选，只接受 `https://*.aliyuncs.com`，没有 `/api/v1` 会自动补上。
  2. **音色信息**：名称、云端音色 ID（从百炼控制台复制）、合成模型（默认 `qwen-audio-3.1-tts-flash`）。
  3. **试听并导入**：先用填好的 Key / API 地址 / 音色 ID / 模型真实合成一句试听；成功才保存（同时把试听缓存到本地），失败不留下记录；默认勾选「导入成功后设为当前导师声音」。成功后显示试听样音和「完成」。
  - 导入的音色 ID 形如 `c-xxxxxxxx`，在「谁来讲 → 云端音色（按量付费）」里以 `bailian:c-xxxxxxxx` 出现；管理卡片里可再次试听、设为声音或分两步删除。删除只删插件自己的导入记录、对应 Key 和缓存，不动原有网关的「甜心少女」。
  - 试听/导入失败会给出明确原因：Key 无效（401/403）、余额或额度不足、百炼忙（429/5xx）、连不上网络、返回不是音频、音色 ID 与模型不匹配等。
- 网关地址可用环境变量 `SWEETHEART_VOICE_URL` 改；默认网关实现就是已有的 `<数据目录>/sweetheart/server.py`（`config.json` 里 `backend: "bailian"`），API Key 和百炼音色编号都在它的 `secrets/` 和 `bailian-voice.json` 里，新版插件不读取也不复制这些凭据。
- 启动 / 检查网关：`powershell -NoProfile -ExecutionPolicy Bypass -File "%USERPROFILE%\.dsh\local-voices\sweetheart\scripts\start_voice.ps1"`，状态在 `http://127.0.0.1:59765/health`（`provider: "bailian"`）。界面请求 `/diagnostic-tutor/voice/gateway` 探测它是否在线；离线时那一句改用电脑自带声音并提示，之后会自动重试。
- 计费：按阿里云百炼 `qwen-audio-3.1-tts-flash` 的实际 token 用量从阿里云账户扣费；网关缓存过的句子重听不重复计费。文字会经本机网关发给阿里云百炼，不发给 DeepSeek。

## 接口（给维护者）

所有接口都挂在 DSH 的 WebServer 上，要求 DSH 登录（`auth: 'required'`），返回 JSON 除音频外都包成 `{ ok, ... }` 或 `{ ok: false, error: { code, message } }`。

| 方法与路径 | 作用 |
| --- | --- |
| `GET /diagnostic-tutor/voice-studio/state?refresh=1` | 引擎探测结果、音色列表、进行中的任务、数据目录。引擎结果缓存 20 秒；带 `refresh=1` 会重新找到并探测环境。 |
| `POST /diagnostic-tutor/voice-studio/refresh` | 强制重新探测。 |
| `POST /diagnostic-tutor/voice-studio/import` | JSON `{ name, description?, filename, audioBase64, transcript?, languageHint? }`。校验文件头和大小后创建任务并立即返回 `202`；同一时间只允许一个提炼任务。 |
| `POST /diagnostic-tutor/voice-studio/voices/:id/retrain` | 用保存的原始音频重新提炼（可重试失败或中断的任务）。 |
| `POST /diagnostic-tutor/voice-studio/voices/:id/sample` | JSON `{ text? }`。不填 `text` 且已有 `preview.wav` 时直接返回；否则调用工作进程合成并按句缓存。返回 `audio/wav`。 |
| `GET /diagnostic-tutor/voice-studio/voices/:id/preview` | 返回已生成的试听 `audio/wav`，没有就 `404`。 |
| `DELETE /diagnostic-tutor/voice-studio/voices/:id` | 删除音色文件夹；正在提炼的音色不准删（`409 busy`）。 |
| `POST /diagnostic-tutor/voice-studio/local` | JSON `{ enabled: boolean }`。开/关本地克隆；关闭时结束工作进程、释放显存并写入 `voice-studio.json`。 |
| `GET /diagnostic-tutor/voice/gateway` | 探测本机 59765 百炼网关是否在线，并返回 `{ ok, online, provider?, model?, cloudVoiceId?, credentials: { available, apiBase? }, voices: [{ id, name, cloudVoiceId, model, provider, mode, source: "gateway" \| "imported", ready, createdAt? }] }`（网关无 `/voices` 时退回 health 里的单音色；`voices` 包含插件导入的云端音色；`credentials` 只说明本机是否已有可复用 Key 和 API 地址，不返回 Key）。 |
| `POST /diagnostic-tutor/voice/gateway/start` | 让宿主启动已有的本机云端网关（定位 `sweetheart/scripts/start_voice.ps1` 或 `.venv/bin/python server.py`），等待上线后返回与 `/gateway` 相同结构；找不到启动脚本时返回 `online: false`，由界面提示手动启动。 |
| `POST /diagnostic-tutor/voice/cloud-voices/import` | JSON `{ name, cloudVoiceId, model?, apiKey?, apiBase? }`。先用百炼 SpeechSynthesizer 真实合成试听验证，成功才保存并返回 `{ ok, voice, audioBase64 }`；Key 无效/余额不足/忙等分别返回 `no-account` / `no-balance` / `busy` 等代号，不保存半成品。最多 20 个导入音色。 |
| `DELETE /diagnostic-tutor/voice/cloud-voices/:id` | 删除一个导入的云端音色（`c-xxxxxxxx`）、对应的存储 Key 和试听缓存；网关自带的「甜心少女」不可通过这个接口删除（404）。 |
| `POST /diagnostic-tutor/voice/speak` | 既有接口。`voice` 接受 `stella`/`tide`（DeepSeek）、`bailian:sweetheart`（原有百炼网关）和 `local:<id>`（本地克隆）；本地错误代号是 `local-missing` / `local-busy` / `local-failed`，云端网关错误代号是 `bailian`，浏览器端据此换回系统语音。 |

音色编号只允许 `^[a-z0-9][a-z0-9-]{2,39}$`；所有文件路径都由编号拼出，不接受客户端传路径。浏览器端的 `local:<id>` 会存进 `dsh-diagnostic-tutor:board` 的 `voice` 偏好；选中的本地音色被删掉或暂时不可用时自动退回自动挑选并提示原因。

## 实测记录（2026-12-29，本机 RTX 5070 Ti Laptop）

- 引擎探测（冷启动 Python/Torch 导入）：约 6.6 秒；模型载入约 3–5 秒；显存约 4.0 GB。
- 5.15 秒中文 MP3（由 `tianxin_reference.wav` 转码为 128 kbps MP3）端到端导入 + 提炼：多次实测 **约 27–53 秒**（随机器负载变化；含 Whisper 转写、模型载入、提取音色、试听合成），Whisper 转写正确，ICL 模式，试听与参考音频的说话人相似度 **0.98+**。
- 4.3–4.9 秒试听/朗读 WAV；之后 25 字中文句首次合成约 8.5–9.9 秒，15 字第二句约 5.6–5.7 秒；整个过程只起一个 Python 工作进程。用本机 Whisper 回听生成的「你好，我是你的导师。我们一边画，一边把它弄明白。」，转写与原文一致（繁体字形）。
- 试听样音与白板朗读音频在本地验证中均为 24 kHz 单声道 WAV。

实际速度取决于显卡、句长和是否刚载入模型；首次合成会比之后慢。界面会在 60 秒内等待本地结果，超时或失败才暂时换回电脑自带的声音。

## 已知限制

- 只在 Windows 11 + RTX 5070 Ti Laptop + Python 3.12 + PyTorch 2.11 cu128 上实测；macOS / Linux 的路径查找和进程管理按跨平台写，但没有实机验证。
- 本地训练是零样本/ICL 音色档案，不是 SFT 微调；不会把音色写入基础模型权重，也不能把档案导出给别的机器直接用。
- 单说话人、单一参考音频；参考音频里有音乐、多人或噪声时效果会差。没有自动降噪或人声分离。
- 本地合成速度明显慢于 DeepSeek/阿里云按量付费语音；需要等待数秒，长文本会更久。
- 阿里云云端音色只提供官方入口，不在插件内读取账号、余额、创建音色或试听云端音色。
- 如果系统没有 `av` 包，MP3 解码会退回 soundfile/librosa，取决于本机 libsndfile 的支持；建议保留 `av`。

## 开发与验证

新增代码的位置：

- `voice_runtime/qwen_tts_worker.py`：Python 工作进程（JSON Lines over stdin/stdout，模型常驻、CUDA 推理、Whisper 转写）。
- `src/host/lecture/voice-runtime.ts`：找到 Python/模型/Whisper（优先复用 `sweetheart`）。
- `src/host/lecture/voice-engine.ts`：启动并复用工作进程、请求超时与退出处理。
- `src/host/lecture/voice-store.ts`：音色库落盘与旧实现只读导入。
- `src/host/lecture/voice-import.ts`：输入校验、音频文件头识别和错误代号。
- `src/host/lecture/voice-studio.ts` / `voice-studio-http.ts`：引擎探测、训练任务、试听/朗读与 HTTP。
- `src/host/lecture/speech.ts` / `mount.ts`：把 `local:<id>` 接到白板朗读并挂载新路由。
- `src/client/lecture/views/voice-studio.tsx`、`voice-studio-form.tsx`、`voice-studio-parts.tsx`、`voice-studio-cloud.tsx`、`views/voices.tsx`、`studio-api.ts`、`studio-text.ts`、`styles-voice.ts`：模态 UI、表单、状态条、阿里云入口、设置入口与样式。
- `src/model/lecture/voice-studio.ts`：前后端共享的类型、限制、文件头识别和阿里云官方链接。

相关测试：

```powershell
pnpm exec vitest run tests/lecture/voice-studio.test.ts tests/lecture/voice-engine.test.ts tests/lecture/voice-studio-ui.test.tsx tests/lecture/voice-local.test.ts tests/lecture/bailian-gateway.test.ts tests/lecture/cloud-voice-manager.test.ts tests/lecture/speech.test.ts tests/lecture/voice.test.ts tests/lecture/voice-pick.test.tsx
```

## 素材与许可

- Qwen3-TTS 及其模型权重遵循其各自仓库/模型卡的许可；本插件只调用本机已安装的 Python 包和权重，不随包分发模型。
- 新加的界面图标沿用 `src/client/ui/icons.tsx` 的 20 格线性图标；阿里云相关页面只以文字和官网链接形式出现，没有使用阿里云商标图形。
- 阿里云、百炼、Qwen 等名称归其权利人所有。
