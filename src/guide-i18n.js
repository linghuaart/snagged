/**
 * SNAGGED Editorial Guide Full Localization (ZH / JA / KO + Lossless SSR EN Snapshot)
 * Keeps SSR HTML in English for search engines while dynamically translating every
 * heading, table, product roadmap card, FAQ, and footer link into the active locale.
 */

let enSnapshot = null;

const GUIDE_TRANSLATIONS = {
  zh: {
    ariaLabel: 'SNAGGED 丝袜丹尼尔图鉴与 3D 织物物理指南',
    kicker: 'SNAGGED · 18+ 实时 3D 丝袜、蕾丝与短裙感官互动工坊',
    h1: 'SNAGGED — 指尖拉扯撕开 3D 水光黑丝、法式吊袜带与百褶短裙',
    leadHtml:
      '感受指尖将紧贴肌肤的 12D 水光油亮黑丝拉到崩断临界点的慢热张力——或者轻掀百褶短裙，瞥见半透尚蒂伊蕾丝、香槟金法式吊袜带金属扣与屈膝回弹的微妙颤动。SNAGGED 将上方实时 <strong>3D 撕丝袜、掀短裙与丝袜抽丝 ASMR 互动舞台</strong> 与下方 8D–60D 丹尼尔透肤图鉴合二为一。所有着色器、撕裂物理与实录拟音 100% 在本地浏览器运行，无需登录。',
    specs: [
      ['8D – 60D 实时透肤', '连续调节丹尼尔薄透度、次表面暖肤透光与油亮丝感高光'],
      ['32 处抽丝裂口', '黏弹性拉扯阈值、边缘卷边与纵向梯度抽丝着色器'],
      ['4 款腿型 · 3 种站姿', '经典、纤细、丰腴、健美四款线条，配髋膝联动微颤回弹'],
      ['0 上传 · MIT 开源', '100% 纯前端 Three.js WebGL 与本地音频；GitHub 源码公开'],
    ],
    denier: {
      kicker: '01 · 实时丹尼尔透肤对比',
      h2: '丝袜丹尼尔图鉴（8D 至 60D）— 在 3D 舞台实时试穿对比',
      introHtml:
        '丹尼尔（<strong>D</strong>）代表每 9,000 米尼龙丝线的克重。数字越小越轻薄透肤，越能勾勒暖色肌理与腿侧水光高光；数字越大越偏丝绒微透，抗勾丝与绷紧回弹也更强。点击下方任意一档，立即回到 3D 舞台切换对应丹尼尔实穿效果。',
      headers: ['丹尼尔档位', '风格分类', '透肤质感与高光表现', '抽丝敏感度', '推荐穿搭与场景', '3D 实穿'],
      rows: [
        [
          '<strong>8D – 12D</strong>',
          '超薄水光 / 液态油亮',
          '若隐若现的透亮薄纱，沿大腿高光脊线呈现利落各向异性水光丝感',
          '极高 — 稍微加快向外一扯就会瞬间崩裂并拉出细腻纵向抽丝',
          '晚宴氛围、水光油亮黑丝、夏日超薄透肤',
          '试穿 12D ↑',
        ],
        [
          '<strong>15D – 20D</strong>',
          '经典日常透肤',
          '正面透出温润肤色，轮廓边缘自然压暗形成高级菲涅尔立体过渡',
          '较高 — 拉扯时先形成饱满弹性圆锥，再利落撕开定向裂口',
          '通勤质感、法式吊袜带长筒袜、缎面防滑花边袜口',
          '试穿 20D ↑',
        ],
        [
          '<strong>30D</strong>',
          '日系半透氛围黑丝',
          '柔雾烟熏半透感，膝盖弯曲处过渡细腻，经典日系黑丝（黒タイツ）视效',
          '适中 — 可承托更深拉扯幅度与弹性绷紧，随后拉裂抽丝',
          '格纹百褶短裙、秋冬街头、绝对领域穿搭',
          '试穿 30D ↑',
        ],
        [
          '<strong>40D – 60D</strong>',
          '丝绒微透高密',
          '绵密哑光丝绒织感，仅在膝盖与拉紧受力峰顶微露暖色肤光',
          '较低 — 高丹尼尔韧性十足，松手时弹性回弹清脆利落',
          '冬日叠穿、酒红丝绒袜、驼色拉绒羊毛百褶裙',
          '试穿 45D ↑',
        ],
      ],
    },
    physics: {
      kicker: '02 · 实时织物与声学机制',
      h2: 'SNAGGED 如何模拟真实紧绷张力、屈膝微颤回弹与丝袜抽丝',
      intro:
        '静态写真与平面色卡永远无法展现薄透尼龙贴合曲线在受力时的微妙拉扯。SNAGGED 将四套实时 WebGL 与声学子系统同步联动，让每一次轻捏、慢拽与崩裂都像真实织物一样鲜活：',
      items: [
        '<strong>髋膝联动弹簧阻尼：</strong>拉扯单侧丝袜时，不再像木偶一样平移整具躯干，而是自然带动对应一侧髋部与膝盖轻微屈膝受力，同时保持腰胯从容优雅；丝线崩断的瞬间，自然余震还会传递到百褶裙摆。',
        '<strong>黏弹性拉速破损与 32 处解析裂口：</strong>慢拉会绷出修长弹性张力锥；突然向外猛扯会降低撕裂阈值，单腿最多撕出 16 处（双腿共 32 处）带卷边、断丝桥接与纵向渐细抽丝纹的实时裂口。',
        '<strong>双层各向异性水光着色与暗调阴影：</strong>自研 GLSL 片元着色器精细刻画菲涅尔边缘压暗、微针织闪烁、缎面袜口与法式吊袜带金属扣处的细腻勒肉压痕，以及掀起裙褶时克制迷人的内侧阴影。',
        '<strong>3-Take 实录布料 ASMR 与深夜蓝调爵士：</strong>按手部移动距离实时触发多轨实录布料摩擦拟音（薄尼龙揉搓、羊毛裙褶、棉质轻扫、弹性回弹与纤维撕裂声），并搭配撕裂前低通滤镜屏息收紧、破口瞬间豁然放开的声学张力。',
      ],
    },
    wardrobe: {
      kicker: '03 · 袜款材质、袜口与裙装目录',
      h2: '8 款精选丝袜织法、3 种袜口配件与 5 条百褶短裙',
      headers: ['分类', '内置款式', '光学与物理特征', '一键试穿'],
      rows: [
        [
          '<strong>丝袜织法（8 款）</strong>',
          '墨黑、珠光奶白、细网格渔网、白花蕾丝、焦糖透肉、竖条暗纹、水光油亮黑丝、暗夜酒红',
          '程序化微织物纹理、双瓣液态油亮高光、菲涅尔透肤轮廓渐变',
          '试穿蕾丝 ↑',
        ],
        [
          '<strong>袜口与吊袜带（3 种）</strong>',
          '无痕连裤袜、缎面防滑长筒袜口、四扣法式吊袜带',
          '真实大腿上缘软组织微勒压痕与香槟金金属卡扣光泽',
          '试穿吊袜带 ↑',
        ],
        [
          '<strong>百褶短裙（5 款）</strong>',
          '黑曜双杠学院裙、青灰格纹、红黑经典格纹、象牙白网球裙、驼色拉绒羊毛裙',
          '微风轻摆谐波、局部 2–3 褶克制掀裙约束与大腿回弹涟漪联动',
          '试穿驼色裙 ↑',
        ],
        [
          '<strong>腿型曲线与站姿</strong>',
          '经典编辑风、超模纤细、丰腴沙漏、健美紧致 · 端庄直立、微倾重心、内八含羞',
          'Catmull-Rom 柔顺解剖曲线实时重塑，丝袜与高光同步无缝贴合',
          '试穿丰腴腿型 ↑',
        ],
      ],
    },
    products: {
      kicker: '04 · SNAGGED 多国产品矩阵路线图',
      h2: '下一站地区专版与系列互动产品规划',
      introHtml:
        'SNAGGED 在 <strong>snagged.fogboard.com</strong> 上采用模块化 3D 互动架构。除了上方已经上线的旗舰丝袜与短裙互动工坊，我们正在针对不同国家审美偏好打造更多垂直专版与系列玩法：',
      cards: [
        [
          '已上线 · 旗舰版',
          'SNAGGED 旗舰互动工坊',
          '8 款丝袜织法、8D–60D 实时透肤调节、32 处抽丝物理、法式吊袜带、5 条百褶裙与 4 种腿型。',
          '回到上方体验 ↑',
        ],
        [
          '下一站 · 日本专版',
          'SNAGGED 东京 · 左右腿丹尼尔对比',
          '左右双腿不同丹尼尔同屏对比（如 20D vs 80D）、绝对领域过膝袜勒肉度滑杆与 JK 格纹图鉴。',
          '抢先体验日系搭配 ↑',
        ],
        [
          '规划中 · 韩国专版',
          'SNAGGED 首尔 · 水光黑丝与开衩裙',
          '高腰通勤包臀开衩裙（支持后开衩物理交互）搭配 8D–15D 高光泽水光黑丝与肉丝。',
          '抢先体验韩系搭配 ↑',
        ],
        [
          '规划中 · 暗房专版',
          'SNAGGED 暗房 · 后缝丝袜 ASMR',
          '复古古巴跟后缝丝袜、双耳立体声布料摩擦 ASMR 与 4K 暗房影棚机位预设。',
          '抢先体验暗房光影 ↑',
        ],
      ],
    },
    collab: {
      kicker: '05 · 品牌合作、开源致谢与咖啡支持',
      h2: '丝袜与服饰品牌合作、开源说明及请喝咖啡',
      leftTitle: '面向丝袜、连裤袜与短裙品牌',
      leftBody:
        '想让消费者在网页里亲手拉伸、近距离看透你的真实丹尼尔薄透度、独家蕾丝花纹或招牌百褶裙面料？欢迎联系定制联名 3D 试穿体验页或新品营销互动。',
      contactPrefix: '商务合作邮箱：',
      leftBtn: '打开合作表单与赞赏码',
      rightTitle: '开源代码与原作致谢',
      rightBodyHtml:
        'SNAGGED 的 3D 引擎、着色器与交互代码以 <strong>MIT 协议</strong> 开源在 <a href="https://github.com/linghuaart/snagged" target="_blank" rel="noopener noreferrer">github.com/linghuaart/snagged</a>。项目创意灵感与非商业演示所用实录布料音频致谢 <strong>play.liyue.io/filament/</strong>；全部 3D 几何体、GLSL 材质、屈膝物理、法式吊袜带与多语言界面均为从零独立重写，仓库内亦附带 MIT 程序化音频替换脚本。',
      rightBtn: '前往 GitHub 查看源码与致谢 →',
    },
    faq: {
      kicker: '06 · 常见问题',
      h2: '关于 SNAGGED 的常见疑问',
      items: [
        [
          'SNAGGED 是什么？3D 丝袜拉扯和撕裂是怎么实现的？',
          'SNAGGED 是一个开源 Three.js WebGL 实时互动工坊，在浏览器里以 60 FPS 本地模拟薄透丝袜、水光黑丝、法式吊袜带和百褶短裙。指尖捏住拖动会实时计算黏弹性张力、髋膝联动回弹、各向异性水光高光以及定向抽丝裂口。',
        ],
        [
          '8D、15D、20D、40D 和 60D 丝袜在视觉和手感上有什么区别？',
          '丹尼尔（D）衡量每 9,000 米尼龙丝的克重。8D–15D 是极薄水光透肤感，能清晰透出暖色调肌肤；20D–30D 是经典的日常透肤过渡，轮廓对比立体；40D–60D 则转为半哑光丝绒质感，抗抽丝与绷紧回弹明显更强。',
        ],
        [
          '怎样放大看细节，又怎样向下滚动查看丹尼尔图鉴？',
          '常规鼠标滚轮即可顺滑向下滚动浏览丹尼尔图鉴与技术百科；如果想在 3D 舞台上最高放大 8 倍观察蕾丝纹理或裂口，可以使用触控板双指捏合、按住 Ctrl/Cmd + 滚轮、按键盘 + / − 键，或在右下角设置中拖动缩放滑杆。',
        ],
        [
          'SNAGGED 会上传我的任何数据、摄像头画面或截图吗？',
          '完全不会。每一帧 WebGL 渲染、物理计算、本地音频播放以及 4:5 / 9:16 分享卡片导出均 100% 在你的设备本地完成，零上传、免登录。',
        ],
        [
          'SNAGGED 是开源项目吗？灵感和音频来自哪里？',
          '是的，核心 3D 与界面代码基于 MIT 协议开源在 GitHub（github.com/linghuaart/snagged）。整体创意及当前非商业演示中的布料实录拟音与氛围爵士乐致谢 play.liyue.io/filament/；所有 3D 模型、GLSL 着色器、屈膝物理、四款腿型、三种站姿与法式吊袜带均为独立重写，仓库亦内置 MIT 程序化音频生成脚本。',
        ],
        [
          '为什么菜单里会标注 18+ 内容声明？',
          'SNAGGED 不包含任何露骨裸露或色情内容，但因为 3D 艺术展示涵盖水光薄透黑丝、半透蕾丝与法式吊袜带及暗调影棚光影，因此严格面向年满 18 周岁的成年用户。',
        ],
        [
          '丝袜、内衣或学院裙装品牌如何与 SNAGGED 合作？',
          '欢迎直接发送邮件至 linghuavip@gmail.com，或点击页面中的「品牌合作」入口，我们可以为品牌定制专属丹尼尔质感、独家花纹与联名互动试穿页。',
        ],
        [
          '可以把我调好的丝袜、丹尼尔、短裙和光影分享给朋友吗？',
          '可以！点击右上角「分享」按钮即可复制专属搭配直达链接（自动还原你的袜款、丹尼尔、裙装、配件、腿型、站姿与灯光），还能一键导出 1080×1350（4:5）或 1080×1920（9:16）高清品牌卡片。',
        ],
      ],
    },
    footer: {
      tagline: '· 开源 3D 丝袜互动与材质物理实验室',
      backTop: '回到 3D 舞台 ↑',
      collab: '品牌合作',
      coffee: '请喝咖啡',
      adult: '18+ 声明与致谢',
      github: 'GitHub',
      privacy: '隐私政策',
      terms: '使用条款',
    },
  },

  ja: {
    ariaLabel: 'SNAGGED デニール比較図鑑＆3Dファブリック物理ガイド',
    kicker: 'SNAGGED · 18+ 3Dシアータイツ・レース＆スカート体感スタジオ',
    h1: 'SNAGGED — 指先で伸ばして破る3D艶黒タイツ・ガーター＆プリーツスカート',
    leadHtml:
      '肌に吸い付く12D艶光沢ブラックタイツを破断寸前まで引き伸ばすスリル——そしてプリーツスカートをそっとめくった先に覗く半透明レース、シャンパンゴールドのフレンチガーター金具、膝のわずかな震え。SNAGGEDは上部のリアルタイム<strong>3D黒タイツ破り・スカートめくり・ナイロンASMRステージ</strong>と、下部の8D〜60Dデニール透け感図鑑を融合したスタジオです。すべてブラウザ内で100%ローカル動作、ログイン不要。',
    specs: [
      ['8D – 60D リアルタイム透過', 'デニールの透け感・肌の温もり・艶光沢ハイライトを連続調整'],
      ['最大32箇所の伝線・破れ', '引っ張り速度に応じた破断判定・縁の丸まり・縦伝線シェーダー'],
      ['4種の脚ライン・3ポーズ', '王道・スレンダー・グラマラス・スポーティ＋股関節と膝の連動反動'],
      ['アップロード0・MIT公開', '100%クライアント側WebGL＆ローカル音声・GitHub公開'],
    ],
    denier: {
      kicker: '01 · インタラクティブ デニール比較',
      h2: '黒タイツ・ストッキング デニール図鑑（8D〜60D）— 3Dで即座に比較',
      introHtml:
        'デニール（<strong>D</strong>）は糸9,000メートルあたりのグラム数です。数値が小さいほど繊細に肌が透けて艶やかな光沢が際立ち、大きいほどベルベット調の濃密さと伝線耐性が高まります。下の行をクリックすると、そのまま3Dステージで該当デニールを試せます。',
      headers: ['デニール', '質感カテゴリ', '透け感と光沢の表情', '伝線・破れやすさ', 'おすすめコーデ＆用途', '3D試着'],
      rows: [
        [
          '<strong>8D – 12D</strong>',
          '極薄シアー / 艶光沢',
          '濡れたような透明ベール。太ももの稜線に沿って鋭い異方性シルキーハイライト',
          '非常に高い — 素早く外側へ引くと瞬時に繊細な縦伝線が発生',
          'イブニング演出、濡れ艶ブラックナイロン、夏用極薄シアー',
          '12Dを試す ↑',
        ],
        [
          '<strong>15D – 20D</strong>',
          '王道シアー透け感',
          '正面は暖かな素肌感、輪郭はフレネル効果で引き締まる立体グラデーション',
          '高め — 伸縮コーンを作ったあと、心地よい手応えで裂けて伝線',
          'オフィススタイル、フレンチガーター、サテン留めニーハイ',
          '20Dを試す ↑',
        ],
        [
          '<strong>30D</strong>',
          'セミシアー黒タイツ',
          '柔らかなスモーキーベールと滑らかな膝の陰影。王道の日本風黒タイツ質感',
          '中程度 — 深い引っ張りテンションを保ってから裂ける粘り感',
          'タータンチェックプリーツ、秋冬ストリート、絶対領域コーデ',
          '30Dを試す ↑',
        ],
        [
          '<strong>40D – 60D</strong>',
          'セミオペーク・ベルベット',
          '濃密なマットベルベット織り。膝の張り出した部分だけほんのり肌が透ける',
          '低め — 高デニールの高い弾力と柔らかな跳ね返り',
          '冬レイヤード、バーガンディタイツ、起毛ウールプリーツ',
          '45Dを試す ↑',
        ],
      ],
    },
    physics: {
      kicker: '02 · リアルタイム織物＆音響シミュレーション',
      h2: 'SNAGGEDが再現するリアルな伸縮テンション・膝の反動・縦伝線',
      intro:
        '静止画や2Dスウォッチだけでは、曲線に沿う極薄ナイロンの生きた張力は伝わりません。SNAGGEDは4つのリアルタイムサブシステムを同期させています：',
      items: [
        '<strong>股関節＆膝のスプリング連動反動：</strong>片脚のタイツを引くとマネキンのように全身が滑るのではなく、その側の股関節と膝だけが自然にしなり、破断した瞬間の反動がスカートのひだまで伝わります。',
        '<strong>粘弾性スピード破断＆最大32箇所の解析伝線：</strong>ゆっくり引けば大きく伸び、勢いよく引くと破断閾値が下がって片脚最大16箇所（両脚32箇所）の巻き込み縁・繊維ブリッジ・縦伝線をリアルタイム描画します。',
        '<strong>二層異方性艶シェーダー＆繊細な陰影：</strong>独自GLSLシェーダーでフレネル輪郭暗化、極細メッシュのきらめき、ガーター留め具とサテン縁の柔らかな食い込み、スカートをめくった内側の陰影を表現。',
        '<strong>3テイク実録布擦れASMR＆深夜ジャズ：</strong>ドラッグ移動距離に応じてナイロン擦れ・ウール・コットン・弾性スナップ・繊維の裂け音を鳴らし、破断直前のローパス呼吸フィルターが裂けた瞬間に解放されます。',
      ],
    },
    wardrobe: {
      kicker: '03 · タイツ織り・ガーター・スカート一覧',
      h2: '厳選8種のタイツ素材、3種のトップ仕様、5種のプリーツスカート',
      headers: ['コレクション', '収録プリセット', '光学・物理の特徴', '即ロード'],
      rows: [
        [
          '<strong>タイツ織り（8種）</strong>',
          'インクブラック、パールアイボリー、極細フィッシュネット、ホワイトレース、キャラメルヌード、縦ピンストライプ、艶光沢ブラック、バーガンディワイン',
          'プロシージャル微細織りマップ、二層リキッド光沢、フレネル輪郭透過',
          'レースを試す ↑',
        ],
        [
          '<strong>トップ＆ガーター（3種）</strong>',
          'シームレスタイツ、サテンステイアップ、4本留めフレンチガーターベルト',
          '太もも上部の自然な食い込み陰影とシャンパンゴールド金具の質感',
          'ガーターを試す ↑',
        ],
        [
          '<strong>プリーツスカート（5種）</strong>',
          '黒ダブルライン、スレートタータン、クリムゾンタータン、アイボリーテニス、キャメル起毛ウール',
          '微風ハーモニクス、2〜3ひだの自然なめくり制御、太もも反動リップル',
          'キャメルを試す ↑',
        ],
        [
          '<strong>脚ライン＆ポーズ</strong>',
          'クラシック、スレンダー、グラマラス、アスレチック・直立、コントラポスト、内股シャイ',
          'Catmull-Rom曲線による滑らかな脚造形とタイツ・光沢のリアルタイム再フィット',
          'グラマラスを試す ↑',
        ],
      ],
    },
    products: {
      kicker: '04 · SNAGGED プロダクトロードマップ',
      h2: '今後の各国向けエディション＆インタラクティブ作品計画',
      introHtml:
        'SNAGGEDは <strong>snagged.fogboard.com</strong> 上のモジュラー3Dファブリックハブとして設計されています。現在のフラッグシップ版に加え、各地域の好みに特化したエディションを展開予定です：',
      cards: [
        [
          '公開中 · フラッグシップ',
          'SNAGGED コアスタジオ',
          '8種のタイツ織り、8D〜60Dリアルタイム透過、32箇所の伝線物理、ガーター金具、5スカート＆4脚型。',
          '上で体験する ↑',
        ],
        [
          '次期予定 · 日本版',
          'SNAGGED Tokyo · 左右デニール比較',
          '左右の脚で異なるデニール（20D vs 80D）を同時比較。絶対領域の食い込みスライダー＆JKタータン図鑑。',
          '日本スタイルを試す ↑',
        ],
        [
          '企画中 · 韓国版',
          'SNAGGED Seoul · 艶光沢＆スリット',
          'ハイウエストのタイトスリットスカート物理×8D〜15D高光沢ブラック＆ヌードストッキング。',
          '韓国スタイルを試す ↑',
        ],
        [
          '企画中 · ノワール版',
          'SNAGGED Noir · バックシームASMR',
          'キューバンヒール＆バックシームストッキング、バイノーラル立体布擦れASMR、暗室4Kカメラプリセット。',
          'ノワール照明を試す ↑',
        ],
      ],
    },
    collab: {
      kicker: '05 · ブランド提携・オープンソース・コーヒー支援',
      h2: 'レッグウェアブランド提携、クレジット表記、開発支援',
      leftTitle: 'タイツ・ストッキング・スカートブランド様へ',
      leftBody:
        '自社製品のリアルなデニール透け感、オリジナルレース柄、プリーツ生地をインタラクティブ3Dで体験いただけるコラボ企画・特設ページ制作を承ります。',
      contactPrefix: 'お問い合わせ：',
      leftBtn: '提携フォーム＆支援QRを開く',
      rightTitle: 'オープンソース＆クレジット',
      rightBodyHtml:
        'SNAGGEDの3Dコードは <strong>MITライセンス</strong> で <a href="https://github.com/linghuaart/snagged" target="_blank" rel="noopener noreferrer">github.com/linghuaart/snagged</a> に公開されています。着想および非商用デモ音声は <strong>play.liyue.io/filament/</strong> に敬意を表しクレジット表記しています。3Dジオメトリ・GLSLシェーダー・膝反動物理・UIはすべて独自にゼロから構築しました。',
      rightBtn: 'GitHubでソースとクレジットを見る →',
    },
    faq: {
      kicker: '06 · よくある質問',
      h2: 'SNAGGED に関する Q&A',
      items: [
        [
          'SNAGGEDとは？3Dタイツの物理演算はどう動いていますか？',
          'Three.js WebGLで艶黒タイツ・フレンチガーター・プリーツスカートを60FPSでローカル描画するオープンソース作品です。つまんで引くと粘弾性伸縮・膝の連動反動・異方性ハイライト・縦伝線をリアルタイム計算します。',
        ],
        [
          '8D・15D・20D・40D・60Dの違いは？',
          'デニール（D）は糸の太さ・重さの指標です。8D〜15Dは艶やかな極薄透け感、20D〜30Dは王道のシアー〜セミシアー、40D〜60Dはベルベット調の濃密さと高い伝線耐性を持ちます。',
        ],
        [
          '拡大ズームと下の図鑑へのスクロール方法は？',
          '通常のマウスホイールでそのまま下の図鑑へスクロールできます。3Dキャンバスを最大8倍まで拡大したい場合は、ピンチ操作、Ctrl/Cmd＋スクロール、+ / − キー、または設定のズームスライダーをお使いください。',
        ],
        [
          'データやカメラ映像、スクリーンショットはサーバーに送信されますか？',
          'いいえ。WebGL描画・物理演算・音声再生・4:5 / 9:16カード書き出しまで100%端末ローカル完結で、アップロードもログインも一切不要です。',
        ],
        [
          'オープンソースですか？インスピレーション元は？',
          'はい、MITライセンスでGitHub（github.com/linghuaart/snagged）に公開しています。コンセプトおよび非商用デモ用オーディオは play.liyue.io/filament/ にクレジットを明記し、3D本体・シェーダー・脚ライン・ガーター・多言語UIはすべて独自実装です。',
        ],
        [
          'なぜメニューに18+表記があるのですか？',
          '露骨なポルノ表現はありませんが、艶やかなシアータイツ・レース・ガーターベルトやスカートめくり演出を含むため、18歳以上の成人向けアート展示としています。',
        ],
        [
          'アパレル・レッグウェアブランドの提携方法は？',
          'linghuavip@gmail.com へ直接ご連絡いただくか、ページ内のブランド提携フォームからお気軽にご相談ください。',
        ],
        [
          '作成したコーデ（デニール・スカート・照明）をそのまま共有できますか？',
          'はい。右上の共有ボタンから完全な設定URLをコピーできるほか、1080×1350（4:5）や1080×1920（9:16）のルックブックPNGカードをローカル保存できます。',
        ],
      ],
    },
    footer: {
      tagline: '· オープンソース 3Dタイツ＆ファブリック物理スタジオ',
      backTop: '3Dスタジオへ戻る ↑',
      collab: 'ブランド提携',
      coffee: 'コーヒー支援',
      adult: '18+ 表記とクレジット',
      github: 'GitHub',
      privacy: 'プライバシー',
      terms: '利用規約',
    },
  },

  ko: {
    ariaLabel: 'SNAGGED 데니아 도감 및 3D 패브릭 피직스 가이드',
    kicker: 'SNAGGED · 18+ 리얼타임 3D 스타킹 · 레이스 & 스커트 인터랙티브 스튜디오',
    h1: 'SNAGGED — 손끝으로 당겨 찢는 3D 물광 검스, 프렌치 가터벨트 & 플리츠 스커트',
    leadHtml:
      '피부에 밀착된 12D 물광 블랙 나일론을 끊어지기 직전까지 천천히 당기는 팽팽한 긴장감—그리고 플리츠 스커트를 살짝 들어 올렸을 때 드러나는 시스루 레이스, 샴페인 골드 가터 클립, 무릎의 미세한 반동. SNAGGED는 상단의 실시간 <strong>3D 스타킹 찢기 · 스커트 들기 · 나일론 ASMR 무대</strong>와 하단의 8D–60D 데니아 도감을 하나로 담았습니다. 모든 셰이더와 오디오는 로그인 없이 브라우저 로컬에서 100% 실행됩니다.',
    specs: [
      ['8D – 60D 실시간 투과', '데니아 비침 농도, 은은한 피부 톤 투과 및 물광 광택 실시간 조절'],
      ['최대 32개 올나감 찢김', '당기는 속도 기반 파단 임계치, 테두리 말림 & 세로 올나감 셰이더'],
      ['4가지 각선미 · 3가지 포즈', '클래식 · 슬렌더 · 볼륨 · 탄탄 라인 + 고관절/무릎 연동 반동'],
      ['업로드 0 · MIT 오픈소스', '100% 클라이언트 WebGL & 로컬 오디오 · GitHub 소스 공개'],
    ],
    denier: {
      kicker: '01 · 실시간 데니아 투과 비교',
      h2: '스타킹 데니아 차트 (8D ~ 60D) — 3D 무대에서 바로 비교 체험',
      introHtml:
        '데니아(<strong>D</strong>)는 9,000m 원사의 무게(g)를 뜻합니다. 숫자가 낮을수록 피부 곡선과 물광 하이라이트가 투명하게 살아나고, 높을수록 벨벳처럼 짙고 탄탄한 내구성을 보여줍니다. 아래 행을 누르면 해당 데니아로 즉시 3D 무대에 적용됩니다.',
      headers: ['데니아', '스타일 분류', '비침 & 광택 표현', '올나감 민감도', '추천 스타일링', '3D 적용'],
      rows: [
        [
          '<strong>8D – 12D</strong>',
          '초극세 시어 / 물광 글로스',
          '투명 베일처럼 맑은 비침과 허벅지 능선을 따라 흐르는 선명한 물광 광택',
          '매우 높음 — 빠르게 바깥으로 당기면 즉각 섬세한 세로 올나감 발생',
          '이브닝 무드, 물광 블랙 나일론, 여름 초박형 시어',
          '12D 체험 ↑',
        ],
        [
          '<strong>15D – 20D</strong>',
          '클래식 데일리 시어',
          '정면의 따뜻한 피부 톤과 윤곽이 자연스럽게 짙어지는 프레넬 입체 그라데이션',
          '높음 — 탄성 원뿔을 충분히 만든 뒤 경쾌하게 찢어지는 손맛',
          '오피스 룩, 프렌치 가터 스타킹, 새틴 밴드 오버니',
          '20D 체험 ↑',
        ],
        [
          '<strong>30D</strong>',
          '세미 시어 에디토리얼',
          '부드러운 스모키 베일과 매끈한 무릎 음영의 시그니처 블랙 타이즈 무드',
          '보통 — 깊은 장력을 버틴 뒤 자연스럽게 찢어지는 쫀득한 탄성',
          '체크 플리츠 스커트, 가을 스트리트, 절대영역 코디',
          '30D 체험 ↑',
        ],
        [
          '<strong>40D – 60D</strong>',
          '세미 오파크 벨벳',
          '밀도 높은 매트 벨벳 질감, 무릎처럼 당겨진 부위만 은은하게 비침',
          '낮음 — 높은 데니아의 튼튼한 복원력과 묵직한 탄성 스냅',
          '겨울 레이어드, 버건디 타이즈, 브러시드 울 플리츠',
          '45D 체험 ↑',
        ],
      ],
    },
    physics: {
      kicker: '02 · 실시간 직물 & 사운드 엔지니어링',
      h2: 'SNAGGED가 실제 같은 장력, 무릎 반동, 세로 올나감을 구현하는 방식',
      intro:
        '정적인 화보나 2D 스와치만으로는 곡선 위 초극세 나일론이 당겨질 때의 생동감을 담을 수 없습니다. SNAGGED는 네 가지 실시간 엔진을 동기화합니다:',
      items: [
        '<strong>고관절 & 무릎 스프링-댐퍼 연동:</strong> 한쪽 다리를 당길 때 마네킹처럼 몸 전체가 밀리지 않고 해당 고관절과 무릎만 자연스럽게 굽혀지며, 끊어지는 순간의 반동이 스커트 주름까지 전해집니다.',
        '<strong>점탄성 속도 기반 파단 & 32개 해석적 찢김:</strong> 천천히 당기면 길게 늘어나고, 빠르게 낚아채면 파단 임계치가 낮아져 양다리 최대 32곳의 말린 테두리·원사 브리지·세로 올나감을 렌더링합니다.',
        '<strong>듀얼 로브 이방성 물광 셰이딩:</strong> 커스텀 GLSL 셰이더로 프레넬 윤곽 음영, 미세 니트 광택, 새틴 밴드와 프렌치 가터 클립의 눌림 자국, 스커트 안쪽 절제된 명암을 구현했습니다.',
        '<strong>3-테이크 실녹음 원단 ASMR & 미드나잇 재즈:</strong> 드래그 거리에 연동되는 나일론 마찰·울·코튼·스냅·찢김 사운드와 파단 직전 로우패스 필터의 숨 막히는 긴장감이 찢기는 순간 시원하게 열립니다.',
      ],
    },
    wardrobe: {
      kicker: '03 · 스타킹 직조, 밴드 & 스커트 카탈로그',
      h2: '8가지 엄선 스타킹 직조, 3가지 밴드 옵션, 5가지 플리츠 스커트',
      headers: ['컬렉션', '포함 프리셋', '광학 & 물리 특징', '바로 적용'],
      rows: [
        [
          '<strong>스타킹 직조 (8종)</strong>',
          '잉크 블랙, 펄 아이보리, 파인 피쉬넷, 화이트 플로럴 레이스, 캐러멜 시어, 세로 핀스트라이프, 물광 블랙, 버건디 와인',
          '프로시저럴 미세 직조 맵, 듀얼 로브 물광 하이라이트, 프레넬 시어 음영',
          '레이스 체험 ↑',
        ],
        [
          '<strong>밴드 & 가터 (3종)</strong>',
          '심리스 팬티스타킹, 새틴 스테이업 밴드, 4-스트랩 프렌치 가터벨트',
          '허벅지 상단 리얼한 눌림 굴곡과 샴페인 골드 메탈 클립 광택',
          '가터 체험 ↑',
        ],
        [
          '<strong>플리츠 스커트 (5종)</strong>',
          '옵시디언 더블라인, 슬레이트 타탄, 크림슨 타탄, 아이보리 테니스, 카멜 브러시드 울',
          '잔잔한 바람결, 2~3 주름 절제된 들림 제약, 허벅지 반동 파동 연동',
          '카멜 체험 ↑',
        ],
        [
          '<strong>각선미 & 포즈</strong>',
          '클래식, 슬렌더, 볼륨 아워글래스, 애슬레틱 · 정자세, 콘트라포스토, 수줍은 안짱',
          'Catmull-Rom 곡선 기반 실시간 각선미 조형과 스타킹 광택 자동 밀착',
          '볼륨 라인 ↑',
        ],
      ],
    },
    products: {
      kicker: '04 · SNAGGED 국가별 제품 로드맵',
      h2: '향후 지역 특화 에디션 & 인터랙티브 스튜디오 라인업',
      introHtml:
        'SNAGGED는 <strong>snagged.fogboard.com</strong> 위의 모듈형 3D 패브릭 허브로 설계되었습니다. 상단 플래그십 스튜디오에 이어 각국 취향에 맞춘 전용 에디션을 순차 출시합니다:',
      cards: [
        [
          '라이브 · 플래그십',
          'SNAGGED 코어 스튜디오',
          '8종 스타킹, 8D–60D 실시간 데니아, 32개 올나감 물리, 프렌치 가터, 5종 스커트 & 4종 각선미.',
          '위에서 바로 체험 ↑',
        ],
        [
          '다음 출시 · 일본 에디션',
          'SNAGGED 도쿄 · 좌우 데니아 비교',
          '좌우 다리 데니아 동시 비교(20D vs 80D), 절대영역 오버니 압박 슬라이더 & JK 타탄 룩북.',
          '일본 스타일 미리보기 ↑',
        ],
        [
          '기획 중 · 서울 에디션',
          'SNAGGED 서울 · 물광 & 슬릿 스커트',
          '하이웨스트 오피스 슬릿 펜슬 스커트 물리와 8D–15D 고광택 물광 검스 & 살스 조합.',
          '서울 스타일 미리보기 ↑',
        ],
        [
          '기획 중 · 누아르 에디션',
          'SNAGGED 누아르 · 백심 ASMR',
          '빈티지 쿠반힐 백심 스타킹, 바이노럴 입체 원단 마찰 ASMR & 4K 암실 카메라 리그.',
          '누아르 조명 미리보기 ↑',
        ],
      ],
    },
    collab: {
      kicker: '05 · 브랜드 협업, 오픈소스 & 커피 후원',
      h2: '스타킹·패션 브랜드 협업, 오픈소스 출처 및 제작자 후원',
      leftTitle: '레그웨어 · 스타킹 · 스커트 브랜드 파트너십',
      leftBody:
        '실제 제품의 데니아 비침, 시그니처 레이스 패턴, 플리츠 원단을 인터랙티브 3D로 고객이 직접 만져보는 캠페인 페이지나 콜라보 에디션을 제작해 드립니다.',
      contactPrefix: '협업 문의 이메일: ',
      leftBtn: '협업 양식 & 커피 QR 열기',
      rightTitle: '오픈소스 & 원작 크레딧',
      rightBodyHtml:
        'SNAGGED의 3D 코드는 <strong>MIT 라이선스</strong>로 <a href="https://github.com/linghuaart/snagged" target="_blank" rel="noopener noreferrer">github.com/linghuaart/snagged</a>에 공개되어 있습니다. 컨셉 영감 및 비상업 데모 오디오는 <strong>play.liyue.io/filament/</strong>에 감사 크레딧을 표기했으며, 모든 3D 지오메트리·GLSL 셰이더·무릎 물리·UI는 처음부터 독자 구현했습니다.',
      rightBtn: 'GitHub에서 소스 & 크레딧 보기 →',
    },
    faq: {
      kicker: '06 · 자주 묻는 질문',
      h2: 'SNAGGED Q&A',
      items: [
        [
          'SNAGGED는 무엇이며 3D 스타킹 물리는 어떻게 작동하나요?',
          'Three.js WebGL로 물광 블랙 스타킹, 프렌치 가터, 플리츠 스커트를 60 FPS로 브라우저에서 직접 시뮬레이션하는 오픈소스 스튜디오입니다. 집어서 당기면 점탄성 장력, 무릎 반동, 물광 하이라이트, 세로 올나감이 실시간 계산됩니다.',
        ],
        [
          '8D, 15D, 20D, 40D, 60D의 시각적 차이는 무엇인가요?',
          '데니아(D)는 원사 9,000m의 무게입니다. 8D–15D는 물광 초박형 시어, 20D–30D는 입체감이 살아있는 클래식 시어, 40D–60D는 묵직하고 튼튼한 세미 오파크 벨벳 질감을 냅니다.',
        ],
        [
          '3D 확대와 아래 도감 스크롤은 어떻게 하나요?',
          '일반 마우스 휠은 자연스럽게 아래 데니아 도감으로 스크롤됩니다. 3D 무대를 최대 8배 확대하려면 트랙패드 핀치, Ctrl/Cmd + 휠, + / − 키, 또는 설정 패널의 줌 슬라이더를 사용하세요.',
        ],
        [
          '개인 정보, 카메라 영상, 스크린샷이 서버로 업로드되나요?',
          '전혀 아닙니다. 모든 WebGL 프레임, 물리 계산, 오디오 재생, 4:5 / 9:16 PNG 카드 저장은 기기 내부에서 100% 로컬로 처리되며 로그인이 필요 없습니다.',
        ],
        [
          '오픈소스인가요? 영감과 오디오 출처는 어디인가요?',
          '네, MIT 라이선스로 GitHub(github.com/linghuaart/snagged)에 공개했습니다. 컨셉과 비상업 데모용 원단 실녹음 오디오는 play.liyue.io/filament/에 출처를 명시했으며, 3D 엔진·셰이더·각선미·가터·다국어 UI는 전면 독자 구현했습니다.',
        ],
        [
          '메뉴에 18+ 안내가 있는 이유는 무엇인가요?',
          '노골적인 음란물은 없지만 물광 시어 스타킹, 시스루 레이스, 프렌치 가터벨트 및 스커트 들기 연출을 담고 있어 만 18세 이상 성인 이용자를 대상으로 합니다.',
        ],
        [
          '스타킹이나 패션 브랜드는 어떻게 협업할 수 있나요?',
          'linghuavip@gmail.com으로 직접 메일을 보내주시거나 페이지의 브랜드 협업 양식을 통해 맞춤형 3D 룩북과 콜라보 페이지를 문의하실 수 있습니다.',
        ],
        [
          '내가 맞춘 스타킹·데니아·스커트·조명 조합을 그대로 공유할 수 있나요?',
          '네! 우측 상단 공유 버튼에서 설정이 담긴 딥링크를 복사하거나 1080×1350(4:5), 1080×1920(9:16) 고화질 룩북 PNG 카드를 바로 저장할 수 있습니다.',
        ],
      ],
    },
    footer: {
      tagline: '· 오픈소스 3D 스타킹 & 패브릭 피직스 스튜디오',
      backTop: '3D 스튜디오로 돌아가기 ↑',
      collab: '브랜드 협업',
      coffee: '커피 후원',
      adult: '18+ 안내 & 출처',
      github: 'GitHub',
      privacy: '개인정보처리방침',
      terms: '이용약관',
    },
  },
};

