'use strict'
Object.defineProperty(exports, "__esModule", { value: true });
const __vxDef = (m) => (m && m.__esModule ? m.default : m);
const __vxNs = (m) => (m && m.__esModule ? m : (m !== null && (typeof m === 'object' || typeof m === 'function') ? Object.assign(Object.create(null), m, { default: m }) : { default: m }));
const __vxExports = {};
// engine3/7 + tambahan ekspor dari salinan DAEMON-OS
Object.assign(__vxExports, __vxNs(require("./daemonos-asset-manager.js")));
const __vxm0 = require("./daemonos-asset-manager.js"); __vxExports["default"] = __vxDef(__vxm0);
const __vxm1 = require("./daemonos-asset-manager.extra.js"); __vxExports["loadAssetBuffer"] = __vxm1["loadAssetBuffer"]; __vxExports["fetchAndCacheAsset"] = __vxm1["fetchAndCacheAsset"];


Object.defineProperties(exports, Object.getOwnPropertyDescriptors(__vxExports));
