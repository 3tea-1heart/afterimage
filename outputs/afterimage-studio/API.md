# AFTERIMAGE 程序与 AI 接口 v17

启动本机服务，并在浏览器的“设置”勾选“启用程序 / AI 自动化接口”后保存。编辑器必须保持打开。HTTP 服务仅监听 127.0.0.1；GitHub Pages / EXE 内部页面不运行这个 Node 服务，只保留页面内 API。

## 命令行

在项目根目录使用 Node.js：

```powershell
node tools/afterimage.mjs import "照片.png"
node tools/afterimage.mjs commands "commands.json"
node tools/afterimage.mjs project "作品.json"
node tools/afterimage.mjs png "成片.png"
```

CLI 从你明确指定的路径读取图片或命令文件。图片支持 PNG/JPEG/WebP，CLI 上限 14MB；导出 PNG 长边最多 2400px。会覆盖命令中明确指定的输出文件。CLI 从本机 work/local-api-session.json 读取短期令牌，不要提交或分享该文件。服务器重启后令牌更新；运行旧服务时需先重启服务再使用 v15 接口。

## 批量修图命令

`commands.json` 是最多100条命令的数组：

```json
[
  {"op":"addText","text":"PRIVATE PRESS","name":"标题"},
  {"op":"setCanvas","values":{"width":1200,"height":1200}},
  {"op":"addEffect","type":"rainfall","target":"all","params":{"amount":45,"count":100,"speed":1,"seed":23}}
]
```

| 操作 | 字段 |
| --- | --- |
| addImage | src 为内嵌 PNG/JPEG/WebP Data URL，可选 name |
| addAdjustment | type 为 grain/balance/curves/tone/levels 等效果，可选 params、above（在该图层上方插入）；曲线与色彩平衡初始为中性 |
| addText | text，可选 name；随后从返回的 layers 获得 id |
| setLayer | id、values；位置、尺寸、旋转、透明度、文字、颜色、字体、对齐、蒙版、timing、motion、keyframes、heals、paint、selection、quad、blend、player |
| removeLayer | id；同时删除该图层的效果；拒绝锁定层 |
| setCanvas | values：width、height、duration、background、transparent |
| addEffect | type、params，可选 target；默认选中图层，无选中项时整幅作品 |
| setObject | config；物件配置经 normalizeObjectConfig 规范化 |

`setLayer` 的字体值为 sans-serif / serif / monospace；所有数值遵守工程校验范围。任意命令失败，整批修改不提交。异步导入期间工程发生变化会拒绝提交，避免覆盖用户编辑。可以读取导出的工程查看图层 id 与完整参数结构。

## 页面接口

```js
const project = window.afterimage.getProject();
await window.afterimage.applyCommands([{op:'setLayer',id:project.layers[0].id,values:{rotation:8}}]);
await window.afterimage.importFile(file); // File / Blob
const png = await window.afterimage.exportPNG(); // Blob
```

同窗口、同源 postMessage 仍可用：请求 type=afterimage:commands，携带 requestId、commands；响应 type=afterimage:result，带 result 或 error。

## HTTP 协议

- `POST /api/jobs`：Bearer 令牌，body 为 `{op:"commands",commands:[...]}`、`{op:"project"}` 或 `{op:"png"}`；返回任务 id。
- `GET /api/jobs/:id`：相同 Bearer 令牌，返回 queued/running/done/failed 与 result/error。PNG result.data 为 Data URL。
- 待领取和执行中合计最多 100 项。创建后 60 秒无人领取即过期。领取后执行窗口为 5 分钟，完成或失败后最多保留最近 100 个结果，最长 5 分钟。CLI 最多等待 60 秒，已经领取的任务仍可能完成，重试前请核实工程。关闭 API 停止新领取，重启本机服务会清空队列。
- 请求体上限 80 MiB，超过返回 HTTP 413。状态查询省略命令原文，重复提交结果返回 409，过期返回 404。执行出错会返回 failed 和 error。
- 新增可用于 addEffect 的 splitprint（分区染色）、contours（等高线印相）、infrared（红外假色）及 caustics（水光映射）。参数范围见 [darkroom.js](dist/darkroom.js)。
- `/api/session` 仅供同源浏览器连接；外部程序通过本机 session 文件获取令牌。校验 Host / Origin，不开放 CORS。服务器没有任意本机路径读取接口，不执行传入脚本。
- 同一服务请仅打开一个启用 API 的编辑器窗口，避免任务被不同工程消费。

接口用于可信任的本机程序和 AI 工具。音频仍为会话资源，不写入工程或无声视频。本版不提供远程部署的账户/权限服务。


## V13 调整、修复与历史

```js
const before = afterimage.getProject();
await afterimage.applyCommands([
  {op:'addAdjustment',type:'grain',above:before.layers[0].id,params:{amount:18,speed:0}},
  {op:'addAdjustment',type:'curves',params:{mid:145}}
]);
const branches = afterimage.history(); // 返回树副本，节点快照采用素材别名
const tabs = afterimage.projects(); // 返回工程 id / 名称与当前工程
await afterimage.refreshPreview(); // 刷新当前预览，返回预览像素尺寸
```

