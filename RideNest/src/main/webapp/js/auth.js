/* =====================================================================
   RideNest Authentication & Profile Controller
   Connects register.html, login.html, admin-login.html, and profile.html
   ===================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Customer Registration
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      RideNest.hideAlert('auth-alert');

      const fullName = document.getElementById('fullName').value.trim();
      const email = document.getElementById('email').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirmPassword').value;

      if (fullName.length < 2) return RideNest.showAlert('auth-alert', 'Enter your full name.');
      if (!email.includes('@')) return RideNest.showAlert('auth-alert', 'Enter a valid email address.');
      if (phone.length < 8) return RideNest.showAlert('auth-alert', 'Enter a valid phone number.');
      if (password.length < 8) return RideNest.showAlert('auth-alert', 'Password must be at least 8 characters.');
      if (password !== confirmPassword) return RideNest.showAlert('auth-alert', 'Passwords do not match.');

      try {
        const res = await RideNest.request('/register', {
          method: 'POST',
          body: JSON.stringify({ fullName, email, phone, password, confirmPassword })
        });
        RideNest.showAlert('auth-alert', res.message, 'success');
        registerForm.reset();
        setTimeout(() => { window.location.href = 'login.html'; }, 1200);
      } catch (err) {
        RideNest.showAlert('auth-alert', err.message);
      }
    });
  }

  // 2. Customer Login
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      RideNest.hideAlert('auth-alert');

      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;

      try {
        await RideNest.request('/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        const next = new URLSearchParams(window.location.search).get('next');
        const allowed = ['booking.html', 'my-bookings.html', 'profile.html', 'vehicles.html'];
        window.location.href = allowed.includes(next) ? next : 'vehicles.html';
      } catch (err) {
        RideNest.showAlert('auth-alert', err.message);
      }
    });
  }

  // 3. Admin Login
  const adminLoginForm = document.getElementById('admin-login-form');
  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      RideNest.hideAlert('auth-alert');

      const username = document.getElementById('username').value.trim();
      const password = document.getElementById('password').value;

      try {
        await RideNest.request('/admin/login', {
          method: 'POST',
          body: JSON.stringify({ username, password })
        });
        window.location.href = 'admin-dashboard.html';
      } catch (err) {
        RideNest.showAlert('auth-alert', err.message);
      }
    });
  }

  // 4. Customer Profile
  const profileForm = document.getElementById('profile-form');
  if (profileForm) {
    (async () => {
      try {
        const res = await RideNest.request('/profile', { method: 'GET' });
        const user = res.data;
        document.getElementById('profile-name').value = user.fullName || '';
        document.getElementById('profile-email').value = user.email || '';
        document.getElementById('profile-phone').value = user.phone || '';
      } catch (err) {
        RideNest.showAlert('profile-alert', err.message);
      }
    })();

    profileForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      RideNest.hideAlert('profile-alert');
      try {
        const res = await RideNest.request('/profile', {
          method: 'PUT',
          body: JSON.stringify({
            fullName: document.getElementById('profile-name').value.trim(),
            phone: document.getElementById('profile-phone').value.trim()
          })
        });
        RideNest.showAlert('profile-alert', res.message, 'success');
      } catch (err) {
        RideNest.showAlert('profile-alert', err.message);
      }
    });
  }

  const passwordForm = document.getElementById('password-form');
  if (passwordForm) {
    passwordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      RideNest.hideAlert('password-alert');
      try {
        const res = await RideNest.request('/profile/password', {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: document.getElementById('currentPassword').value,
            newPassword: document.getElementById('newPassword').value,
            confirmPassword: document.getElementById('confirmPassword').value
          })
        });
        RideNest.showAlert('password-alert', res.message, 'success');
        passwordForm.reset();
      } catch (err) {
        RideNest.showAlert('password-alert', err.message);
      }
    });
  }
});
