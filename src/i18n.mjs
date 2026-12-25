// Builds the translated copies of the English pages: /ko/ /ja/ /zh/ /es/ /fr/ /pt/ (run by `npm run build`).
// The English files (index.html, nodes/index.html) are the source. Edit English there, add the new string's
// translations to T below, then build. Any English text without a translation is listed as a warning.
// Legal pages (privacy, terms, gearheart/odds) stay single-language on purpose.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const SITE = 'https://sleepycoyote.com';
const PAGES = ['/', '/nodes/'];
const LANGS = {
  en: { html: 'en', locale: 'en_US', name: 'English' },
  ko: { html: 'ko', locale: 'ko_KR', name: '한국어' },
  ja: { html: 'ja', locale: 'ja_JP', name: '日本語' },
  zh: { html: 'zh-Hans', locale: 'zh_CN', name: '简体中文' },
  es: { html: 'es', locale: 'es_ES', name: 'Español' },
  fr: { html: 'fr', locale: 'fr_FR', name: 'Français' },
  pt: { html: 'pt-BR', locale: 'pt_BR', name: 'Português' },
};
const CODES = Object.keys(LANGS).filter(c => c !== 'en');
const IG = '<a href="https://www.instagram.com/sleepycoyote.studio/" target="_blank" rel="noopener">Instagram @sleepycoyote.studio</a>';

