import handler from '../../server/profile.js';

export const onRequest = (c) => { globalThis.__env = c.env; return handler(c.request); };
