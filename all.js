
document.addEventListener('DOMContentLoaded', () => {

  
  /* ===============================
     SCROLL TOP / BOTTOM
  =============================== */
  const scrollTopBtn = document.getElementById('scrollTopBtn');
  const scrollBottomBtn = document.getElementById('scrollBottomBtn');

  window.addEventListener('scroll', () => {
    // keep buttons hidden if mobile menu is active
    if (mobileMenu?.classList.contains('active')) {
      scrollTopBtn?.classList.remove('active');
      scrollBottomBtn?.classList.remove('active');
      return;
    }

    const y = window.scrollY;
    const max = document.body.scrollHeight - window.innerHeight;

    scrollTopBtn?.classList.toggle('active', y > 300);
    scrollBottomBtn?.classList.toggle('active', max - y > 200);
  });

  scrollTopBtn?.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  scrollBottomBtn?.addEventListener('click', e => {
    e.preventDefault();
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  });

  /* ===============================
     CLOCK
  =============================== */
  function updateClock() {
    const now = new Date();
    document.getElementById('dayname').textContent = now.toLocaleDateString('en-US', { weekday: 'short' });
    document.getElementById('month').textContent = now.toLocaleDateString('en-US', { month: 'short' });
    document.getElementById('daynum').textContent = now.getDate();
    document.getElementById('year').textContent = now.getFullYear();

    const h = now.getHours();
    document.getElementById('hours').textContent = String(h % 12 || 12).padStart(2, '0');
    document.getElementById('minutes').textContent = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('seconds').textContent = String(now.getSeconds()).padStart(2, '0');
    document.getElementById('period').textContent = h >= 12 ? 'PM' : 'AM';
  }
  updateClock();
  setInterval(updateClock, 1000);
  
  /*
  
// Clock Function with Language Validation
        function updateClock() {
            const now = new Date();
            const langCode = translations[currentLang].locale || 'en-GB';
            
            // Localized Time
            const timeStr = now.toLocaleTimeString(langCode);
            
            // Localized Date with Full Day Name
            const dateStr = now.toLocaleDateString(langCode, { 
                weekday: 'long', 
                day: 'numeric', 
                month: 'long', 
                year: 'numeric' 
            });
            
            document.getElementById('clockDisplay').innerText = `${dateStr} | ${timeStr}`;
        }
        
        setInterval(updateClock, 1000);
        updateClock();*/
  /* ===============================
     SEARCH OVERLAY
  =============================== */
  const searchBtn = document.getElementById('search-btn');
  const searchOverlay = document.getElementById('search-overlay');
  const closeSearch = document.getElementById('close-search');
  const desktopInput = document.getElementById('desktop-input');

  searchBtn?.addEventListener('click', () => {
    searchOverlay.classList.toggle('active');
    setTimeout(() => desktopInput?.focus(), 300);
  });

  closeSearch?.addEventListener('click', () =>
    searchOverlay.classList.remove('active')
  );

  /* ===============================
     MOBILE MENU + BODY LOCK
  =============================== */
  const menuBtn = document.getElementById('menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const menuIcon = document.getElementById('menu-icon');

  menuBtn?.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('active');
    menuIcon.classList.toggle('fa-bars');
    menuIcon.classList.toggle('fa-xmark');
    document.body.classList.toggle('no-scroll', open);
    document.documentElement.classList.toggle('no-scroll', open); // lock html as well
    
    // hide scroll buttons when menu is open
    if (open) {
      scrollTopBtn?.classList.remove('active');
      scrollBottomBtn?.classList.remove('active');
    } else {
      // recalc after closing
      const y = window.scrollY;
      const max = document.body.scrollHeight - window.innerHeight;
      scrollTopBtn?.classList.toggle('active', y > 300);
      scrollBottomBtn?.classList.toggle('active', max - y > 200);
      // When opening the menu
document.body.classList.add('no-scroll');

// When closing the menu
document.body.classList.remove('no-scroll');
    }
  });

  window.toggleMobileSub = id =>
    document.getElementById(id)?.classList.toggle('hidden');

  /* ===============================
     SEARCH HANDLER + MODAL
  =============================== */
  window.handleSearch = (e, id) => {
    e.preventDefault();
    const q = document.getElementById(id)?.value.trim();
    if (!q) return showModal('Please enter a keyword', 'warning');

    showModal(`Searching for "${q}"`, 'info');
    searchOverlay.classList.remove('active');
    mobileMenu.classList.remove('active');
    document.body.classList.remove('no-scroll');
  };

  function showModal(msg, type) {
    const modal = document.getElementById('customAlert');
    document.getElementById('alertMessage').textContent = msg;
    modal.classList.replace('hidden', 'flex');
  }

  window.closeAlert = () =>
    document.getElementById('customAlert').classList.replace('flex', 'hidden');

  /* ===============================
     ESC KEY
  =============================== */
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      searchOverlay.classList.remove('active');
      mobileMenu.classList.remove('active');
      document.body.classList.remove('no-scroll');
      closeAlert();
    }
  });

});

