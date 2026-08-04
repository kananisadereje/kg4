function setNoCacheHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

// Ensures a user is logged in (any role)
function isAuthenticated(req, res, next) {
  if (req.session && req.session.user) {
    return next();
  }
  req.flash('error', 'Please log in to continue.');
  return res.redirect('/login');
}

// Ensures logged-in user is an admin
function isAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  req.flash('error', 'Admin access only.');
  return res.redirect('/login');
}

// Ensures logged-in user is a regular user (not admin) - optional restriction
function isUser(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'user') {
    return next();
  }
  req.flash('error', 'User access only.');
  return res.redirect('/login');
}

// If already logged in, skip login/register pages and go to the right dashboard
function redirectIfLoggedIn(req, res, next) {
  if (req.session && req.session.user) {
    return res.redirect(req.session.user.role === 'admin' ? '/admin/dashboard' : '/user/dashboard');
  }
  next();
}

module.exports = { isAuthenticated, isAdmin, isUser, redirectIfLoggedIn, setNoCacheHeaders };
