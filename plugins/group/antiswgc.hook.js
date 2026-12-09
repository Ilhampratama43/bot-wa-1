// group/antiswgc.hook — menghapus status grup dari member non-admin bila .antiswgc on
module.exports = {
  name: 'antiswgc-hook',
  hook: true,
  passive: async (ctx) => {
    if (!ctx.isGroup) return false
    await require('../../lib/antiswgc').enforce(ctx)
    return false
  }
}
