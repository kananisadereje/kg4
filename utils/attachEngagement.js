const db = require('../config/db');

// Given an array of post rows (each with an `id`), attaches:
//   post.likeCount   - total number of likes
//   post.likedByMe   - true/false, only meaningful if currentUserId is given
//   post.comments    - array of { id, body, created_at, author_name, author_id }
// in place, using a few batched queries instead of one query per post.
async function attachEngagement(posts, currentUserId) {
  if (!posts || posts.length === 0) return posts;

  const ids = posts.map((p) => p.id);
  const placeholders = ids.map(() => '?').join(',');

  const [likeRows] = await db.query(
    `SELECT post_id, COUNT(*) AS cnt FROM post_likes WHERE post_id IN (${placeholders}) GROUP BY post_id`,
    ids
  );
  const likeCounts = {};
  for (const row of likeRows) likeCounts[row.post_id] = row.cnt;

  let likedByMeSet = new Set();
  if (currentUserId) {
    const [myLikes] = await db.query(
      `SELECT post_id FROM post_likes WHERE user_id = ? AND post_id IN (${placeholders})`,
      [currentUserId, ...ids]
    );
    likedByMeSet = new Set(myLikes.map((r) => r.post_id));
  }

  const [commentRows] = await db.query(
    `SELECT post_comments.*, users.name AS author_name
     FROM post_comments
     JOIN users ON post_comments.user_id = users.id
     WHERE post_id IN (${placeholders})
     ORDER BY post_comments.created_at ASC`,
    ids
  );
  const commentsByPost = {};
  for (const c of commentRows) {
    if (!commentsByPost[c.post_id]) commentsByPost[c.post_id] = [];
    commentsByPost[c.post_id].push(c);
  }

  for (const post of posts) {
    post.likeCount = likeCounts[post.id] || 0;
    post.likedByMe = likedByMeSet.has(post.id);
    post.comments = commentsByPost[post.id] || [];
  }

  return posts;
}

module.exports = { attachEngagement };
