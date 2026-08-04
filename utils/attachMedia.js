const db = require('../config/db');

// Given an array of post rows (each with an `id`), fetches all their media
// rows in one query and attaches `post.media = [...]` to each post in place.
// Avoids row-duplication issues you'd get from a straight SQL JOIN when a
// post has multiple photos/videos.
async function attachMedia(posts) {
  if (!posts || posts.length === 0) return posts;

  const ids = posts.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');
  const [mediaRows] = await db.query(
    `SELECT * FROM post_media WHERE post_id IN (${placeholders}) ORDER BY id ASC`,
    ids
  );

  const byPost = {};
  for (const m of mediaRows) {
    if (!byPost[m.post_id]) byPost[m.post_id] = [];
    byPost[m.post_id].push(m);
  }

  for (const post of posts) {
    post.media = byPost[post.id] || [];
  }

  return posts;
}

module.exports = { attachMedia };