// English -> [ko, ja, zh, es, fr, pt]. Keys match the source exactly (entities and inline tags included).
const T = {
  // ---------- home ----------
  'Sleepy Coyote Studio | Blender Tips &amp; Add-ons': ['Sleepy Coyote Studio | 블렌더 팁 &amp; 애드온', 'Sleepy Coyote Studio | Blenderのヒントとアドオン', 'Sleepy Coyote Studio | Blender 技巧与插件', 'Sleepy Coyote Studio | Consejos y add-ons para Blender', 'Sleepy Coyote Studio | Astuces et add-ons Blender', 'Sleepy Coyote Studio | Dicas e add-ons para Blender'],
  'Blender tips and add-ons from Sleepy Coyote Studio: daily Geometry Nodes tips, plus ShapeForge, Painterly Filter, Pass Extract and Jibung. We also make Gearheart, a steampunk idle RPG.': [
    'Sleepy Coyote Studio의 블렌더 팁과 애드온. 매일 올라오는 지오메트리 노드 팁과 ShapeForge, Painterly Filter, Pass Extract, Jibung. 스팀펑크 방치형 RPG 기어하트도 만들어요.',
    'Sleepy Coyote StudioのBlenderのヒントとアドオン。毎日のジオメトリーノードのヒントに加えて、ShapeForge、Painterly Filter、Pass Extract、Jibung。スチームパンク放置RPG「Gearheart」も開発しています。',
    'Sleepy Coyote Studio 的 Blender 技巧与插件：每日几何节点技巧，以及 ShapeForge、Painterly Filter、Pass Extract 和 Jibung。我们还制作了蒸汽朋克放置 RPG《Gearheart》。',
    'Consejos y add-ons para Blender de Sleepy Coyote Studio: trucos diarios de Geometry Nodes, además de ShapeForge, Painterly Filter, Pass Extract y Jibung. También hacemos Gearheart, un RPG idle steampunk.',
    'Astuces et add-ons Blender par Sleepy Coyote Studio : une astuce Geometry Nodes par jour, plus ShapeForge, Painterly Filter, Pass Extract et Jibung. Nous créons aussi Gearheart, un RPG idle steampunk.',
    'Dicas e add-ons para Blender da Sleepy Coyote Studio: dicas diárias de Geometry Nodes, além de ShapeForge, Painterly Filter, Pass Extract e Jibung. Também fazemos Gearheart, um RPG idle steampunk.'],
  'Daily Blender Geometry Nodes tips and the add-ons we make: ShapeForge, Painterly Filter, Pass Extract, Jibung.': [
    '매일 올리는 블렌더 지오메트리 노드 팁과 직접 만든 애드온: ShapeForge, Painterly Filter, Pass Extract, Jibung.',
    '毎日のBlenderジオメトリーノードのヒントと、私たちが作ったアドオン：ShapeForge、Painterly Filter、Pass Extract、Jibung。',
    '每日 Blender 几何节点技巧，以及我们制作的插件：ShapeForge、Painterly Filter、Pass Extract、Jibung。',
    'Trucos diarios de Geometry Nodes en Blender y los add-ons que creamos: ShapeForge, Painterly Filter, Pass Extract, Jibung.',
    'Une astuce Geometry Nodes Blender par jour et nos add-ons : ShapeForge, Painterly Filter, Pass Extract, Jibung.',
    'Dicas diárias de Geometry Nodes no Blender e os add-ons que criamos: ShapeForge, Painterly Filter, Pass Extract, Jibung.'],
  'Games too good to sleep on. A coyote sleeps on a red mesa under the moon.': ['잠들기엔 너무 재밌는 게임. 달빛 아래 붉은 메사 위에서 코요테가 자고 있어요.', '眠れないほど面白いゲーム。月の下、赤いメサの上でコヨーテが眠っています。', '好玩到睡不着的游戏。月光下，一只郊狼睡在红色台地上。', 'Juegos demasiado buenos para dormir. Un coyote duerme sobre una meseta roja bajo la luna.', 'Des jeux trop bons pour dormir. Un coyote dort sur une mesa rouge sous la lune.', 'Jogos bons demais para dormir. Um coiote dorme numa mesa vermelha sob a lua.'],
  'Skip to content': ['본문으로 건너뛰기', '本文へスキップ', '跳到正文', 'Ir al contenido', 'Aller au contenu', 'Pular para o conteúdo'],
  'Tiptoeing in': ['살금살금 들어가는 중', 'そっとおじゃまします', '蹑手蹑脚进来中', 'Entrando de puntillas', 'On entre sur la pointe des pieds', 'Entrando na ponta dos pés'],
  'Main': ['주 메뉴', 'メイン', '主导航', 'Principal', 'Principal', 'Principal'],
  'Games': ['게임', 'ゲーム', '游戏', 'Juegos', 'Jeux', 'Jogos'],
  'Tools': ['도구', 'ツール', '工具', 'Herramientas', 'Outils', 'Ferramentas'],
  'Free Nodes': ['무료 노드', '無料ノード', '免费节点', 'Nodos gratis', 'Nodes gratuits', 'Nós grátis'],
  'Contact': ['문의', 'お問い合わせ', '联系', 'Contacto', 'Contact', 'Contato'],
  'Store': ['스토어', 'ストア', '商店', 'Tienda', 'Boutique', 'Loja'],
  'Indie games &amp; Blender tools': ['인디 게임 &amp; 블렌더 도구', 'インディーゲーム &amp; Blenderツール', '独立游戏 &amp; Blender 工具', 'Juegos indie y herramientas para Blender', 'Jeux indés et outils Blender', 'Jogos indie e ferramentas para Blender'],
  '<span>Games too good</span><span>to sleep on.</span>': ['<span>잠들기엔</span><span>너무 재밌는 게임.</span>', '<span>眠れないほど</span><span>面白いゲーム。</span>', '<span>好玩到</span><span>睡不着。</span>', '<span>Juegos que</span><span>quitan el sueño.</span>', '<span>Des jeux trop bons</span><span>pour dormir.</span>', '<span>Jogos bons demais</span><span>para dormir.</span>'],
  "Keep scrolling. Quietly, he's asleep.": ['밑으로 내려보세요. 쉿, 코요테가 자고 있어요.', 'スクロールしてみて。しーっ、コヨーテが寝ています。', '往下滑吧。嘘，它正在睡觉。', 'Sigue bajando. Sin ruido, que está dormido.', 'Faites défiler. Doucement, il dort.', 'Continue rolando. Silêncio, ele está dormindo.'],
  'About the studio': ['스튜디오 소개', 'スタジオについて', '关于工作室', 'Sobre el estudio', 'À propos du studio', 'Sobre o estúdio'],
  "We're a tiny studio that keeps the lights on late. We make worlds that will keep you up at night, and we build our own tools to make them.": [
    "밤에도 불을\u00a0켜\u00a0두는 작은\u00a0스튜디오예요. 잠이\u00a0달아나는 세계를\u00a0만들고, 거기에\u00a0쓰는 도구도 직접\u00a0만들어요.",
    "夜遅くまで明かりのついている、小さなスタジオです。眠気が飛ぶような世界を作り、そのための道具も自分たちで作っています。",
    "我们是一间夜里总亮着灯的小工作室。做让人舍不得睡的世界，要用的工具也自己做。",
    "Somos un estudio pequeño que deja la luz encendida hasta tarde. Hacemos mundos que quitan el sueño, y también las herramientas que usamos para crearlos.",
    "Nous sommes un tout petit studio où la lumière reste allumée tard. Nous créons des mondes qui empêchent de dormir, et aussi les outils qui servent à les faire.",
    "Somos um estúdio pequeno que deixa a luz acesa até tarde. Fazemos mundos que tiram o sono, e também as ferramentas que usamos para criá-los."],
  'Gearheart app icon': ['기어하트 앱 아이콘', 'Gearheartのアプリアイコン', 'Gearheart 应用图标', 'Icono de la app Gearheart', 'Icône de l\'application Gearheart', 'Ícone do app Gearheart'],
  'Out now on Android': ['Android 출시', 'Androidで配信中', 'Android 版现已上线', 'Ya disponible en Android', 'Disponible sur Android', 'Já disponível no Android'],
  'Rebuild the Tower': ['탑을 다시 세워라', '塔を再建せよ', '重建高塔', 'Reconstruye la Torre', 'Rebâtissez la Tour', 'Reconstrua a Torre'],
  'A hero-collecting mobile RPG set in a broken steampunk sky. Gather heroes, grow them while you rest, and climb a tower that never stops fighting back.': [
    '부서진 스팀펑크 하늘을 무대로 한 영웅 수집 모바일 RPG. 영웅을 모으고, 쉬는 동안에도 키우고, 끝없이 맞서 오는 탑을 올라가세요.',
    '壊れたスチームパンクの空を舞台にした、ヒーロー収集型モバイルRPG。ヒーローを集め、休んでいる間も育て、決して手加減しない塔を登ろう。',
    '一款以破碎的蒸汽朋克天空为舞台的英雄收集手游 RPG。招募英雄，休息时也能成长，攀登一座永不停歇反击的高塔。',
    'Un RPG móvil de colección de héroes en un cielo steampunk roto. Reúne héroes, hazlos crecer mientras descansas y escala una torre que nunca deja de contraatacar.',
    'Un RPG mobile de collection de héros dans un ciel steampunk brisé. Recrutez des héros, faites-les progresser pendant votre repos et gravissez une tour qui ne cesse jamais de riposter.',
    'Um RPG mobile de coleção de heróis num céu steampunk despedaçado. Reúna heróis, evolua-os enquanto descansa e escale uma torre que nunca para de revidar.'],
  'Gearheart battle against a titan': ['기어하트 거신 전투', 'Gearheartの巨神バトル', 'Gearheart 巨像之战', 'Gearheart: batalla contra un titán', 'Gearheart : combat contre un titan', 'Gearheart: batalha contra um titã'],
  'Gearheart hero summon screen': ['기어하트 영웅 소환 화면', 'Gearheartのヒーロー召喚画面', 'Gearheart 英雄召唤界面', 'Gearheart: pantalla de invocación de héroes', 'Gearheart : écran d\'invocation de héros', 'Gearheart: tela de invocação de heróis'],
  'Gearheart airship adventure screen': ['기어하트 비행선 모험 화면', 'Gearheartの飛行船冒険画面', 'Gearheart 飞艇冒险界面', 'Gearheart: aventura en dirigible', 'Gearheart : aventure en dirigeable', 'Gearheart: aventura de dirigível'],
  'Gearheart deck defense battle': ['기어하트 갑판 방어전', 'Gearheartの甲板防衛バトル', 'Gearheart 甲板防御战', 'Gearheart: defensa de la cubierta', 'Gearheart : défense du pont', 'Gearheart: defesa do convés'],
  'Mobile RPG': ['모바일 RPG', 'モバイルRPG', '手游 RPG', 'RPG móvil', 'RPG mobile', 'RPG mobile'],
  'Hero collection': ['영웅 수집', 'ヒーロー収集', '英雄收集', 'Colección de héroes', 'Collection de héros', 'Coleção de heróis'],
  'Idle progression': ['방치형 성장', '放置育成', '放置成长', 'Progreso idle', 'Progression idle', 'Progresso idle'],
  'Get it on Google Play': ['Google Play에서 받기', 'Google Play で手に入れよう', '在 Google Play 上获取', 'Disponible en Google Play', 'Disponible sur Google Play', 'Disponível no Google Play'],
  'Watch the trailer': ['트레일러 보기', 'トレーラーを見る', '观看预告片', 'Ver el tráiler', 'Voir la bande-annonce', 'Ver o trailer'],
  'Item odds': ['확률 정보', '提供割合', '概率公示', 'Probabilidades', 'Probabilités', 'Probabilidades'],
  'Tools we<br>made for ourselves': ['우리가 쓰려고<br>만든 도구', '自分たちのために<br>作ったツール', '为自己<br>打造的工具', 'Herramientas<br>hechas para nosotros', 'Des outils<br>faits pour nous', 'Ferramentas<br>feitas para nós'],
  'Draw, extrude and cut hard-surface shapes fast.': ['하드 서피스 형태를 빠르게 그리고, 돌출하고, 잘라요.', 'ハードサーフェスの形を素早く描き、押し出し、カット。', '快速绘制、挤出和切割硬表面造型。', 'Dibuja, extruye y corta formas hard-surface al instante.', 'Dessinez, extrudez et découpez des formes hard-surface en un rien de temps.', 'Desenhe, extrude e corte formas hard-surface rapidamente.'],
  'Turn renders into thick, brushy oil paint.': ['렌더를 두툼한 붓 터치의 유화로 바꿔요.', 'レンダーを厚塗りの油絵風に。', '把渲染图变成笔触厚重的油画。', 'Convierte tus renders en óleo espeso y pictórico.', 'Transformez vos rendus en peinture à l\'huile épaisse.', 'Transforme renders em pintura a óleo espessa e pincelada.'],
  'Pull normal, AO and other passes in one click.': ['노멀, AO 등 패스를 한 번에 뽑아요.', 'ノーマルやAOなどのパスをワンクリックで書き出し。', '一键导出法线、AO 等通道。', 'Extrae normal, AO y otros pases con un clic.', 'Extrayez normales, AO et autres passes en un clic.', 'Extraia normal, AO e outros passes com um clique.'],
  'Turn one face into a tiled hanok roof.': ['면 하나를 기와 한옥 지붕으로 바꿔요.', '1枚の面を瓦葺きの韓屋の屋根に。', '把一个面变成铺瓦的韩屋屋顶。', 'Convierte una cara en un tejado hanok de tejas.', 'Transformez une face en toit de hanok en tuiles.', 'Transforme uma face num telhado hanok de telhas.'],
  '<span>Shh, dreaming.</span>': ['<span>쉿, 꿈꾸는 중.</span>', '<span>しっ、夢の中。</span>', '<span>嘘，正在做梦。</span>', '<span>Shh, está soñando.</span>', '<span>Chut, il rêve.</span>', '<span>Shh, sonhando.</span>'],
  "The world keeps getting bigger while the coyote sleeps. You can play our game right now. Who knows, the next world might come from a story of yours. Come say hello.": [
    "코요테가 자는 동안에도 세계는 계속 넓어져요. 게임은 지금 바로 할 수 있어요. 다음 세계는 여러분 이야기에서 나올지도 몰라요. 편하게 인사해 주세요.",
    "コヨーテが眠っている間も、世界は広がり続けています。ゲームは今すぐ遊べます。次の世界は、あなたの話から生まれるかもしれません。気軽に声をかけてください。",
    "郊狼睡觉的时候，世界也在一点点变大。我们的游戏现在就能玩。说不定下一个世界就来自你的故事，欢迎来打个招呼。",
    "Mientras el coyote duerme, el mundo se sigue haciendo más grande. Ya puedes jugar a nuestro juego. A lo mejor el próximo mundo sale de una historia tuya. Escríbenos cuando quieras.",
    "Pendant que le coyote dort, le monde continue de s'agrandir. Vous pouvez jouer à notre jeu dès maintenant. Le prochain monde viendra peut-être d'une de vos histoires. Écrivez-nous quand vous voulez.",
    "Enquanto o coiote dorme, o mundo continua aumentando. Você já pode jogar o nosso jogo. Quem sabe o próximo mundo não sai de uma história sua. Mande um oi quando quiser."],
  'Say hello': ['인사하기', 'メールする', '打个招呼', 'Escríbenos', 'Dites bonjour', 'Diga olá'],
  'Visit the store': ['스토어 가기', 'ストアへ', '前往商店', 'Ir a la tienda', 'Voir la boutique', 'Visitar a loja'],
  'Visitors today and in total': ['오늘과 전체 방문자 수', '本日と累計の訪問者数', '今日及累计访客数', 'Visitantes de hoy y totales', 'Visiteurs aujourd\'hui et au total', 'Visitantes hoje e no total'],
  '2.0 update: Lantern Frontier': ['2.0 업데이트: 등불 개척지', '2.0アップデート：灯火の開拓地', '2.0 更新：灯火开拓地', 'Actualización 2.0: Frontera de los Faroles', 'Mise à jour 2.0 : la Frontière des Lanternes', 'Atualização 2.0: Fronteira das Lanternas'],
  'A mobile RPG where you collect heroes in a broken steampunk sky. It now has a survivor mode, too. Take the heroes you raised while you were away into the Lantern Frontier and mow down the hordes. Pick a card each time you level up, evolve your weapon, and set off finishers with bonded heroes.': [
    '부서진 스팀펑크 하늘에서 영웅을 모으는 모바일 RPG예요. 이번에 서바이버 모드가 생겼어요. 쉬는 동안 키운 영웅을 데리고 등불 개척지로 나가 몰려오는 적을 쓸어버리세요. 레벨이 오를 때마다 카드를 고르고, 무기를 진화시키고, 인연 필살기도 쓸 수 있어요.',
    '壊れたスチームパンクの空でヒーローを集めるモバイルRPGです。新しくサバイバーモードもできました。休んでいる間に育ったヒーローを連れて灯火の開拓地へ行き、押し寄せる敵をなぎ払いましょう。レベルが上がるたびにカードを選び、武器を進化させ、絆の必殺技も使えます。',
    '一款在破碎的蒸汽朋克天空里收集英雄的手游 RPG，最近还多了幸存者模式。带上你休息时养成的英雄，去灯火开拓地扫荡涌来的敌群吧。每次升级都能选一张卡牌，武器可以进化，还能放出羁绊必杀技。',
    'Un RPG para móvil en el que reúnes héroes en un cielo steampunk roto. Ahora también tiene modo survivor. Lleva a la Frontera de los Faroles a los héroes que crecieron mientras descansabas y barre a las hordas. Cada vez que subes de nivel eliges una carta, y puedes hacer evolucionar tu arma y usar remates de vínculo.',
    'Un RPG mobile où vous réunissez des héros dans un ciel steampunk brisé. Il a maintenant un mode survivor. Emmenez dans la Frontière des Lanternes les héros qui ont progressé pendant votre repos, et balayez les hordes. À chaque niveau, vous choisissez une carte. Vous pouvez aussi faire évoluer votre arme et lancer des attaques de lien.',
    'Um RPG mobile em que você reúne heróis num céu steampunk partido. Agora também tem modo survivor. Leve para a Fronteira das Lanternas os heróis que evoluíram enquanto você descansava e varra as hordas. A cada nível você escolhe uma carta, e ainda dá para evoluir a arma e usar finalizações de vínculo.'],
  'Survivor action': ['서바이버 액션', 'サバイバーアクション', '幸存者动作', 'Acción survivor', 'Action survivor', 'Ação survivor'],
  'Gearheart heroes cutting through a horde in the Lantern Frontier': ['기어하트 등불 개척지에서 적 무리를 쓸어버리는 영웅들', 'Gearheart 灯火の開拓地で敵の群れをなぎ払うヒーローたち', 'Gearheart 在灯火开拓地扫荡敌群的英雄们', 'Gearheart: héroes arrasando una horda en la Frontera de los Faroles', 'Gearheart : des héros fauchent une horde dans la Frontière des Lanternes', 'Gearheart: heróis atravessando uma horda na Fronteira das Lanternas'],
  'Gearheart evolved weapon: orbital strike': ['기어하트 무기 진화: 궤도 포격', 'Gearheart 武器進化：軌道砲撃', 'Gearheart 武器进化：轨道炮击', 'Gearheart: arma evolucionada, ataque orbital', 'Gearheart : arme évoluée, frappe orbitale', 'Gearheart: arma evoluída, ataque orbital'],
  'Gearheart bond finisher: Iron Sun': ['기어하트 인연 공명 필살기: 강철 태양', 'Gearheart 絆の必殺技：鋼鉄の太陽', 'Gearheart 羁绊必杀技：钢铁太阳', 'Gearheart: remate de vínculo, Sol de Hierro', 'Gearheart : attaque de lien, Soleil de fer', 'Gearheart: finalização de vínculo, Sol de Ferro'],
  'Gearheart boss fight against the Steel Colossus Atlas': ['기어하트 강철 거신 아틀라스 보스전', 'Gearheart 鋼鉄の巨神アトラスとのボス戦', 'Gearheart 对战钢铁巨神阿特拉斯', 'Gearheart: jefe Coloso de Acero Atlas', 'Gearheart : combat contre le Colosse d\'acier Atlas', 'Gearheart: chefe Colosso de Aço Atlas'],
  '/assets/gearheart-v7-en-01_frontier.webp': ['/assets/gearheart-v7-ko-01_frontier.webp', '/assets/gearheart-v7-ja-01_frontier.webp', '/assets/gearheart-v7-zh-TW-01_frontier.webp', '/assets/gearheart-v7-en-01_frontier.webp', '/assets/gearheart-v7-en-01_frontier.webp', '/assets/gearheart-v7-en-01_frontier.webp'],
  '/assets/gearheart-v7-en-02_evolution.webp': ['/assets/gearheart-v7-ko-02_evolution.webp', '/assets/gearheart-v7-ja-02_evolution.webp', '/assets/gearheart-v7-zh-TW-02_evolution.webp', '/assets/gearheart-v7-en-02_evolution.webp', '/assets/gearheart-v7-en-02_evolution.webp', '/assets/gearheart-v7-en-02_evolution.webp'],
  '/assets/gearheart-v7-en-04_resonance.webp': ['/assets/gearheart-v7-ko-04_resonance.webp', '/assets/gearheart-v7-ja-04_resonance.webp', '/assets/gearheart-v7-zh-TW-04_resonance.webp', '/assets/gearheart-v7-en-04_resonance.webp', '/assets/gearheart-v7-en-04_resonance.webp', '/assets/gearheart-v7-en-04_resonance.webp'],
  '/assets/gearheart-v7-en-05_atlas.webp': ['/assets/gearheart-v7-ko-05_atlas.webp', '/assets/gearheart-v7-ja-05_atlas.webp', '/assets/gearheart-v7-zh-TW-05_atlas.webp', '/assets/gearheart-v7-en-05_atlas.webp', '/assets/gearheart-v7-en-05_atlas.webp', '/assets/gearheart-v7-en-05_atlas.webp'],
  '/assets/gearheart-ad-en.mp4': ['/assets/gearheart-ad-ko.mp4', '/assets/gearheart-ad-ja.mp4', '/assets/gearheart-ad-zh-TW.mp4', '/assets/gearheart-ad-en.mp4', '/assets/gearheart-ad-en.mp4', '/assets/gearheart-ad-en.mp4'],
  'Gearheart idle auto-battle climbing the tower': ['기어하트 자동 전투로 탑 오르기', 'Gearheart 自動バトルで塔を登る', 'Gearheart 自动战斗攀登高塔', 'Gearheart: combate automático subiendo la torre', 'Gearheart : combat automatique dans la tour', 'Gearheart: batalha automática subindo a torre'],
  'Gearheart airship world boss raid': ['기어하트 비행선 월드 보스전', 'Gearheart 飛行船でワールドボス戦', 'Gearheart 飞艇世界首领战', 'Gearheart: jefe mundial con el dirigible', 'Gearheart : boss mondial en dirigeable', 'Gearheart: chefe mundial com o dirigível'],
  '/assets/gearheart-v7-en-06_tower.webp': ['/assets/gearheart-v7-ko-06_tower.webp', '/assets/gearheart-v7-ja-06_tower.webp', '/assets/gearheart-v7-zh-TW-06_tower.webp', '/assets/gearheart-v7-en-06_tower.webp', '/assets/gearheart-v7-en-06_tower.webp', '/assets/gearheart-v7-en-06_tower.webp'],
  '/assets/gearheart-v7-en-08_world.webp': ['/assets/gearheart-v7-ko-08_world.webp', '/assets/gearheart-v7-ja-08_world.webp', '/assets/gearheart-v7-zh-TW-08_world.webp', '/assets/gearheart-v7-en-08_world.webp', '/assets/gearheart-v7-en-08_world.webp', '/assets/gearheart-v7-en-08_world.webp'],
  'Gearheart odds': ['기어하트 확률 정보', 'Gearheart 提供割合', 'Gearheart 概率公示', 'Probabilidades de Gearheart', 'Probabilités Gearheart', 'Probabilidades do Gearheart'],
  'Get all 6 on Gumroad ($0+)': ['Gumroad에서 6종 한 번에 받기 ($0+)', 'Gumroadで6つまとめて入手（$0〜）', '在 Gumroad 一次领取全部 6 个（$0 起）', 'Consigue los 6 en Gumroad ($0+)', 'Les 6 sur Gumroad (dès 0 $)', 'Pegue os 6 no Gumroad ($0+)'],
  "Pay what you want, even $0. If you get them on Gumroad, we'll let you know when new packs come out.": ['금액은 마음대로 정하세요. $0도 괜찮아요. Gumroad에서 받으시면 새 팩이 나올 때 알려 드릴게요.', '価格は自由に決めてください。$0でも大丈夫です。Gumroadで受け取ると、新しいパックが出たときにお知らせします。', '想付多少都行，$0 也可以。在 Gumroad 领取的话，出新包时我们会通知你。', 'Paga lo que quieras, incluso $0. Si los descargas en Gumroad, te avisaremos cuando salgan packs nuevos.', 'Payez ce que vous voulez, même 0 $. Si vous passez par Gumroad, on vous préviendra à la sortie de nouveaux packs.', 'Pague quanto quiser, até $0. Pegando pelo Gumroad, avisamos quando saírem pacotes novos.'],
  'Privacy': ['개인정보처리방침', 'プライバシー', '隐私', 'Privacidad', 'Confidentialité', 'Privacidade'],
  'Terms': ['이용약관', '利用規約', '条款', 'Términos', 'Conditions', 'Termos'],
  'Language': ['언어', '言語', '语言', 'Idioma', 'Langue', 'Idioma'],

  // ---------- free nodes ----------
  'Free Geometry Nodes Files | Sleepy Coyote Studio': ['무료 지오메트리 노드 파일 | Sleepy Coyote Studio', '無料ジオメトリーノードファイル | Sleepy Coyote Studio', '免费几何节点文件 | Sleepy Coyote Studio', 'Archivos de Geometry Nodes gratis | Sleepy Coyote Studio', 'Fichiers Geometry Nodes gratuits | Sleepy Coyote Studio', 'Arquivos de Geometry Nodes grátis | Sleepy Coyote Studio'],
  'Free Blender Geometry Nodes files from Sleepy Coyote Studio: whole ruin cities built from a concept illustration, with the .blend and a step-by-step PDF guide.': [
    'Sleepy Coyote Studio의 무료 블렌더 지오메트리 노드 파일. 컨셉 일러스트에서 출발해 폐허 도시 전체를 만든 .blend 파일과 단계별 PDF 가이드.',
    'Sleepy Coyote Studioの無料Blenderジオメトリーノードファイル。コンセプトイラストから廃墟都市を丸ごと作った.blendと、ステップごとのPDFガイド付き。',
    'Sleepy Coyote Studio 免费 Blender 几何节点文件：从概念插画出发搭建整座废墟城市，附 .blend 文件和分步 PDF 指南。',
    'Archivos gratis de Geometry Nodes para Blender de Sleepy Coyote Studio: ciudades en ruinas completas creadas a partir de una ilustración, con el .blend y una guía PDF paso a paso.',
    'Fichiers Geometry Nodes Blender gratuits par Sleepy Coyote Studio : des cités en ruine entières bâties d\'après une illustration, avec le .blend et un guide PDF pas à pas.',
    'Arquivos grátis de Geometry Nodes para Blender da Sleepy Coyote Studio: cidades em ruínas inteiras criadas a partir de uma ilustração, com o .blend e um guia em PDF passo a passo.'],
  'Free Geometry Nodes Files: from illustration to nodes': ['무료 지오메트리 노드 파일: 일러스트에서 노드까지', '無料ジオメトリーノードファイル：イラストからノードへ', '免费几何节点文件：从插画到节点', 'Archivos de Geometry Nodes gratis: de la ilustración a los nodos', 'Fichiers Geometry Nodes gratuits : de l\'illustration aux nodes', 'Arquivos de Geometry Nodes grátis: da ilustração aos nós'],
  'Download the .blend files and PDF study guides for our Geometry Nodes ruin cities. Free.': ['지오메트리 노드로 만든 폐허 도시의 .blend 파일과 PDF 학습 가이드를 무료로 받아 가세요.', 'ジオメトリーノードで作った廃墟都市の.blendファイルとPDF学習ガイドを無料でダウンロード。', '免费下载我们用几何节点搭建的废墟城市 .blend 文件和 PDF 学习指南。', 'Descarga gratis los .blend y las guías PDF de nuestras ciudades en ruinas hechas con Geometry Nodes.', 'Téléchargez gratuitement les .blend et les guides PDF de nos cités en ruine en Geometry Nodes.', 'Baixe grátis os .blend e os guias em PDF das nossas cidades em ruínas feitas com Geometry Nodes.'],
  'Free downloads': ['무료 다운로드', '無料ダウンロード', '免费下载', 'Descargas gratis', 'Téléchargements gratuits', 'Downloads grátis'],
  'From illustration<br>to Geometry Nodes': ['일러스트에서<br>지오메트리 노드까지', 'イラストから<br>ジオメトリーノードへ', '从插画<br>到几何节点', 'De la ilustración<br>a Geometry Nodes', 'De l\'illustration<br>aux Geometry Nodes', 'Da ilustração<br>ao Geometry Nodes'],
  'We take the place in a concept illustration and build all of it in Blender with Geometry Nodes. None of the houses are placed by hand. You can have the files we worked in. Each pack has the <strong>.blend</strong> and a <strong>PDF guide</strong> that walks through every node group, step by step.': [
    '컨셉 일러스트에 나온 장소를 통째로 블렌더 지오메트리 노드로 만들어요. 손으로 배치한 집은 하나도 없어요. 작업한 파일은 그대로 공개해요. 팩마다 <strong>.blend</strong> 파일과 모든 노드 그룹을 단계별로 설명하는 <strong>PDF 가이드</strong>가 들어 있어요.',
    'コンセプトイラストに描かれた場所を、丸ごとBlenderのジオメトリーノードで作っています。手で置いた家はひとつもありません。作業したファイルをそのまま公開しています。各パックには<strong>.blend</strong>と、すべてのノードグループをステップごとに解説する<strong>PDFガイド</strong>が入っています。',
    '我们把概念插画里的地方，整个用 Blender 几何节点做了出来，没有一栋房子是手动摆的。制作时用的文件也原样公开。每个包都包含 <strong>.blend</strong> 文件和一份逐步讲解每个节点组的 <strong>PDF 指南</strong>。',
    'Tomamos el lugar de una ilustración y lo hacemos entero en Blender con Geometry Nodes. No hay ni una casa colocada a mano. Te dejamos los archivos tal como los usamos. Cada pack incluye el <strong>.blend</strong> y una <strong>guía PDF</strong> que recorre cada grupo de nodos paso a paso.',
    'Nous prenons le lieu d\'une illustration et nous le construisons en entier dans Blender avec Geometry Nodes. Aucune maison n\'est placée à la main. Nous partageons les fichiers tels que nous les avons utilisés. Chaque pack contient le <strong>.blend</strong> et un <strong>guide PDF</strong> qui détaille chaque groupe de nodes, pas à pas.',
    'Pegamos o lugar de uma ilustração e fazemos tudo no Blender com Geometry Nodes. Nenhuma casa é posicionada à mão. Deixamos aqui os arquivos do jeito que usamos. Cada pack traz o <strong>.blend</strong> e um <strong>guia em PDF</strong> que explica cada grupo de nós, passo a passo.'],
  "Free for learning and for your own renders, personal or commercial. Please don't resell the files as they are.": [
    '공부할 때도, 개인·상업용 렌더에도 무료로 쓰세요. 파일을 그대로 되파는 것만 하지 말아 주세요.',
    '学習にも、個人・商用の自作レンダーにも無料で使えます。ファイルをそのまま再販売するのはご遠慮ください。',
    '可免费用于学习以及个人或商业渲染。请勿原样转售这些文件。',
    'Gratis para aprender y para tus propios renders, personales o comerciales. Por favor, no revendas los archivos tal cual.',
    'Gratuit pour apprendre et pour vos propres rendus, personnels ou commerciaux. Merci de ne pas revendre les fichiers tels quels.',
    'Grátis para estudar e para seus próprios renders, pessoais ou comerciais. Por favor, não revenda os arquivos como estão.'],
  'Illustration': ['일러스트', 'イラスト', '插画', 'Ilustración', 'Illustration', 'Ilustração'],
  'Geometry Nodes render': ['지오메트리 노드 렌더', 'ジオメトリーノードのレンダー', '几何节点渲染', 'Render con Geometry Nodes', 'Rendu Geometry Nodes', 'Render com Geometry Nodes'],
  'Download pack (.zip)': ['팩 다운로드 (.zip)', 'パックをダウンロード (.zip)', '下载资源包 (.zip)', 'Descargar pack (.zip)', 'Télécharger le pack (.zip)', 'Baixar pack (.zip)'],
  'Read the PDF guide': ['PDF 가이드 보기', 'PDFガイドを読む', '阅读 PDF 指南', 'Leer la guía PDF', 'Lire le guide PDF', 'Ler o guia em PDF'],
  'Watch the breakdown': ['제작 과정 보기', 'ブレイクダウンを見る', '观看制作拆解', 'Ver el proceso', 'Voir le making-of', 'Ver o processo'],
  'Canyon Cliff City': ['협곡 절벽 도시', '峡谷の断崖都市', '峡谷悬崖之城', 'Ciudad del Cañón', 'Cité des falaises du canyon', 'Cidade do Cânion'],
  'Caldera Lake City': ['칼데라 호수 도시', 'カルデラ湖の都市', '火山湖之城', 'Ciudad del Lago de la Caldera', 'Cité du lac de la caldeira', 'Cidade do Lago da Caldeira'],
  'Drowned Lagoon City': ['가라앉은 석호 도시', '水没したラグーン都市', '沉没的泻湖之城', 'Ciudad de la Laguna Sumergida', 'Cité de la lagune engloutie', 'Cidade da Lagoa Submersa'],
  'Frozen Monastery': ['얼어붙은 수도원', '凍てつく僧院', '冰封寺院', 'Monasterio Helado', 'Monastère gelé', 'Mosteiro Congelado'],
  'Sun City on the Mesa': ['메사 위 태양의 도시', 'メサの上の太陽都市', '台地上的太阳之城', 'Ciudad del Sol en la Meseta', 'Cité du Soleil sur la mesa', 'Cidade do Sol na Mesa'],
  'Moated Mandala Temple': ['해자 만다라 사원', '堀に囲まれた曼荼羅寺院', '护城河曼陀罗神庙', 'Templo Mandala con Foso', 'Temple mandala aux douves', 'Templo Mandala com Fosso'],
  'Concept illustration of a city carved into a red canyon': ['붉은 협곡을 깎아 만든 도시의 컨셉 일러스트', '赤い峡谷に刻まれた都市のコンセプトイラスト', '凿刻在红色峡谷中的城市概念插画', 'Ilustración de una ciudad tallada en un cañón rojo', 'Illustration d\'une cité taillée dans un canyon rouge', 'Ilustração de uma cidade esculpida num cânion vermelho'],
  'Blender render of the canyon city made with Geometry Nodes': ['지오메트리 노드로 만든 협곡 도시의 블렌더 렌더', 'ジオメトリーノードで作った峡谷都市のBlenderレンダー', '用几何节点制作的峡谷城市 Blender 渲染图', 'Render en Blender de la ciudad del cañón hecha con Geometry Nodes', 'Rendu Blender de la cité du canyon faite avec Geometry Nodes', 'Render no Blender da cidade do cânion feita com Geometry Nodes'],
  'Concept illustration of a stepped city inside a volcanic caldera': ['화산 칼데라 안 계단식 도시의 컨셉 일러스트', '火山カルデラの中の段々状の都市のコンセプトイラスト', '火山口内阶梯状城市的概念插画', 'Ilustración de una ciudad escalonada dentro de una caldera volcánica', 'Illustration d\'une cité en terrasses dans une caldeira volcanique', 'Ilustração de uma cidade em degraus dentro de uma caldeira vulcânica'],
  'Blender render of the caldera lake city made with Geometry Nodes': ['지오메트리 노드로 만든 칼데라 호수 도시의 블렌더 렌더', 'ジオメトリーノードで作ったカルデラ湖都市のBlenderレンダー', '用几何节点制作的火山湖城市 Blender 渲染图', 'Render en Blender de la ciudad del lago de la caldera hecha con Geometry Nodes', 'Rendu Blender de la cité du lac de la caldeira faite avec Geometry Nodes', 'Render no Blender da cidade do lago da caldeira feita com Geometry Nodes'],
  'Concept illustration of a ruined city sinking into a turquoise lagoon': ['청록빛 석호로 가라앉는 폐허 도시의 컨셉 일러스트', 'ターコイズのラグーンに沈む廃墟都市のコンセプトイラスト', '沉入青绿泻湖的废墟城市概念插画', 'Ilustración de una ciudad en ruinas hundiéndose en una laguna turquesa', 'Illustration d\'une cité en ruine s\'enfonçant dans un lagon turquoise', 'Ilustração de uma cidade em ruínas afundando numa lagoa turquesa'],
  'Blender render of the drowned lagoon city made with Geometry Nodes': ['지오메트리 노드로 만든 가라앉은 석호 도시의 블렌더 렌더', 'ジオメトリーノードで作った水没ラグーン都市のBlenderレンダー', '用几何节点制作的沉没泻湖城市 Blender 渲染图', 'Render en Blender de la ciudad de la laguna sumergida hecha con Geometry Nodes', 'Rendu Blender de la cité de la lagune engloutie faite avec Geometry Nodes', 'Render no Blender da cidade da lagoa submersa feita com Geometry Nodes'],
  'Concept illustration of a snowy monastery clinging to a mountain ridge': ['산등성이에 매달린 눈 덮인 수도원의 컨셉 일러스트', '山の尾根にしがみつく雪の僧院のコンセプトイラスト', '依附在山脊上的雪中寺院概念插画', 'Ilustración de un monasterio nevado aferrado a una cresta', 'Illustration d\'un monastère enneigé accroché à une crête', 'Ilustração de um mosteiro nevado agarrado a uma crista'],
  'Blender render of the frozen monastery made with Geometry Nodes': ['지오메트리 노드로 만든 얼어붙은 수도원의 블렌더 렌더', 'ジオメトリーノードで作った凍てつく僧院のBlenderレンダー', '用几何节点制作的冰封寺院 Blender 渲染图', 'Render en Blender del monasterio helado hecho con Geometry Nodes', 'Rendu Blender du monastère gelé fait avec Geometry Nodes', 'Render no Blender do mosteiro congelado feito com Geometry Nodes'],
  'Concept illustration of a sun city with radial avenues on top of a mesa with a waterfall': ['폭포가 있는 메사 위, 방사형 대로가 뻗은 태양의 도시 컨셉 일러스트', '滝のあるメサの上に放射状の大通りが広がる太陽都市のコンセプトイラスト', '带瀑布的台地上、大道呈放射状的太阳之城概念插画', 'Ilustración de una ciudad del sol con avenidas radiales sobre una meseta con cascada', 'Illustration d\'une cité du soleil aux avenues rayonnantes sur une mesa à cascade', 'Ilustração de uma cidade do sol com avenidas radiais sobre uma mesa com cachoeira'],
  'Blender render of the mesa sun city made with Geometry Nodes': ['지오메트리 노드로 만든 메사 태양 도시의 블렌더 렌더', 'ジオメトリーノードで作ったメサの太陽都市のBlenderレンダー', '用几何节点制作的台地太阳之城 Blender 渲染图', 'Render en Blender de la ciudad del sol en la meseta hecha con Geometry Nodes', 'Rendu Blender de la cité du soleil sur la mesa faite avec Geometry Nodes', 'Render no Blender da cidade do sol na mesa feita com Geometry Nodes'],
  'Concept illustration of a moated mandala temple in the jungle': ['정글 속 해자로 둘러싸인 만다라 사원의 컨셉 일러스트', 'ジャングルの中、堀に囲まれた曼荼羅寺院のコンセプトイラスト', '丛林中被护城河环绕的曼陀罗神庙概念插画', 'Ilustración de un templo mandala con foso en la selva', 'Illustration d\'un temple mandala entouré de douves dans la jungle', 'Ilustração de um templo mandala com fosso na selva'],
  'Blender render of the moated mandala temple made with Geometry Nodes': ['지오메트리 노드로 만든 해자 만다라 사원의 블렌더 렌더', 'ジオメトリーノードで作った堀の曼荼羅寺院のBlenderレンダー', '用几何节点制作的护城河曼陀罗神庙 Blender 渲染图', 'Render en Blender del templo mandala con foso hecho con Geometry Nodes', 'Rendu Blender du temple mandala aux douves fait avec Geometry Nodes', 'Render no Blender do templo mandala com fosso feito com Geometry Nodes'],
  'A city carved into both walls of a red sandstone canyon: stepped cliffs, a river, cliff houses with doors and windows, zig-zag stairs, rope bridges, boulders, scrub and dusty light. Scrub the <em>Step</em> value to watch it build layer by layer.': [
    '붉은 사암 협곡 양쪽 벽을 깎아 만든 도시. 계단식 절벽, 강, 문과 창이 달린 절벽 집, 지그재그 계단, 밧줄 다리, 바위, 덤불, 먼지 낀 빛. <em>Step</em> 값을 움직이면 한 층씩 지어지는 걸 볼 수 있어요.',
    '赤い砂岩の峡谷の両壁に刻まれた都市。段々の崖、川、扉と窓のある崖の家、ジグザグ階段、吊り橋、岩、低木、砂ぼこりの光。<em>Step</em>の値を動かすと、層ごとに組み上がる様子が見られます。',
    '一座凿刻在红色砂岩峡谷两侧崖壁上的城市：阶梯状悬崖、河流、带门窗的崖居、之字形台阶、绳桥、巨石、灌木和尘土飞扬的光线。拖动 <em>Step</em> 值，可以看到它一层层搭建起来。',
    'Una ciudad tallada en ambas paredes de un cañón de arenisca roja: acantilados escalonados, un río, casas con puertas y ventanas, escaleras en zigzag, puentes de cuerda, rocas, matorral y luz polvorienta. Mueve el valor <em>Step</em> para verla construirse capa a capa.',
    'Une cité taillée dans les deux parois d\'un canyon de grès rouge : falaises en gradins, rivière, maisons troglodytes avec portes et fenêtres, escaliers en zigzag, ponts de corde, rochers, broussailles et lumière poussiéreuse. Faites varier la valeur <em>Step</em> pour la voir se construire couche par couche.',
    'Uma cidade esculpida nas duas paredes de um cânion de arenito vermelho: penhascos em degraus, um rio, casas com portas e janelas, escadas em zigue-zague, pontes de corda, rochas, arbustos e luz empoeirada. Mova o valor <em>Step</em> para vê-la surgir camada por camada.'],
  'A ruined city stepping down the inside of a volcanic caldera: 8 stone terraces with block-course walls, 7 stairways into the lake, hollow ruined houses, an island temple, rubble, moss and clouds spilling over the rim.': [
    '화산 칼데라 안쪽을 따라 계단처럼 내려가는 폐허 도시. 돌 블록 벽의 8단 테라스, 호수로 이어지는 7개의 계단, 속이 빈 폐가, 섬 위의 사원, 잔해, 이끼, 가장자리를 넘쳐 흐르는 구름.',
    '火山カルデラの内側を段々に下っていく廃墟都市。石積みの壁の8段のテラス、湖へ続く7本の階段、中が空っぽの廃屋、島の神殿、瓦礫、苔、そして縁からあふれ出す雲。',
    '一座沿火山口内壁层层下降的废墟城市：8 层砌石墙台地、7 条通往湖中的阶梯、空心的废屋、岛上神庙、碎石、苔藓，以及漫过火山口边缘的云。',
    'Una ciudad en ruinas que desciende por el interior de una caldera volcánica: 8 terrazas de piedra con muros de sillares, 7 escalinatas hacia el lago, casas en ruinas huecas, un templo en una isla, escombros, musgo y nubes que desbordan el borde.',
    'Une cité en ruine qui descend en gradins l\'intérieur d\'une caldeira : 8 terrasses de pierre aux murs appareillés, 7 escaliers vers le lac, maisons en ruine évidées, un temple sur une île, gravats, mousse et nuages débordant de la crête.',
    'Uma cidade em ruínas descendo em degraus pelo interior de uma caldeira vulcânica: 8 terraços de pedra com muros de blocos, 7 escadarias até o lago, casas em ruínas ocas, um templo numa ilha, entulho, musgo e nuvens transbordando pela borda.'],
  'A ruined city sinking into a turquoise lagoon: sand banks and jungle islands, water coloured only by depth, quay walls along the canals, roofless houses half under water, arcades and a two-tier aqueduct, towers and a citadel, rubble, palms, sea grass, coral and drifting mist.': [
    '청록빛 석호로 가라앉는 폐허 도시. 모래톱과 정글 섬, 깊이만으로 색이 정해지는 물, 운하를 따라 선 부두 벽, 반쯤 잠긴 지붕 없는 집, 아케이드와 2단 수도교, 탑과 성채, 잔해, 야자수, 해초, 산호, 흘러가는 안개.',
    'ターコイズのラグーンに沈んでいく廃墟都市。砂州とジャングルの島、深さだけで色が決まる水、運河沿いの岸壁、半分水に沈んだ屋根のない家、アーケードと2層の水道橋、塔と城塞、瓦礫、ヤシ、海草、珊瑚、漂う霧。',
    '一座沉入青绿泻湖的废墟城市：沙洲与丛林小岛、只由水深决定颜色的水面、沿运河的码头墙、半浸水中的无顶房屋、拱廊与双层引水渠、塔楼与城堡、碎石、棕榈、海草、珊瑚和飘荡的薄雾。',
    'Una ciudad en ruinas que se hunde en una laguna turquesa: bancos de arena e islas selváticas, agua coloreada solo por la profundidad, muelles a lo largo de los canales, casas sin techo medio sumergidas, arcadas y un acueducto de dos niveles, torres y una ciudadela, escombros, palmeras, pastos marinos, coral y bruma a la deriva.',
    'Une cité en ruine qui s\'enfonce dans un lagon turquoise : bancs de sable et îles de jungle, eau colorée par la seule profondeur, quais le long des canaux, maisons sans toit à demi immergées, arcades et aqueduc à deux niveaux, tours et citadelle, gravats, palmiers, herbiers, corail et brume flottante.',
    'Uma cidade em ruínas afundando numa lagoa turquesa: bancos de areia e ilhas de selva, água colorida só pela profundidade, cais ao longo dos canais, casas sem telhado meio submersas, arcadas e um aqueduto de dois níveis, torres e uma cidadela, entulho, palmeiras, ervas marinhas, coral e névoa à deriva.'],
  'A monastery stepping up a snowy ridge: cliffs and terrace walls, whitewashed halls with snowy roofs, a golden main hall, halls clinging to the cliffs, stairways, steaming hot spring pools, frozen falls and icicles, prayer flags, chortens, pines and a sea of cloud below.': [
    '눈 덮인 능선을 따라 계단처럼 올라가는 수도원. 절벽과 테라스 벽, 눈 쌓인 지붕의 흰 전각, 황금빛 본당, 절벽에 매달린 전각, 계단, 김이 오르는 온천, 얼어붙은 폭포와 고드름, 룽다 깃발, 초르텐, 소나무, 그리고 발아래 운해.',
    '雪の尾根を段々に登っていく僧院。崖と段丘の壁、雪の屋根の白壁の堂、黄金の本堂、崖にしがみつく堂、階段、湯気の立つ温泉、凍った滝とつらら、祈祷旗、仏塔、松、そして眼下の雲海。',
    '一座沿雪岭层层而上的寺院：悬崖与梯台墙、积雪屋顶的白墙殿堂、金色主殿、依附悬崖的殿宇、台阶、冒着热气的温泉池、冰瀑与冰柱、经幡、佛塔、松树，以及脚下的云海。',
    'Un monasterio que asciende por una cresta nevada: acantilados y muros de terrazas, salas encaladas con tejados nevados, una sala principal dorada, salas aferradas a los acantilados, escaleras, pozas termales humeantes, cascadas heladas y carámbanos, banderas de oración, chortens, pinos y un mar de nubes abajo.',
    'Un monastère qui grimpe une crête enneigée : falaises et murs en terrasses, salles blanchies à la chaux aux toits enneigés, une salle principale dorée, des salles accrochées aux falaises, escaliers, bassins de source chaude fumants, cascades gelées et stalactites de glace, drapeaux de prière, chortens, pins et une mer de nuages en contrebas.',
    'Um mosteiro subindo uma crista nevada: penhascos e muros de terraços, salões caiados com telhados nevados, um salão principal dourado, salões agarrados aos penhascos, escadarias, piscinas termais fumegantes, cachoeiras congeladas e pingentes de gelo, bandeiras de oração, chortens, pinheiros e um mar de nuvens abaixo.'],
  'A city on top of a sandstone mesa: avenues spreading like sunrays from a great stepped pyramid, a broken ring road, six district temples, 133 houses, a river that falls off the cliff lip in one long drop, jungle, and a sea of fog with low, hard sunlight.': [
    '사암 메사 꼭대기의 도시. 거대한 계단식 피라미드에서 햇살처럼 퍼지는 대로, 끊어진 순환로, 여섯 구역의 사원, 133채의 집, 절벽 끝에서 한 번에 길게 떨어지는 강, 정글, 낮고 강한 햇빛 아래의 안개 바다.',
    '砂岩のメサの頂にある都市。巨大な階段ピラミッドから陽光のように広がる大通り、途切れた環状道路、6つの地区の神殿、133軒の家、崖の縁から一気に落ちる川、ジャングル、そして低く鋭い日差しの霧の海。',
    '一座位于砂岩台地顶上的城市：从巨大阶梯金字塔如阳光般放射展开的大道、断裂的环路、六座街区神庙、133 栋房屋、从崖边一落千丈的河流、丛林，以及低斜强烈阳光下的雾海。',
    'Una ciudad en lo alto de una meseta de arenisca: avenidas que se abren como rayos de sol desde una gran pirámide escalonada, una carretera de circunvalación rota, seis templos de distrito, 133 casas, un río que cae del borde del acantilado en un solo salto, selva y un mar de niebla con sol bajo y duro.',
    'Une cité au sommet d\'une mesa de grès : des avenues rayonnant comme des rayons de soleil autour d\'une grande pyramide à degrés, une rocade brisée, six temples de quartier, 133 maisons, une rivière qui tombe du rebord de la falaise d\'un seul jet, la jungle, et une mer de brume sous un soleil bas et dur.',
    'Uma cidade no alto de uma mesa de arenito: avenidas que se abrem como raios de sol a partir de uma grande pirâmide em degraus, um anel viário partido, seis templos de distrito, 133 casas, um rio que despenca da borda do penhasco numa única queda, selva e um mar de neblina com sol baixo e forte.'],
  'Nested square walls with one broken ring, mirror-still moats that reflect the temple and the sky, causeways, a central temple of three terraces and five towers, chipped stone blocks, banyan trees, jungle and mist under a low, hard sun.': [
    '겹겹이 둘러싼 사각 성벽과 한 군데 무너진 고리, 사원과 하늘을 거울처럼 비추는 잔잔한 해자, 둑길, 3단 테라스와 5개의 탑으로 된 중앙 사원, 이 빠진 돌 블록, 반얀나무, 정글, 낮고 강한 햇빛 아래의 안개.',
    '入れ子になった四角い城壁と崩れた一つの環、寺院と空を鏡のように映す静かな堀、土手道、3段のテラスと5つの塔の中央寺院、欠けた石ブロック、ガジュマル、ジャングル、低く鋭い日差しの中の霧。',
    '层层嵌套的方形城墙，其中一圈已经坍塌；如镜般静止的护城河倒映着神庙与天空；堤道、由三层台基和五座塔组成的中央神庙、残缺的石块、榕树、丛林，以及低斜强烈阳光下的薄雾。',
    'Murallas cuadradas concéntricas con un anillo derruido, fosos quietos como espejos que reflejan el templo y el cielo, calzadas, un templo central de tres terrazas y cinco torres, bloques de piedra desconchados, banianos, selva y bruma bajo un sol bajo y duro.',
    'Des enceintes carrées imbriquées dont un anneau est brisé, des douves immobiles comme des miroirs qui reflètent le temple et le ciel, des chaussées, un temple central à trois terrasses et cinq tours, des blocs de pierre ébréchés, des banians, la jungle et la brume sous un soleil bas et dur.',
    'Muralhas quadradas concêntricas com um anel rompido, fossos parados como espelhos que refletem o templo e o céu, calçadas, um templo central de três terraços e cinco torres, blocos de pedra lascados, figueiras-de-bengala, selva e névoa sob um sol baixo e forte.'],
  'How to open': ['여는 방법', '開き方', '打开方法', 'Cómo abrirlo', 'Comment l\'ouvrir', 'Como abrir'],
  'Unzip and open the .blend in Blender 5.3 or newer (the files were saved in 5.3).': ['압축을 풀고 .blend 파일을 Blender 5.3 이상에서 여세요(5.3에서 저장한 파일이에요).', '解凍して、.blendをBlender 5.3以降で開きます（5.3で保存したファイルです）。', '解压后用 Blender 5.3 或更高版本打开 .blend（文件以 5.3 保存）。', 'Descomprime y abre el .blend en Blender 5.3 o posterior (los archivos se guardaron en 5.3).', 'Décompressez puis ouvrez le .blend dans Blender 5.3 ou plus récent (les fichiers ont été enregistrés en 5.3).', 'Descompacte e abra o .blend no Blender 5.3 ou mais recente (os arquivos foram salvos no 5.3).'],
  'Select the city object and open the Geometry Nodes editor. The main tree has an integer <em>Step</em> node: set it from 1 up to the last step to see each layer appear.': [
    '도시 오브젝트를 선택하고 지오메트리 노드 에디터를 여세요. 메인 트리에 정수 <em>Step</em> 노드가 있어요. 1부터 마지막 단계까지 올리면 층이 하나씩 나타나요.',
    '都市オブジェクトを選択し、ジオメトリーノードエディターを開きます。メインツリーに整数の<em>Step</em>ノードがあるので、1から最後のステップまで上げると各レイヤーが現れます。',
    '选中城市对象并打开几何节点编辑器。主节点树里有一个整数 <em>Step</em> 节点：把它从 1 调到最后一步，就能看到每一层依次出现。',
    'Selecciona el objeto de la ciudad y abre el editor de Geometry Nodes. El árbol principal tiene un nodo entero <em>Step</em>: súbelo de 1 hasta el último paso para ver aparecer cada capa.',
    'Sélectionnez l\'objet de la cité et ouvrez l\'éditeur Geometry Nodes. L\'arbre principal contient un node entier <em>Step</em> : réglez-le de 1 jusqu\'à la dernière étape pour voir chaque couche apparaître.',
    'Selecione o objeto da cidade e abra o editor de Geometry Nodes. A árvore principal tem um nó inteiro <em>Step</em>: ajuste de 1 até o último passo para ver cada camada surgir.'],
  'Every layer is its own node group, so Tab into one to read it. The PDF explains each one and the values worth changing.': [
    '층마다 별도의 노드 그룹이라 Tab으로 들어가서 읽어 볼 수 있어요. PDF에 각 그룹과 바꿔 볼 만한 값이 설명돼 있어요.',
    '各レイヤーは個別のノードグループなので、Tabで中に入って読めます。PDFでそれぞれの仕組みと、変えてみる価値のある値を解説しています。',
    '每一层都是独立的节点组，按 Tab 进入即可查看。PDF 会讲解每一组以及值得调整的参数。',
    'Cada capa es su propio grupo de nodos, así que entra con Tab para leerla. El PDF explica cada uno y los valores que vale la pena cambiar.',
    'Chaque couche est un groupe de nodes à part : entrez-y avec Tab pour la lire. Le PDF explique chacun et les valeurs à modifier.',
    'Cada camada é um grupo de nós próprio, então entre com Tab para ler. O PDF explica cada um e os valores que vale a pena mudar.'],
  [`More breakdowns every day on ${IG}. Comment on a reel if you want the next one as a free pack.`]: [
    `${IG}에 매일 새 제작 과정을 올려요. 다음 무료 팩으로 받고 싶은 릴스에 댓글을 남겨 주세요.`,
    `${IG}で毎日ブレイクダウンを公開中。次の無料パックにしてほしいリールにコメントしてください。`,
    `每天在 ${IG} 更新制作拆解。想要哪个作为下一个免费包，就在那条短视频下留言吧。`,
    `Más procesos cada día en ${IG}. Comenta en un reel si quieres que sea el próximo pack gratis.`,
    `De nouveaux making-of chaque jour sur ${IG}. Commentez un reel si vous voulez le prochain en pack gratuit.`,
    `Novos processos todo dia no ${IG}. Comente num reel se quiser o próximo como pack grátis.`],
  'Like these packs? Meet our add-ons': ['이 팩이 마음에 드셨나요? 저희 애드온도 만나 보세요', 'このパックが気に入ったら、アドオンもどうぞ', '喜欢这些资源包？来看看我们的插件', '¿Te gustan estos packs? Conoce nuestros add-ons', 'Ces packs vous plaisent ? Découvrez nos add-ons', 'Curtiu estes packs? Conheça nossos add-ons'],
  'Small Blender tools we built for our own work. One-time purchase on Gumroad.': ['저희 작업에 쓰려고 직접 만든 작은 블렌더 도구예요. Gumroad에서 한 번 구매하면 돼요.', '自分たちの制作のために作った小さなBlenderツールです。Gumroadで買い切りです。', '我们为自己的创作打造的小巧 Blender 工具。在 Gumroad 一次性购买。', 'Pequeñas herramientas de Blender que creamos para nuestro propio trabajo. Pago único en Gumroad.', 'De petits outils Blender créés pour notre propre travail. Achat unique sur Gumroad.', 'Pequenas ferramentas de Blender que criamos para o nosso próprio trabalho. Compra única no Gumroad.'],
  'Home': ['홈', 'ホーム', '首页', 'Inicio', 'Accueil', 'Início'],
  'Add-ons store': ['애드온 스토어', 'アドオンストア', '插件商店', 'Tienda de add-ons', 'Boutique d\'add-ons', 'Loja de add-ons'],
};

