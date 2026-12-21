/* =====================================================================
   RideNest Vehicle Listing & Details Controller
   Connects index.html (featured), vehicles.html, and vehicle-details.html
   ===================================================================== */

function renderVehicleCard(v) {
  const esc = RideNest.escapeHtml;
  const img = RideNest.safeImage(v.imageUrl);
  const avail = v.availabilityStatus === 'AVAILABLE';
  return `
    <article class="vehicle-card">
      <div class="vehicle-media">
        <img src="${esc(img)}" alt="${esc(v.vehicleName)}" loading="lazy" />
      </div>
      <div class="vehicle-body">
        <div class="vehicle-meta">
          ${esc(v.brand)} · ${esc(v.category)} ·
          <span class="${RideNest.statusClass(v.availabilityStatus)}">${esc(v.availabilityStatus)}</span>
        </div>
        <h3>${esc(v.vehicleName)}</h3>
        <div class="vehicle-specs">
          ${esc(v.fuelType)} · ${esc(v.transmission)} · ${Number(v.seatingCapacity)} seats
        </div>
        <div class="vehicle-footer">
          <div class="price tabular">${RideNest.formatINR(v.pricePerDay)} <small>/ day</small></div>
          <div class="card-actions">
            <a class="btn btn-outline btn-sm" href="vehicle-details.html?id=${Number(v.vehicleId)}">Details</a>
            ${avail ? `<a class="btn btn-primary btn-sm" href="booking.html?vehicleId=${Number(v.vehicleId)}">Book</a>` : ''}
          </div>
        </div>
      </div>
    </article>
  `;
}

async function loadVehicleList(targetId, params = new URLSearchParams(), limit = null) {
  const container = document.getElementById(targetId);
  if (!container) return;
  container.innerHTML = '<p style="color:#64748b;">Loading vehicles...</p>';
  try {
    const res = await RideNest.request(`/vehicles?${params.toString()}`, { method: 'GET' });
    const items = limit ? (res.data || []).slice(0, limit) : (res.data || []);
    if (items.length === 0) {
      container.innerHTML = '<div class="panel" style="grid-column:1/-1;text-align:center;">No vehicles match your current filters. Try clearing dates or price limits.</div>';
      return;
    }
    container.innerHTML = items.map(renderVehicleCard).join('');
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error" style="grid-column:1/-1;">${RideNest.escapeHtml(err.message)}</div>`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Featured Vehicles on Home Page
  if (document.getElementById('featured-vehicles')) {
    loadVehicleList('featured-vehicles', new URLSearchParams(), 3);
  }

  // Filterable Listing on vehicles.html
  const filterForm = document.getElementById('vehicle-filter-form');
  if (filterForm && document.getElementById('vehicles-grid')) {
    const urlParams = new URLSearchParams(window.location.search);
    ['category', 'pickupDate', 'returnDate'].forEach((k) => {
      const el = document.getElementById(`filter-${k}`);
      if (el && urlParams.get(k)) el.value = urlParams.get(k);
    });

    const applyFilters = () => {
      const q = new URLSearchParams();
      ['search', 'category', 'fuelType', 'transmission', 'maxPrice', 'sort', 'pickupDate', 'returnDate'].forEach((field) => {
        const val = document.getElementById(`filter-${field}`)?.value?.trim();
        if (val && val !== 'ALL') q.set(field, val);
      });
      loadVehicleList('vehicles-grid', q);
    };

    filterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      applyFilters();
    });
    filterForm.querySelectorAll('select').forEach((sel) => sel.addEventListener('change', applyFilters));
    applyFilters();
  }

  // Single Vehicle Details Page
  const detailRoot = document.getElementById('vehicle-detail-root');
  if (detailRoot) {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) {
      detailRoot.innerHTML = '<div class="alert alert-error">Missing vehicle ID.</div>';
      return;
    }
    (async () => {
      try {
        const res = await RideNest.request(`/vehicles/${encodeURIComponent(id)}`, { method: 'GET' });
        const v = res.data.vehicle;
        const esc = RideNest.escapeHtml;
        detailRoot.innerHTML = `
          <div class="split-2">
            <div class="panel" style="padding:0;overflow:hidden;">
              <img src="${esc(RideNest.safeImage(v.imageUrl))}" alt="${esc(v.vehicleName)}" style="width:100%;aspect-ratio:4/3;object-fit:cover;" />
            </div>
            <div class="panel">
              <div class="vehicle-meta">${esc(v.brand)} · ${esc(v.category)}</div>
              <h1 style="font-size:2rem;margin-bottom:10px;">${esc(v.vehicleName)}</h1>
              <div class="${RideNest.statusClass(v.availabilityStatus)}" style="margin-bottom:16px;">${esc(v.availabilityStatus)}</div>
              <p style="color:#475569;margin-bottom:24px;">${esc(v.description)}</p>
              <div class="summary-row"><span>Fuel Type</span><strong>${esc(v.fuelType)}</strong></div>
              <div class="summary-row"><span>Transmission</span><strong>${esc(v.transmission)}</strong></div>
              <div class="summary-row"><span>Seating Capacity</span><strong>${Number(v.seatingCapacity)} seats</strong></div>
              <div class="summary-row total"><span>Daily Rental Rate</span><span class="mono">${RideNest.formatINR(v.pricePerDay)} / day</span></div>
              <div style="margin-top:24px;display:flex;gap:12px;">
                <a class="btn btn-primary" href="booking.html?vehicleId=${Number(v.vehicleId)}">Book This Vehicle</a>
                <a class="btn btn-outline" href="vehicles.html">Back to Fleet</a>
              </div>
            </div>
          </div>
        `;
      } catch (err) {
        detailRoot.innerHTML = `<div class="alert alert-error">${RideNest.escapeHtml(err.message)}</div>`;
      }
    })();
  }
});