function captureEnglishSnapshot(root) {
  if (enSnapshot || !root) return;
  const q = (sel, ctx = root) => ctx.querySelector(sel);
  const qa = (sel, ctx = root) => Array.from(ctx.querySelectorAll(sel));

  const denierSec = q('section[aria-labelledby="h-denier"]');
  const physicsSec = q('section[aria-labelledby="h-physics"]');
  const wardrobeSec = q('section[aria-labelledby="h-wardrobe"]');
  const productsSec = q('section[aria-labelledby="h-products"]');
  const collabSec = q('section[aria-labelledby="h-collab"]');
  const faqSec = q('section[aria-labelledby="h-faq"]');
  const footer = q('.guide-footer');

  const readTable = (sec) => ({
    headers: qa('thead th', sec).map((th) => th.textContent),
    rows: qa('tbody tr', sec).map((tr) =>
      qa('td', tr).map((td) => {
        const btn = td.querySelector('button');
        return btn ? btn.textContent : td.innerHTML;
      }),
    ),
  });

  const dualCards = collabSec ? qa('.info-card', collabSec) : [];
  const leftCard = dualCards[0];
  const rightCard = dualCards[1];
  const inlineEmail = leftCard ? q('.inline-email', leftCard) : null;

  enSnapshot = {
    ariaLabel: root.getAttribute('aria-label') || '',
    kicker: q('.guide-kicker')?.textContent || '',
    h1: q('h1')?.textContent || '',
    leadHtml: q('.guide-lead')?.innerHTML || '',
    specs: qa('.spec-card').map((card) => [
      q('strong', card)?.textContent || '',
      q('span', card)?.textContent || '',
    ]),
    denier: denierSec
      ? {
          kicker: q('.band-kicker', denierSec)?.textContent || '',
          h2: q('h2', denierSec)?.textContent || '',
          introHtml: q('h2 + p', denierSec)?.innerHTML || '',
          ...readTable(denierSec),
        }
      : null,
    physics: physicsSec
      ? {
          kicker: q('.band-kicker', physicsSec)?.textContent || '',
          h2: q('h2', physicsSec)?.textContent || '',
          intro: q('h2 + p', physicsSec)?.textContent || '',
          items: qa('.mech-list li', physicsSec).map((li) => li.innerHTML),
        }
      : null,
    wardrobe: wardrobeSec
      ? {
          kicker: q('.band-kicker', wardrobeSec)?.textContent || '',
          h2: q('h2', wardrobeSec)?.textContent || '',
          ...readTable(wardrobeSec),
        }
      : null,
    products: productsSec
      ? {
          kicker: q('.band-kicker', productsSec)?.textContent || '',
          h2: q('h2', productsSec)?.textContent || '',
          introHtml: q('h2 + p', productsSec)?.innerHTML || '',
          cards: qa('.product-card', productsSec).map((card) => [
            q('.p-tag', card)?.textContent || '',
            q('h3', card)?.textContent || '',
            q('p', card)?.innerHTML || '',
            (q('a, button', card)?.textContent || ''),
          ]),
        }
      : null,
    collab: collabSec
      ? {
          kicker: q('.band-kicker', collabSec)?.textContent || '',
          h2: q('h2', collabSec)?.textContent || '',
          leftTitle: leftCard ? q('h3', leftCard)?.textContent || '' : '',
          leftBody: leftCard ? q('h3 + p', leftCard)?.textContent || '' : '',
          contactPrefix: inlineEmail && inlineEmail.firstChild?.nodeType === 3 ? inlineEmail.firstChild.textContent : 'Contact: ',
          leftBtn: leftCard ? (q('#guideOpenCollabBtn, .btn-solid', leftCard)?.textContent || '') : '',
          rightTitle: rightCard ? q('h3', rightCard)?.textContent || '' : '',
          rightBodyHtml: rightCard ? q('h3 + p', rightCard)?.innerHTML || '' : '',
          rightBtn: rightCard ? q('a.btn-outline', rightCard)?.textContent || '' : '',
        }
      : null,
    faq: faqSec
      ? {
          kicker: q('.band-kicker', faqSec)?.textContent || '',
          h2: q('h2', faqSec)?.textContent || '',
          items: qa('.faq-list details', faqSec).map((d) => [
            q('summary', d)?.textContent || '',
            q('p', d)?.textContent || '',
          ]),
        }
      : null,
    footer: footer
      ? {
          tagline: q('.footer-brand span', footer)?.textContent || '',
          backTop: q('a[href="#stage"]', footer)?.textContent || '',
          collab: (q('#footerCollabBtn, a[href$="/collaborate"]', footer)?.textContent || ''),
          coffee: q('#footerCoffeeTrigger', footer)?.textContent || '',
          adult: (q('#footerAdultBtn, a[href$="/18-plus"]', footer)?.textContent || ''),
          github: q('a[href*="github.com"]', footer)?.textContent || '',
          privacy: q('a[href$="/privacy"]', footer)?.textContent || '',
          terms: q('a[href$="/terms"]', footer)?.textContent || '',
        }
      : null,
  };
}

