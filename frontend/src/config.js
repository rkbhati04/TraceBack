// When true, the public site runs as a fully static catalogue: the
// homepage and item detail pages read from `src/data/items.js` with zero
// API requests, and a stored session is trusted from the JWT payload
// instead of calling /auth/me on load. Account actions (sign in, register,
// posting, claiming) still talk to the API.
//
// Set this to false to always revalidate the session against /auth/me.
export const STATIC_MODE = true;