// patterned strings
const STATS = [
  (g, p) => `노드 그룹 ${g}개 · ${p}개 조각 · Cycles`, (g, p) => `ノードグループ ${g} · ${p} ピース · Cycles`, (g, p) => `${g} 个节点组 · ${p} 个部件 · Cycles`,
  (g, p) => `${g} grupos de nodos · ${p.replace(/,/g, '.')} piezas · Cycles`, (g, p) => `${g} groupes de nodes · ${p.replace(/,/g, '\u202f')} pièces · Cycles`, (g, p) => `${g} grupos de nós · ${p.replace(/,/g, '.')} peças · Cycles`];
const ZIP = [
  f => `Zip: ${f}, PDF 가이드, 컨셉 일러스트.`, f => `Zip：${f}、PDFガイド、コンセプトイラスト。`, f => `压缩包：${f}、PDF 指南、概念插画。`,
  f => `Zip: ${f}, la guía PDF y la ilustración.`, f => `Zip : ${f}, le guide PDF et l'illustration.`, f => `Zip: ${f}, o guia em PDF e a ilustração.`];

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const keys = Object.keys(T).sort((a, b) => b.length - a.length);
const url = (code, page) => `${SITE}${code === 'en' ? '' : '/' + code}${page}`;

function localize(html, page, code) {
  const li = Object.keys(LANGS).indexOf(code) - 1, L = LANGS[code];
  html = html.replace(/<!--i18n:\w+-->[\s\S]*?<!--\/i18n-->/g, '');
  // shared head + switcher (also written back into the English source)
  const alts = Object.keys(LANGS).map(c => `<link rel="alternate" hreflang="${LANGS[c].html}" href="${url(c, page)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${url('en', page)}">`;
  const others = Object.keys(LANGS).filter(c => c !== code).map(c => `<meta property="og:locale:alternate" content="${LANGS[c].locale}">`).join('');
  html = html.replace('</head>', `<!--i18n:head-->${alts}<meta property="og:locale" content="${L.locale}">${others}<script src="/assets/lang.js"></script><!--/i18n--></head>`);
  const menu = `<!--i18n:nav--><details class="lang"><summary aria-label="Language">${code.toUpperCase()}</summary><div>${Object.keys(LANGS).map(c => `<a href="${url(c, page).replace(SITE, '')}" hreflang="${LANGS[c].html}" lang="${LANGS[c].html}"${c === code ? ' aria-current="page"' : ''}>${LANGS[c].name}</a>`).join('')}</div></details><!--/i18n-->`;
  html = html.includes('</nav>') ? html.replace('</nav>', menu + '</nav>') : html.replace('</header>', menu + '</header>');
  if (code === 'en') return html;

  html = html.replace(/<html lang="en">/, `<html lang="${L.html}">`)
    .replace(`<link rel="canonical" href="${url('en', page)}">`, `<link rel="canonical" href="${url(code, page)}">`)
    .replace(`<meta property="og:url" content="${url('en', page)}">`, `<meta property="og:url" content="${url(code, page)}">`)
    .replace('<summary aria-label="Language">', `<summary aria-label="${T.Language[li]}">`);
  // relative links -> root paths; links to translated pages stay inside this language
  html = html.replace(/(src|href)="(?!https?:|mailto:|#|\/|data:)([^"]*)"/g, (_, a, v) => {
    const u = new URL(v, SITE + page), p = u.pathname;
    return `${a}="${PAGES.includes(p) ? '/' + code + p : p}${u.search}${u.hash}"`;
  });
  for (const k of keys) html = html.replace(new RegExp(`(?<=[>"])${esc(k)}(?=[<"])`, 'g'), T[k][li]);
  html = html.replace(/(\d+) node groups · ([\d,]+) pieces · Cycles/g, (_, g, p) => STATS[li](g, p))
    .replace(/Zip: (\S+\.blend), the PDF guide, the concept illustration\./g, (_, f) => ZIP[li](f));
  return html;
}

