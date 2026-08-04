require('dotenv').config();
const express = require('express');
const path = require('path');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const flash = require('connect-flash');
const methodOverride = require('method-override');

const initDb = require('./config/initDb');
const db = require('./config/db');
const { attachMedia } = require('./utils/attachMedia');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const profileRoutes = require('./routes/profileRoutes');


const app = express();

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Body parsing + static files
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(methodOverride('_method'));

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

// Make current user + flash messages available in every view
app.use((req, res, next) => {
  res.locals.currentUser = req.session.user || null;
  res.locals.successMsg = req.flash('success');
  res.locals.errorMsg = req.flash('error');
  next();
});

// Routes
app.use('/', authRoutes);
app.use('/user', userRoutes);
app.use('/admin', adminRoutes);
app.use('/profile', profileRoutes);

// Public home page - shows only APPROVED posts (with all their attached media), open to everyone
app.get('/index', async (req, res) => {
  try {
    const [posts] = await db.query(`
      SELECT posts.*, users.id AS author_id, users.name AS author_name, users.profile_image AS author_image
      FROM posts
      JOIN users ON posts.user_id = users.id
      WHERE posts.status = 'approved'
      ORDER BY posts.created_at DESC
    `);
    await attachMedia(posts);
    res.render('index.html', { title: 'Home', posts });
  } catch (err) {
    console.error(err);
    res.render('index.html', { title: 'Home', posts: [] });
  }
});


app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/index', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'index.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'about.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/egdu-woreda', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'egdu-woreda.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/gudu-woreda', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'gudu-woreda.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/guje-woreda', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'guje-woreda.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/kolobo-woreda', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'kolobo-woreda.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/message', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'message.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/leader', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'leader.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/history', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'history.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/service', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'service.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/Adminstration-Cluster', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'Administration-Cluster.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/administrationoffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'administrationoffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/Service-Cluster', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'Service-Cluster.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/Agriculture-Cluster', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'Agriculture-Cluster.html'));
});
app.use(express.static(path.join(__dirname, '')));
// Route for the home page
app.get('/agricultureOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'agricultureOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));
// Route for the home page
app.get('/anttorney', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'anttorney.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/BusagonofaOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'BusagonofaOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/cadastraOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'cadastraOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/civil', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'civil.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/TradeOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'TradeOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/Communicationoffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'Communicationoffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/constructionOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'constructionOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/cooperative', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'cooperative.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/Culture-tourismOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'Culture-tourismOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/development', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'development.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/economical', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'economical.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/EducationOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'EducationOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/atenoOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'atenoOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/finance', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'finance.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/HealthOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'HealthOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/house', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'house.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/chuoOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'chuoOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/just', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'just.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/landOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'landOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/message', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'message.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/militiaOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'militiaOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/water_mineralOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'water_mineralOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/PlanOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'PlanOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/police', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'police.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/polotical', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'polotical.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/privacy', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'privacy.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/project', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'project.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/pshrdOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'pshrdOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/publication', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'publication.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/raga', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'raga.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/revenue', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'revenue.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/Road-LogisticOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'Road-LogisticOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/security', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'security.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/service', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'service.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/socialOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'socialOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/sportsoffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'sportsoffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/Science_TechnologyOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'Science_TechnologyOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/TransportOffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'TransportOffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/vision', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'vision.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/women_childrenaffairsoffice', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'women_childrenaffairsoffice.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/news', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'news.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/contact', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'contact.html'));
});
app.use(express.static(path.join(__dirname, '')));

// Route for the home page
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'login.html'));
});

app.use(express.static(path.join(__dirname, '')));

// Route for the signup page
app.get('/signup', (req, res) => {
    res.sendFile(path.join(__dirname, '', 'signup.html'));
});

const PORT = process.env.PORT || 3005;

app.listen(PORT, () => {
    const hostname = 'localhost'; // or use require('os').hostname() for dynamic hostname
    console.log(`Server is running on port ${PORT} [http://${hostname}:${PORT}]`);
});

