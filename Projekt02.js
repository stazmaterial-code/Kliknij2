   const countEl = document.getElementById('count');
    const counterContainer = document.getElementById('counter');
    const clickBtn = document.getElementById('clickBtn');
    const resetBtn = document.getElementById('resetBtn');
    let count = 0;

    function updateCounter(){
      countEl.textContent = count;
      if(count > 10) counterContainer.classList.add('high');
      else counterContainer.classList.remove('high');
    }

    clickBtn.addEventListener('click', () => {
      count += 1;
      updateCounter();
      // if logged in, persist to user's stats
      try{
        const user = localStorage.getItem('session_user');
        if(user){
          const key = 'user_' + user;
          const raw = localStorage.getItem(key);
          if(raw){
            const uobj = JSON.parse(raw);
            uobj.stats = uobj.stats || { clicks: 0 };
            uobj.stats.clicks = (uobj.stats.clicks || 0) + 1;
            localStorage.setItem(key, JSON.stringify(uobj));
            // update stats UI (consistent format)
            const statsEl = document.getElementById('accountStats');
            if(statsEl) statsEl.textContent = 'Kliknięcia: ' + uobj.stats.clicks + ' (w sumie)';
          }
        }
      }catch(e){/* ignore */}
    });

    resetBtn.addEventListener('click', () => {
      count = 0;
      updateCounter();
      // if logged in, reset stored clicks
      try{
        const user = localStorage.getItem('session_user');
        if(user){
          const key = 'user_' + user;
          const raw = localStorage.getItem(key);
          if(raw){
            const uobj = JSON.parse(raw);
            uobj.stats = uobj.stats || { clicks: 0 };
            uobj.stats.clicks = 0;
            localStorage.setItem(key, JSON.stringify(uobj));
            const statsEl = document.getElementById('accountStats');
            if(statsEl) statsEl.textContent = 'Kliknięcia: 0 (w sumie)';
          }
        }
      }catch(e){/* ignore */}
    });

    const form = document.getElementById('regForm');
    const message = document.getElementById('message');

    function showMessage(text, type='error'){
      message.textContent = text;
      message.className = 'message ' + (type === 'success' ? 'success' : 'error');
      message.style.display = 'block';
      message.scrollIntoView({behavior:'smooth', block:'nearest'});
    }

    function clearMessage(){
      message.style.display = 'none';
      message.textContent = '';
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearMessage();

      const login = form.login.value.trim();
      const password = form.password.value;
      const ageVal = form.age.value;
      const terms = form.terms.checked;

      const errors = [];

      if(login.length < 4) errors.push('Login musi mieć minimum 4 znaki.');
      if(password.length < 6) errors.push('Hasło musi mieć minimum 6 znaków.');
      const age = Number(ageVal);
      if(!ageVal || Number.isNaN(age) || age < 18 || age > 99) errors.push('Wiek musi być liczbą z przedziału 18–99.');
      if(!terms) errors.push('Należy zaakceptować regulamin.');

      if(errors.length){
        showMessage(errors.join(' '), 'error');
        return;
      }

      // Registration: save user to localStorage
      const userKey = 'user_' + login;
      try{
        if(localStorage.getItem(userKey)){
          showMessage('Użytkownik o takim loginie już istnieje.', 'error');
          return;
        }
        const user = {
          login,
          password, // demo: stored in plain text — don't do this in production
          age,
          stats: { clicks: 0 },
          createdAt: Date.now()
        };
        localStorage.setItem(userKey, JSON.stringify(user));
        showMessage('Rejestracja zakończona sukcesem', 'success');
        form.reset();
      }catch(e){
        showMessage('Błąd zapisu użytkownika: ' + (e && e.message), 'error');
      }
    });

    function disablePulse(){
      clickBtn.classList.remove('pulse');
      window.removeEventListener('pointerdown', disablePulse);
    }
    window.addEventListener('pointerdown', disablePulse);

    // ---------------- QR login demo ----------------
    const generateQrBtn = document.getElementById('generateQrBtn');
    const qrImage = document.getElementById('qrImage');
    const qrCodeText = document.getElementById('qrCodeText');
    const copyCodeBtn = document.getElementById('copyCodeBtn');
    const simulateScanBtn = document.getElementById('simulateScanBtn');

    // Helper: create a short random token
    function makeToken(length = 6){
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
      let t = '';
      for(let i=0;i<length;i++) t += chars.charAt(Math.floor(Math.random()*chars.length));
      return t;
    }

    // Start polling localStorage for redemption of token
    let qrPollInterval = null;
    function startPollingForToken(token){
      const key = 'qr_redeem_' + token;
      // clear any existing
      if(qrPollInterval) clearInterval(qrPollInterval);
      qrPollInterval = setInterval(() => {
        try{
          if(localStorage.getItem(key) === 'ok'){
            clearInterval(qrPollInterval);
            showMessage('Zalogowano przez QR — sesja aktywna', 'success');
            // hide qr
            qrImage.style.display = 'none';
            qrCodeText.textContent = 'Zalogowano';
          }
        }catch(e){
          // ignore
        }
      }, 1000);
    }

    generateQrBtn && generateQrBtn.addEventListener('click', () => {
      // create one-time token and a demo URL
      const token = makeToken(8);
      const demoUrl = window.location.origin + window.location.pathname + 'qr-scan.html?token=' + encodeURIComponent(token);
      // Use Google Chart API to render QR quickly (requires network). If you prefer local library, it can be swapped here.
      const qrSrc = 'https://chart.googleapis.com/chart?cht=qr&chs=300x300&chl=' + encodeURIComponent(demoUrl) + '&chld=L|1';
      qrImage.src = qrSrc;
      qrImage.style.display = 'block';
      qrCodeText.textContent = token;
      showMessage('Wygenerowano kod QR. Zeskanuj go telefonem (demo) lub kliknij "Symuluj skan".', 'success');

      // store the token locally as 'pending' so the scan page can verify it if needed
      try{ localStorage.setItem('qr_pending_' + token, Date.now().toString()); }catch(e){}

      // start polling for redemption
      startPollingForToken(token);

      // attach simulate behavior: open qr-scan page in new window for demo
      simulateScanBtn.onclick = () => {
        const w = window.open('qr-scan.html?token=' + encodeURIComponent(token), '_blank');
        if(!w) showMessage('Przeglądarka zablokowała wyskakujące okna — odblokuj, aby symulować skan.', 'error');
      };

      // copy code button behavior
      copyCodeBtn.onclick = async () => {
        try{
          await navigator.clipboard.writeText(token);
          showMessage('Kod skopiowany do schowka', 'success');
        }catch(e){
          // fallback: select text
          showMessage('Nie udało się skopiować automatycznie. Kod: ' + token, 'error');
        }
      };
    });

    // ---------------- Session / normal login ----------------
    const sessionUserEl = document.getElementById('sessionUser');
    const notLoggedEl = document.getElementById('notLogged');
    const loggedEl = document.getElementById('logged');
    const openLoginBtn = document.getElementById('openLoginBtn');
    const loginSection = document.getElementById('loginSection');
    const loginForm = document.getElementById('loginForm');
    const loginBtn = document.getElementById('loginBtn');
    const cancelLoginBtn = document.getElementById('cancelLoginBtn');
    const logoutBtn = document.getElementById('logoutBtn');

    function isLoggedIn(){
      try{ return !!localStorage.getItem('session_user'); }catch(e){ return false; }
    }

    function updateSessionUI(){
      const u = localStorage.getItem('session_user');
      if(u){
        sessionUserEl.textContent = u;
        notLoggedEl.style.display = 'none';
        loggedEl.style.display = 'block';
        loginSection.style.display = 'none';
      } else {
        sessionUserEl.textContent = '';
        notLoggedEl.style.display = 'block';
        loggedEl.style.display = 'none';
      }
    }

    function loginUser(username){
      try{ localStorage.setItem('session_user', username); }catch(e){}
      // Ensure a user record exists so stats can be persisted (useful for QR sessions)
      try{
        const key = 'user_' + username;
        const raw = localStorage.getItem(key);
        if(!raw){
          const uobj = { login: username, password: '', age: null, stats: { clicks: count || 0 }, createdAt: Date.now() };
          localStorage.setItem(key, JSON.stringify(uobj));
        }
      }catch(e){/* ignore */}
      updateSessionUI();
      // loadAccountStats will set `count` from stored user and update counter
      loadAccountStats();
      showMessage('Zalogowano jako ' + username, 'success');
    }

    // Load and display account stats for current session user
    function loadAccountStats(){
      try{
        const user = localStorage.getItem('session_user');
        const statsEl = document.getElementById('accountStats');
        if(!statsEl) return;
        if(!user){
          statsEl.textContent = 'Nie zalogowano. Zaloguj się, aby zobaczyć statystyki.';
          return;
        }
        const raw = localStorage.getItem('user_' + user);
        if(!raw){
          // maybe a QR session user (not in users store)
          statsEl.textContent = 'Zalogowano jako ' + user + '. Brak zapisanych statystyk.';
          // set counter to 0 for unknown user
          count = 0; updateCounter();
          return;
        }
        const uobj = JSON.parse(raw);
        const clicks = (uobj.stats && uobj.stats.clicks) || 0;
        // sync global counter with stored clicks
        count = clicks; updateCounter();
        statsEl.textContent = 'Kliknięcia: ' + clicks + ' (w sumie)';
      }catch(e){ /* ignore */ }
    }

    function logoutUser(){
      try{ localStorage.removeItem('session_user'); }catch(e){}
      updateSessionUI();
      showMessage('Wylogowano', 'success');
    }

    // Ensure stats are refreshed when session changes
    const originalUpdateSessionUI = updateSessionUI;
    updateSessionUI = function(){
      originalUpdateSessionUI();
      loadAccountStats();
    };

    // open login panel
    openLoginBtn && openLoginBtn.addEventListener('click', () => {
      if(loginSection) loginSection.style.display = 'block';
      // focus first input
      const iu = document.getElementById('loginUser'); if(iu) iu.focus();
    });

    cancelLoginBtn && cancelLoginBtn.addEventListener('click', () => {
      if(loginSection) loginSection.style.display = 'none';
    });

    loginForm && loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      clearMessage();
      const u = document.getElementById('loginUser').value.trim();
      const p = document.getElementById('loginPassword').value;
      const errs = [];
      if(u.length < 4) errs.push('Login musi mieć minimum 4 znaki.');
      if(p.length < 6) errs.push('Hasło musi mieć minimum 6 znaków.');
      if(errs.length){ showMessage(errs.join(' '), 'error'); return; }
      // Demo: accept any credentials that meet basic rules
      loginUser(u);
      loginForm.reset();
    });

    logoutBtn && logoutBtn.addEventListener('click', () => {
      logoutUser();
    });

    // If QR redeemed -> create session with a QR username
    // Extend polling handler to set session when token is redeemed
    const originalStartPolling = startPollingForToken;
    startPollingForToken = function(token){
      const key = 'qr_redeem_' + token;
      if(qrPollInterval) clearInterval(qrPollInterval);
      qrPollInterval = setInterval(() => {
        try{
          if(localStorage.getItem(key) === 'ok'){
            clearInterval(qrPollInterval);
            // set session to a QR user identifier
            const qrUser = 'QR-' + token;
            loginUser(qrUser);
            // remove pending and redeem keys optionally
            try{ localStorage.removeItem('qr_pending_' + token); }catch(e){}
            try{ localStorage.removeItem(key); }catch(e){}
          }
        }catch(e){ }
      }, 1000);
    };

    // initialize UI on load
    updateSessionUI();