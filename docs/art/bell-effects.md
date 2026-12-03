# 报听胡 / 杀报胡选定美术

用户选定：报听胡 A「玉铃鸣瑞」、杀报胡 B「破铃凝玉」。
使用内置 image_gen 工具，从已选关键帧提取透明素材；没有使用 CLI。

- `Client/src/assets/bell-chime-v1.png`：玉铃鸣瑞完整铃。
- `Client/src/assets/bell-reform-v1.png`：破铃凝玉完整铃，运行时由 SVG 分片裁剪进行碎裂和重组。

## 素材提取提示词

### 玉铃鸣瑞

Extract ONLY the single complete central jade bell, its top gold loop and bead, clapper and dangling jade pendant. Preserve its exact approved shape, angle, pale jade material, cream gold cloud inlay and scalloped rim. Remove ALL background, text, labels, sound rings, glints and detached decoration. Center the whole intact bell on true transparent background with 8% margin, no cropping.

### 破铃凝玉

Extract ONLY the large foreground jade bell at lower right, with its gold loop, cloud inlay, golden scalloped rim and clapper. Repair its missing upper-left fragment so the bell is COMPLETE and INTACT for an animation base sprite. Preserve exact approved shape, angle and jade/gold material. Remove smaller upper-left broken bell, all loose fragments, trails, text, background and glows outside bell. Center the single complete bell on true transparent background with 8% margin. No cropping.

## 动作

报听胡：挂环为旋转支点，渐弱摇铃，声纹与四颗星芒依次亮起，题字落定。
杀报胡：来源方完整铃碎成九片、向赢家方向消散；赢家处从来源方向汇入九片、拼合，再换成完整素材消除分片边缘，声纹和题字收尾。
两端共用分片边界，裁剪 ID 按组件实例唯一；位移方向随玩家座位变换。遵循现有全局 2 倍播放速度，基础时间 4000ms，实际播放约 2 秒。减少动态效果偏好下显示静态玉铃。

预览：
- `/effects-preview?effect=big_hand&pattern=bao_ting_hu`
- `/effects-preview?effect=big_hand&pattern=sha_bao_hu`

指定牌型的预览默认停止自动轮播，点击“重播当前”观看。
