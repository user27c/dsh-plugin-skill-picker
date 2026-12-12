/**
 * dsh-plugin-skill-picker — Node 侧空插件占位（必须存在）。
 *
 * 这是纯浏览器端（client）插件：Web UI 侧的真正实现在 dist/client.js。
 * 但 cordis-plugin-loader 对入口树每个 entry 都要 import() 根入口，
 * 缺了它会抛 ERR_PACKAGE_PATH_NOT_EXPORTED 拖垮整棵插件树。
 */
export function apply() {}