调整图层作为 `layers` 中的 `type:'adjustment'` 存在，效果链 `target` 指向该图层 id，处理下方已合成画面。透明度控制强度，蒙版可限制区域；正常混合保持原有透明度。普通图片的图层效果仍在图层自身上处理。

图片 `heals` 是最多500个非破坏性修复点的数组。每点包括归一化源图 `x/y`、以源图长边归一化的半径 `r`、0–1 `strength`、`mode:'heal'|'clone'`、`auto:true|false`，手动取样时另带归一化 `sx/sy`。修复发生在调色/滤镜之前，预览、PNG和动态导出共用渲染器。处理长边最高4096；这是邻域补片与颜色融合，不是生成式内容识别消除。

工程JSON现在包含 `history:{tree,pool}`，保存所有保留的分支和命名节点；素材由别名去重复；当前画面已经包含的素材以 `{ref:[...字段路径]}` 复用，历史里独有的素材才在pool存入原始Data URL。它可能包含当前画面里已删除的历史图片。其他工程及“最近关闭”工程只进入本机工作区自动保存，不会被混进当前工程文件。内容编辑进入历史；面板切换、缩放视图等操作不占内容撤销步骤。

多个工程的历史、图像、物件设置与视图独立；打开文件会增加标签，关闭标签会保留到最近关闭。工作区存于同一浏览器来源的IndexedDB，清理浏览器数据会清除它；重要内容应另存工程文件。网页端最多同时打开100个工程，工程导入保持70MB上限，历史很多时文件会增大。

## V14 图层编辑扩展

`setLayer.values.quad` 是按左上/右上/右下/左下排列的4组归一化坐标，例如 `[[0.1,0.05],[0.95,0.1],[1,1],[0,0.9]]`。四边形必须凸且不可交叉，每个坐标范围−0.75至1.75；省略时保持原值。通过界面“复位透视”删除该字段。

`selection` 为 `{type:'rect'|'ellipse',x0,y0,x1,y1,invert:false}`，坐标为原图0至1。`paint` 为笔触数组，每项包含 `tool:'paint'|'erase'|'mosaic'`、`radius`（相对原图长边）、`hardness`、`opacity`、`color`、`block`、`points:[{x,y}]`，可附该笔触自己的selection。最多200笔、4096点/笔。

音乐组件保持image图层类型，增加 `player`，含title/artist/theme(cloud/charcoal/rose)/accent/progress/duration/volume/loop，可含内嵌audio。请读取界面创建的组件获取完整结构；音频最大约15MB，不支持HTTP URL。自动化接口仍需设置中明确启用；新字段沿用整批校验与失败回滚。

## V16 局部蒙版和区间

V16 引入以下字段。工程可含 `workArea`，其中 start、end 是秒数，位于总时长内，区间至少约 0.05 秒。在时间轴用 I / O 设置。用 setCanvas 更改总时长会清除区间。

setLayer 的 values 可写入 brushMask，以下例子会在图层中心遮去一个圆形区域。将 id 替换为目标图层的实际 id。

```json
[{"op":"setLayer","id":"layer-id","values":{"brushMask":{"invert":false,"disabled":false,"strokes":[{"mode":"hide","radius":0.12,"hardness":0.7,"opacity":1,"points":[{"x":0.5,"y":0.5}]}]}}}]
```

笔触 mode 为 hide 或 show，在反相前依序累积遮挡或恢复。x、y 是图层局部归一化坐标，radius 相对图层长边，硬度和不透明度取 0 至 1。最多 200 笔，每笔 1 至 4096 点。可设置 disabled 临时跳过蒙版。新的 addEffect 类型包括 mirage、fluted、tidal、auroraInk 和 orbitPress。

## V17 · 工程字段与兼容性

页面接口版本为 `17.1`，JSON 工程仍为 version 1。建议使用同版或新版编辑器。旧版无法识别下列新效果与笔触。

- 新效果 ID 有 `scanWeft`、`inkDrift`、`duskBits`、`riverLights` 和 `remap`。色卡用 `effect.map` 保存 1 至 8 对原色、目标色，例如 `[["#161821","#162856"],["#faf1e0","#fad795"]]`。
- 图片层 `filmstrip` 的 w、h、cols、count、length 分别表示帧宽高、列数、帧数和秒数。图片源是内嵌帧图集。选区含 feather，paint 新增 gradient、fill、clear。
- 文字可带 fontFamily、psFont、italic 和 weight。字体数据保留在本机，工程仅记名称。
- PSD、视频及其他格式转换从编辑器操作。HTTP / CLI 导出仍为 PNG。请参阅 [V17 操作指南](../V17.md)。

## V17.1 · 千禧电台

新处理为 discFoil、lostTV、toner。普通文字的 lettering 支持 chrome、laser、bubble、racer、wire、soleil，depth 取 0 至 28。矢量贴纸存为 shape 图层上的 decal 字段。AIZ 为带重复图片引用的 gzip 工程，通过编辑器打开，HTTP / CLI 保持现有接口。见[格式和实测说明](../V17.1.md)。
