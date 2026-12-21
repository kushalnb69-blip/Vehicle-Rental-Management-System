/* =====================================================================
   RideNest Booking, My Bookings, and Admin Dashboard Controller
   ===================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Booking Form with instant JS price estimate (server recalculates authoritatively)
  const bookingForm = document.getElementById('booking-form');
  if (bookingForm) {
    let vehicles = [];
    const sel = document.getElementById('booking-vehicle');
    const pickupEl = document.getElementById('booking-pickup');
    const returnEl = document.getElementById('booking-return');

    const updateEstimate = () => {
      const v = vehicles.find((item) => String(item.vehicleId) === sel.value);
      const pVal = pickupEl.value;
      const rVal = returnEl.value;
      let days = 0;
      if (pVal && rVal) {
        const diff = (new Date(rVal) - new Date(pVal)) / (1000 * 60 * 60 * 24);
        days = diff > 0 ? Math.round(diff) : 0;
      }
      const rate = v ? Number(v.pricePerDay) : 0;
      document.getElementById('summary-rate').textContent = RideNest.formatINR(rate) + ' / day';
      document.getElementById('summary-days').textContent = `${days} day${days === 1 ? '' : 's'}`;
      document.getElementById('summary-total').textContent = RideNest.formatINR(rate * days);
    };

    (async () => {
      try {
        const res = await RideNest.request('/vehicles', { method: 'GET' });
        vehicles = res.data || [];
        sel.innerHTML = vehicles.map((v) =>
          `<option value="${Number(v.vehicleId)}">${RideNest.escapeHtml(v.vehicleName)} (${RideNest.formatINR(v.pricePerDay)}/day)</option>`
        ).join('');
        const preselect = new URLSearchParams(window.location.search).get('vehicleId');
        if (preselect) sel.value = preselect;
        updateEstimate();
      } catch (err) {
        RideNest.showAlert('booking-alert', err.message);
      }
    })();

    [sel, pickupEl, returnEl].forEach((el) => el.addEventListener('change', updateEstimate));

    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      RideNest.hideAlert('booking-alert');
      try {
        const res = await RideNest.request('/bookings', {
          method: 'POST',
          body: JSON.stringify({
            vehicleId: Number(sel.value),
            pickupDate: pickupEl.value,
            returnDate: returnEl.value,
            pickupLocation: document.getElementById('booking-location').value.trim(),
            paymentMethod: document.getElementById('booking-payment').value
          })
        });
        RideNest.showAlert('booking-alert', `${res.message} Booking ID #${res.data.bookingId}.`, 'success');
        setTimeout(() => { window.location.href = 'my-bookings.html'; }, 1200);
      } catch (err) {
        RideNest.showAlert('booking-alert', err.message);
      }
    });
  }

  // 2. Customer My Bookings table
  const myBookingsBody = document.getElementById('my-bookings-body');
  if (myBookingsBody) {
    const loadMyBookings = async () => {
      try {
        const res = await RideNest.request('/bookings', { method: 'GET' });
        const rows = res.data || [];
        if (rows.length === 0) {
          myBookingsBody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:#64748b;padding:28px;">No bookings yet. Browse vehicles to make your first reservation.</td></tr>';
          return;
        }
        myBookingsBody.innerHTML = rows.map((b) => {
          const canCancel = b.bookingStatus === 'PENDING' || b.bookingStatus === 'CONFIRMED';
          return `
            <tr>
              <td class="mono">#${Number(b.bookingId)}</td>
              <td>${RideNest.escapeHtml(b.vehicleName)}</td>
              <td class="mono">${RideNest.escapeHtml(b.pickupDate)}</td>
              <td class="mono">${RideNest.escapeHtml(b.returnDate)}</td>
              <td class="num mono">${RideNest.formatINR(b.totalAmount)}</td>
              <td><span class="${RideNest.statusClass(b.bookingStatus)}">${RideNest.escapeHtml(b.bookingStatus)}</span></td>
              <td><span class="${RideNest.statusClass(b.paymentStatus)}">${RideNest.escapeHtml(b.paymentStatus || 'PENDING')}</span></td>
              <td>
                ${canCancel ? `<button type="button" class="btn btn-danger btn-sm cancel-booking-btn" data-id="${Number(b.bookingId)}">Cancel</button>` : '—'}
              </td>
            </tr>
          `;
        }).join('');
        myBookingsBody.querySelectorAll('.cancel-booking-btn').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              await RideNest.request('/bookings/cancel', {
                method: 'POST',
                body: JSON.stringify({ bookingId: Number(btn.dataset.id) })
              });
              loadMyBookings();
            } catch (err) {
              RideNest.showAlert('bookings-alert', err.message);
            }
          });
        });
      } catch (err) {
        RideNest.showAlert('bookings-alert', err.message);
      }
    };
    loadMyBookings();
  }

  // 3. Admin Dashboard
  const adminContent = document.getElementById('admin-section-view');
  if (adminContent) {
    const loadOverview = async () => {
      const res = await RideNest.request('/admin/overview', { method: 'GET' });
      const s = res.data;
      adminContent.innerHTML = `
        <h1 style="font-size:1.75rem;margin-bottom:20px;">Dashboard Overview</h1>
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Total Vehicles</div><div class="kpi-value">${Number(s.totalVehicles || 0)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Total Customers</div><div class="kpi-value">${Number(s.totalCustomers || 0)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Total Bookings</div><div class="kpi-value">${Number(s.totalBookings || 0)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Pending Approvals</div><div class="kpi-value">${Number(s.pendingBookings || 0)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Confirmed Bookings</div><div class="kpi-value">${Number(s.confirmedBookings || 0)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Total Rental Revenue</div><div class="kpi-value">${RideNest.formatINR(s.totalRevenue || 0)}</div></div>
        </div>
      `;
    };

    const loadVehicles = async () => {
      const res = await RideNest.request('/admin/vehicles', { method: 'GET' });
      const list = res.data || [];
      adminContent.innerHTML = `
        <div class="section-head">
          <h2>Vehicle Fleet</h2>
        </div>
        <div class="panel" style="margin-bottom:24px;">
          <h3 style="margin-bottom:14px;">Add New Vehicle</h3>
          <form id="admin-add-vehicle-form" class="form-stack" style="grid-template-columns:repeat(3,1fr);">
            <div class="field"><label>Name</label><input id="v-name" required placeholder="Hyundai i20" /></div>
            <div class="field"><label>Brand</label><input id="v-brand" required placeholder="Hyundai" /></div>
            <div class="field"><label>Category</label><select id="v-cat"><option>SUV</option><option>Hatchback</option><option>Sedan</option><option>Scooter</option><option>Cruiser Bike</option><option>Sports Bike</option></select></div>
            <div class="field"><label>Price / Day (INR)</label><input id="v-price" type="number" min="1" required /></div>
            <div class="field"><label>Fuel Type</label><select id="v-fuel"><option>Petrol</option><option>Diesel</option><option>Electric</option><option>CNG</option></select></div>
            <div class="field"><label>Transmission</label><select id="v-trans"><option>Manual</option><option>Automatic</option></select></div>
            <div class="field"><label>Seats</label><input id="v-seats" type="number" min="1" value="5" required /></div>
            <div class="field"><label>Image Path</label><select id="v-img"><option value="images/creta.jpg">creta.jpg</option><option value="images/swift.jpg">swift.jpg</option><option value="images/nexon.jpg">nexon.jpg</option><option value="images/thar.jpg">thar.jpg</option><option value="images/classic350.jpg">classic350.jpg</option><option value="images/activa.svg">activa.svg</option><option value="images/duke200.svg">duke200.svg</option></select></div>
            <div class="field"><label>Status</label><select id="v-status"><option>AVAILABLE</option><option>MAINTENANCE</option><option>UNAVAILABLE</option></select></div>
            <div class="field" style="grid-column:1/-1;"><label>Description</label><input id="v-desc" required placeholder="Vehicle summary for listing and detail pages." /></div>
            <div><button type="submit" class="btn btn-primary">Add Vehicle</button></div>
          </form>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Vehicle</th><th>Category</th><th class="num">Price/Day</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${list.map((v) => `
                <tr>
                  <td class="mono">#${Number(v.vehicleId)}</td>
                  <td>${RideNest.escapeHtml(v.vehicleName)}</td>
                  <td>${RideNest.escapeHtml(v.category)}</td>
                  <td class="num mono">${RideNest.formatINR(v.pricePerDay)}</td>
                  <td><span class="${RideNest.statusClass(v.availabilityStatus)}">${RideNest.escapeHtml(v.availabilityStatus)}</span></td>
                  <td><button class="btn btn-danger btn-sm del-v" data-id="${Number(v.vehicleId)}">Delete</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      document.getElementById('admin-add-vehicle-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await RideNest.request('/admin/vehicles', {
            method: 'POST',
            body: JSON.stringify({
              vehicleName: document.getElementById('v-name').value.trim(),
              brand: document.getElementById('v-brand').value.trim(),
              category: document.getElementById('v-cat').value,
              pricePerDay: Number(document.getElementById('v-price').value),
              fuelType: document.getElementById('v-fuel').value,
              transmission: document.getElementById('v-trans').value,
              seatingCapacity: Number(document.getElementById('v-seats').value),
              imageUrl: document.getElementById('v-img').value,
              availabilityStatus: document.getElementById('v-status').value,
              description: document.getElementById('v-desc').value.trim()
            })
          });
          loadVehicles();
        } catch (err) {
          RideNest.showAlert('admin-alert', err.message);
        }
      });
      adminContent.querySelectorAll('.del-v').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await RideNest.request(`/admin/vehicles/${btn.dataset.id}`, { method: 'DELETE' });
            loadVehicles();
          } catch (err) {
            RideNest.showAlert('admin-alert', err.message);
          }
        });
      });
    };

    const loadBookings = async () => {
      const res = await RideNest.request('/admin/bookings', { method: 'GET' });
      const list = res.data || [];
      adminContent.innerHTML = `
        <h2 style="margin-bottom:20px;">Manage Bookings</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Customer</th><th>Vehicle</th><th>Dates</th><th class="num">Total</th><th>Status</th><th>Update</th></tr></thead>
            <tbody>
              ${list.map((b) => `
                <tr>
                  <td class="mono">#${Number(b.bookingId)}</td>
                  <td>${RideNest.escapeHtml(b.customerName)}</td>
                  <td>${RideNest.escapeHtml(b.vehicleName)}</td>
                  <td class="mono">${RideNest.escapeHtml(b.pickupDate)} → ${RideNest.escapeHtml(b.returnDate)}</td>
                  <td class="num mono">${RideNest.formatINR(b.totalAmount)}</td>
                  <td><span class="${RideNest.statusClass(b.bookingStatus)}">${RideNest.escapeHtml(b.bookingStatus)}</span></td>
                  <td style="display:flex;gap:6px;">
                    <button class="btn btn-navy btn-sm st-btn" data-id="${Number(b.bookingId)}" data-status="CONFIRMED">Approve</button>
                    <button class="btn btn-danger btn-sm st-btn" data-id="${Number(b.bookingId)}" data-status="REJECTED">Reject</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      adminContent.querySelectorAll('.st-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await RideNest.request(`/admin/bookings/${btn.dataset.id}`, {
              method: 'PUT',
              body: JSON.stringify({ bookingStatus: btn.dataset.status })
            });
            loadBookings();
          } catch (err) {
            RideNest.showAlert('admin-alert', err.message);
          }
        });
      });
    };

    const loadCustomers = async () => {
      const res = await RideNest.request('/admin/customers', { method: 'GET' });
      const list = res.data || [];
      adminContent.innerHTML = `
        <h2 style="margin-bottom:20px;">Registered Customers</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Full Name</th><th>Email</th><th>Phone</th></tr></thead>
            <tbody>
              ${list.map((u) => `
                <tr>
                  <td class="mono">#${Number(u.userId)}</td>
                  <td>${RideNest.escapeHtml(u.fullName)}</td>
                  <td>${RideNest.escapeHtml(u.email)}</td>
                  <td class="mono">${RideNest.escapeHtml(u.phone)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    const loadPayments = async () => {
      const res = await RideNest.request('/admin/payments', { method: 'GET' });
      const list = res.data || [];
      adminContent.innerHTML = `
        <h2 style="margin-bottom:20px;">Payment Records</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>ID</th><th>Booking</th><th>Customer</th><th>Method</th><th class="num">Amount</th><th>Status</th><th>Mark Paid</th></tr></thead>
            <tbody>
              ${list.map((p) => `
                <tr>
                  <td class="mono">#${Number(p.paymentId)}</td>
                  <td class="mono">#${Number(p.bookingId)}</td>
                  <td>${RideNest.escapeHtml(p.customerName)}</td>
                  <td>${RideNest.escapeHtml(p.paymentMethod)}</td>
                  <td class="num mono">${RideNest.formatINR(p.amount)}</td>
                  <td><span class="${RideNest.statusClass(p.paymentStatus)}">${RideNest.escapeHtml(p.paymentStatus)}</span></td>
                  <td>
                    <button class="btn btn-outline btn-sm pay-btn" data-id="${Number(p.paymentId)}" data-status="PAID">Mark Paid</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
      adminContent.querySelectorAll('.pay-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await RideNest.request(`/admin/payments/${btn.dataset.id}`, {
              method: 'PUT',
              body: JSON.stringify({ paymentStatus: btn.dataset.status })
            });
            loadPayments();
          } catch (err) {
            RideNest.showAlert('admin-alert', err.message);
          }
        });
      });
    };

    const loaders = { overview: loadOverview, vehicles: loadVehicles, bookings: loadBookings, customers: loadCustomers, payments: loadPayments };
    document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('[data-admin-tab]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        RideNest.hideAlert('admin-alert');
        loaders[btn.dataset.adminTab]();
      });
    });
    loadOverview();
  }
});
