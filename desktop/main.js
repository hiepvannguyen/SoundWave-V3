// SoundWave Desktop (Electron): bọc trang web SoundWave thành app .exe
// - cửa sổ không viền, nút thu nhỏ / phóng to / đóng do giao diện web vẽ
// - mini player (cửa sổ nhỏ, luôn trên cùng), thu xuống khay hệ thống khi đóng, phím media toàn cục
const { app, BrowserWindow, ipcMain, shell, Tray, Menu, globalShortcut, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

const SITE = process.env.SOUNDWAVE_URL || 'https://soundwave-v3.onrender.com';
if (!app.requestSingleInstanceLock()) app.quit();

let win = null, tray = null, quitting = false, saved = null;
const iconPath = path.join(__dirname, 'build', 'icon.png');
const hasIcon = fs.existsSync(iconPath);

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 800, minWidth: 360, minHeight: 130, frame: false, show: false, backgroundColor: '#000000',
    title: 'SoundWave', icon: hasIcon ? iconPath : undefined,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false,
      backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' },
  });
  // Google chặn đăng nhập từ trình duyệt nhúng có chữ "Electron" trong user-agent
  win.webContents.setUserAgent(win.webContents.getUserAgent().replace(/\sElectron\/[\d.]+/, '').replace(/\ssoundwave-desktop\/[\d.]+/i, ''));
  win.loadURL(SITE);

win.webContents.openDevTools({ mode: 'detach' });

win.webContents.on('did-fail-load', (_event, code, description, url) => {
  console.error('[LOAD ERROR]', code, description, url);
});

win.webContents.on('console-message', (_event, details) => {
  console.log('[BROWSER]', details.message);
});
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.on('close', e => { if (!quitting && tray) { e.preventDefault(); win.hide(); } });   // đóng cửa sổ = thu xuống khay, nhạc vẫn phát
  win.on('closed', () => { win = null; });
}

function createTray() {
  if (!hasIcon) return;                       // không có icon thì đóng cửa sổ sẽ thoát hẳn
  tray = new Tray(nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 }));
  tray.setToolTip('SoundWave');
  const show = () => { if (!win) createWindow(); else { win.show(); win.focus(); } };
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Mở SoundWave', click: show },
    { label: 'Phát / Tạm dừng', click: () => win && win.webContents.send('media-key', 'play') },
    { label: 'Bài sau', click: () => win && win.webContents.send('media-key', 'next') },
    { label: 'Bài trước', click: () => win && win.webContents.send('media-key', 'prev') },
    { type: 'separator' },
    { label: 'Thoát', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', show);
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
app.on('before-quit', () => { quitting = true; });
app.whenReady().then(() => {
  createWindow(); createTray();
  for (const [key, cmd] of [['MediaPlayPause', 'play'], ['MediaNextTrack', 'next'], ['MediaPreviousTrack', 'prev']]) {
    try { globalShortcut.register(key, () => win && win.webContents.send('media-key', cmd)); } catch { }
  }
});
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => { if (!tray) app.quit(); });

ipcMain.on('win', (_e, act) => {
  if (!win) return;
  if (act === 'min') win.minimize(); else if (act === 'max') (win.isMaximized() ? win.unmaximize() : win.maximize()); else if (act === 'close') win.close(); else if (act === 'quit') { quitting = true; app.quit(); }
});
ipcMain.on('top', (_e, on) => { if (win) win.setAlwaysOnTop(!!on, 'floating'); });
ipcMain.on('mini', (_e, on, opts) => {
  if (!win) return;
  if (on) {
    if (win.isMaximized()) win.unmaximize();
    if (!saved) saved = win.getBounds();
    win.setMinimumSize(340, 130); win.setSize(400, opts && opts.video ? 370 : 150); win.setAlwaysOnTop(true, 'floating');
  } else {
    win.setAlwaysOnTop(false); win.setMinimumSize(360, 130); if (saved) { win.setBounds(saved); saved = null; }
  }
});
ipcMain.on('bluetooth', () => {
  const url = process.platform === 'win32' ? 'ms-settings:bluetooth' : process.platform === 'darwin' ? 'x-apple.systempreferences:com.apple.Bluetooth' : null;
  if (url) shell.openExternal(url);
});
