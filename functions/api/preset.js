import handler from '../../server/preset.js';

export const onRequest = (c) => { globalThis.__env = c.env; return handler(c.request); };
