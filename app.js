require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const flash = require('connect-flash');
const methodOverride = require('method-override');
const passport = require('./config/passport');

const initDb = require('./config/initDb');
const db = require('./config/db');
const { attachMedia } = require('./utils/attachMedia');
const { attachEngagement } = require('./utils/attachEngagement');
const { isAuthenticated, setNoCacheHeaders } = require('./middleware/auth');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const profileRoutes = require('./routes/profileRoutes');
const messageRoutes = require('./routes/messageRoutes');
const meetingRoutes = require('./routes/meetingRoutes');


const app = express();

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parsing + static files
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
// The legacy office/kebele pages (index.html, about.html, etc.) reference
// their own CSS/images with relative paths ("all.css", "sh.jpg", ...) that
// live in the project root, so we also serve the root as static.
// SECURITY NOTE: this makes .env, node_modules, config/, routes/, views/,
// middleware/, and utils/ technically fetchable over HTTP too (e.g.
// GET /.env). If this ever goes to production, move the office pages'
// html/css/images into public/office/ and delete this line.
app.use(express.static(path.join(__dirname, '')));
app.use(methodOverride('_method'));

// Prevent browsers from restoring a previous authenticated page after logout.
app.use((req, res, next) => {
  setNoCacheHeaders(res);
  next();
});

// Sessions + flash messages
app.use(session({
  store: new pgSession({
    pool: db.pool,
    tableName: 'session'
  }),
  secret: process.env.SESSION_SECRET || 'dev_secret_change_me',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 * 8 } // 8 hours
}));
app.use(flash());
app.use(passport.initialize());

// Make current user + flash messages available in every view
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.successMsg = req.flash('success');
  res.locals.errorMsg = req.flash('error');
  res.locals.unreadMessageCount = 0;
  next();
});

// Unread chat badge count, available on every page for any logged-in user.
// Runs after currentUser is set; failures (e.g. DB briefly down) are silent
// so a chat-count query never breaks page rendering.
app.use(async (req, res, next) => {
  if (!res.locals.currentUser) return next();
  try {
    const [[row]] = await db.query(
      'SELECT COUNT(*) AS c FROM messages WHERE receiver_id = ? AND is_read = 0',
      [res.locals.currentUser.id]
    );
    res.locals.unreadMessageCount = row.c;
  } catch (err) {
    // ignore - badge just stays at 0
  }
  next();
});

// Routes
app.use('/', authRoutes);
app.use('/user', userRoutes);
app.use('/admin', adminRoutes);
app.use('/profile', profileRoutes);
app.use('/messages', messageRoutes);
app.use('/meetings', meetingRoutes);

// Public home page - shows only APPROVED posts (with all their attached media), open to everyone
app.get('/', async (req, res) => {
  try {
    const [posts] = await db.query(`
      SELECT posts.*, users.id AS author_id, users.name AS author_name, users.profile_image AS author_image
      FROM posts
      JOIN users ON posts.user_id = users.id
      WHERE posts.status = 'approved'
      ORDER BY posts.created_at DESC
    `);
    await attachMedia(posts);
    res.render('home', { title: 'Home', posts });
  } catch (err) {
    console.error(err);
    res.render('home', { title: 'Home', posts: [] });
  }
});

//index page


// Route for the home page
app.get('/index', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'index.html'));
});

// Route for the home page
app.get('/about', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'about.html'));
});

// Route for the home page
app.get('/egdu-woreda', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'egdu-woreda.html'));
});

// Route for the home page
app.get('/gudu-woreda', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'gudu-woreda.html'));
});

// Route for the home page
app.get('/guje-woreda', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'guje-woreda.html'));
});

// Route for the home page
app.get('/kolobo-woreda', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'kolobo-woreda.html'));
});

// Route for the home page
app.get('/message', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'message.html'));
});

// Route for the home page
app.get('/leader', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'leader.html'));
});

// Route for the home page
app.get('/history', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'history.html'));
});

// Route for the home page
app.get('/service', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'service.html'));
});

// Route for the home page
app.get('/Adminstration-Cluster', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Administration-Cluster.html'));
});

// Route for the home page
app.get('/administrationoffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'administrationoffice.html'));
});

// Route for the home page
app.get('/Service-Cluster', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Service-Cluster.html'));
});

