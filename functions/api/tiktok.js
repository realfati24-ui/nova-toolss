import handler from '../../server/tiktok.js';

export const onRequest = (c) => { globalThis.__env = c.env; return handler(c.request); };
