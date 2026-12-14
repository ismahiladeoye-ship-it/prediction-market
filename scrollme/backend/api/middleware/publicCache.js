// Catalogue answers (product lists, product pages, Specials, shop details) are
// the same for every visitor, so Vercel's CDN may serve one copy to everyone
// instead of running the server for each visit. This keeps function runs and
// CPU time (Vercel usage) low. The CDN keeps a copy for `seconds` (5 minutes)
// and may serve it for as long again while it refreshes in the background;
// browsers keep their own copy for a minute, so going back and forth between
// pages costs nothing. Only successful answers are shared. Checkout always
// uses live prices and stock.
const publicCache =
  (seconds = 300) =>
  (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const json = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode === 200) res.set('Cache-Control', `public, max-age=60, s-maxage=${seconds}, stale-while-revalidate=${seconds}`);
      return json(body);
    };
    next();
  };

module.exports = publicCache;
