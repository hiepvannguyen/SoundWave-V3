const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('swDesktop', {
  isDesktop: true, platform: process.platform,
  minimize: () => ipcRenderer.send('win', 'min'), maximize: () => ipcRenderer.send('win', 'max'), close: () => ipcRenderer.send('win', 'close'), quit: () => ipcRenderer.send('win', 'quit'),
  alwaysOnTop: on => ipcRenderer.send('top', on), mini: (on, opts) => ipcRenderer.send('mini', on, opts || {}), openBluetooth: () => ipcRenderer.send('bluetooth'),
  onMediaKey: cb => ipcRenderer.on('media-key', (_e, k) => cb(k)),
});
