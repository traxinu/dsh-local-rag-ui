window.__ModuleLoader__.load({
  id: '@traxinu/dsh-local-rag-ui',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useCallback, useRef, useId } = React

    const PACKAGE_NAME = '@traxinu/dsh-local-rag-ui'
    const NS = 'dshLocalKnowledge'
    const PANEL_ID = PACKAGE_NAME + ':knowledge'
    const API_PREFIX = '/dsh-local-knowledge-manager/api/'
    const CHUNK_PAGE_SIZE = 25
    const PREVIEW_STEP = 50
    const DEFAULT_EXTENSIONS = ['.md', '.markdown', '.mdx', '.txt', '.pdf', '.docx', '.xlsx', '.pptx']

    const zh = {
      'panel': '本地知识库',
      'title': '本地知识库',
      'subtitle': '统一管理 ~/.dsh/knowledge 中的文档：上传、查看解析状态、按参数预览分片，确认后重建索引。',
      'refresh': '刷新',
      'refreshing': '正在刷新…',
      'loading': '正在加载本地知识库…',
      'close': '关闭',
      'retry': '重试',
      'loadErrorTitle': '无法加载本地知识库',
      'loadErrorBody': '读取本机知识库状态失败：{message}',
      'summary.label': '知识库概览',
      'summary.docsSub': '已索引 {indexed} · 待处理 {pending}',
      'summary.indexedAt': '上次索引：{time}',
      'summary.never': '尚未建立索引',
      'summary.embeddingMissing': '未配置',
      'summary.embeddingCloud': '分片文本会发送到云端 embedding 服务',
      'summary.keywordOnly': '仅关键词检索',
      'summary.ocr': '图片识别 {model}',
      'summary.apiKeyMissing': '未检测到环境变量 {env}',
      'stat.docs': '文档',
      'stat.chunks': '分片',
      'stat.embedding': '向量',
      'pathLabel': '文档目录',
      'reindex': '重建索引…',
      'deleteIndex': '删除索引…',
      'indexReadFailed': '读取索引失败：{message}',
      'warnings.summaryAt': '上次重建（{time}）：{count} 条警告',
      'warnings.title': '警告',
      'tabs.label': '本地知识库视图',
      'tab.docs': '文档',
      'tab.chunks': '分片浏览',
      'upload.title': '上传文档',
      'upload.hint': '拖拽文件到这里，或点击选择文件',
      'upload.formats': '支持 Markdown、TXT、PDF、DOCX、XLSX、PPTX；扫描版 PDF 无 OCR。',
      'upload.uploading': '正在上传…',
      'upload.uploadingName': '正在上传 {name}…',
      'upload.done': '已上传 {name}',
      'upload.doneMany': '已上传 {count} 个文件',
      'upload.unsupported': '{name} 不是受支持的文档类型。',
      'upload.tooBig': '{name} 超过单文件上限 {size}。',
      'upload.fileFailed': '上传 {name} 失败：{message}',
      'upload.existsTitle': '覆盖已有文件？',
      'upload.existsBody': '以下文件已存在于文档目录。覆盖会替换原文件，索引中的旧片段不会自动更新。',
      'upload.overwrite': '覆盖并上传',
      'docs.heading': '文档',
      'docs.count': '{count} 篇',
      'docs.empty': '还没有文档',
      'docs.emptyHint': '上传文档，或把文件放进文档目录后刷新。',
      'docs.status.indexed': '已索引',
      'docs.status.changed': '有更新',
      'docs.status.new': '待索引',
      'docs.status.error': '解析失败',
      'docs.status.missing': '文件缺失',
      'docs.meta': '{chunks} 个片段 · {size}',
      'docs.selectHint': '从左侧选择一个文档，查看状态并预览分片。',
      'docs.issue': '解析问题：{issue}',
      'docs.delete': '删除文档',
      'docs.deleteIndexEntry': '从索引中移除',
      'docs.deleteTitle': '删除「{name}」？',
      'docs.deleteBody': '会从文档目录删除源文件，并移除它的索引分片与向量。此操作无法撤销。',
      'docs.deleteMissingBody': '源文件已不在文档目录。会从索引中移除该文档的分片与向量，此操作无法撤销。',
      'docs.deleteConfirm': '确认删除',
      'docs.deleteIndexEntryConfirm': '从索引移除',
      'docs.deleting': '正在删除…',
      'docs.deleteDone': '已删除「{name}」。',
      'docs.deleteFailed': '删除失败：{message}',
      'docs.filteredEmpty': '没有符合筛选的文档',
      'docs.filteredEmptyHint': '换一个集合筛选再试试。',
      'detail.facts.size': '大小',
      'detail.facts.modified': '修改时间',
      'detail.facts.chunks': '索引分片',
      'detail.params': '分片参数',
      'detail.maxChars': '最大片段长度（字符）',
      'detail.maxCharsHint': '每个片段的字符上限。',
      'detail.overlap': '片段重叠（字符）',
      'detail.overlapHint': '相邻片段共享的字符数，不能超过最大长度的一半。',
      'detail.preview': '预览分片',
      'detail.previewing': '正在解析并分片…',
      'detail.previewFailed': '预览失败：{message}',
      'detail.previewResult': '共 {count} 个片段',
      'detail.previewParams': '最大 {maxChars} · 重叠 {overlapChars}',
      'detail.previewHint': '预览不会修改索引；启用图片识别时，图片页会发送到云端视觉模型并缓存结果。',
      'detail.previewTruncated': '预览只包含前 {shown} 个片段（共 {count} 个）。',
      'detail.showMore': '显示更多（还剩 {count} 个）',
      'detail.noChunks': '这些参数下没有可提取的文本。',
      'detail.previewWarnings': '{count} 条解析警告',
      'detail.strategy': '分片方式',
      'detail.strategyHeadings': '按标题 / 页 / 幻灯片 / 工作表结构',
      'detail.strategySliding': '固定长度滑动（忽略标题结构）',
      'detail.strategyHint': '按结构会先按 Markdown 标题、PDF 页、幻灯片或工作表分节，再在节内控制长度。',
      'detail.planTitle': '用自然语言设定分片方式',
      'detail.planPlaceholder': '例：按标题切，每块最多 600 字，重叠 80 字',
      'detail.planButton': '解析为分片策略',
      'detail.planWorking': '正在理解你的描述…',
      'detail.planEmpty': '请先描述你希望怎样分片。',
      'detail.planHint': '模型只负责把描述转成参数；解析后会回填并覆盖下面的分片方式、最大长度和重叠。预览和建索引始终使用下面当前显示的值，实际切分由确定性代码执行。',
      'detail.planApplied': '已采用模型理解的分片策略：{explanation}',
      'detail.planFailed': '无法解析分片策略：{message}',
      'meta.title': '集合与标签',
      'meta.collection': '集合',
      'meta.collectionPlaceholder': '未分类',
      'meta.tags': '标签（逗号分隔）',
      'meta.tagsPlaceholder': '例如：供应商, 2025, 重要',
      'meta.save': '保存集合与标签',
      'meta.saving': '保存中…',
      'meta.saved': '已保存集合与标签。',
      'meta.failed': '保存失败：{message}',
      'meta.hint': '集合按精确名称过滤，标签按逗号或分号分隔；重建索引会保留这些设置。',
      'sync.button': '同步变更',
      'sync.title': '只同步有变化的文档？',
      'sync.body': '只重新解析并索引有变化的文档，并从索引中移除已删除的文件；未变化的文档不会重做。',
      'sync.counts': '新增 {added} · 有更新 {changed} · 失败 {error} · 已删除 {missing}',
      'sync.none': '没有需要同步的变更。',
      'sync.confirm': '确认同步',
      'sync.starting': '正在开始…',
      'sync.started': '已开始同步变更。',
      'sync.startFailed': '无法开始同步：{message}',
      'collection.all': '全部集合',
      'collection.none': '未分类',
      'collection.filterLabel': '按集合筛选',
      'autoSync.label': '自动同步',
      'autoSync.hint': '开启后约每 10 秒检查文档目录并增量同步。默认关闭；自动同步可能产生 embedding / OCR 费用。',
      'autoSync.on': '已开启自动同步：约每 10 秒检查一次文档变化。',
      'autoSync.off': '已关闭自动同步。',
      'autoSync.failed': '无法切换自动同步：{message}',
      'detail.expandAll': '展开全部分片',
      'detail.collapseAll': '收起全部分片',
      'detail.chunkToggleHint': '点击分块标题可展开或收起正文。',
      'detail.update': '仅更新此文档',
      'detail.updateTitle': '更新当前文档？',
      'detail.updateBody': '会用当前分片参数重新解析并索引「{name}」。其他文档保持不变。',
      'detail.updateConfirm': '确认更新此文档',
      'detail.updating': '正在更新…',
      'detail.updateStarted': '已开始更新当前文档。',
      'detail.updateFailed': '无法开始更新：{message}',
      'detail.chunk': '片段 {index}',
      'detail.chunkLines': '第 {start}–{end} 行',
      'detail.chunkChars': '{count} 字',
      'detail.apply': '应用参数并重建索引…',
      'detail.browseChunks': '在分片浏览中查看',
      'detail.missingHint': '文件已不在文档目录，但仍在索引中。可从索引中移除它，或重建索引。',
      'param.invalidMax': '最大片段长度需为 1–{max} 的整数。',
      'param.invalidOverlap': '片段重叠需为 0 到最大片段长度一半之间的整数。',
      'reindex.title': '重建本地知识库索引？',
      'reindex.bodyWithEmbedding': '将用 最大 {maxChars} 字、重叠 {overlapChars} 字重新切分文档，并调用向量模型 {model}。',
      'reindex.bodyNoEmbedding': '将用 最大 {maxChars} 字、重叠 {overlapChars} 字重新切分文档。未配置 embedding，只建立关键词索引。',
      'reindex.param': '最大 {maxChars} 字 · 重叠 {overlapChars} 字',
      'reindex.strategy': '分片方式',
      'reindex.embedding': '向量模型',
      'reindex.embeddingNone': '未配置（仅关键词）',
      'reindex.pending': '有 {count} 篇文档尚未索引或有更新。',
      'reindex.warningCloud': '向量化会把分片文本发送到云端 embedding 服务。',
      'reindex.warningVision': '图片页会发送到云端视觉模型 {model}。',
      'reindex.cancel': '取消',
      'reindex.confirm': '确认并重建',
      'reindex.starting': '正在开始…',
      'reindex.started': '已开始重建索引。',
      'reindex.startFailed': '无法开始重建：{message}',
      'job.title': '正在重建索引',
      'job.cancelling': '正在取消…',
      'job.parsing': '正在读取并切分文档…',
      'job.embedding': '正在生成向量 {completed}/{total}',
      'job.done': '索引完成',
      'job.cancelled': '重建已取消，旧索引保持不变。',
      'job.error': '重建失败：{message}',
      'job.cancel': '取消任务',
      'job.cancelFailed': '取消任务失败：{message}',
      'job.summary': '{documents} 篇文档 · {chunks} 个片段 · 新向量 {embedded} · 复用 {reused}',
      'job.documentTitle': '正在更新文档 {name}',
      'job.documentDone': '文档更新完成',
      'job.documentSummary': '{chunks} 个片段 · 新向量 {embedded} · 复用 {reused}',
      'job.syncTitle': '正在同步变更',
      'job.syncDone': '同步完成',
      'job.syncSummary': '新增 {added} · 更新 {updated} · 移除 {removed} · 新向量 {embedded} · 复用 {reused}',
      'job.syncProgress': '正在同步文档 {completed}/{total}',
      'deleteIndex.title': '删除整个索引？',
      'deleteIndex.body': '将删除本机的 SQLite 索引（文档记录、分片与向量）。文档目录中的源文件不会被删除；之后可以重建索引。',
      'deleteIndex.confirm': '确认删除索引',
      'deleteIndex.cancel': '取消',
      'deleteIndex.done': '索引已删除。',
      'deleteIndex.deleting': '正在删除索引…',
      'deleteIndex.failed': '删除索引失败：{message}',
      'chunks.file': '文档',
      'chunks.allDocs': '全部文档',
      'chunks.searchPlaceholder': '搜索片段内容…',
      'chunks.searchLabel': '搜索片段',
      'chunks.count': '共 {count} 个片段',
      'chunks.empty': '索引中还没有分片',
      'chunks.emptyHint': '先在「文档」页重建索引。',
      'chunks.noMatch': '没有符合条件的片段',
      'chunks.loading': '正在加载分片…',
      'chunks.failed': '加载分片失败：{message}',
      'chunks.prev': '上一页',
      'chunks.next': '下一页',
      'chunks.page': '第 {page} / {pages} 页',
      'chunks.ordinal': '第 {ordinal} 个',
      'chunks.lines': '第 {start}–{end} 行',
      'chunks.noHeading': '无标题',
      'chunks.heading': '标题',
      'storage.title': '存储位置',
      'storage.docsDir': '文档目录',
      'storage.index': 'SQLite 索引',
      'storage.settings': '本页设置',
      'storage.hint': '分片参数与重建警告保存在文档目录的隐藏文件 .dsh-rag-ui.json 中。@traxinu/dsh-local-rag 的工具与检索共用同一文档目录和索引；本页不修改该插件的配置。从本页重建使用上面的分片参数，通过 agent 的 kb_reindex 重建时仍使用该插件的配置。',
    }

    const en = {
      'panel': 'Local knowledge base',
      'title': 'Local knowledge base',
      'subtitle': 'Manage documents in ~/.dsh/knowledge: upload, check parse status, preview chunks with tunable settings, and rebuild the index after confirming.',
      'refresh': 'Refresh',
      'refreshing': 'Refreshing…',
      'loading': 'Loading the local knowledge base…',
      'close': 'Close',
      'retry': 'Retry',
      'loadErrorTitle': 'Could not load the local knowledge base',
      'loadErrorBody': 'Reading local knowledge base state failed: {message}',
      'summary.label': 'Knowledge base overview',
      'summary.docsSub': '{indexed} indexed · {pending} pending',
      'summary.indexedAt': 'Last indexed: {time}',
      'summary.never': 'Not indexed yet',
      'summary.embeddingMissing': 'Not configured',
      'summary.embeddingCloud': 'Chunk text is sent to the cloud embedding endpoint',
      'summary.keywordOnly': 'Keyword search only',
      'summary.ocr': 'Image OCR {model}',
      'summary.apiKeyMissing': 'Environment variable {env} is not set',
      'stat.docs': 'Documents',
      'stat.chunks': 'Chunks',
      'stat.embedding': 'Embeddings',
      'pathLabel': 'Documents folder',
      'reindex': 'Rebuild index…',
      'deleteIndex': 'Delete index…',
      'indexReadFailed': 'Could not read the index: {message}',
      'warnings.summaryAt': 'Last rebuild ({time}): {count} warnings',
      'warnings.title': 'Warnings',
      'tabs.label': 'Local knowledge base views',
      'tab.docs': 'Documents',
      'tab.chunks': 'Browse chunks',
      'upload.title': 'Upload documents',
      'upload.hint': 'Drop files here, or click to choose files',
      'upload.formats': 'Supports Markdown, TXT, PDF, DOCX, XLSX, and PPTX; scanned PDFs have no OCR.',
      'upload.uploading': 'Uploading…',
      'upload.uploadingName': 'Uploading {name}…',
      'upload.done': 'Uploaded {name}',
      'upload.doneMany': 'Uploaded {count} files',
      'upload.unsupported': '{name} is not a supported document type.',
      'upload.tooBig': '{name} exceeds the {size} per-file limit.',
      'upload.fileFailed': 'Could not upload {name}: {message}',
      'upload.existsTitle': 'Overwrite existing files?',
      'upload.existsBody': 'These files already exist in the documents folder. Overwriting replaces the original file; old chunks in the index are not updated automatically.',
      'upload.overwrite': 'Overwrite and upload',
      'docs.heading': 'Documents',
      'docs.count': '{count}',
      'docs.empty': 'No documents yet',
      'docs.emptyHint': 'Upload documents, or place files in the documents folder and refresh.',
      'docs.status.indexed': 'Indexed',
      'docs.status.changed': 'Changed',
      'docs.status.new': 'Not indexed',
      'docs.status.error': 'Parse error',
      'docs.status.missing': 'File missing',
      'docs.meta': '{chunks} chunks · {size}',
      'docs.selectHint': 'Select a document on the left to inspect its status and preview chunks.',
      'docs.issue': 'Parse issue: {issue}',
      'docs.delete': 'Delete document',
      'docs.deleteIndexEntry': 'Remove from index',
      'docs.deleteTitle': 'Delete “{name}”?',
      'docs.deleteBody': 'This deletes the source file in the documents folder and removes its indexed chunks and vectors. It cannot be undone.',
      'docs.deleteMissingBody': 'The source file is no longer in the documents folder. This removes its chunks and vectors from the index; it cannot be undone.',
      'docs.deleteConfirm': 'Delete',
      'docs.deleteIndexEntryConfirm': 'Remove from index',
      'docs.deleting': 'Deleting…',
      'docs.deleteDone': 'Deleted “{name}”.',
      'docs.deleteFailed': 'Could not delete: {message}',
      'docs.filteredEmpty': 'No documents match this filter',
      'docs.filteredEmptyHint': 'Try another collection filter.',
      'detail.facts.size': 'Size',
      'detail.facts.modified': 'Modified',
      'detail.facts.chunks': 'Indexed chunks',
      'detail.params': 'Chunk settings',
      'detail.maxChars': 'Max chunk length (characters)',
      'detail.maxCharsHint': 'Character limit for one chunk.',
      'detail.overlap': 'Chunk overlap (characters)',
      'detail.overlapHint': 'Characters shared by adjacent chunks; at most half of the max length.',
      'detail.preview': 'Preview chunks',
      'detail.previewing': 'Parsing and chunking…',
      'detail.previewFailed': 'Preview failed: {message}',
      'detail.previewResult': '{count} chunks',
      'detail.previewParams': 'max {maxChars} · overlap {overlapChars}',
      'detail.previewHint': 'Preview does not change the index; when image OCR is enabled, image pages are sent to the cloud vision model and cached.',
      'detail.previewTruncated': 'The preview shows the first {shown} of {count} chunks.',
      'detail.showMore': 'Show more ({count} left)',
      'detail.noChunks': 'No extractable text with these settings.',
      'detail.previewWarnings': '{count} parse warnings',
      'detail.strategy': 'Chunking method',
      'detail.strategyHeadings': 'Heading / page / slide / sheet structure',
      'detail.strategySliding': 'Fixed-length sliding window (ignore headings)',
      'detail.strategyHint': 'Structured mode uses Markdown headings, PDF pages, slides, and sheets as section boundaries, then bounds each section by length.',
      'detail.planTitle': 'Describe the chunking method in natural language',
      'detail.planPlaceholder': 'e.g. split by heading, at most 600 chars per chunk, overlap 80 chars',
      'detail.planButton': 'Parse into a chunking plan',
      'detail.planWorking': 'Understanding your description…',
      'detail.planEmpty': 'Describe how you want the document chunked first.',
      'detail.planHint': 'The model only converts the description into parameters; parsing fills and overwrites the chunking method, max length, and overlap below. Preview and indexing always use the current values shown below; the deterministic chunker does the actual split.',
      'detail.planApplied': 'Applied the model’s chunking plan: {explanation}',
      'detail.planFailed': 'Could not parse the chunking plan: {message}',
      'meta.title': 'Collection and tags',
      'meta.collection': 'Collection',
      'meta.collectionPlaceholder': 'Uncategorized',
      'meta.tags': 'Tags (comma separated)',
      'meta.tagsPlaceholder': 'e.g. supplier, 2025, important',
      'meta.save': 'Save collection and tags',
      'meta.saving': 'Saving…',
      'meta.saved': 'Collection and tags saved.',
      'meta.failed': 'Save failed: {message}',
      'meta.hint': 'Collections are matched exactly; separate tags with commas or semicolons. Reindexing preserves these settings.',
      'sync.button': 'Sync changes',
      'sync.title': 'Sync only changed documents?',
      'sync.body': 'Only changed documents are re-parsed and re-indexed, and deleted files leave the index. Unchanged documents are not reprocessed.',
      'sync.counts': 'New {added} · changed {changed} · failed {error} · deleted {missing}',
      'sync.none': 'There are no changes to sync.',
      'sync.confirm': 'Sync changes',
      'sync.starting': 'Starting…',
      'sync.started': 'Change sync started.',
      'sync.startFailed': 'Could not start the sync: {message}',
      'collection.all': 'All collections',
      'collection.none': 'Uncategorized',
      'collection.filterLabel': 'Filter by collection',
      'autoSync.label': 'Auto sync',
      'autoSync.hint': 'When enabled, check the docs folder about every 10 seconds and sync changes incrementally. Off by default; auto sync may incur embedding / OCR cost.',
      'autoSync.on': 'Auto sync enabled: changes are checked about every 10 seconds.',
      'autoSync.off': 'Auto sync disabled.',
      'autoSync.failed': 'Could not toggle auto sync: {message}',
      'detail.expandAll': 'Expand all chunks',
      'detail.collapseAll': 'Collapse all chunks',
      'detail.chunkToggleHint': 'Select a chunk heading to show or hide its text.',
      'detail.update': 'Update this document only',
      'detail.updateTitle': 'Update this document?',
      'detail.updateBody': 'Re-parse and re-index “{name}” with the current chunk settings. Other documents stay unchanged.',
      'detail.updateConfirm': 'Update this document',
      'detail.updating': 'Updating…',
      'detail.updateStarted': 'Document update started.',
      'detail.updateFailed': 'Could not start the document update: {message}',
      'detail.chunk': 'Chunk {index}',
      'detail.chunkLines': 'Lines {start}–{end}',
      'detail.chunkChars': '{count} chars',
      'detail.apply': 'Apply settings and rebuild index…',
      'detail.browseChunks': 'View in Browse chunks',
      'detail.missingHint': 'The file is no longer in the documents folder but is still in the index. Remove it from the index, or rebuild the index.',
      'param.invalidMax': 'Max chunk length must be an integer from 1 to {max}.',
      'param.invalidOverlap': 'Chunk overlap must be an integer between 0 and half of the max length.',
      'reindex.title': 'Rebuild the local knowledge base index?',
      'reindex.bodyWithEmbedding': 'Documents will be re-chunked with max {maxChars} characters and overlap {overlapChars}, then the embedding model {model} will be called.',
      'reindex.bodyNoEmbedding': 'Documents will be re-chunked with max {maxChars} characters and overlap {overlapChars}. No embedding is configured, so only the keyword index is built.',
      'reindex.param': 'max {maxChars} chars · overlap {overlapChars} chars',
      'reindex.strategy': 'Chunking method',
      'reindex.embedding': 'Embedding model',
      'reindex.embeddingNone': 'Not configured (keyword only)',
      'reindex.pending': '{count} documents are not indexed or have changed.',
      'reindex.warningCloud': 'Embedding sends chunk text to the configured cloud embedding endpoint.',
      'reindex.warningVision': 'Image pages are sent to the cloud vision model {model}.',
      'reindex.cancel': 'Cancel',
      'reindex.confirm': 'Confirm and rebuild',
      'reindex.starting': 'Starting…',
      'reindex.started': 'Index rebuild started.',
      'reindex.startFailed': 'Could not start the rebuild: {message}',
      'job.title': 'Rebuilding the index',
      'job.cancelling': 'Cancelling…',
      'job.parsing': 'Reading and chunking documents…',
      'job.embedding': 'Generating embeddings {completed}/{total}',
      'job.done': 'Index complete',
      'job.cancelled': 'Rebuild cancelled; the previous index is unchanged.',
      'job.error': 'Rebuild failed: {message}',
      'job.cancel': 'Cancel job',
      'job.cancelFailed': 'Could not cancel the job: {message}',
      'job.summary': '{documents} documents · {chunks} chunks · {embedded} new embeddings · {reused} reused',
      'job.documentTitle': 'Updating document {name}',
      'job.documentDone': 'Document update complete',
      'job.documentSummary': '{chunks} chunks · {embedded} new embeddings · {reused} reused',
      'job.syncTitle': 'Syncing changes',
      'job.syncDone': 'Sync complete',
      'job.syncSummary': 'new {added} · updated {updated} · removed {removed} · {embedded} new embeddings · {reused} reused',
      'job.syncProgress': 'Syncing documents {completed}/{total}',
      'deleteIndex.title': 'Delete the entire index?',
      'deleteIndex.body': 'This deletes the local SQLite index (document records, chunks, and vectors). Source files in the documents folder are not deleted; you can rebuild the index afterwards.',
      'deleteIndex.confirm': 'Delete index',
      'deleteIndex.cancel': 'Cancel',
      'deleteIndex.done': 'Index deleted.',
      'deleteIndex.deleting': 'Deleting index…',
      'deleteIndex.failed': 'Could not delete the index: {message}',
      'chunks.file': 'Document',
      'chunks.allDocs': 'All documents',
      'chunks.searchPlaceholder': 'Search chunk contents…',
      'chunks.searchLabel': 'Search chunks',
      'chunks.count': '{count} chunks',
      'chunks.empty': 'No chunks in the index yet',
      'chunks.emptyHint': 'Rebuild the index from the Documents tab first.',
      'chunks.noMatch': 'No matching chunks',
      'chunks.loading': 'Loading chunks…',
      'chunks.failed': 'Could not load chunks: {message}',
      'chunks.prev': 'Previous',
      'chunks.next': 'Next',
      'chunks.page': 'Page {page} of {pages}',
      'chunks.ordinal': 'No. {ordinal}',
      'chunks.lines': 'Lines {start}–{end}',
      'chunks.noHeading': 'No heading',
      'chunks.heading': 'Heading',
      'storage.title': 'Storage locations',
      'storage.docsDir': 'Documents folder',
      'storage.index': 'SQLite index',
      'storage.settings': 'This page’s settings',
      'storage.hint': 'Chunk settings and rebuild warnings are saved in the hidden .dsh-rag-ui.json file in the documents folder. @traxinu/dsh-local-rag tools and search share this documents folder and index; this page does not change that plugin’s configuration. Rebuilding from this page uses the settings above; an agent kb_reindex still uses that plugin’s own configuration.',
    }

    const ICONS = {
      refresh: ['M3 12a9 9 0 0 1 15.34-6.36L21 8', 'M21 3v5h-5', 'M21 12a9 9 0 0 1-15.34 6.36L3 16', 'M3 21v-5h5'],
      upload: ['M12 16V4', 'm6 10 6-6 6 6', 'M4 20h16'],
      trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v6', 'M14 11v6'],
      file: ['M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z', 'M14 3v6h6'],
      search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'm20 20-3.6-3.6'],
      close: ['M6 6l12 12', 'M18 6 6 18'],
      check: ['M5 12l5 5L20 6'],
      warning: ['M12 3 2.5 20h19z', 'M12 9v5', 'M12 17h.01'],
      info: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z', 'M12 11v6', 'M12 7h.01'],
      book: ['M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2z', 'M4 17a2 2 0 0 1 2-2h14', 'M8 8h8', 'M8 12h5'],
      arrowRight: ['M5 12h14', 'm13 6 6 6-6 6'],
    }

    function Icon(props) {
      const paths = ICONS[props.name] || []
      return h('svg', {
        width: props.size || 16,
        height: props.size || 16,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: props.strokeWidth === undefined ? 1.8 : props.strokeWidth,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      }, paths.map(function(d, index) { return h('path', { key: index, d }) }))
    }

    function KnowledgePanelIcon(props) {
      return h(Icon, {
        name: 'book',
        size: props.size || 18,
        strokeWidth: props.active ? 2.2 : 1.7,
      })
    }

    function Spinner() {
      return h('span', { className: 'dlk-spinner', 'aria-hidden': 'true' })
    }

    function Btn(props) {
      const variant = props.variant || ''
      const className = 'dlk-btn' + (variant === '' ? '' : ' dlk-btn-' + variant) + (props.className ? ' ' + props.className : '')
      const buttonProps = Object.assign({}, props)
      delete buttonProps.variant
      delete buttonProps.icon
      delete buttonProps.className
      delete buttonProps.children
      buttonProps.type = 'button'
      buttonProps.className = className
      return h('button', buttonProps, props.icon || null, props.children)
    }

    function Modal(props) {
      const dialogRef = useRef(null)
      const onCloseRef = useRef(props.onClose)
      onCloseRef.current = props.onClose
      const titleId = useId()

      useEffect(function() {
        const previous = document.activeElement
        const node = dialogRef.current
        if (node !== null) {
          const initial = node.querySelector('[data-autofocus]') || node
          initial.focus()
        }
        function onKeyDown(event) {
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            onCloseRef.current()
            return
          }
          if (event.key !== 'Tab' || node === null) return
          const nodes = node.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
          const focusable = Array.prototype.filter.call(nodes, function(element) {
            return element.getClientRects().length > 0
          })
          if (focusable.length === 0) {
            event.preventDefault()
            node.focus()
            return
          }
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          if (event.shiftKey) {
            if (document.activeElement === first || document.activeElement === node) {
              event.preventDefault()
              last.focus()
            }
          } else if (document.activeElement === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return function() {
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous !== null && typeof previous.focus === 'function') previous.focus()
        }
      }, [])

      return h('div', {
        className: 'dlk-modal-backdrop',
        onMouseDown: function(event) {
          if (event.target === event.currentTarget) onCloseRef.current()
        },
      }, h('div', {
        ref: dialogRef,
        className: 'dlk-modal',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': titleId,
        tabIndex: -1,
      },
      h('h2', { id: titleId, className: 'dlk-modal-title' }, props.title),
      h('div', { className: 'dlk-modal-body' }, props.children)))
    }

    const STATUS_META = {
      indexed: { tone: 'success', key: 'docs.status.indexed' },
      changed: { tone: 'warn', key: 'docs.status.changed' },
      new: { tone: 'idle', key: 'docs.status.new' },
      error: { tone: 'error', key: 'docs.status.error' },
      missing: { tone: 'warn', key: 'docs.status.missing' },
    }

    function StatusBadge(props) {
      const meta = STATUS_META[props.status] || STATUS_META.new
      return h('span', { className: 'dlk-badge', 'data-tone': meta.tone },
        h('span', { className: 'dlk-badge-dot', 'aria-hidden': 'true' }),
        props.t(meta.key))
    }

    function messageOf(error) {
      if (error !== null && error !== undefined) {
        if (typeof error.message === 'string' && error.message !== '') return error.message
        return String(error)
      }
      return ''
    }

    function formatBytes(value) {
      if (!Number.isFinite(value) || value < 0) return '—'
      if (value < 1024) return value + ' B'
      const units = ['KB', 'MB', 'GB']
      let scaled = value / 1024
      let unit = 0
      while (scaled >= 1024 && unit < units.length - 1) {
        scaled = scaled / 1024
        unit += 1
      }
      return (scaled >= 10 ? scaled.toFixed(0) : scaled.toFixed(1)) + ' ' + units[unit]
    }

    function formatTime(value) {
      const date = value instanceof Date ? value : new Date(value)
      if (Number.isNaN(date.getTime())) return String(value || '')
      try {
        return new Intl.DateTimeFormat(undefined, {
          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
        }).format(date)
      } catch (error) {
        return date.toISOString()
      }
    }

    async function apiRequest(path, options) {
      const opts = options || {}
      const headers = Object.assign({ accept: 'application/json' }, opts.headers || {})
      let response
      try {
        response = await fetch(API_PREFIX + path, Object.assign({ credentials: 'same-origin' }, opts, { headers }))
      } catch (error) {
        if (error !== null && error !== undefined && error.name === 'AbortError') throw error
        throw new Error(messageOf(error))
      }
      const text = await response.text()
      let data = null
      if (text !== '') {
        try {
          data = JSON.parse(text)
        } catch (error) {
          data = null
        }
      }
      if (!response.ok) {
        const error = new Error(data !== null && typeof data.error === 'string' ? data.error : 'HTTP ' + response.status)
        error.status = response.status
        error.code = data !== null ? data.code : undefined
        throw error
      }
      return data === null ? {} : data
    }

    function postJson(path, body, signal) {
      return apiRequest(path, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body === undefined ? {} : body),
        signal,
      })
    }

    function LocalKnowledgePage(props) {
      const t = props.t
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState('')
      const [refreshing, setRefreshing] = useState(false)
      const [tab, setTab] = useState('documents')
      const [selectedPath, setSelectedPath] = useState(null)
      const [maxChars, setMaxChars] = useState('800')
      const [overlapChars, setOverlapChars] = useState('120')
      const [strategy, setStrategy] = useState('headings')
      const [planText, setPlanText] = useState('')
      const [planning, setPlanning] = useState(false)
      const [planExplanation, setPlanExplanation] = useState('')
      const [preview, setPreview] = useState({ status: 'idle' })
      const [previewVisible, setPreviewVisible] = useState(PREVIEW_STEP)
      const previewToken = useRef(0)
      const previewChunksRef = useRef(null)
      const [modal, setModal] = useState(null)
      const [notice, setNotice] = useState(null)
      const [busy, setBusy] = useState(null)
      const [uploadingName, setUploadingName] = useState('')
      const [dragActive, setDragActive] = useState(false)
      const fileInputRef = useRef(null)
      const formInitialized = useRef(false)
      const [chunkDoc, setChunkDoc] = useState('')
      const [chunkQuery, setChunkQuery] = useState('')
      const [debouncedChunkQuery, setDebouncedChunkQuery] = useState('')
      const [chunkPage, setChunkPage] = useState(0)
      const [chunkResult, setChunkResult] = useState({ status: 'idle', data: null, error: '' })
      const [collectionText, setCollectionText] = useState('')
      const [tagsText, setTagsText] = useState('')
      const [savingMeta, setSavingMeta] = useState(false)
      const [docCollectionFilter, setDocCollectionFilter] = useState('')
      const [chunkCollection, setChunkCollection] = useState('')
      const idPrefix = useId()
      const pageRef = useRef(null)

      const documents = data === null ? [] : data.documents
      const selectedDoc = selectedPath === null ? null : documents.find(function(doc) { return doc.path === selectedPath }) || null
      const collections = Array.from(new Set(documents.map(function(doc) { return doc.collection }).filter(Boolean)))
        .sort(function(left, right) { return left.localeCompare(right) })
      const visibleDocuments = docCollectionFilter === ''
        ? documents
        : docCollectionFilter === '__none__'
          ? documents.filter(function(doc) { return !doc.collection })
          : documents.filter(function(doc) { return doc.collection === docCollectionFilter })
      const autoSyncEnabled = data !== null && data.settings.autoSync === true
      const maxLimit = data === null ? 1000000 : data.limits.maxMaxChars
      const extensions = data === null ? DEFAULT_EXTENSIONS : data.extensions
      const job = data === null ? null : data.job
      const jobRunning = job !== null && job.status === 'running'
      const indexSignature = data === null || data.index === null
        ? 'none'
        : [data.index.indexedAt, data.index.chunks, data.index.documents, data.index.embeddingModel, data.index.schemaVersion].join('|')

      const loadFirst = useCallback(function() {
        setLoading(true)
        setLoadError('')
        apiRequest('state').then(function(next) {
          setData(next)
          setLoadError('')
        }).catch(function(error) {
          setLoadError(messageOf(error))
        }).then(function() {
          setLoading(false)
        })
      }, [])

      const refresh = useCallback(function() {
        return apiRequest('state').then(function(next) {
          setData(next)
          setLoadError('')
        }).catch(function(error) {
          setLoadError(messageOf(error))
        })
      }, [])

      useEffect(function() { loadFirst() }, [loadFirst])

      useEffect(function() {
        if (data !== null && !formInitialized.current) {
          formInitialized.current = true
          setMaxChars(String(data.settings.maxChars))
          setOverlapChars(String(data.settings.overlapChars))
          setStrategy(data.settings.strategy === 'sliding' ? 'sliding' : 'headings')
        }
      }, [data])

      useEffect(function() {
        if (jobRunning) {
          const timer = setInterval(function() { refresh() }, 800)
          return function() { clearInterval(timer) }
        }
      }, [jobRunning, job === null ? null : job.id, refresh])

      useEffect(function() {
        if (!autoSyncEnabled) return undefined
        const timer = setInterval(function() { void refresh() }, 10000)
        return function() { clearInterval(timer) }
      }, [autoSyncEnabled, refresh])

      useEffect(function() {
        if (data === null) return
        if (selectedPath !== null && documents.some(function(doc) { return doc.path === selectedPath })) return
        setSelectedPath(documents.length > 0 ? documents[0].path : null)
      }, [data, selectedPath])

      useEffect(function() {
        if (chunkDoc !== '' && data !== null
          && !documents.some(function(doc) { return doc.path === chunkDoc })) {
          setChunkDoc('')
          setChunkPage(0)
        }
      }, [data, chunkDoc])

      useEffect(function() {
        previewToken.current += 1
        setPreview({ status: 'idle' })
        setPreviewVisible(PREVIEW_STEP)
      }, [selectedPath, maxChars, overlapChars, strategy])
      useEffect(function() {
        setPlanExplanation('')
      }, [selectedPath])
      const selectedTagsKey = selectedDoc === null ? '' : (selectedDoc.tags || []).join('\u0001')
      useEffect(function() {
        if (selectedDoc === null) {
          setCollectionText('')
          setTagsText('')
          return
        }
        setCollectionText(selectedDoc.collection || '')
        setTagsText((selectedDoc.tags || []).join(', '))
      }, [selectedPath, selectedDoc === null ? '' : selectedDoc.collection, selectedTagsKey])

      useEffect(function() {
        const timer = setTimeout(function() { setDebouncedChunkQuery(chunkQuery) }, 250)
        return function() { clearTimeout(timer) }
      }, [chunkQuery])

      useEffect(function() {
        if (tab !== 'chunks') return undefined
        let cancelled = false
        const controller = new AbortController()
        setChunkResult(function(previous) {
          return { status: 'loading', data: previous.data, error: '' }
        })
        const params = new URLSearchParams()
        params.set('limit', String(CHUNK_PAGE_SIZE))
        params.set('offset', String(chunkPage * CHUNK_PAGE_SIZE))
        if (chunkDoc !== '') params.set('doc', chunkDoc)
        if (chunkCollection !== '') params.set('collection', chunkCollection)
        const query = debouncedChunkQuery.trim()
        if (query !== '') params.set('q', query)
        apiRequest('chunks?' + params.toString(), { signal: controller.signal }).then(function(result) {
          if (cancelled) return
          if (result.total > 0 && chunkPage * CHUNK_PAGE_SIZE >= result.total) {
            setChunkPage(0)
            return
          }
          setChunkResult({ status: 'ready', data: result, error: '' })
        }).catch(function(error) {
          if (cancelled) return
          if (error !== null && error !== undefined && error.name === 'AbortError') return
          setChunkResult({ status: 'error', data: null, error: messageOf(error) })
        })
        return function() {
          cancelled = true
          controller.abort()
        }
      }, [tab, chunkDoc, chunkCollection, debouncedChunkQuery, chunkPage, indexSignature, documents.length])

      function notify(kind, text) {
        setNotice({ kind, text })
      }

      function readParams() {
        const maxValue = Number(String(maxChars).trim())
        if (!Number.isInteger(maxValue) || maxValue < 1 || maxValue > maxLimit) {
          throw new Error(t('param.invalidMax', { max: maxLimit }))
        }
        const overlapValue = Number(String(overlapChars).trim())
        if (!Number.isInteger(overlapValue) || overlapValue < 0 || overlapValue > Math.floor(maxValue / 2)) {
          throw new Error(t('param.invalidOverlap'))
        }
        return { maxChars: maxValue, overlapChars: overlapValue, strategy }
      }

      function onRefresh() {
        setRefreshing(true)
        refresh().then(function() { setRefreshing(false) })
      }

      function openReindexModal() {
        let params
        try {
          params = readParams()
        } catch (error) {
          notify('error', messageOf(error))
          return
        }
        setModal({ type: 'reindex', params })
      }

      function openSyncModal() {
        if (data === null) return
        const counts = data.counts
        if (counts.changed + counts.new + counts.error + counts.missing === 0) {
          notify('info', t('sync.none'))
          return
        }
        let params
        try {
          params = readParams()
        } catch (error) {
          notify('error', messageOf(error))
          return
        }
        setModal({ type: 'sync', params })
      }

      function closeModal() {
        if (busy !== null) return
        setModal(null)
      }

      async function cancelJob() {
        setBusy('cancel')
        try {
          await postJson('reindex/cancel', {})
          await refresh()
        } catch (error) {
          notify('error', t('job.cancelFailed', { message: messageOf(error) }))
        } finally {
          setBusy(null)
        }
      }

      async function confirmReindex() {
        if (modal === null || modal.type !== 'reindex') return
        const params = modal.params
        setBusy('reindex')
        try {
          const response = await postJson('reindex', params)
          setModal(null)
          setData(function(previous) {
            if (previous === null) return previous
            return Object.assign({}, previous, { job: response.job })
          })
          notify('info', t('reindex.started'))
          try {
            pageRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
          } catch (error) {
            // Scrolling to the job banner is a convenience only.
          }
          await refresh()
        } catch (error) {
          setModal(null)
          notify('error', t('reindex.startFailed', { message: messageOf(error) }))
        } finally {
          setBusy(null)
        }
      }

      async function confirmSync() {
        if (modal === null || modal.type !== 'sync') return
        const params = modal.params
        setBusy('sync')
        try {
          const response = await postJson('sync-changes', params)
          setModal(null)
          setData(function(previous) {
            if (previous === null) return previous
            return Object.assign({}, previous, { job: response.job })
          })
          notify('info', t('sync.started'))
          try {
            pageRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
          } catch (error) {
            // Scrolling to the job banner is a convenience only.
          }
          await refresh()
        } catch (error) {
          setModal(null)
          notify('error', t('sync.startFailed', { message: messageOf(error) }))
        } finally {
          setBusy(null)
        }
      }

      async function runPreview() {
        if (selectedDoc === null) return
        let params
        try {
          params = readParams()
        } catch (error) {
          setPreview({ status: 'error', message: messageOf(error) })
          return
        }
        const token = ++previewToken.current
        setPreview({ status: 'loading' })
        setPreviewVisible(PREVIEW_STEP)
        try {
          const result = await postJson('preview', {
            path: selectedDoc.path,
            maxChars: params.maxChars,
            overlapChars: params.overlapChars,
            strategy: params.strategy,
          })
          if (previewToken.current !== token) return
          setPreview({ status: 'done', result })
        } catch (error) {
          if (previewToken.current !== token) return
          setPreview({ status: 'error', message: messageOf(error) })
        }
      }

      async function runPlan() {
        if (planText.trim() === '') {
          notify('error', t('detail.planEmpty'))
          return
        }
        if (planning) return
        let params
        try {
          params = readParams()
        } catch (error) {
          notify('error', messageOf(error))
          return
        }
        setPlanning(true)
        try {
          const result = await postJson('plan-chunks', {
            description: planText.trim(),
            maxChars: params.maxChars,
            overlapChars: params.overlapChars,
            strategy: params.strategy,
          })
          const plan = result.plan
          setStrategy(plan.strategy)
          setMaxChars(String(plan.maxChars))
          setOverlapChars(String(plan.overlapChars))
          setPlanExplanation(plan.explanation || '')
          notify('success', t('detail.planApplied', { explanation: plan.explanation || plan.strategy }))
        } catch (error) {
          notify('error', t('detail.planFailed', { message: messageOf(error) }))
        } finally {
          setPlanning(false)
        }
      }

      async function confirmUpdateDoc() {
        if (modal === null || modal.type !== 'updateDoc') return
        let params
        try {
          params = readParams()
        } catch (error) {
          notify('error', messageOf(error))
          return
        }
        const target = modal
        setBusy('updateDoc')
        try {
          const response = await postJson('update-document', {
            path: target.path,
            maxChars: params.maxChars,
            overlapChars: params.overlapChars,
            strategy: params.strategy,
          })
          setModal(null)
          setData(function(previous) {
            if (previous === null) return previous
            return Object.assign({}, previous, { job: response.job })
          })
          notify('info', t('detail.updateStarted'))
          await refresh()
        } catch (error) {
          setModal(null)
          notify('error', t('detail.updateFailed', { message: messageOf(error) }))
        } finally {
          setBusy(null)
        }
      }

      async function saveMetadata() {
        if (selectedDoc === null || savingMeta) return
        setSavingMeta(true)
        try {
          const tags = tagsText.split(/[,，;；\n]+/)
            .map(function(tag) { return tag.trim() })
            .filter(function(tag) { return tag !== '' })
          await postJson('update-document-meta', {
            path: selectedDoc.path,
            collection: collectionText,
            tags,
          })
          await refresh()
          notify('success', t('meta.saved'))
        } catch (error) {
          notify('error', t('meta.failed', { message: messageOf(error) }))
        } finally {
          setSavingMeta(false)
        }
      }

      async function onAutoSyncChange(event) {
        if (busy !== null) return
        const enabled = event.target.checked === true
        setBusy('autoSync')
        try {
          await postJson('set-auto-sync', { enabled })
          await refresh()
          notify('success', t(enabled ? 'autoSync.on' : 'autoSync.off'))
        } catch (error) {
          notify('error', t('autoSync.failed', { message: messageOf(error) }))
          await refresh()
        } finally {
          setBusy(null)
        }
      }

      function setPreviewChunksOpen(open) {
        const container = previewChunksRef.current
        if (container === null) return
        for (const element of container.querySelectorAll('details.dlk-preview-chunk')) {
          element.open = open
        }
      }

      async function uploadFiles(files, overwrite) {
        setBusy('upload')
        setNotice(null)
        const uploaded = []
        const failures = []
        for (const file of files) {
          setUploadingName(file.name)
          const query = new URLSearchParams({ name: file.name, overwrite: overwrite ? '1' : '0' }).toString()
          try {
            await apiRequest('upload?' + query, {
              method: 'POST',
              headers: { 'content-type': 'application/octet-stream' },
              body: file,
            })
            uploaded.push(file.name)
          } catch (error) {
            failures.push(t('upload.fileFailed', { name: file.name, message: messageOf(error) }))
          }
        }
        setUploadingName('')
        setBusy(null)
        await refresh()
        if (uploaded.length > 0) {
          setSelectedPath(uploaded[uploaded.length - 1])
          setTab('documents')
          if (failures.length === 0) {
            notify('success', uploaded.length === 1
              ? t('upload.done', { name: uploaded[0] })
              : t('upload.doneMany', { count: uploaded.length }))
          }
        }
        if (failures.length > 0) notify('error', failures.join('\n'))
      }

      function handleFiles(fileList) {
        if (fileList === null || fileList === undefined || fileList.length === 0) return
        if (busy !== null) return
        const files = Array.from(fileList)
        const allowed = new Set(extensions.map(function(ext) { return ext.toLowerCase() }))
        const maxBytes = data === null ? Number.MAX_SAFE_INTEGER : data.maxFileBytes
        for (const file of files) {
          const dot = file.name.lastIndexOf('.')
          const ext = (dot >= 0 ? file.name.slice(dot) : '').toLowerCase()
          if (!allowed.has(ext)) {
            notify('error', t('upload.unsupported', { name: file.name }))
            return
          }
          if (file.size > maxBytes) {
            notify('error', t('upload.tooBig', { name: file.name, size: formatBytes(maxBytes) }))
            return
          }
        }
        const existing = new Set(documents.map(function(doc) { return doc.path }))
        const conflicts = files.filter(function(file) { return existing.has(file.name) })
        if (conflicts.length > 0) {
          setModal({ type: 'overwrite', files })
          return
        }
        void uploadFiles(files, false)
      }

      function onFileInputChange(event) {
        const files = event.target.files
        event.target.value = ''
        handleFiles(files)
      }

      async function confirmDeleteDoc() {
        if (modal === null || modal.type !== 'deleteDoc') return
        const target = modal
        setBusy('deleteDoc')
        let failure = null
        try {
          await postJson('delete-document', { path: target.path })
        } catch (error) {
          failure = messageOf(error)
        }
        setModal(null)
        setBusy(null)
        await refresh()
        if (failure !== null) notify('error', t('docs.deleteFailed', { message: failure }))
        else notify('success', t('docs.deleteDone', { name: target.name }))
      }

      async function confirmDeleteIndex() {
        if (modal === null || modal.type !== 'deleteIndex') return
        setBusy('deleteIndex')
        let failure = null
        try {
          await postJson('delete-index', {})
        } catch (error) {
          failure = messageOf(error)
        }
        setModal(null)
        setBusy(null)
        await refresh()
        if (failure !== null) notify('error', t('deleteIndex.failed', { message: failure }))
        else notify('success', t('deleteIndex.done'))
      }

      function confirmOverwrite() {
        if (modal === null || modal.type !== 'overwrite') return
        const files = modal.files
        setModal(null)
        void uploadFiles(files, true)
      }

      function openChunksForSelected() {
        if (selectedDoc === null) return
        setChunkDoc(selectedDoc.path)
        setChunkPage(0)
        setTab('chunks')
      }

      function onTabKeyDown(event) {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
        event.preventDefault()
        const next = tab === 'documents' ? 'chunks' : 'documents'
        setTab(next)
        const element = document.getElementById(idPrefix + '-tab-' + next)
        if (element !== null) element.focus()
      }

      function renderHeader() {
        return h('header', { className: 'dlk-head' },
          h('div', { className: 'dlk-head-main' },
            h('h1', { className: 'dlk-title' }, t('title')),
            h('p', { className: 'dlk-subtitle' }, t('subtitle'))),
          h('div', { className: 'dlk-head-actions' },
            h(Btn, {
              icon: h(Icon, { name: 'refresh', size: 14 }),
              disabled: loading || refreshing,
              onClick: onRefresh,
            }, refreshing ? t('refreshing') : t('refresh'))))
      }

      function renderNotice() {
        if (notice === null) return null
        const iconName = notice.kind === 'error' ? 'warning' : notice.kind === 'success' ? 'check' : 'info'
        return h('div', {
          className: 'dlk-notice dlk-notice-' + notice.kind,
          role: notice.kind === 'error' ? 'alert' : 'status',
        },
        h('span', { className: 'dlk-notice-icon' }, h(Icon, { name: iconName, size: 16 })),
        h('span', { className: 'dlk-notice-text' }, notice.text),
        h('button', {
          type: 'button',
          className: 'dlk-notice-close',
          'aria-label': t('close'),
          onClick: function() { setNotice(null) },
        }, h(Icon, { name: 'close', size: 14 })))
      }

      function renderLoadError() {
        if (loadError === '') return null
        if (data !== null) {
          return h('div', { className: 'dlk-notice dlk-notice-error', role: 'alert' },
            h('span', { className: 'dlk-notice-icon' }, h(Icon, { name: 'warning', size: 16 })),
            h('span', { className: 'dlk-notice-text' }, t('loadErrorBody', { message: loadError })),
            h(Btn, { onClick: loadFirst, disabled: loading }, t('retry')))
        }
        return h('div', { className: 'dlk-empty dlk-load-error', role: 'alert' },
          h('span', { className: 'dlk-empty-icon' }, h(Icon, { name: 'warning', size: 28 })),
          h('h2', { className: 'dlk-empty-title' }, t('loadErrorTitle')),
          h('p', { className: 'dlk-empty-text' }, t('loadErrorBody', { message: loadError })),
          h(Btn, { onClick: loadFirst, disabled: loading }, t('retry')))
      }

      function renderLoading() {
        return h('div', { className: 'dlk-loading', role: 'status' },
          h(Spinner, null),
          h('span', null, t('loading')))
      }

      function statCard(label, value, sub, extraClass) {
        return h('div', { className: 'dlk-stat' },
          h('div', { className: 'dlk-stat-label' }, label),
          h('div', { className: 'dlk-stat-value' + (extraClass ? ' ' + extraClass : '') }, value),
          h('div', { className: 'dlk-stat-sub' }, sub))
      }

      function renderSummary() {
        const index = data.index
        const counts = data.counts
        const pending = counts.changed + counts.new + counts.error
        const embedding = data.embedding
        let embeddingSub = t('summary.keywordOnly')
        if (embedding.configured) {
          embeddingSub = t('summary.embeddingCloud')
          if (embedding.apiKeyEnv !== null && !embedding.apiKeyPresent) {
            embeddingSub = embeddingSub + ' · ' + t('summary.apiKeyMissing', { env: embedding.apiKeyEnv })
          }
        }
        if (data.ocr?.configured) {
          embeddingSub = embeddingSub + ' · ' + t('summary.ocr', { model: data.ocr.model })
        }
        return h('section', { className: 'dlk-summary', 'aria-label': t('summary.label') },
          statCard(t('stat.docs'), String(counts.disk), t('summary.docsSub', { indexed: counts.indexed, pending })),
          statCard(t('stat.chunks'), String(index === null ? 0 : index.chunks),
            index !== null && index.indexedAt !== null ? t('summary.indexedAt', { time: formatTime(index.indexedAt) }) : t('summary.never')),
          statCard(t('stat.embedding'), embedding.configured ? embedding.model : t('summary.embeddingMissing'), embeddingSub, 'dlk-stat-model'))
      }

      function renderToolbar() {
        return h('div', { className: 'dlk-toolbar' },
          h('div', { className: 'dlk-location' },
            h('span', { className: 'dlk-location-label' }, t('pathLabel')),
            h('code', { className: 'dlk-path', title: data.docsDir }, data.docsDir),
            h('label', { className: 'dlk-autosync', title: t('autoSync.hint') },
              h('input', {
                type: 'checkbox',
                checked: autoSyncEnabled,
                disabled: jobRunning || busy !== null,
                onChange: onAutoSyncChange,
              }),
              h('span', null, t('autoSync.label')))),
          h('div', { className: 'dlk-toolbar-actions' },
            h(Btn, {
              icon: h(Icon, { name: 'arrowRight', size: 14 }),
              disabled: jobRunning || busy !== null,
              onClick: openSyncModal,
            }, t('sync.button')),
            h(Btn, {
              variant: 'primary',
              icon: h(Icon, { name: 'refresh', size: 14 }),
              disabled: jobRunning || busy !== null,
              onClick: openReindexModal,
            }, t('reindex')),
            h(Btn, {
              variant: 'danger',
              icon: h(Icon, { name: 'trash', size: 14 }),
              disabled: jobRunning || busy !== null || (data.index === null && data.indexError === null),
              onClick: function() { setModal({ type: 'deleteIndex' }) },
            }, t('deleteIndex'))))
      }

      function renderIndexError() {
        if (data.indexError === null) return null
        return h('div', { className: 'dlk-notice dlk-notice-error', role: 'alert' },
          h('span', { className: 'dlk-notice-icon' }, h(Icon, { name: 'warning', size: 16 })),
          h('span', { className: 'dlk-notice-text' }, t('indexReadFailed', { message: data.indexError })))
      }

      function renderLastWarnings() {
        const last = data.lastReindex
        if (last === null || !Array.isArray(last.warnings) || last.warnings.length === 0) return null
        const title = last.at === null
          ? t('warnings.title')
          : t('warnings.summaryAt', { time: formatTime(last.at), count: last.warnings.length })
        return h('details', { className: 'dlk-warnings' },
          h('summary', null, h(Icon, { name: 'warning', size: 14 }), h('span', null, title)),
          h('ul', { className: 'dlk-warning-list' },
            last.warnings.map(function(warning, index) { return h('li', { key: index }, warning) })))
      }

      function renderJob() {
        if (job === null) return null
        const isDocumentJob = typeof job.target === 'string' && job.target !== ''
        const isSyncJob = job.kind === 'sync'
        const jobTitle = isDocumentJob
          ? t('job.documentTitle', { name: job.target })
          : isSyncJob ? t('job.syncTitle') : t('job.title')
        if (job.status === 'running') {
          const progress = job.progress
          const hasProgress = (job.phase === 'embedding' || job.phase === 'sync')
            && progress !== null && progress.total > 0
          const fraction = hasProgress ? progress.completed / progress.total : null
          const percent = fraction === null ? null : Math.round(fraction * 100)
          let label
          if (job.phase === 'embedding' && hasProgress) label = t('job.embedding', { completed: progress.completed, total: progress.total })
          else if (job.phase === 'sync' && hasProgress) label = t('job.syncProgress', { completed: progress.completed, total: progress.total })
          else if (job.phase === 'cancelling') label = t('job.cancelling')
          else label = t('job.parsing')
          return h('div', { className: 'dlk-job', role: 'status', 'aria-live': 'polite' },
            h('div', { className: 'dlk-job-head' },
              h(Spinner, null),
              h('strong', null, jobTitle),
              h('span', { className: 'dlk-job-spacer' }),
              h(Btn, {
                variant: 'ghost',
                disabled: busy !== null || job.phase === 'cancelling',
                onClick: cancelJob,
              }, job.phase === 'cancelling' ? t('job.cancelling') : t('job.cancel'))),
            h('div', {
              className: 'dlk-progress',
              role: 'progressbar',
              'aria-valuemin': 0,
              'aria-valuemax': 100,
              'aria-valuenow': percent === null ? undefined : percent,
              'aria-label': jobTitle,
            }, h('div', {
              className: 'dlk-progress-bar' + (percent === null ? ' dlk-progress-indeterminate' : ''),
              style: percent === null ? undefined : { width: percent + '%' },
            })),
            h('p', { className: 'dlk-job-text' }, percent === null ? label : label + ' · ' + percent + '%'))
        }
        if (job.status === 'done' && job.result !== null) {
          return h('div', { className: 'dlk-job dlk-job-done', role: 'status' },
            h('div', { className: 'dlk-job-head' },
              h(Icon, { name: 'check', size: 16 }),
              h('strong', null, isDocumentJob
                ? t('job.documentDone')
                : isSyncJob ? t('job.syncDone') : t('job.done'))),
            h('p', { className: 'dlk-job-text' }, isDocumentJob
              ? t('job.documentSummary', {
                chunks: job.result.documentChunks,
                embedded: job.result.embedded,
                reused: job.result.reused,
              })
              : isSyncJob
                ? t('job.syncSummary', {
                  added: job.result.added,
                  updated: job.result.updated,
                  removed: job.result.removed,
                  embedded: job.result.embedded,
                  reused: job.result.reused,
                })
                : t('job.summary', {
                  documents: job.result.documents,
                  chunks: job.result.chunks,
                  embedded: job.result.embedded,
                  reused: job.result.reused,
                })))
        }
        if (job.status === 'cancelled') {
          return h('div', { className: 'dlk-notice dlk-notice-info', role: 'status' },
            h('span', { className: 'dlk-notice-icon' }, h(Icon, { name: 'info', size: 16 })),
            h('span', { className: 'dlk-notice-text' }, t('job.cancelled')))
        }
        if (job.status === 'error') {
          return h('div', { className: 'dlk-notice dlk-notice-error', role: 'alert' },
            h('span', { className: 'dlk-notice-icon' }, h(Icon, { name: 'warning', size: 16 })),
            h('span', { className: 'dlk-notice-text' }, t('job.error', { message: job.error || '' })))
        }
        return null
      }

      function renderUploadZone() {
        const uploadDisabled = busy !== null
        let label = t('upload.title')
        if (busy === 'upload') label = uploadingName === '' ? t('upload.uploading') : t('upload.uploadingName', { name: uploadingName })
        return h('div', { className: 'dlk-upload' },
          h('button', {
            type: 'button',
            className: 'dlk-dropzone' + (dragActive ? ' dlk-dropzone-active' : ''),
            disabled: uploadDisabled,
            onClick: function() { fileInputRef.current?.click() },
            onDragOver: function(event) {
              if (uploadDisabled) return
              event.preventDefault()
              if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
              setDragActive(true)
            },
            onDragLeave: function() { setDragActive(false) },
            onDrop: function(event) {
              event.preventDefault()
              setDragActive(false)
              if (!uploadDisabled) handleFiles(event.dataTransfer.files)
            },
          },
          h('span', { className: 'dlk-drop-icon' }, h(Icon, { name: 'upload', size: 20 })),
          h('span', { className: 'dlk-drop-title' }, label),
          h('span', { className: 'dlk-drop-hint' }, t('upload.hint'))),
          h('p', { className: 'dlk-hint dlk-upload-formats' }, t('upload.formats')),
          h('input', {
            ref: fileInputRef,
            className: 'dlk-file-input',
            type: 'file',
            multiple: true,
            accept: extensions.join(','),
            tabIndex: -1,
            'aria-hidden': 'true',
            onChange: onFileInputChange,
          }))
      }

      function renderDocRow(doc) {
        const selected = doc.path === selectedPath
        const meta = doc.chunkCount > 0
          ? t('docs.meta', { chunks: doc.chunkCount, size: formatBytes(doc.bytes) })
          : formatBytes(doc.bytes)
        const collectionPrefix = doc.collection ? '[' + doc.collection + '] ' : ''
        return h('button', {
          key: doc.path,
          type: 'button',
          className: 'dlk-doc' + (selected ? ' dlk-doc-selected' : ''),
          'aria-pressed': selected,
          onClick: function() { setSelectedPath(doc.path) },
        },
        h('span', { className: 'dlk-doc-icon' }, h(Icon, { name: 'file', size: 16 })),
        h('span', { className: 'dlk-doc-main' },
          h('span', { className: 'dlk-doc-name' }, doc.name),
          h('span', { className: 'dlk-doc-meta' },
            collectionPrefix + (doc.path !== doc.name ? doc.path + ' · ' : '') + meta)),
        h(StatusBadge, { status: doc.status, t }))
      }

      function renderDocList() {
        if (visibleDocuments.length === 0) {
          return h('div', { className: 'dlk-empty dlk-doclist-empty' },
            h('span', { className: 'dlk-empty-icon' }, h(Icon, { name: 'file', size: 26 })),
            h('h2', { className: 'dlk-empty-title' },
              t(documents.length === 0 ? 'docs.empty' : 'docs.filteredEmpty')),
            h('p', { className: 'dlk-empty-text' },
              t(documents.length === 0 ? 'docs.emptyHint' : 'docs.filteredEmptyHint')))
        }
        return h('div', { className: 'dlk-doc-list' }, visibleDocuments.map(renderDocRow))
      }

      function renderFact(label, value) {
        return h('div', { className: 'dlk-fact' },
          h('dt', null, label),
          h('dd', null, value))
      }

      function renderPreviewChunk(chunk) {
        return h('details', { className: 'dlk-preview-chunk', key: chunk.ordinal },
          h('summary', { className: 'dlk-preview-chunk-head' },
            h('span', { className: 'dlk-chunk-index' }, t('detail.chunk', { index: chunk.ordinal + 1 })),
            h('span', { className: 'dlk-chunk-heading' }, chunk.heading === '' ? t('chunks.noHeading') : chunk.heading),
            h('span', { className: 'dlk-chunk-meta' },
              t('detail.chunkLines', { start: chunk.lineStart, end: chunk.lineEnd })
              + ' · ' + t('detail.chunkChars', { count: chunk.chars }))),
          h('pre', { className: 'dlk-chunk-content' }, chunk.content))
      }

      function renderPreviewResult(result) {
        const warnings = result.warnings || []
        const chunks = result.chunks || []
        const visible = chunks.slice(0, previewVisible)
        const more = chunks.length - visible.length
        return h('div', { className: 'dlk-preview-result' },
          h('div', { className: 'dlk-preview-head' },
            h('h4', { className: 'dlk-preview-title' }, t('detail.previewResult', { count: result.total })),
            h('span', { className: 'dlk-chip' },
              t('detail.previewParams', { maxChars: result.maxChars, overlapChars: result.overlapChars }))),
          warnings.length > 0
            ? h('details', { className: 'dlk-inline-warnings' },
              h('summary', null, t('detail.previewWarnings', { count: warnings.length })),
              h('ul', { className: 'dlk-warning-list' },
                warnings.map(function(warning, index) { return h('li', { key: index }, warning) })))
            : null,
          chunks.length > 0
            ? h('div', { className: 'dlk-actions-row' },
              h(Btn, { onClick: function() { setPreviewChunksOpen(true) } }, t('detail.expandAll')),
              h(Btn, { onClick: function() { setPreviewChunksOpen(false) } }, t('detail.collapseAll')),
              h('span', { className: 'dlk-hint' }, t('detail.chunkToggleHint')))
            : null,
          result.total === 0
            ? h('p', { className: 'dlk-hint' }, t('detail.noChunks'))
            : h('div', { className: 'dlk-preview-chunks', ref: previewChunksRef }, visible.map(renderPreviewChunk)),
          more > 0
            ? h('div', { className: 'dlk-actions-row' },
              h(Btn, {
                onClick: function() { setPreviewVisible(function(value) { return value + PREVIEW_STEP }) },
              }, t('detail.showMore', { count: more })))
            : null,
          result.truncated
            ? h('p', { className: 'dlk-hint' }, t('detail.previewTruncated', { shown: result.shown, count: result.total }))
            : null)
      }

      function renderPreviewSection(doc) {
        const previewBusy = preview.status === 'loading'
        const intervalMax = Number(maxChars)
        const overlapMax = Number.isFinite(intervalMax) && intervalMax > 0 ? Math.floor(intervalMax / 2) : undefined
        return h('div', { className: 'dlk-section' },
          h('div', { className: 'dlk-section-head' },
            h('h3', { className: 'dlk-section-title' }, t('detail.params')),
            h('span', { className: 'dlk-section-note' }, t('detail.previewHint'))),
          h('div', { className: 'dlk-plan' },
            h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-plan' }, t('detail.planTitle')),
            h('textarea', {
              id: idPrefix + '-plan',
              className: 'dlk-textarea',
              rows: 2,
              value: planText,
              placeholder: t('detail.planPlaceholder'),
              disabled: planning || busy !== null || previewBusy || doc.status === 'missing',
              onChange: function(event) { setPlanText(event.target.value) },
            }),
            h('div', { className: 'dlk-actions-row' },
              h(Btn, {
                icon: h(Icon, { name: 'book', size: 14 }),
                disabled: planning || busy !== null || previewBusy || doc.status === 'missing',
                onClick: runPlan,
              }, planning ? t('detail.planWorking') : t('detail.planButton')),
              planExplanation !== ''
                ? h('span', { className: 'dlk-plan-explanation', role: 'status', 'aria-live': 'polite' }, planExplanation)
                : null),
            h('p', { className: 'dlk-hint' }, t('detail.planHint'))),
          h('div', { className: 'dlk-param-grid' },
            h('div', { className: 'dlk-field', style: { gridColumn: '1 / -1' } },
              h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-strategy' }, t('detail.strategy')),
              h('select', {
                id: idPrefix + '-strategy',
                className: 'dlk-select',
                value: strategy,
                disabled: busy !== null || previewBusy,
                'aria-describedby': idPrefix + '-strategy-hint',
                onChange: function(event) {
                  setStrategy(event.target.value === 'sliding' ? 'sliding' : 'headings')
                  setPlanExplanation('')
                },
              },
              h('option', { value: 'headings' }, t('detail.strategyHeadings')),
              h('option', { value: 'sliding' }, t('detail.strategySliding'))),
              h('p', { id: idPrefix + '-strategy-hint', className: 'dlk-hint' }, t('detail.strategyHint'))),
            h('div', { className: 'dlk-field' },
              h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-max' }, t('detail.maxChars')),
              h('input', {
                id: idPrefix + '-max',
                className: 'dlk-input',
                type: 'number',
                min: 1,
                max: maxLimit,
                step: 50,
                value: maxChars,
                disabled: busy !== null || previewBusy,
                'aria-describedby': idPrefix + '-max-hint',
                onChange: function(event) {
                  setMaxChars(event.target.value)
                  setPlanExplanation('')
                },
              }),
              h('p', { id: idPrefix + '-max-hint', className: 'dlk-hint' }, t('detail.maxCharsHint'))),
            h('div', { className: 'dlk-field' },
              h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-overlap' }, t('detail.overlap')),
              h('input', {
                id: idPrefix + '-overlap',
                className: 'dlk-input',
                type: 'number',
                min: 0,
                ...(overlapMax === undefined ? {} : { max: overlapMax }),
                step: 10,
                value: overlapChars,
                disabled: busy !== null || previewBusy,
                'aria-describedby': idPrefix + '-overlap-hint',
                onChange: function(event) {
                  setOverlapChars(event.target.value)
                  setPlanExplanation('')
                },
              }),
              h('p', { id: idPrefix + '-overlap-hint', className: 'dlk-hint' }, t('detail.overlapHint')))),
          h('div', { className: 'dlk-actions-row' },
            h(Btn, {
              icon: h(Icon, { name: 'search', size: 14 }),
              disabled: previewBusy || busy !== null || doc.status === 'missing',
              onClick: runPreview,
            }, previewBusy ? t('detail.previewing') : t('detail.preview'))),
          previewBusy
            ? h('div', { className: 'dlk-loading dlk-loading-inline', role: 'status' },
              h(Spinner, null), h('span', null, t('detail.previewing')))
            : null,
          preview.status === 'error'
            ? h('div', { className: 'dlk-notice dlk-notice-error', role: 'alert' },
              h('span', { className: 'dlk-notice-icon' }, h(Icon, { name: 'warning', size: 16 })),
              h('span', { className: 'dlk-notice-text' }, t('detail.previewFailed', { message: preview.message || '' })))
            : null,
          preview.status === 'done'
            ? renderPreviewResult(preview.result)
            : null,
          h('div', { className: 'dlk-actions-row dlk-actions-wrap' },
            h(Btn, {
              disabled: jobRunning || busy !== null || doc.status === 'missing',
              onClick: function() {
                setModal({ type: 'updateDoc', path: doc.path, name: doc.name })
              },
            }, t('detail.update')),
            h(Btn, {
              variant: 'primary',
              disabled: jobRunning || busy !== null,
              onClick: openReindexModal,
            }, t('detail.apply')),
            doc.chunkCount > 0
              ? h(Btn, {
                icon: h(Icon, { name: 'arrowRight', size: 14 }),
                onClick: openChunksForSelected,
              }, t('detail.browseChunks'))
              : null,
            h(Btn, {
              variant: 'danger',
              icon: h(Icon, { name: 'trash', size: 14 }),
              disabled: jobRunning || busy !== null,
              onClick: function() {
                setModal({ type: 'deleteDoc', path: doc.path, name: doc.name, missing: doc.status === 'missing' })
              },
            }, t('docs.delete'))))
      }

      function renderMetadataSection(doc) {
        const disabled = savingMeta || jobRunning || busy !== null
        return h('div', { className: 'dlk-section dlk-meta-section' },
          h('div', { className: 'dlk-section-head' },
            h('h3', { className: 'dlk-section-title' }, t('meta.title')),
            h('span', { className: 'dlk-section-note' }, t('meta.hint'))),
          h('div', { className: 'dlk-param-grid' },
            h('div', { className: 'dlk-field' },
              h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-collection' }, t('meta.collection')),
              h('input', {
                id: idPrefix + '-collection',
                className: 'dlk-input',
                type: 'text',
                value: collectionText,
                placeholder: t('meta.collectionPlaceholder'),
                disabled,
                onChange: function(event) { setCollectionText(event.target.value) },
              })),
            h('div', { className: 'dlk-field' },
              h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-tags' }, t('meta.tags')),
              h('input', {
                id: idPrefix + '-tags',
                className: 'dlk-input',
                type: 'text',
                value: tagsText,
                placeholder: t('meta.tagsPlaceholder'),
                disabled,
                onChange: function(event) { setTagsText(event.target.value) },
              }))),
          h('div', { className: 'dlk-actions-row' },
            h(Btn, { disabled, onClick: saveMetadata }, savingMeta ? t('meta.saving') : t('meta.save'))))
      }

      function renderDetail(doc) {
        const missing = doc.status === 'missing'
        const modifiedText = doc.mtimeMs === null ? '—' : formatTime(new Date(doc.mtimeMs))
        return h('div', { className: 'dlk-detail-card' },
          h('div', { className: 'dlk-detail-head' },
            h('div', { className: 'dlk-detail-main' },
              h('h2', { className: 'dlk-detail-title', title: doc.title }, doc.title || doc.name),
              h('p', { className: 'dlk-detail-path' }, doc.path)),
            h(StatusBadge, { status: doc.status, t })),
          doc.issue !== null
            ? h('p', { className: 'dlk-issue' },
              h(Icon, { name: 'warning', size: 14 }),
              h('span', null, t('docs.issue', { issue: doc.issue })))
            : null,
          h('dl', { className: 'dlk-facts' },
            renderFact(t('detail.facts.size'), formatBytes(doc.bytes)),
            renderFact(t('detail.facts.modified'), modifiedText),
            renderFact(t('detail.facts.chunks'), String(doc.chunkCount))),
          missing ? null : renderMetadataSection(doc),
          missing
            ? h('div', { className: 'dlk-callout' },
              h('p', null, t('detail.missingHint')),
              h('div', { className: 'dlk-actions-row' },
                h(Btn, {
                  variant: 'danger',
                  icon: h(Icon, { name: 'trash', size: 14 }),
                  disabled: jobRunning || busy !== null,
                  onClick: function() {
                    setModal({ type: 'deleteDoc', path: doc.path, name: doc.name, missing: true })
                  },
                }, t('docs.deleteIndexEntry'))))
            : renderPreviewSection(doc))
      }

      function renderDocTab() {
        return h('div', {
          className: 'dlk-docs',
          role: 'tabpanel',
          id: idPrefix + '-panel-documents',
          'aria-labelledby': idPrefix + '-tab-documents',
        },
        h('aside', { className: 'dlk-doclist' },
          renderUploadZone(),
          h('div', { className: 'dlk-list-head' },
            h('h2', { className: 'dlk-section-title' }, t('docs.heading')),
            h('span', { className: 'dlk-list-count' }, t('docs.count', { count: visibleDocuments.length })),
            h('select', {
              className: 'dlk-select dlk-collection-select',
              'aria-label': t('collection.filterLabel'),
              value: docCollectionFilter,
              onChange: function(event) { setDocCollectionFilter(event.target.value) },
            },
            h('option', { value: '' }, t('collection.all')),
            collections.map(function(collection) {
              return h('option', { key: collection, value: collection }, collection)
            }),
            h('option', { value: '__none__' }, t('collection.none')))),
          renderDocList()),
        h('section', { className: 'dlk-detail' },
          selectedDoc === null
            ? h('div', { className: 'dlk-empty dlk-detail-empty' },
              h('span', { className: 'dlk-empty-icon' }, h(Icon, { name: 'file', size: 28 })),
              h('p', { className: 'dlk-empty-text' }, t('docs.selectHint')))
            : renderDetail(selectedDoc)))
      }

      function renderChunkItem(item) {
        return h('details', { className: 'dlk-chunk-item', key: item.id },
          h('summary', { className: 'dlk-chunk-summary' },
            h('span', { className: 'dlk-chunk-index' }, '#' + item.id),
            h('span', { className: 'dlk-chunk-title' }, item.docTitle || item.docPath),
            h('span', { className: 'dlk-chunk-meta' }, t('chunks.ordinal', { ordinal: item.ordinal + 1 })),
            h('span', { className: 'dlk-chunk-meta' }, t('chunks.lines', { start: item.lineStart, end: item.lineEnd }))),
          h('div', { className: 'dlk-chunk-body' },
            item.heading !== ''
              ? h('p', { className: 'dlk-chunk-heading' }, t('chunks.heading') + ' · ' + item.heading)
              : null,
            h('p', { className: 'dlk-chunk-path' }, item.docPath),
            h('pre', { className: 'dlk-chunk-content' }, item.content)))
      }

      function renderChunksTab() {
        const result = chunkResult.data
        const total = result === null ? 0 : result.total
        const pageCount = Math.max(1, Math.ceil(total / CHUNK_PAGE_SIZE))
        const loadingChunks = chunkResult.status === 'loading'
        let contents
        if (chunkResult.status === 'loading' && result === null) {
          contents = h('div', { className: 'dlk-loading dlk-loading-inline', role: 'status' },
            h(Spinner, null), h('span', null, t('chunks.loading')))
        } else if (chunkResult.status === 'error') {
          contents = h('div', { className: 'dlk-notice dlk-notice-error', role: 'alert' },
            h('span', { className: 'dlk-notice-icon' }, h(Icon, { name: 'warning', size: 16 })),
            h('span', { className: 'dlk-notice-text' }, t('chunks.failed', { message: chunkResult.error })))
        } else if (result === null) {
          contents = null
        } else if (result.total === 0) {
          const searching = chunkDoc !== '' || chunkCollection !== '' || debouncedChunkQuery.trim() !== ''
          contents = h('div', { className: 'dlk-empty dlk-chunks-empty' },
            h('span', { className: 'dlk-empty-icon' }, h(Icon, { name: 'search', size: 26 })),
            h('h3', { className: 'dlk-empty-title' }, t(searching ? 'chunks.noMatch' : 'chunks.empty')),
            searching ? null : h('p', { className: 'dlk-empty-text' }, t('chunks.emptyHint')))
        } else {
          contents = h('div', { className: 'dlk-chunk-list' }, result.items.map(renderChunkItem))
        }
        return h('div', {
          className: 'dlk-chunks',
          role: 'tabpanel',
          id: idPrefix + '-panel-chunks',
          'aria-labelledby': idPrefix + '-tab-chunks',
        },
        h('div', { className: 'dlk-chunk-toolbar' },
          h('div', { className: 'dlk-chunk-field' },
            h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-chunk-doc' }, t('chunks.file')),
            h('select', {
              id: idPrefix + '-chunk-doc',
              className: 'dlk-select',
              value: chunkDoc,
              onChange: function(event) {
                setChunkDoc(event.target.value)
                setChunkPage(0)
              },
            },
            h('option', { value: '' }, t('chunks.allDocs')),
            documents.map(function(doc) {
              return h('option', { key: doc.path, value: doc.path }, doc.path)
            }))),
          h('div', { className: 'dlk-chunk-field' },
            h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-chunk-collection' }, t('collection.filterLabel')),
            h('select', {
              id: idPrefix + '-chunk-collection',
              className: 'dlk-select',
              value: chunkCollection,
              onChange: function(event) {
                setChunkCollection(event.target.value)
                setChunkPage(0)
              },
            },
            h('option', { value: '' }, t('collection.all')),
            collections.map(function(collection) {
              return h('option', { key: collection, value: collection }, collection)
            }),
            h('option', { value: '__none__' }, t('collection.none')))),
          h('div', { className: 'dlk-chunk-field dlk-chunk-field-search' },
            h('label', { className: 'dlk-field-label', htmlFor: idPrefix + '-chunk-query' }, t('chunks.searchLabel')),
            h('input', {
              id: idPrefix + '-chunk-query',
              className: 'dlk-input dlk-search',
              type: 'search',
              value: chunkQuery,
              placeholder: t('chunks.searchPlaceholder'),
              onChange: function(event) {
                setChunkQuery(event.target.value)
                setChunkPage(0)
              },
            })),
          h('div', { className: 'dlk-chunk-total', role: 'status' },
            loadingChunks && result !== null ? h(Spinner, null) : null,
            h('span', null, t('chunks.count', { count: total })))),
        contents,
        result !== null && result.total > 0
          ? h('div', { className: 'dlk-pager' },
            h(Btn, {
              disabled: chunkPage <= 0 || loadingChunks,
              onClick: function() { setChunkPage(function(value) { return Math.max(0, value - 1) }) },
            }, t('chunks.prev')),
            h('span', { className: 'dlk-pager-info' }, t('chunks.page', { page: chunkPage + 1, pages: pageCount })),
            h(Btn, {
              disabled: chunkPage + 1 >= pageCount || loadingChunks,
              onClick: function() { setChunkPage(function(value) { return value + 1 }) },
            }, t('chunks.next')))
          : null)
      }

      function renderTabs() {
        const tabs = [
          { key: 'documents', label: t('tab.docs') },
          { key: 'chunks', label: t('tab.chunks') },
        ]
        return h('div', { className: 'dlk-tabs', role: 'tablist', 'aria-label': t('tabs.label') },
          tabs.map(function(item) {
            const selected = tab === item.key
            return h('button', {
              key: item.key,
              type: 'button',
              role: 'tab',
              id: idPrefix + '-tab-' + item.key,
              className: 'dlk-tab' + (selected ? ' dlk-tab-selected' : ''),
              'aria-selected': selected,
              'aria-controls': idPrefix + '-panel-' + item.key,
              tabIndex: selected ? 0 : -1,
              onClick: function() { setTab(item.key) },
              onKeyDown: onTabKeyDown,
            }, item.label)
          }))
      }

      function renderStorage() {
        return h('details', { className: 'dlk-storage' },
          h('summary', null, t('storage.title')),
          h('dl', { className: 'dlk-storage-list' },
            h('div', null, h('dt', null, t('storage.docsDir')), h('dd', null, h('code', null, data.docsDir))),
            h('div', null, h('dt', null, t('storage.index')), h('dd', null, h('code', null, data.dbPath))),
            h('div', null, h('dt', null, t('storage.settings')), h('dd', null, h('code', null, data.settingsFile)))),
          h('p', { className: 'dlk-hint' }, t('storage.hint')))
      }

      function renderModal() {
        if (modal === null) return null
        if (modal.type === 'reindex') {
          const params = modal.params
          const embedding = data !== null ? data.embedding : { configured: false }
          const pending = data === null ? 0 : data.counts.changed + data.counts.new + data.counts.error
          return h(Modal, { title: t('reindex.title'), onClose: closeModal },
            h('p', { className: 'dlk-modal-text' }, embedding.configured
              ? t('reindex.bodyWithEmbedding', { maxChars: params.maxChars, overlapChars: params.overlapChars, model: embedding.model })
              : t('reindex.bodyNoEmbedding', { maxChars: params.maxChars, overlapChars: params.overlapChars })),
            h('dl', { className: 'dlk-modal-list' },
              h('div', null, h('dt', null, t('detail.params')), h('dd', null, t('reindex.param', { maxChars: params.maxChars, overlapChars: params.overlapChars }))),
              h('div', null, h('dt', null, t('reindex.strategy')), h('dd', null, params.strategy === 'sliding' ? t('detail.strategySliding') : t('detail.strategyHeadings'))),
              h('div', null, h('dt', null, t('reindex.embedding')), h('dd', null, embedding.configured ? embedding.model : t('reindex.embeddingNone'))),
              pending > 0 ? h('div', null, h('dt', null, ''), h('dd', null, t('reindex.pending', { count: pending }))) : null),
            embedding.configured
              ? h('p', { className: 'dlk-modal-warning' },
                h(Icon, { name: 'warning', size: 14 }),
                h('span', null, t('reindex.warningCloud')
                  + (embedding.apiKeyEnv !== null && !embedding.apiKeyPresent
                    ? ' ' + t('summary.apiKeyMissing', { env: embedding.apiKeyEnv }) : '')))
              : null,
            data.ocr?.configured
              ? h('p', { className: 'dlk-modal-warning' },
                h(Icon, { name: 'warning', size: 14 }),
                h('span', null, t('reindex.warningVision', { model: data.ocr.model })))
              : null,
            h('div', { className: 'dlk-modal-actions' },
              h(Btn, { disabled: busy !== null, 'data-autofocus': 'true', onClick: closeModal }, t('reindex.cancel')),
              h(Btn, {
                variant: 'primary',
                disabled: busy !== null,
                onClick: confirmReindex,
              }, busy === 'reindex' ? t('reindex.starting') : t('reindex.confirm'))))
        }
        if (modal.type === 'sync') {
          const params = modal.params
          const counts = data === null ? null : data.counts
          const embedding = data !== null ? data.embedding : { configured: false }
          return h(Modal, { title: t('sync.title'), onClose: closeModal },
            h('p', { className: 'dlk-modal-text' }, t('sync.body')),
            counts === null
              ? null
              : h('p', { className: 'dlk-modal-text' },
                t('sync.counts', {
                  added: counts.new,
                  changed: counts.changed,
                  error: counts.error,
                  missing: counts.missing,
                })),
            h('dl', { className: 'dlk-modal-list' },
              h('div', null, h('dt', null, t('detail.params')), h('dd', null, t('reindex.param', { maxChars: params.maxChars, overlapChars: params.overlapChars }))),
              h('div', null, h('dt', null, t('reindex.strategy')), h('dd', null, params.strategy === 'sliding' ? t('detail.strategySliding') : t('detail.strategyHeadings'))),
              h('div', null, h('dt', null, t('reindex.embedding')), h('dd', null, embedding.configured ? embedding.model : t('reindex.embeddingNone')))),
            embedding.configured
              ? h('p', { className: 'dlk-modal-warning' },
                h(Icon, { name: 'warning', size: 14 }),
                h('span', null, t('reindex.warningCloud')))
              : null,
            data?.ocr?.configured
              ? h('p', { className: 'dlk-modal-warning' },
                h(Icon, { name: 'warning', size: 14 }),
                h('span', null, t('reindex.warningVision', { model: data.ocr.model })))
              : null,
            h('div', { className: 'dlk-modal-actions' },
              h(Btn, { disabled: busy !== null, 'data-autofocus': 'true', onClick: closeModal }, t('reindex.cancel')),
              h(Btn, {
                variant: 'primary',
                disabled: busy !== null,
                onClick: confirmSync,
              }, busy === 'sync' ? t('sync.starting') : t('sync.confirm'))))
        }
        if (modal.type === 'updateDoc') {
          const embedding = data !== null ? data.embedding : { configured: false }
          let params = null
          try {
            params = readParams()
          } catch {
            params = null
          }
          return h(Modal, { title: t('detail.updateTitle'), onClose: closeModal },
            h('p', { className: 'dlk-modal-text' }, t('detail.updateBody', { name: modal.name })),
            params === null
              ? null
              : h('dl', { className: 'dlk-modal-list' },
                h('div', null, h('dt', null, t('detail.params')), h('dd', null, t('reindex.param', { maxChars: params.maxChars, overlapChars: params.overlapChars }))),
                h('div', null, h('dt', null, t('reindex.strategy')), h('dd', null, params.strategy === 'sliding' ? t('detail.strategySliding') : t('detail.strategyHeadings'))),
                h('div', null, h('dt', null, t('reindex.embedding')), h('dd', null, embedding.configured ? embedding.model : t('reindex.embeddingNone')))),
            embedding.configured
              ? h('p', { className: 'dlk-modal-warning' },
                h(Icon, { name: 'warning', size: 14 }),
                h('span', null, t('reindex.warningCloud')
                  + (embedding.apiKeyEnv !== null && !embedding.apiKeyPresent
                    ? ' ' + t('summary.apiKeyMissing', { env: embedding.apiKeyEnv }) : '')))
              : null,
            data.ocr?.configured
              ? h('p', { className: 'dlk-modal-warning' },
                h(Icon, { name: 'warning', size: 14 }),
                h('span', null, t('reindex.warningVision', { model: data.ocr.model })))
              : null,
            h('div', { className: 'dlk-modal-actions' },
              h(Btn, { disabled: busy !== null, 'data-autofocus': 'true', onClick: closeModal }, t('reindex.cancel')),
              h(Btn, {
                variant: 'primary',
                disabled: busy !== null,
                onClick: confirmUpdateDoc,
              }, busy === 'updateDoc' ? t('detail.updating') : t('detail.updateConfirm'))))
        }
        if (modal.type === 'deleteDoc') {
          return h(Modal, { title: t('docs.deleteTitle', { name: modal.name }), onClose: closeModal },
            h('p', { className: 'dlk-modal-text' }, modal.missing ? t('docs.deleteMissingBody') : t('docs.deleteBody')),
            h('div', { className: 'dlk-modal-actions' },
              h(Btn, { disabled: busy !== null, 'data-autofocus': 'true', onClick: closeModal }, t('reindex.cancel')),
              h(Btn, {
                variant: 'danger',
                disabled: busy !== null,
                onClick: confirmDeleteDoc,
              }, busy === 'deleteDoc'
                ? t('docs.deleting')
                : t(modal.missing ? 'docs.deleteIndexEntryConfirm' : 'docs.deleteConfirm'))))
        }
        if (modal.type === 'deleteIndex') {
          return h(Modal, { title: t('deleteIndex.title'), onClose: closeModal },
            h('p', { className: 'dlk-modal-text' }, t('deleteIndex.body')),
            h('div', { className: 'dlk-modal-actions' },
              h(Btn, { disabled: busy !== null, 'data-autofocus': 'true', onClick: closeModal }, t('deleteIndex.cancel')),
              h(Btn, {
                variant: 'danger',
                disabled: busy !== null,
                onClick: confirmDeleteIndex,
              }, busy === 'deleteIndex' ? t('deleteIndex.deleting') : t('deleteIndex.confirm'))))
        }
        if (modal.type === 'overwrite') {
          return h(Modal, { title: t('upload.existsTitle'), onClose: closeModal },
            h('p', { className: 'dlk-modal-text' }, t('upload.existsBody')),
            h('ul', { className: 'dlk-modal-filelist' },
              modal.files.map(function(file, index) { return h('li', { key: index }, file.name) })),
            h('div', { className: 'dlk-modal-actions' },
              h(Btn, { 'data-autofocus': 'true', onClick: closeModal }, t('reindex.cancel')),
              h(Btn, { variant: 'primary', onClick: confirmOverwrite }, t('upload.overwrite'))))
        }
        return null
      }

      let body
      if (data === null && loading) body = renderLoading()
      else if (data === null) body = renderLoadError()
      else {
        body = [
          h('div', { key: 'overview', className: 'dlk-overview' },
            renderSummary(), renderIndexError(), renderToolbar(), renderJob(), renderLastWarnings()),
          h('div', { key: 'content' },
            renderTabs(),
            tab === 'documents' ? renderDocTab() : renderChunksTab(),
            renderStorage()),
        ]
      }

      return h('div', { ref: pageRef, className: 'dlk-page' },
        h('style', null, CSS),
        h('div', { className: 'dlk-inner' },
          renderHeader(),
          renderNotice(),
          data !== null ? renderLoadError() : null,
          body),
        // The modal is outside the query container: its fixed backdrop must
        // resolve against the viewport, not `.dlk-inner`'s containment box.
        renderModal())
    }

    const CSS = `
      .dlk-page {
        height: 100%;
        overflow-y: auto;
        box-sizing: border-box;
        color: var(--dsw-alias-label-primary);
        padding: 0 clamp(16px, 4vw, 40px);
      }
      .dlk-inner {
        max-width: 1080px;
        margin: 0 auto;
        padding-bottom: 40px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        font-size: 13px;
        line-height: 20px;
        container-type: inline-size;
        container-name: dlkpage;
      }
      .dlk-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px));
      }
      .dlk-head-main { min-width: 0; }
      .dlk-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; }
      .dlk-subtitle { margin: 4px 0 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
      .dlk-head-actions { flex: none; display: flex; gap: 8px; }
      .dlk-loading { display: flex; align-items: center; gap: 8px; padding: 14px 0; color: var(--dsw-alias-label-secondary); }
      .dlk-loading-inline { padding: 6px 0; }
      .dlk-spinner {
        display: inline-block; width: 14px; height: 14px; flex: none;
        box-sizing: border-box;
        border-radius: 50%;
        border: 2px solid var(--dsw-alias-border-l2);
        border-top-color: var(--dsw-alias-brand-primary);
        animation: dlk-spin 900ms linear infinite;
      }
      @keyframes dlk-spin { to { transform: rotate(360deg); } }
      @media (prefers-reduced-motion: reduce) { .dlk-spinner { animation-duration: 3s; } }
      .dlk-btn {
        appearance: none; font: inherit; font-size: 13px; line-height: 18px;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
        box-sizing: border-box; height: 30px; padding: 0 12px;
        border: 0.5px solid var(--dsw-alias-border-l2);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        cursor: pointer;
        white-space: nowrap;
      }
      .dlk-btn:disabled { cursor: default; opacity: 0.45; }
      .dlk-btn:focus-visible, .dlk-input:focus-visible, .dlk-select:focus-visible, .dlk-textarea:focus-visible,
      .dlk-doc:focus-visible, .dlk-tab:focus-visible, .dlk-dropzone:focus-visible,
      .dlk-chunk-summary:focus-visible, .dlk-storage summary:focus-visible,
      .dlk-notice-close:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .dlk-btn-primary { background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); border-color: transparent; }
      .dlk-btn-ghost { background: transparent; border-color: transparent; color: var(--dsw-alias-label-secondary); }
      .dlk-btn-danger { color: var(--dsw-alias-state-error-primary); }
      @media (hover: hover) {
        .dlk-btn:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); }
        .dlk-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-brand-primary); opacity: 0.88; }
        .dlk-btn-ghost:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
        .dlk-doc:hover { background: var(--dsw-alias-bg-layer-2); }
        .dlk-tab:hover { color: var(--dsw-alias-label-primary); }
        .dlk-dropzone:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); }
      }
      .dlk-notice {
        display: flex; align-items: flex-start; gap: 8px;
        box-sizing: border-box; padding: 8px 12px;
        border: 0.5px solid var(--dsw-alias-border-l2);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font-size: 13px; line-height: 20px;
      }
      .dlk-notice-text { flex: 1; min-width: 0; white-space: pre-line; overflow-wrap: anywhere; }
      .dlk-notice-icon { flex: none; display: inline-flex; align-items: center; margin-top: 2px; color: var(--dsw-alias-label-secondary); }
      .dlk-notice-error { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent); }
      .dlk-notice-error .dlk-notice-icon { color: var(--dsw-alias-state-error-primary); }
      .dlk-notice-success .dlk-notice-icon { color: var(--dsw-alias-state-success-primary); }
      .dlk-notice-info .dlk-notice-icon { color: var(--dsw-alias-label-secondary); }
      .dlk-notice-close { appearance: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); padding: 2px; cursor: pointer; flex: none; display: inline-flex; }
      .dlk-summary { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
      .dlk-overview { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
      .dlk-stat { box-sizing: border-box; padding: 12px 14px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); min-width: 0; }
      .dlk-stat-label { font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
      .dlk-stat-value { font-size: 20px; line-height: 28px; font-weight: 500; overflow-wrap: anywhere; }
      .dlk-stat-value.dlk-stat-model { font-size: 15px; line-height: 24px; }
      .dlk-stat-sub { margin-top: 2px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .dlk-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; }
      .dlk-location { display: flex; align-items: center; gap: 8px; min-width: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dlk-location-label { flex: none; }
      .dlk-path { font-size: 12px; overflow-wrap: anywhere; }
      .dlk-autosync { display: inline-flex; align-items: center; gap: 5px; flex: none; cursor: pointer; white-space: nowrap; }
      .dlk-autosync input { margin: 0; }
      .dlk-collection-select { max-width: 150px; height: 28px; font-size: 12px; }
      .dlk-toolbar-actions { display: flex; flex-wrap: wrap; gap: 8px; }
      .dlk-warnings, .dlk-storage, .dlk-inline-warnings { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dlk-warnings > summary, .dlk-storage > summary, .dlk-inline-warnings > summary { cursor: pointer; color: var(--dsw-alias-label-secondary); }
      .dlk-warning-list { margin: 6px 0 0; padding-left: 20px; white-space: pre-wrap; overflow-wrap: anywhere; }
      .dlk-warning-list li { margin: 2px 0; }
      .dlk-tabs { display: flex; align-items: center; gap: 2px; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
      .dlk-tab {
        appearance: none; border: 0; background: transparent; font: inherit; font-size: 13px; line-height: 20px;
        color: var(--dsw-alias-label-secondary); padding: 8px 12px; margin-bottom: -0.5px;
        border-bottom: 2px solid transparent; cursor: pointer;
      }
      .dlk-tab-selected { color: var(--dsw-alias-label-primary); border-bottom-color: var(--dsw-alias-brand-primary); }
      .dlk-docs { display: grid; grid-template-columns: minmax(260px, 330px) minmax(0, 1fr); gap: 16px; align-items: start; }
      .dlk-doclist { min-width: 0; display: flex; flex-direction: column; gap: 12px; }
      .dlk-upload { display: flex; flex-direction: column; gap: 4px; }
      .dlk-dropzone {
        appearance: none; font: inherit; width: 100%; box-sizing: border-box;
        display: flex; flex-direction: column; align-items: center; gap: 4px;
        padding: 14px 12px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); cursor: pointer; text-align: center;
      }
      .dlk-dropzone:disabled { cursor: default; opacity: 0.55; }
      .dlk-dropzone-active { border-color: var(--dsw-alias-brand-primary); }
      .dlk-drop-icon { display: inline-flex; color: var(--dsw-alias-label-secondary); }
      .dlk-drop-title { font-size: 13px; line-height: 20px; }
      .dlk-drop-hint { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dlk-upload-formats { margin: 0; }
      .dlk-file-input { display: none; }
      .dlk-list-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
      .dlk-section-title { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; }
      .dlk-list-count { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dlk-doc-list { display: flex; flex-direction: column; gap: 2px; max-height: 62vh; overflow-y: auto; padding-right: 2px; }
      .dlk-doc {
        appearance: none; font: inherit; width: 100%; box-sizing: border-box;
        display: flex; align-items: center; gap: 8px; text-align: left;
        padding: 7px 8px; border: 0.5px solid transparent; border-radius: 8px;
        background: transparent; color: var(--dsw-alias-label-primary); cursor: pointer;
      }
      .dlk-doc-selected { background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l2); }
      .dlk-doc-icon { flex: none; display: inline-flex; color: var(--dsw-alias-label-secondary); }
      .dlk-doc-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
      .dlk-doc-name { font-size: 13px; line-height: 18px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .dlk-doc-meta { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .dlk-badge {
        display: inline-flex; align-items: center; gap: 4px; flex: none; white-space: nowrap;
        height: 18px; padding: 0 6px; box-sizing: border-box;
        border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px;
        font-size: 10px; line-height: 16px; color: var(--dsw-alias-label-secondary);
      }
      .dlk-badge-dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; flex: none; }
      .dlk-badge[data-tone="success"] { color: var(--dsw-alias-state-success-primary); }
      .dlk-badge[data-tone="warn"] { color: var(--dsw-alias-state-warn-primary); }
      .dlk-badge[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }
      .dlk-badge[data-tone="idle"] { color: var(--dsw-alias-state-idle-primary); }
      .dlk-empty {
        box-sizing: border-box; padding: 28px 20px; border: 0.5px dashed var(--dsw-alias-border-l2); border-radius: 10px;
        display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center;
        color: var(--dsw-alias-label-secondary);
      }
      .dlk-empty-icon { display: inline-flex; color: var(--dsw-alias-label-secondary); }
      .dlk-empty-title { margin: 0; font-size: 14px; line-height: 22px; font-weight: 500; color: var(--dsw-alias-label-primary); }
      .dlk-empty-text { margin: 0; font-size: 12px; line-height: 18px; max-width: 380px; }
      .dlk-doclist-empty { padding: 18px 10px; }
      .dlk-detail { min-width: 0; }
      .dlk-detail-empty { color: var(--dsw-alias-label-secondary); }
      .dlk-detail-card { box-sizing: border-box; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); padding: 16px; display: flex; flex-direction: column; gap: 12px; }
      .dlk-detail-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
      .dlk-detail-main { min-width: 0; }
      .dlk-detail-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; overflow-wrap: anywhere; }
      .dlk-detail-path { margin: 2px 0 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .dlk-issue { margin: 0; display: flex; align-items: flex-start; gap: 6px; color: var(--dsw-alias-state-warn-primary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
      .dlk-issue svg { flex: none; margin-top: 2px; }
      .dlk-facts { display: flex; flex-wrap: wrap; gap: 6px 20px; margin: 0; padding: 0; }
      .dlk-fact { display: flex; align-items: baseline; gap: 6px; font-size: 12px; line-height: 18px; }
      .dlk-fact dt { color: var(--dsw-alias-label-secondary); }
      .dlk-fact dd { margin: 0; color: var(--dsw-alias-label-primary); }
      .dlk-callout { display: flex; flex-direction: column; gap: 8px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dlk-callout p { margin: 0; }
      .dlk-section { display: flex; flex-direction: column; gap: 10px; border-top: 0.5px solid var(--dsw-alias-border-l2); padding-top: 12px; }
      .dlk-section-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }
      .dlk-section-title { font-size: 14px; line-height: 22px; font-weight: 500; }
      .dlk-section-note { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dlk-param-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
      .dlk-plan { display: flex; flex-direction: column; gap: 6px; }
      .dlk-textarea {
        font: inherit; font-size: 13px; line-height: 18px; box-sizing: border-box; width: 100%;
        min-height: 52px; padding: 6px 8px; resize: vertical;
        border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 7px;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
      }
      .dlk-textarea:disabled { opacity: 0.55; }
      .dlk-plan-explanation { flex: 1 1 220px; min-width: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .dlk-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .dlk-field-label { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dlk-input, .dlk-select {
        font: inherit; font-size: 13px; line-height: 18px;
        box-sizing: border-box; width: 100%; height: 30px; padding: 4px 8px;
        border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 7px;
        background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
      }
      .dlk-input:disabled, .dlk-select:disabled { opacity: 0.55; }
      .dlk-hint { margin: 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .dlk-actions-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
      .dlk-preview-result { display: flex; flex-direction: column; gap: 8px; }
      .dlk-preview-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; }
      .dlk-preview-title { margin: 0; font-size: 13px; line-height: 20px; font-weight: 500; }
      .dlk-chip { display: inline-flex; align-items: center; height: 20px; padding: 0 7px; border-radius: 999px; border: 0.5px solid var(--dsw-alias-border-l2); font-size: 11px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .dlk-preview-chunks { display: flex; flex-direction: column; gap: 8px; }
      .dlk-preview-chunk { border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-base); overflow: hidden; }
      .dlk-preview-chunk-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding: 7px 10px; cursor: pointer; list-style: none; }
      .dlk-preview-chunk-head::-webkit-details-marker { display: none; }
      .dlk-preview-chunk-head::after { content: '▸'; margin-left: auto; color: var(--dsw-alias-label-secondary); }
      .dlk-preview-chunk[open] > .dlk-preview-chunk-head::after { content: '▾'; }
      @media (hover: hover) {
        .dlk-preview-chunk-head:hover { background: var(--dsw-alias-bg-layer-2); }
      }
      .dlk-chunk-index { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .dlk-chunk-heading { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
      .dlk-chunk-meta { font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .dlk-chunk-content { margin: 0; padding: 8px 10px 10px; white-space: pre-wrap; overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; line-height: 19px; color: var(--dsw-alias-label-primary); max-height: 260px; overflow: auto; }
      .dlk-chunks { display: flex; flex-direction: column; gap: 12px; }
      .dlk-chunk-toolbar { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 10px 12px; }
      .dlk-chunk-field { display: flex; flex-direction: column; gap: 4px; flex: 0 1 260px; min-width: 160px; }
      .dlk-chunk-field-search { flex: 1 1 260px; }
      .dlk-chunk-total { display: inline-flex; align-items: center; gap: 6px; margin-left: auto; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); white-space: nowrap; }
      .dlk-chunk-list { display: flex; flex-direction: column; gap: 6px; }
      .dlk-chunk-item { border: 0.5px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
      .dlk-chunk-summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; padding: 8px 10px; cursor: pointer; font-size: 12px; line-height: 18px; }
      .dlk-chunk-summary::after { content: '▸'; margin-left: auto; color: var(--dsw-alias-label-secondary); }
      .dlk-chunk-item[open] .dlk-chunk-summary::after { content: '▾'; }
      .dlk-chunk-title { font-weight: 500; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
      .dlk-chunk-body { padding: 0 10px 10px; display: flex; flex-direction: column; gap: 4px; }
      .dlk-chunk-path { margin: 0; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
      .dlk-pager { display: flex; align-items: center; justify-content: center; gap: 10px; }
      .dlk-pager-info { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
      .dlk-chunks-empty { padding: 24px 12px; }
      .dlk-storage { border-top: 0.5px solid var(--dsw-alias-border-l2); padding-top: 10px; }
      .dlk-storage-list { margin: 8px 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
      .dlk-storage-list div { display: flex; flex-wrap: wrap; gap: 2px 8px; }
      .dlk-storage-list dt { flex: none; }
      .dlk-storage-list dd { margin: 0; min-width: 0; overflow-wrap: anywhere; }
      .dlk-modal-backdrop { position: fixed; inset: 0; z-index: 10000; background: var(--dsw-alias-bg-mask-1); display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; }
      .dlk-modal { width: 100%; max-width: 520px; max-height: calc(100vh - 48px); overflow: auto; box-sizing: border-box; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 14px; background: var(--dsw-alias-bg-overlay); color: var(--dsw-alias-label-primary); box-shadow: 0 16px 48px var(--dsw-alias-bg-mask-1); padding: 20px; display: flex; flex-direction: column; gap: 12px; }
      .dlk-modal:focus { outline: none; }
      .dlk-modal-title { margin: 0; font-size: 16px; line-height: 24px; font-weight: 500; }
      .dlk-modal-body { display: flex; flex-direction: column; gap: 12px; }
      .dlk-modal-text { margin: 0; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
      .dlk-modal-list { margin: 0; display: flex; flex-direction: column; gap: 4px; font-size: 12px; line-height: 18px; }
      .dlk-modal-list div { display: flex; gap: 8px; }
      .dlk-modal-list dt { flex: none; color: var(--dsw-alias-label-secondary); }
      .dlk-modal-list dd { margin: 0; color: var(--dsw-alias-label-primary); overflow-wrap: anywhere; }
      .dlk-modal-warning { margin: 0; display: flex; align-items: flex-start; gap: 6px; font-size: 12px; line-height: 18px; color: var(--dsw-alias-state-warn-primary); }
      .dlk-modal-warning svg { flex: none; margin-top: 2px; }
      .dlk-modal-filelist { margin: 0; padding-left: 20px; font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
      .dlk-modal-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 4px; }
      @container dlkpage (max-width: 780px) {
        .dlk-summary { grid-template-columns: 1fr; }
        .dlk-docs { grid-template-columns: 1fr; }
        .dlk-doc-list { max-height: 38vh; }
      }
      @media (max-width: 760px) {
        .dlk-summary { grid-template-columns: 1fr; }
        .dlk-docs { grid-template-columns: 1fr; }
        .dlk-param-grid { grid-template-columns: 1fr; }
        .dlk-head { flex-direction: column; }
      }
      @media (pointer: coarse) {
        .dlk-input, .dlk-select { font-size: 16px; }
      }
    `

    return {
      inject: ['slots', 'locale', 'layout'],
      apply(ctx) {
        ctx.effect(function() {
          return ctx.locale.register(NS, { zh, en })
        }, 'dsh-local-knowledge: dictionaries')

        const t = ctx.locale.bind(NS)

        ctx.effect(function() {
          return function() {
            try {
              if (ctx.layout && ctx.layout.panelInfo.getSnapshot().activePanelId === PANEL_ID) {
                ctx.layout.selectPanel(null)
              }
            } catch (error) {
              // The layout service may already be disposing; the main-slot
              // registry also clears a removed panel selection.
            }
          }
        }, 'dsh-local-knowledge: leave panel on unload')

        ctx.effect(function() {
          return ctx.slots.inject('main', function() {
            return ctx.slots.register({
              name: 'main',
              key: PANEL_ID,
              locale: NS,
            }, LocalKnowledgePage)
          })
        }, 'dsh-local-knowledge: main panel')

        ctx.effect(function() {
          return ctx.slots.inject('sidebar.panellist', function() {
            return ctx.slots.register({
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 20,
              label: function() { return t('panel') },
              locale: NS,
            }, KnowledgePanelIcon)
          })
        }, 'dsh-local-knowledge: sidebar entry')
      },
    }
  },
})
