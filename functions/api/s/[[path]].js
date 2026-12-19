import handler from '../../../server/social.js';

export const onRequest = (c) => { globalThis.__env = c.env; return handler(c.request); };
