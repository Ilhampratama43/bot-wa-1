'use strict'
Object.defineProperty(exports, "__esModule", { value: true });
const __vxExports = {};
// Shim DAEMON-OS: buttons-send.js milik DAEMON-OS meng-import '../import.js' (import global DAEMON-OS yang berat).
// Di DAEMON-OS cukup menyediakan global yang dipakai helper pengirim.
const polls = {}
if (typeof global.getPollCommands !== 'function') global.getPollCommands = () => polls



Object.defineProperties(exports, Object.getOwnPropertyDescriptors(__vxExports));