function applyTable(sec, headers, rows) {
  if (!sec) return;
  const ths = sec.querySelectorAll('thead th');
  headers.forEach((h, i) => {
    if (ths[i]) ths[i].textContent = h;
  });
  const trs = sec.querySelectorAll('tbody tr');
  rows.forEach((row, rIdx) => {
    const tr = trs[rIdx];
    if (!tr) return;
    const tds = tr.querySelectorAll('td');
    row.forEach((cell, cIdx) => {
      const td = tds[cIdx];
      if (!td) return;
      const btn = td.querySelector('button');
      if (btn) btn.textContent = cell;
      else td.innerHTML = cell;
    });
  });
}

export function applyGuideLocale(locale) {
  const root = document.querySelector('#editorialGuide');
  if (!root) return;
  captureEnglishSnapshot(root);

  const g = locale === 'en' ? enSnapshot : GUIDE_TRANSLATIONS[locale] || enSnapshot;
  if (!g) return;

  const q = (sel, ctx = root) => ctx.querySelector(sel);
  const qa = (sel, ctx = root) => Array.from(ctx.querySelectorAll(sel));

  if (g.ariaLabel) root.setAttribute('aria-label', g.ariaLabel);
  const kicker = q('.guide-kicker');
  if (kicker) kicker.textContent = g.kicker;
  const h1 = q('h1');
  if (h1) h1.textContent = g.h1;
  const lead = q('.guide-lead');
  if (lead) lead.innerHTML = g.leadHtml;

  qa('.spec-card').forEach((card, i) => {
    if (!g.specs[i]) return;
    const s = q('strong', card);
    const sp = q('span', card);
    if (s) s.textContent = g.specs[i][0];
    if (sp) sp.textContent = g.specs[i][1];
  });

  const denierSec = q('section[aria-labelledby="h-denier"]');
  if (denierSec && g.denier) {
    const bk = q('.band-kicker', denierSec);
    const h2 = q('h2', denierSec);
    const p = q('h2 + p', denierSec);
    if (bk) bk.textContent = g.denier.kicker;
    if (h2) h2.textContent = g.denier.h2;
    if (p) p.innerHTML = g.denier.introHtml;
    applyTable(denierSec, g.denier.headers, g.denier.rows);
  }

  const physicsSec = q('section[aria-labelledby="h-physics"]');
  if (physicsSec && g.physics) {
    const bk = q('.band-kicker', physicsSec);
    const h2 = q('h2', physicsSec);
    const p = q('h2 + p', physicsSec);
    if (bk) bk.textContent = g.physics.kicker;
    if (h2) h2.textContent = g.physics.h2;
    if (p) p.textContent = g.physics.intro;
    qa('.mech-list li', physicsSec).forEach((li, i) => {
      if (g.physics.items[i]) li.innerHTML = g.physics.items[i];
    });
  }

  const wardrobeSec = q('section[aria-labelledby="h-wardrobe"]');
  if (wardrobeSec && g.wardrobe) {
    const bk = q('.band-kicker', wardrobeSec);
    const h2 = q('h2', wardrobeSec);
    if (bk) bk.textContent = g.wardrobe.kicker;
    if (h2) h2.textContent = g.wardrobe.h2;
    applyTable(wardrobeSec, g.wardrobe.headers, g.wardrobe.rows);
  }

  const productsSec = q('section[aria-labelledby="h-products"]');
  if (productsSec && g.products) {
    const bk = q('.band-kicker', productsSec);
    const h2 = q('h2', productsSec);
    const p = q('h2 + p', productsSec);
    if (bk) bk.textContent = g.products.kicker;
    if (h2) h2.textContent = g.products.h2;
    if (p) p.innerHTML = g.products.introHtml;
    qa('.product-card', productsSec).forEach((card, i) => {
      const c = g.products.cards[i];
      if (!c) return;
      const tag = q('.p-tag', card);
      const ch3 = q('h3', card);
      const cp = q('p', card);
      const cta = q('a, button', card);
      if (tag) tag.textContent = c[0];
      if (ch3) ch3.textContent = c[1];
      if (cp) cp.innerHTML = c[2];
      if (cta) cta.textContent = c[3];
    });
  }

  const collabSec = q('section[aria-labelledby="h-collab"]');
  if (collabSec && g.collab) {
    const bk = q('.band-kicker', collabSec);
    const h2 = q('h2', collabSec);
    if (bk) bk.textContent = g.collab.kicker;
    if (h2) h2.textContent = g.collab.h2;
    const dualCards = qa('.info-card', collabSec);
    if (dualCards[0]) {
      const h3 = q('h3', dualCards[0]);
      const p = q('h3 + p', dualCards[0]);
      const em = q('.inline-email', dualCards[0]);
      const btn = q('#guideOpenCollabBtn, .btn-solid', dualCards[0]);
      if (h3) h3.textContent = g.collab.leftTitle;
      if (p) p.textContent = g.collab.leftBody;
      if (em && em.firstChild?.nodeType === 3) em.firstChild.textContent = g.collab.contactPrefix;
      if (btn) btn.textContent = g.collab.leftBtn;
    }
    if (dualCards[1]) {
      const h3 = q('h3', dualCards[1]);
      const p = q('h3 + p', dualCards[1]);
      const btn = q('a.btn-outline', dualCards[1]);
      if (h3) h3.textContent = g.collab.rightTitle;
      if (p) p.innerHTML = g.collab.rightBodyHtml;
      if (btn) btn.textContent = g.collab.rightBtn;
    }
  }

  const faqSec = q('section[aria-labelledby="h-faq"]');
  if (faqSec && g.faq) {
    const bk = q('.band-kicker', faqSec);
    const h2 = q('h2', faqSec);
    if (bk) bk.textContent = g.faq.kicker;
    if (h2) h2.textContent = g.faq.h2;
    qa('.faq-list details', faqSec).forEach((det, i) => {
      const item = g.faq.items[i];
      if (!item) return;
      const sum = q('summary', det);
      const p = q('p', det);
      if (sum) sum.textContent = item[0];
      if (p) p.textContent = item[1];
    });
  }

  const footer = q('.guide-footer');
  if (footer && g.footer) {
    const tag = q('.footer-brand span', footer);
    if (tag) tag.textContent = g.footer.tagline;
    const backTop = q('a[href="#stage"]', footer);
    if (backTop && g.footer.backTop) backTop.textContent = g.footer.backTop;
    const collabEl = q('#footerCollabBtn, a[href$="/collaborate"]', footer);
    if (collabEl && g.footer.collab) collabEl.textContent = g.footer.collab;
    const coffeeEl = q('#footerCoffeeTrigger', footer);
    if (coffeeEl && g.footer.coffee) coffeeEl.textContent = g.footer.coffee;
    const adultEl = q('#footerAdultBtn, a[href$="/18-plus"]', footer);
    if (adultEl && g.footer.adult) adultEl.textContent = g.footer.adult;
    const ghEl = q('a[href*="github.com"]', footer);
    if (ghEl && g.footer.github) ghEl.textContent = g.footer.github;
    const privEl = q('a[href$="/privacy"]', footer);
    if (privEl && g.footer.privacy) privEl.textContent = g.footer.privacy;
    const termsEl = q('a[href$="/terms"]', footer);
    if (termsEl && g.footer.terms) termsEl.textContent = g.footer.terms;
  }
}
