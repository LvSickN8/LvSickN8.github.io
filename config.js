// 只填 Worker 的公开 HTTPS 地址，不带 /api。不要在这里写管理密钥。
// 在 Worker 里设置 ALLOWED_ORIGIN = https://lvsickn8.github.io
window.FULGOR_API = 'https://billowing-dew-7e3e.zkaydhl.workers.dev';

// 若不发布原歌单，设为 false 并在上传前移除 assets/audio 文件夹。
// 仅切换这个开关会隐藏列表，不会删除已经上传的文件。
window.FULGOR_BUNDLED_AUDIO = true;