// Route for the home page
app.get('/Agriculture-Cluster', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Agriculture-Cluster.html'));
});
// Route for the home page
app.get('/agricultureOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'agricultureOffice.html'));
});
// Route for the home page
app.get('/anttorney', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'anttorney.html'));
});

// Route for the home page
app.get('/BusagonofaOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'BusagonofaOffice.html'));
});

// Route for the home page
app.get('/cadastraOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'cadastraOffice.html'));
});

// Route for the home page
app.get('/civil', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'civil_registrationoffice.html'));
});

// Route for the home page
app.get('/TradeOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'TradeOffice.html'));
});

// Route for the home page
app.get('/Communicationoffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Communicationoffice.html'));
});

// Route for the home page
app.get('/constructionOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'constructionOffice.html'));
});

// Route for the home page
app.get('/cooperative', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'CooperativeOffice.html'));
});

// Route for the home page
app.get('/Culture-tourismOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Culture-tourismOffice.html'));
});

// NOTE: there is no development.html anywhere in the project, so this route
// was always going to 404. Create the file, or point this at the right page,
// then re-enable it.
// app.get('/development', (req, res) => {
//     res.sendFile(path.join(__dirname, '', 'development.html'));
// });

// Route for the home page
app.get('/economical', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Economic-Cluster.html'));
});

// Route for the home page
app.get('/EducationOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'EducationOffice.html'));
});

// Route for the home page
app.get('/atenoOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'atenoOffice.html'));
});

// Route for the home page
app.get('/finance', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'financeOffice.html'));
});

// Route for the home page
app.get('/HealthOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'HealthOffice.html'));
});

// Route for the home page
app.get('/house', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'house.html'));
});

// Route for the home page
app.get('/chuoOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'chuoOffice.html'));
});

// Route for the home page
app.get('/just', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'just.html'));
});

// Route for the home page
app.get('/landOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'landOffice.html'));
});

// Route for the home page
app.get('/militiaOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'militiaOffice.html'));
});

// Route for the home page
app.get('/water_mineralOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'water_mineralOffice.html'));
});

// Route for the home page
app.get('/PlanOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'PlanOffice.html'));
});

// Route for the home page
app.get('/police', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'police.html'));
});

// NOTE: there is no polotical.html anywhere in the project, so this route
// was always going to 404. Create the file, or point this at the right page,
// then re-enable it.
// app.get('/polotical', (req, res) => {
//     res.sendFile(path.join(__dirname, '', 'polotical.html'));
// });

// Route for the home page
app.get('/privacy', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'privacy.html'));
});

// Route for the home page
app.get('/project', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'project.html'));
});

// Route for the home page
app.get('/pshrdOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'pshrdOffice.html'));
});

// Route for the home page
app.get('/publication', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'publication.html'));
});

// Route for the home page
app.get('/raga', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'raga.html'));
});

// Route for the home page
app.get('/revenue', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Revenueoffice.html'));
});

// Route for the home page
app.get('/Road-LogisticOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Road-LogisticOffice.html'));
});

// Route for the home page
app.get('/security', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'security.html'));
});

// Route for the home page
app.get('/socialOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'socialOffice.html'));
});

// Route for the home page
app.get('/sportsoffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'sportsoffice.html'));
});

// Route for the home page
app.get('/Science_TechnologyOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'Science_TechnologyOffice.html'));
});

// Route for the home page
app.get('/TransportOffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'TransportOffice.html'));
});

// Route for the home page
app.get('/vision', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'vision.html'));
});

// Route for the home page
app.get('/women_childrenaffairsoffice', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'women_childrenaffairsoffice.html'));
});

// Route for the home page
// News page - shows approved posts (admin posts included, since those
// publish as 'approved' immediately) using the same data as the home feed.
app.get('/news', async (req, res) => {
  try {
    const [posts] = await db.query(`
      SELECT posts.*, users.id AS author_id, users.name AS author_name, users.profile_image AS author_image
      FROM posts
      JOIN users ON posts.user_id = users.id
      WHERE posts.status = 'approved'
      ORDER BY posts.created_at DESC
    `);
    await attachMedia(posts);
    await attachEngagement(posts, req.session.user ? req.session.user.id : null);
    res.render('news', { title: 'News', posts });
  } catch (err) {
    console.error(err);
    res.render('news', { title: 'News', posts: [] });
  }
});

