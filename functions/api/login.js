import handler from '../../server/login.js';

export const onRequest = (c) => { globalThis.__env = c.env; return handler(c.request); };
