import handler from '../../server/dl.js';

export const onRequest = (c) => { globalThis.__env = c.env; return handler(c.request); };
