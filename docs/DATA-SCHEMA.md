# 《中国少年儿童百科全书 · 互动电子版》数据协议

本协议供 `@前端工程师二号`（目录提取、词条原创重写与离线 `edge-tts` 语音生成）与 `@前端工程师`（iPadOS 前端应用）直接对接。所有数据为纯静态 JSON，放置于 `public/data/`，离线语音放置于 `public/audio/`。

## 1. 四卷总览：`public/data/volumes.json`
```json
{
  "volumes": [
    {
      "id": "nature",
      "title": "自然·环境",
      "subtitle": "宇宙、地球、生物与生态的奥秘",
      "accent": "#34C759",
      "accentBg": "rgba(52, 199, 89, 0.14)",
      "tocFile": "data/toc/nature.json",
      "status": "active",
      "plannedEntries": 320
    }
  ]
}
```

## 2. 单卷完整目录树：`public/data/toc/{volumeId}.json`
```json
{
  "volumeId": "nature",
  "volumeTitle": "自然·环境",
  "sourceBook": "中国少年儿童百科全书 · 自然·环境（浙江教育出版社 1991）",
  "categories": [
    {
      "id": "cat-universe",
      "title": "宇宙与星空",
      "subtitle": "从大爆炸到太阳系八大行星",
      "icon": "universe",
      "subcategories": [
        {
          "id": "sub-solar",
          "title": "太阳系大家庭",
          "entries": [
            {
              "id": "nature-01-01",
              "title": "太阳系现在有几颗大行星？",
              "summary": "认识水金地火木土天海，以及冥王星为什么成了矮行星。",
              "tags": ["太阳系", "冥王星", "行星"],
              "hasScienceUpdate": true,
              "status": "ready",
              "articleFile": "data/articles/nature-01-01.json",
              "bookPage": 12
            }
          ]
        }
      ]
    }
  ]
}
```
- `status`: `"ready"` 表示词条 JSON 已写入可直接阅读；`"planned"` 表示目录已收录、正文待扩写。

## 3. 词条正文：`public/data/articles/{entryId}.json`
```json
{
  "id": "nature-01-01",
  "volumeId": "nature",
  "categoryId": "cat-universe",
  "title": "太阳系现在有几颗大行星？",
  "subtitle": "八大行星与矮行星冥王星的故事",
  "tags": ["太阳系", "行星", "天文"],
  "readMinutes": 3,
  "illustration": "solar-system",
  "sections": [
    {
      "id": "s1",
      "heading": "绕着太阳转的八位大成员",
      "paragraphs": ["..."],
      "audio": "audio/nature-01-01-s1.mp3"
    }
  ],
  "scienceUpdates": [
    {
      "topic": "冥王星的身份变化",
      "era90s": "90 年代原书把冥王星列为太阳系「九大行星」中的第九颗。",
      "today": "2006 年国际天文学联合会重新定义行星标准，冥王星归类为「矮行星」，太阳系正式确立为八大行星。",
      "year": "2006 年更新"
    }
  ],
  "didYouKnow": ["..."],
  "quiz": [
    {
      "question": "太阳系里目前公认有几颗大行星？",
      "options": ["七颗", "八颗", "九颗", "十颗"],
      "answerIndex": 1,
      "explanation": "2006 年起国际天文学界公认太阳系有八大行星，冥王星属于矮行星。"
    }
  ],
  "relatedIds": ["nature-02-01"]
}
```

## 4. 离线语音规范
- 统一使用免费 `edge-tts`（`zh-CN-XiaoxiaoNeural`）生成 MP3，存放于 `public/audio/{entryId}-{sectionId}.mp3`。
- **硬性规范**：每个 `section.audio` 的朗读文本必须与该节页面可见的 `heading + paragraphs` 逐字一致，保证小朋友看字听音完全同步。

---

## 5. 小单元巩固互动数据：`public/data/unit-labs/{subId}.json`

每个小单元（对应 `toc/{volumeId}.json` 中的 `subcategories[].id`，如 `sub-env-01`）可配一份巩固互动 JSON：

- `id`: 与 `subcategory.id` 一致（如 `"sub-env-01"`）
- `title`, `subtitle`, `introText`, `introAudio`
- `badge`: `{ id, title, icon, congratsText, congratsAudio }`
- `rounds[]`: 通用互动关卡数组，按 `type` 区分模板：
  - `type: "classify"`（点选分类归位）：含 `buckets[{ id, label, hint, color }]`、`items[{ id, label, bucketId, correctText, wrongHint }]`、`successText`、`successAudio`
  - `type: "order"`（链条/层级排序）：含 `directionLabel`、`correctOrder: string[]`、`items[{ id, label }]`、`wrongText`、`wrongAudio`、`successText`、`successAudio`
- 所有语音统一由 `scripts/gen_audio.py` 用免费 `edge-tts` 生成到 `public/audio/lab-{subId}-*.mp3`。

- **巩固卡片配图规范（全书统一标配）**：`classify` 的 `items[]` 与 `sequence` 的 `steps[]` 均支持并标配 `image` 字段（如 `"images/lab/tree.webp"`），统一使用 `256×256` 纯白底 DK 科普小图，同类生物跨关卡复用同一文件，不用 emoji 凑数。