// English text left untranslated (visible text found verbatim in the English page), so a new string never ships silently
const texts = html => (html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').match(/>[^<]*[A-Za-z]{3,}[^<]*</g) || []).map(s => s.slice(1, -1).trim());
const SAME = /^(Sleepy Coyote( Studio)?|Gearheart|ShapeForge|Painterly Filter|Pass Extract|Jibung|Instagram.*|Threads|YouTube|Facebook|Android|English|Español|Français|Português|日本語|한국어|简体中文|EN|Contact|Illustration|Step|\.blend|©.*|contact@sleepycoyote\.com)$/;

const chars = new Set();
for (const page of PAGES) {
  const file = page.slice(1) + 'index.html', src = readFileSync(file, 'utf8');
  writeFileSync(file, localize(src, page, 'en'));
  for (const code of CODES) {
    const out = localize(src, page, code), dir = code + page, en = new Set(texts(src));
    texts(out).filter(s => en.has(s) && !SAME.test(s)).forEach(s => console.warn(`i18n ${dir}: untranslated "${s.slice(0, 70)}"`));
    if (code === 'ko') for (const c of out) if (c >= '\uac00' && c <= '\ud7a3') chars.add(c);
    mkdirSync(dir, { recursive: true });
    writeFileSync(dir + 'index.html', out);
  }
}
// Hangul used by the Korean pages: the Korean font subsets must cover exactly these (src/fonts.py)
writeFileSync('src/ko-chars.txt', [...chars].sort().join(''));

// sitemap: every language version, each listing its siblings
const sm = readFileSync('sitemap.xml', 'utf8');
const rest = (sm.match(/<url><loc>[^<]*<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<\/url>/g) || []).filter(u => !PAGES.some(p => u.includes(`<loc>${SITE}${p}</loc>`)) && !/<loc>[^<]*\/(ko|ja|zh|es|fr|pt)\//.test(u));
const lastmod = p => (sm.match(new RegExp(`<loc>${esc(SITE + p)}</loc><lastmod>([^<]*)`)) || [])[1];
const entries = PAGES.flatMap(p => Object.keys(LANGS).map(c => `  <url><loc>${url(c, p)}</loc>${lastmod(p) ? `<lastmod>${lastmod(p)}</lastmod>` : ''}${Object.keys(LANGS).map(o => `<xhtml:link rel="alternate" hreflang="${LANGS[o].html}" href="${url(o, p)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${url('en', p)}"/></url>`));
writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n${rest.map(u => '  ' + u).join('\n')}\n</urlset>\n`);
console.log(`i18n: ${PAGES.length} pages x ${CODES.length} languages, sitemap ${entries.length + rest.length} urls`);