// Toggle a like on a post. AJAX endpoint used by the heart button on /news.
app.post('/news/:id/like', isAuthenticated, async (req, res) => {
  try {
    const postId = parseInt(req.params.id, 10);
    const userId = req.session.user.id;

    const [[post]] = await db.query("SELECT id FROM posts WHERE id = ? AND status = 'approved'", [postId]);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const [[existing]] = await db.query(
      'SELECT id FROM post_likes WHERE post_id = ? AND user_id = ?',
      [postId, userId]
    );

    let liked;
    if (existing) {
      await db.query('DELETE FROM post_likes WHERE id = ?', [existing.id]);
      liked = false;
    } else {
      await db.query('INSERT INTO post_likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
      liked = true;
    }

    const [[{ c: likeCount }]] = await db.query(
      'SELECT COUNT(*) AS c FROM post_likes WHERE post_id = ?',
      [postId]
    );

    res.json({ liked, likeCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update like.' });
  }
});

// Add a comment to a post. Regular form POST, redirects back to the post.
app.post('/news/:id/comments', isAuthenticated, async (req, res) => {
  try {
    const postId = parseInt(req.params.id, 10);
    const userId = req.session.user.id;
    const body = (req.body.body || '').trim();

    const [[post]] = await db.query("SELECT id FROM posts WHERE id = ? AND status = 'approved'", [postId]);
    if (!post) {
      req.flash('error', 'Post not found.');
      return res.redirect('/news');
    }
    if (!body) {
      req.flash('error', 'Comment cannot be empty.');
      return res.redirect(`/news#post-${postId}`);
    }

    await db.query(
      'INSERT INTO post_comments (post_id, user_id, body) VALUES (?, ?, ?)',
      [postId, userId, body.slice(0, 1000)]
    );

    res.redirect(`/news#post-${postId}`);
  } catch (err) {
    console.error(err);
    req.flash('error', 'Could not add comment.');
    res.redirect('/news');
  }
});

// Route for the home page
app.get('/contact', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'contact.html'));
});

// Route for the home page
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'login.html'));
});


// Route for the signup page
app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, '', 'signup.html'));
});
// 404
app.use((req, res) => {
  res.status(404).send('Page not found');
});

function redirectBack(req, res, fallback = '/') {
  const referrer = req.get('Referrer');
  res.redirect(referrer || fallback);
}

// Error handler (e.g. multer file-size/type errors)
app.use((err, req, res, next) => {
  console.error(err);
  req.flash('error', err.message || 'Something went wrong.');
  redirectBack(req, res, '/');
});

const DEFAULT_PORT = Number.parseInt(process.env.PORT || '3005', 10);

function startServer(port = DEFAULT_PORT) {
  const server = app.listen(port, () => {
    const address = server.address();
    const actualPort = typeof address === 'object' && address ? address.port : port;
    console.log(`Server running at http://localhost:${actualPort}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && !process.env.PORT) {
      const nextPort = port + 1;
      console.warn(`Port ${port} is already in use. Trying ${nextPort} instead.`);
      server.close(() => startServer(nextPort));
    } else if (err.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Stop the process using that port or set PORT to another value and restart.`);
      process.exit(1);
    } else {
      console.error('Server error:', err);
      process.exit(1);
    }
  });
}

initDb()
  .then(startServer)
  .catch((err) => {
    // IMPORTANT: a DB problem (MySQL not running, wrong .env credentials, etc.)
    // used to kill the whole process before app.listen() ever ran — which made
    // every page, including the plain static HTML ones, look "not found" /
    // unreachable, even though they have nothing to do with the database.
    // Instead: warn loudly and start the server anyway. Only the DB-backed
    // routes (posts, login, admin, etc.) will fail until this is fixed; the
    // static office pages keep working.
    console.error('==============================================');
    console.error(' Database connection failed — starting the site');
    console.error(' anyway so static pages still work.');
    console.error(' Fix your PostgreSQL server / .env settings, then');
    console.error(' restart, to enable login, posts, and admin.');
    console.error('==============================================');
    console.error(err.message);
    startServer();
  });
