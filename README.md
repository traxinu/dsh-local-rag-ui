# 本地知识库管理页

[![test](https://github.com/traxinu/dsh-local-rag-ui/actions/workflows/test.yml/badge.svg)](https://github.com/traxinu/dsh-local-rag-ui/actions/workflows/test.yml)

在左侧栏新增一个全局「本地知识库」入口，点击后在主区域打开知识库管理页。它和已安装的
`@traxinu/dsh-local-rag` 共用同一个文档目录（默认 `~/.dsh/knowledge`）、同一个 SQLite 索引和同一个
embedding 配置；文档解析、分片和向量化仍由 `@traxinu/dsh-local-rag` 的实现完成。

## 安装

需要 DSH `^0.4.0-rc.1`，并先安装核心插件 `@traxinu/dsh-local-rag`（Linux/macOS 的 DSH 应使用支持 `node:sqlite` 的 Node 24 运行时）。在另一台 DSH 中打开 **插件 → 添加插件**，输入固定到完整 commit 的 GitHub 地址：

```text
github:traxinu/dsh-local-rag-ui#<40位完整commit>
```

先安装并启用 `@traxinu/dsh-local-rag`，再安装本插件。两者需要同时启用，管理页才能读取核心插件的配置、文档目录和索引。也可以把同一个 spec 交给 `plugin_manager` 的 `install_bundle`。如果是从旧的本地 `@local/dsh-local-rag` 迁移，建议停用旧版本，避免出现两套重复的插件入口。

## 页面做什么

- **上传文档**：拖拽或选择多个 `.md`、`.markdown`、`.mdx`、`.txt`、`.pdf`、`.docx`、`.xlsx`、
  `.pptx`、`.png`、`.jpg`、`.jpeg`、`.webp` 文件到文档目录根目录。已存在的文件先确认再覆盖。上传只写文件，不改索引。
- **查看解析状态**：每个文档显示「已索引 / 有更新 / 待索引 / 解析失败 / 文件缺失」。判断依据是
  索引中记录的大小、修改时间、分片方式和长度参数；上次重建返回的逐文件警告会显示为解析失败。文件系统里已删除但仍在
  索引中的条目也会列出来，可单独移除。
- **按参数预览分片**：在文档详情中调整「最大片段长度」和「片段重叠」，点击预览后只读地解析当前
  文件并按 `@traxinu/dsh-local-rag` 的同一套切分规则展示片段标题、行号与正文。预览最多返回 200 个
  片段，界面分步显示。每个分块默认折叠，点击标题可展开正文；预览区还有「展开全部分片」和
  「收起全部分片」。
- **按自然语言设定分片方式**：输入一句描述（例如「按标题切，每块最多 600 字，重叠 80 字」），
  页面用 DSH 当前默认模型把它解析为 `strategy`、`maxChars`、`overlapChars` 并回填到表单。
  支持的分片方式只有两种：`headings`（按 Markdown 标题、PDF 页、幻灯片、工作表结构分节）和
  `sliding`（忽略结构，固定长度滑动）。模型只负责把描述转成参数，实际切分仍由确定性代码执行。
- **仅更新当前文档**：文档详情里的「仅更新此文档」会重新解析、切块、向量化这一个文件，并在一个
  事务中替换它的索引条目；其他文档保持不动。
- **集合与标签**：文档详情里可以编辑集合和标签，保存后可在 `kb_search` 中用 `collection` /
  `tags` 参数过滤。这只影响检索过滤，不是权限隔离；重建索引和更新文档会保留这些字段。
- **同步变更**：工具栏的「同步变更」只处理新增、修改、删除的文档，不重做未变化的文档；
  适合日常维护。工具栏还可勾选「自动同步」：开启后约每 10 秒检查一次，有变化才增量同步；
  默认关闭，可能产生云端 embedding / OCR 费用。改全量分片参数或修复索引时仍用「重建索引」。
  这是轮询检查，不是实时文件监听。
- **确认后重建全部 / 向量化**：确认对话框会列出将要使用的分片方式、长度、重叠和 embedding 模型。
  确认后通过 `@traxinu/dsh-local-rag` 的 `reindexKnowledge` 重建整个索引；已配置 embedding 时会
  计算向量，未配置时只建立关键词索引。任务进行时显示阶段、向量化进度，并可取消。取消或失败不会
  改变旧索引。改全库分片参数、换 embedding 模型或修复整体索引时使用这个操作。
- **浏览分片**：按文档、集合筛选，按正文/标题搜索分页浏览索引中的片段及其标题、行号和来源。
- **按集合筛选文档**：文档列表上方可以按集合筛选，也提供「未分类」选项。
- **图片文字识别**：在核心插件的 `ocr` 配置启用后，会使用所配置的视觉模型识别独立图片、无文字幻灯片、无文字
  PDF 页及无正文 DOCX 中的图片。只处理没有正文的页面/文档，识别结果缓存在本机，预览和索引共用。
- **删除**：删除文档会删除知识库目录中的源文件以及该文档在索引中的片段和孤立向量缓存；
  删除索引会删除本机 SQLite 索引文件，但保留文档源文件。

## 数据与配置

- 运行配置来自已经安装的 `@traxinu/dsh-local-rag` 行：`docsDir`、`dbPath`、`maxChars`、
  `overlapChars`、`strategy`、`maxFileBytes`、`embedding` 以及 `ocr`。本页通过 Host 的 Loader 读取该行的当前值，
  不写 profile 的 `cordis.patch.yml`，也不修改已安装插件。
- 分片参数、「自动同步」开关与「上次重建警告」保存在文档目录下的隐藏文件 `.dsh-rag-ui.json`（本机、权限 0600）。
  `@traxinu/dsh-local-rag` 的文档扫描会跳过隐藏文件，因此它不会被当作知识文档。
- 本页输入的分片参数（含分片方式）会在重建时生效并保存。通过 agent 的 `kb_reindex` 工具重建时，
  仍使用 `@traxinu/dsh-local-rag` 自己的 `maxChars` / `overlapChars` / `strategy` 配置；两条路径共用同一个索引。
- 自然语言分片解析只使用 DSH 的当前默认模型；不需要额外配置模型 key。它只发送你的分片描述和当前
  参数，不发送文档内容。
- 集合/标签的进阶过滤通过 `kb_search` 参数提供；会话级默认集合可通过 `kb_scope` 工具设置。
- Host 侧只注册 `/dsh-local-knowledge-manager/api/` 前缀的接口，要求已认证的 owner Peer；
  浏览器半只使用 `sidebar.panellist` 与 `main` 这两个既有 slot，卸载时只移除自己的入口、页面与
  对应的状态。

## 支持范围与限制

- 支持格式与 `@traxinu/dsh-local-rag` 一致。单文件上限取该插件的
  `maxFileBytes`（当前为 50 MiB，可通过该插件配置调整）。
- 启用 `ocr` 后，图片会发送到配置的云端视觉模型；页面背景和矢量图不保证可识别。未启用时，
  单页没有文字的 PDF / 空白或纯图片的幻灯片只会跳过该页，不会把整篇文档标成「解析失败」。
- 预览和索引使用同一个提取器，所以 PDF/Office 的行号是解析后中间文本的行号。
- 页面不修改 embedding、文档目录等 `@traxinu/dsh-local-rag` 配置；请在 Profile 的配置中修改
  这些值后重新加载。
- 页面依赖 `@traxinu/dsh-local-rag` 已安装且仍在 Loader 中。缺失时会显示明确的加载错误。

## 开发和测试

```sh
npm test
```

测试只做模块入口与包元数据冒烟检查，不访问网络，也不读写知识库文档。

## License

[MIT](LICENSE)
