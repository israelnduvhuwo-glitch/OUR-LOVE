// Our Love Journey - Application Logic, Live Pairing & Subscription Engine

let relationshipTimer = null;
let currentCouple = null;
let temporaryPartnerData = null;
let selectedPricingPlan = 'monthly'; // 'monthly' (R10) or 'yearly' (R100)

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initBroadcastListener();
  checkAuthAndRender();
  initEventListeners();
});

/* ----------------------------------------------------
   1. Theme Management
---------------------------------------------------- */
function initTheme() {
  const toggleBtn = document.getElementById('themeToggleBtn');
  const storedTheme = localStorage.getItem('olj-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', storedTheme);
  updateThemeIcon(storedTheme);

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('olj-theme', next);
      updateThemeIcon(next);
    });
  }
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('themeIcon');
  if (!icon) return;
  if (theme === 'light') {
    icon.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
  } else {
    icon.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
  }
}

/* ----------------------------------------------------
   2. Real-Time Multi-Tab Sync (BroadcastChannel)
---------------------------------------------------- */
function initBroadcastListener() {
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel('our_love_journey_sync');
    channel.onmessage = (event) => {
      checkAuthAndRender();
    };
  }

  window.addEventListener('storage', () => {
    checkAuthAndRender();
  });
}

/* ----------------------------------------------------
   3. Auth State Machine & Dashboard Router
---------------------------------------------------- */
function checkAuthAndRender() {
  currentCouple = LoveDataStore.getActiveCouple();
  const userId = LoveDataStore.getCurrentUserId();

  const authModal = document.getElementById('authModal');
  const waitingModal = document.getElementById('waitingPartnerModal');
  const mainDashboard = document.getElementById('mainCoupleDashboard');

  if (!userId || !currentCouple) {
    if (authModal) {
      authModal.classList.add('open');
      showAuthStep(1);
    }
    if (waitingModal) waitingModal.classList.remove('open');
    if (mainDashboard) mainDashboard.style.display = 'none';
    return;
  }

  if (currentCouple.status === 'waiting') {
    if (authModal) authModal.classList.remove('open');
    if (waitingModal) {
      waitingModal.classList.add('open');
      const codeDisplay = document.getElementById('waitingPairingCodeDisplay');
      if (codeDisplay) codeDisplay.textContent = currentCouple.pairingCode;
    }
    if (mainDashboard) mainDashboard.style.display = 'none';
    return;
  }

  // Connected Couple Dashboard
  if (authModal) authModal.classList.remove('open');
  if (waitingModal) waitingModal.classList.remove('open');
  if (mainDashboard) mainDashboard.style.display = 'block';

  renderConnectedDashboard();
}

function showAuthStep(step) {
  const step1 = document.getElementById('authStep1');
  const step2 = document.getElementById('authStep2');
  const errorMsg = document.getElementById('authErrorMsg');

  if (errorMsg) errorMsg.style.display = 'none';

  if (step === 1) {
    if (step1) step1.style.display = 'block';
    if (step2) step2.style.display = 'none';
  } else {
    if (step1) step1.style.display = 'none';
    if (step2) step2.style.display = 'block';
  }
}

/* ----------------------------------------------------
   4. Render Connected Couple Dashboard
---------------------------------------------------- */
function renderConnectedDashboard() {
  if (!currentCouple || !currentCouple.partner1 || !currentCouple.partner2) return;

  const p1 = currentCouple.partner1;
  const p2 = currentCouple.partner2;
  const isPremium = LoveDataStore.isCouplePremium();

  // Header & Space Code
  const p1Header = document.getElementById('displayP1Name');
  const p2Header = document.getElementById('displayP2Name');
  const pairingCodeBadge = document.getElementById('navPairingCodeBadge');
  const premiumNavBtn = document.getElementById('navPremiumBtn');

  if (p1Header) p1Header.textContent = p1.firstName;
  if (p2Header) p2Header.textContent = p2.firstName;
  if (pairingCodeBadge) pairingCodeBadge.textContent = `Space: ${currentCouple.pairingCode}`;

  // Update Premium Nav Button
  if (premiumNavBtn) {
    if (isPremium) {
      premiumNavBtn.className = 'premium-nav-btn active-premium';
      premiumNavBtn.innerHTML = `👑 Premium Couple`;
    } else {
      premiumNavBtn.className = 'premium-nav-btn';
      premiumNavBtn.innerHTML = `⭐ Upgrade to Premium (R10)`;
    }
  }

  // Partner 1 Info
  const p1FullName = document.getElementById('liveP1FullName');
  const p1Email = document.getElementById('liveP1Email');
  const p1Phone = document.getElementById('liveP1Phone');
  if (p1FullName) p1FullName.textContent = `${p1.firstName} ${p1.surname}`;
  if (p1Email) p1Email.textContent = p1.email;
  if (p1Phone) p1Phone.textContent = p1.phone;

  // Partner 2 Info
  const p2FullName = document.getElementById('liveP2FullName');
  const p2Email = document.getElementById('liveP2Email');
  const p2Phone = document.getElementById('liveP2Phone');
  if (p2FullName) p2FullName.textContent = `${p2.firstName} ${p2.surname}`;
  if (p2Email) p2Email.textContent = p2.email;
  if (p2Phone) p2Phone.textContent = p2.phone;

  // Render Premium Gated vs Unlocked Live Battery & Location
  renderLiveRadarGates(isPremium, p1, p2);

  // Live Relationship Clock
  startRelationshipClock();

  // Reminders, Memories, Bucket List
  renderReminders();
  renderMemories();
  renderBucketList();

  // Sync Device Hardware if premium
  if (isPremium) {
    syncLocalDeviceHardware();
  }
}

/* ----------------------------------------------------
   5. Feature Gating: Live Battery & Location (Free vs Premium)
---------------------------------------------------- */
function renderLiveRadarGates(isPremium, p1, p2) {
  const lockedOverlays = document.querySelectorAll('.locked-feature-overlay');

  if (isPremium) {
    // Hide locked overlays
    lockedOverlays.forEach(el => el.style.display = 'none');

    // Partner 1 Battery & Location
    const p1BatteryPct = document.getElementById('liveP1BatteryPct');
    const p1BatteryFill = document.getElementById('liveP1BatteryFill');
    const p1Charging = document.getElementById('liveP1Charging');
    const p1Location = document.getElementById('liveP1Location');
    const p1Coords = document.getElementById('liveP1Coords');

    if (p1BatteryPct) p1BatteryPct.textContent = `${p1.battery}%`;
    if (p1BatteryFill) {
      p1BatteryFill.style.width = `${p1.battery}%`;
      p1BatteryFill.classList.toggle('low', p1.battery <= 20);
    }
    if (p1Charging) p1Charging.style.display = p1.isCharging ? 'inline-flex' : 'none';
    if (p1Location) p1Location.textContent = p1.locationName || 'Home / Local';
    if (p1Coords) p1Coords.textContent = `${p1.coords.lat.toFixed(4)}°, ${p1.coords.lng.toFixed(4)}°`;

    // Partner 2 Battery & Location
    const p2BatteryPct = document.getElementById('liveP2BatteryPct');
    const p2BatteryFill = document.getElementById('liveP2BatteryFill');
    const p2Charging = document.getElementById('liveP2Charging');
    const p2Location = document.getElementById('liveP2Location');
    const p2Coords = document.getElementById('liveP2Coords');

    if (p2BatteryPct) p2BatteryPct.textContent = `${p2.battery}%`;
    if (p2BatteryFill) {
      p2BatteryFill.style.width = `${p2.battery}%`;
      p2BatteryFill.classList.toggle('low', p2.battery <= 20);
    }
    if (p2Charging) p2Charging.style.display = p2.isCharging ? 'inline-flex' : 'none';
    if (p2Location) p2Location.textContent = p2.locationName || 'City Center';
    if (p2Coords) p2Coords.textContent = `${p2.coords.lat.toFixed(4)}°, ${p2.coords.lng.toFixed(4)}°`;

    // Mutual Distance
    const dist = computeDistanceKm(p1.coords.lat, p1.coords.lng, p2.coords.lat, p2.coords.lng);
    const distanceValue = document.getElementById('liveDistanceValue');
    const distanceSubtext = document.getElementById('liveDistanceSubtext');

    if (distanceValue) {
      if (dist < 0.1) {
        distanceValue.textContent = 'Together in the same place! ❤️';
        if (distanceSubtext) distanceSubtext.textContent = `${p1.firstName} and ${p2.firstName} are side by side.`;
      } else {
        distanceValue.textContent = `${dist.toFixed(1)} km apart`;
        if (distanceSubtext) distanceSubtext.textContent = `Live distance between ${p1.firstName} and ${p2.firstName}`;
      }
    }
  } else {
    // Show locked overlays
    lockedOverlays.forEach(el => el.style.display = 'flex');

    const distanceValue = document.getElementById('liveDistanceValue');
    const distanceSubtext = document.getElementById('liveDistanceSubtext');
    if (distanceValue) distanceValue.textContent = '🔒 Distance Locked';
    if (distanceSubtext) distanceSubtext.textContent = 'Upgrade for R10 to view live distance between partners';
  }
}

/* ----------------------------------------------------
   6. Live Relationship Clock
---------------------------------------------------- */
function startRelationshipClock() {
  if (relationshipTimer) clearInterval(relationshipTimer);

  function tick() {
    if (!currentCouple || !currentCouple.anniversaryDate) return;
    const start = new Date(currentCouple.anniversaryDate);
    const now = new Date();
    let diff = now - start;
    if (diff < 0) diff = 0;

    const secondsTotal = Math.floor(diff / 1000);
    const minutesTotal = Math.floor(secondsTotal / 60);
    const hoursTotal = Math.floor(minutesTotal / 60);
    const daysTotal = Math.floor(hoursTotal / 24);

    const years = Math.floor(daysTotal / 365.25);
    const months = Math.floor((daysTotal % 365.25) / 30.4375);
    const days = Math.floor(daysTotal - (years * 365.25 + months * 30.4375));
    const hours = hoursTotal % 24;
    const minutes = minutesTotal % 60;
    const seconds = secondsTotal % 60;

    setUnitText('cntYears', years);
    setUnitText('cntMonths', months);
    setUnitText('cntDays', Math.max(0, days));
    setUnitText('cntHours', hours);
    setUnitText('cntMinutes', minutes);
    setUnitText('cntSeconds', seconds);

    const milestoneText = document.getElementById('milestoneBannerText');
    if (milestoneText) {
      milestoneText.textContent = getMilestoneForecast(daysTotal);
    }
  }

  tick();
  relationshipTimer = setInterval(tick, 1000);
}

function setUnitText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = String(val).padStart(2, '0');
}

function getMilestoneForecast(days) {
  const list = [
    { target: 100, label: '100 Days of Love' },
    { target: 200, label: '200 Days Together' },
    { target: 365, label: '1 Year Anniversary' },
    { target: 500, label: '500 Days of Magic' },
    { target: 730, label: '2 Years Anniversary' },
    { target: 1000, label: '1,000 Days Milestone' },
    { target: 1825, label: '5 Years Silver Love' }
  ];
  for (const m of list) {
    if (days < m.target) {
      return `Next Milestone: ${m.label} in ${m.target - days} days! 💖`;
    }
  }
  return `Together for over ${days} beautiful days! ✨`;
}

/* ----------------------------------------------------
   7. Hardware Battery & Geolocation Sync
---------------------------------------------------- */
async function syncLocalDeviceHardware() {
  if ('getBattery' in navigator) {
    try {
      const battery = await navigator.getBattery();
      LoveDataStore.updateMyLiveStatus(
        Math.round(battery.level * 100),
        battery.charging
      );
    } catch (e) {}
  }

  if ('geolocation' in navigator) {
    navigator.geolocation.getCurrentPosition(
      pos => {
        LoveDataStore.updateMyLiveStatus(
          undefined,
          undefined,
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          'Live Location'
        );
      },
      () => {},
      { enableHighAccuracy: true, timeout: 5000 }
    );
  }
}

function computeDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/* ----------------------------------------------------
   8. Reminders Hub & .ics Export
---------------------------------------------------- */
function renderReminders() {
  const grid = document.getElementById('remindersGrid');
  if (!grid || !currentCouple) return;

  const events = currentCouple.events || [];
  const sorted = events.map(e => {
    const daysLeft = getNextDays(e.date);
    return { ...e, daysLeft };
  }).sort((a, b) => a.daysLeft - b.daysLeft);

  grid.innerHTML = sorted.map(ev => `
    <div class="reminder-card">
      <div>
        <div class="reminder-top">
          <span class="reminder-icon">${ev.icon || '💌'}</span>
          <span class="reminder-badge">${ev.type.toUpperCase()}</span>
        </div>
        <h3 class="reminder-title">${ev.title}</h3>
        <p class="reminder-date">Date: <strong>${formatDate(ev.date)}</strong></p>
        <div class="reminder-countdown-box">
          <span style="font-size: 0.85rem; color: var(--text-muted);">Countdown:</span>
          <span class="countdown-days">${formatDays(ev.daysLeft)}</span>
        </div>
      </div>
      <div class="reminder-actions">
        <button class="btn btn-secondary btn-sm" onclick="exportToIcs('${ev.id}')" title="Download .ics for phone calendar">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          Export .ics
        </button>
        ${ev.id.startsWith('ev_custom_') ? `
          <button class="btn btn-secondary btn-sm" style="color: var(--love-rose);" onclick="deleteEvent('${ev.id}')" title="Delete">🗑️</button>
        ` : ''}
      </div>
    </div>
  `).join('');
}

function getNextDays(dateStr) {
  if (!dateStr) return 999;
  const target = new Date(dateStr);
  const now = new Date();
  const currentYear = now.getFullYear();

  let next = new Date(currentYear, target.getMonth(), target.getDate());
  if (next < new Date(currentYear, now.getMonth(), now.getDate())) {
    next.setFullYear(currentYear + 1);
  }
  const diff = next - new Date(currentYear, now.getMonth(), now.getDate());
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function formatDays(days) {
  if (days === 0) return 'Today! 🎉';
  if (days === 1) return 'Tomorrow! ⏰';
  return `${days} Days`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function exportToIcs(eventId) {
  const ev = (currentCouple.events || []).find(e => e.id === eventId);
  if (!ev) return;

  const target = new Date(ev.date);
  const currentYear = new Date().getFullYear();
  const startYear = ev.recurring === 'yearly' ? currentYear : target.getFullYear();
  const startMonth = String(target.getMonth() + 1).padStart(2, '0');
  const startDay = String(target.getDate()).padStart(2, '0');
  const dtStart = `${startYear}${startMonth}${startDay}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Our Love Journey//EN',
    'BEGIN:VEVENT',
    `UID:${ev.id}-${Date.now()}@ourlovejourney.app`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').split('.')[0]}Z`,
    `DTSTART;VALUE=DATE:${dtStart}`,
    `SUMMARY:💕 ${ev.title}`,
    `DESCRIPTION:Couple event from Our Love Journey`,
    ev.recurring === 'yearly' ? 'RRULE:FREQ=YEARLY' : '',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-P7D',
    'DESCRIPTION:Reminder',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean).join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${ev.title.replace(/[^a-zA-Z0-9]/g, '_')}_reminder.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function deleteEvent(id) {
  if (confirm('Delete this event reminder?')) {
    LoveDataStore.deleteEvent(id);
    checkAuthAndRender();
  }
}

/* ----------------------------------------------------
   9. Memories & Bucket List
---------------------------------------------------- */
function renderMemories() {
  const container = document.getElementById('timelineContainer');
  if (!container || !currentCouple) return;

  const memories = currentCouple.memories || [];
  if (memories.length === 0) {
    container.innerHTML = `<p style="color: var(--text-muted); text-align: center;">No memories added yet. Click 'Add Memory' to start your story!</p>`;
    return;
  }

  container.innerHTML = memories.map(m => `
    <div class="timeline-item">
      <div class="timeline-dot"></div>
      <div class="timeline-card">
        <div class="timeline-card-header">
          <h4 style="font-size: 1.1rem; display: flex; align-items: center; gap: 0.4rem;">
            <span>${m.emoji || '💖'}</span> ${m.title}
          </h4>
          <span class="timeline-date">${formatDate(m.date)}</span>
        </div>
        <p class="timeline-desc">${m.description}</p>
      </div>
    </div>
  `).join('');
}

function renderBucketList() {
  const listEl = document.getElementById('bucketItemsList');
  const progressEl = document.getElementById('bucketProgressText');
  if (!listEl || !currentCouple) return;

  const items = currentCouple.bucketList || [];
  const completedCount = items.filter(i => i.completed).length;

  if (progressEl) {
    const pct = items.length ? Math.round((completedCount / items.length) * 100) : 0;
    progressEl.textContent = `${completedCount} of ${items.length} completed (${pct}%)`;
  }

  listEl.innerHTML = items.map(item => `
    <label class="bucket-item ${item.completed ? 'completed' : ''}">
      <input type="checkbox" ${item.completed ? 'checked' : ''} onchange="toggleBucketItem('${item.id}')">
      <span class="bucket-item-title">${item.title}</span>
      <span style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">${item.category}</span>
    </label>
  `).join('');
}

function toggleBucketItem(id) {
  LoveDataStore.toggleBucket(id);
  checkAuthAndRender();
}

/* ----------------------------------------------------
   10. Event Listeners, Paywall Modal & Subscription Logic
---------------------------------------------------- */
function initEventListeners() {
  // Step 1: Profile Details Form Submission
  const step1Form = document.getElementById('step1ProfileForm');
  if (step1Form) {
    step1Form.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('regEmail');
      const phoneInput = document.getElementById('regPhone');
      const errorMsg = document.getElementById('authErrorMsg');

      const firstName = document.getElementById('regFirstName').value.trim();
      const surname = document.getElementById('regSurname').value.trim();
      const email = emailInput.value.trim().toLowerCase();
      const phone = phoneInput.value.trim();
      const birthday = document.getElementById('regBirthday').value;

      if (!firstName || !surname || !email || !phone) {
        alert('Please fill in all 4 required fields: First Name, Surname, Email, and Phone Number.');
        return;
      }

      if (LoveDataStore.isEmailRegistered(email)) {
        if (errorMsg) {
          errorMsg.textContent = '❌ This email has already been registered. Each partner must use their own unique email address.';
          errorMsg.style.display = 'block';
        }
        emailInput.focus();
        return;
      }

      if (LoveDataStore.isPhoneRegistered(phone)) {
        if (errorMsg) {
          errorMsg.textContent = '❌ This phone number has already been registered. Each partner must use their own unique phone number.';
          errorMsg.style.display = 'block';
        }
        phoneInput.focus();
        return;
      }

      temporaryPartnerData = { firstName, surname, email, phone, birthday };
      showAuthStep(2);
    });
  }

  // Back to Step 1 button
  const btnBackToStep1 = document.getElementById('btnBackToStep1');
  if (btnBackToStep1) {
    btnBackToStep1.addEventListener('click', () => {
      showAuthStep(1);
    });
  }

  // Step 2: Option Selection (Generate Code vs Enter Code)
  const optionGenerate = document.getElementById('optionGenerateCode');
  const optionEnter = document.getElementById('optionEnterCode');
  const sectionGenerate = document.getElementById('sectionGenerateAction');
  const sectionEnter = document.getElementById('sectionEnterAction');

  if (optionGenerate && optionEnter) {
    optionGenerate.addEventListener('click', () => {
      optionGenerate.classList.add('selected');
      optionEnter.classList.remove('selected');
      if (sectionGenerate) sectionGenerate.style.display = 'block';
      if (sectionEnter) sectionEnter.style.display = 'none';
    });

    optionEnter.addEventListener('click', () => {
      optionEnter.classList.add('selected');
      optionGenerate.classList.remove('selected');
      if (sectionGenerate) sectionGenerate.style.display = 'none';
      if (sectionEnter) sectionEnter.style.display = 'block';
    });
  }

  // Option A: Action - Generate Code
  const btnDoGenerate = document.getElementById('btnDoGenerateCode');
  if (btnDoGenerate) {
    btnDoGenerate.addEventListener('click', () => {
      if (!temporaryPartnerData) {
        showAuthStep(1);
        return;
      }
      const anniversaryDate = document.getElementById('regAnniversary').value;
      if (!anniversaryDate) {
        alert('Please select your Relationship Anniversary Date.');
        document.getElementById('regAnniversary').focus();
        return;
      }
      LoveDataStore.createCoupleSpace(temporaryPartnerData, anniversaryDate);
      checkAuthAndRender();
    });
  }

  // Option B: Action - Enter Partner's Code
  const btnDoEnter = document.getElementById('btnDoConnectWithCode');
  if (btnDoEnter) {
    btnDoEnter.addEventListener('click', () => {
      if (!temporaryPartnerData) {
        showAuthStep(1);
        return;
      }
      const codeInput = document.getElementById('regPairingCode');
      const code = codeInput.value.trim().toUpperCase();
      const errorMsg = document.getElementById('step2ErrorMsg');

      if (!code) {
        alert('Please enter your partner\'s invite code (e.g. LOVE-8429).');
        codeInput.focus();
        return;
      }

      const res = LoveDataStore.joinCoupleSpace(code, temporaryPartnerData);
      if (!res.success) {
        if (errorMsg) {
          errorMsg.textContent = `❌ ${res.error}`;
          errorMsg.style.display = 'block';
        }
        return;
      }

      checkAuthAndRender();
    });
  }

  // Copy Code Button
  const copyCodeBtn = document.getElementById('btnCopyPairingCode');
  if (copyCodeBtn) {
    copyCodeBtn.addEventListener('click', () => {
      const code = document.getElementById('waitingPairingCodeDisplay').textContent;
      navigator.clipboard.writeText(code).then(() => {
        alert(`Copied code: ${code} to clipboard! Send this code to your partner.`);
      });
    });
  }

  // Share via WhatsApp / SMS
  const shareCodeBtn = document.getElementById('btnSharePairingCode');
  if (shareCodeBtn) {
    shareCodeBtn.addEventListener('click', () => {
      const code = document.getElementById('waitingPairingCodeDisplay').textContent;
      const text = `Join me on Our Love Journey! 💖 Open the app and enter my invite code: ${code}`;
      if (navigator.share) {
        navigator.share({ title: 'Our Love Journey Invite', text });
      } else {
        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
      }
    });
  }

  // Demo Simulation Helper
  const btnSimulatePartner2 = document.getElementById('btnSimulatePartner2Join');
  if (btnSimulatePartner2) {
    btnSimulatePartner2.addEventListener('click', () => {
      if (!currentCouple || !currentCouple.pairingCode) return;

      const simPartner2 = {
        firstName: 'Maya',
        surname: 'Johnson',
        email: `partner2_${Date.now()}@lovejourney.com`,
        phone: '+1 555 019 2834',
        birthday: '1998-09-15'
      };

      LoveDataStore.joinCoupleSpace(currentCouple.pairingCode, simPartner2);
      checkAuthAndRender();
    });
  }

  // ---------------------------------------------
  // Subscription & Paywall Modals (R10/mo, R100/yr)
  // ---------------------------------------------
  const paywallModal = document.getElementById('paywallModal');
  const openPaywallBtns = document.querySelectorAll('.btn-open-paywall');
  const closePaywallBtn = document.getElementById('closePaywallModalBtn');
  const planMonthlyCard = document.getElementById('planMonthlyCard');
  const planYearlyCard = document.getElementById('planYearlyCard');
  const btnProcessPayment = document.getElementById('btnProcessPayment');

  openPaywallBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (paywallModal) paywallModal.classList.add('open');
    });
  });

  const navPremiumBtn = document.getElementById('navPremiumBtn');
  if (navPremiumBtn) {
    navPremiumBtn.addEventListener('click', () => {
      if (paywallModal) paywallModal.classList.add('open');
    });
  }

  if (closePaywallBtn) {
    closePaywallBtn.addEventListener('click', () => {
      if (paywallModal) paywallModal.classList.remove('open');
    });
  }

  if (planMonthlyCard && planYearlyCard) {
    planMonthlyCard.addEventListener('click', () => {
      selectedPricingPlan = 'monthly';
      planMonthlyCard.classList.add('selected');
      planYearlyCard.classList.remove('selected');
      if (btnProcessPayment) btnProcessPayment.textContent = '👑 Pay R10 & Unlock for Both Partners';
    });

    planYearlyCard.addEventListener('click', () => {
      selectedPricingPlan = 'yearly';
      planYearlyCard.classList.add('selected');
      planMonthlyCard.classList.remove('selected');
      if (btnProcessPayment) btnProcessPayment.textContent = '👑 Pay R100 & Unlock for 1 Full Year';
    });
  }

  if (btnProcessPayment) {
    btnProcessPayment.addEventListener('click', () => {
      const priceText = selectedPricingPlan === 'yearly' ? 'R100' : 'R10';
      btnProcessPayment.textContent = '⏳ Activating Couple Subscription...';
      btnProcessPayment.disabled = true;

      setTimeout(() => {
        LoveDataStore.upgradeSubscription(selectedPricingPlan);
        btnProcessPayment.disabled = false;
        if (paywallModal) paywallModal.classList.remove('open');
        checkAuthAndRender();
        alert(`🎉 Payment of ${priceText} Successful! Both you and your partner now have full access to Live Battery Tracking, Live GPS Radar, and Instant Alerts! ❤️`);
      }, 1000);
    });
  }

  // Sync Live Status Button
  const syncBtn = document.getElementById('btnSyncLiveStatus');
  if (syncBtn) {
    syncBtn.addEventListener('click', () => {
      if (!LoveDataStore.isCouplePremium()) {
        if (paywallModal) paywallModal.classList.add('open');
        return;
      }
      syncLocalDeviceHardware();
      checkAuthAndRender();
      alert('✨ Live Location and Battery status refreshed!');
    });
  }

  // Add Reminder Modal
  const addReminderBtn = document.getElementById('btnAddReminder');
  const reminderModal = document.getElementById('addReminderModal');
  const closeReminderBtn = document.getElementById('closeReminderModalBtn');
  const reminderForm = document.getElementById('addReminderForm');

  if (addReminderBtn) addReminderBtn.addEventListener('click', () => reminderModal.classList.add('open'));
  if (closeReminderBtn) closeReminderBtn.addEventListener('click', () => reminderModal.classList.remove('open'));
  if (reminderForm) {
    reminderForm.addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('newReminderTitle').value.trim();
      const date = document.getElementById('newReminderDate').value;
      const type = document.getElementById('newReminderType').value;
      const icon = document.getElementById('newReminderIcon').value || '💌';

      if (!title || !date) return;

      LoveDataStore.addEvent({
        id: 'ev_custom_' + Date.now(),
        title,
        date,
        type,
        icon,
        recurring: 'yearly'
      });

      reminderModal.classList.remove('open');
      reminderForm.reset();
      checkAuthAndRender();
    });
  }

  // Add Memory Modal
  const addMemBtn = document.getElementById('btnAddMemory');
  const memModal = document.getElementById('addMemoryModal');
  const closeMemBtn = document.getElementById('closeMemoryModalBtn');
  const memForm = document.getElementById('addMemoryForm');

  if (addMemBtn) addMemBtn.addEventListener('click', () => memModal.classList.add('open'));
  if (closeMemBtn) closeMemBtn.addEventListener('click', () => memModal.classList.remove('open'));
  if (memForm) {
    memForm.addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('newMemTitle').value.trim();
      const date = document.getElementById('newMemDate').value;
      const desc = document.getElementById('newMemDesc').value.trim();
      const emoji = document.getElementById('newMemEmoji').value || '💖';

      if (!title || !date) return;

      LoveDataStore.addMemory({
        title,
        date,
        description: desc,
        emoji
      });

      memModal.classList.remove('open');
      memForm.reset();
      checkAuthAndRender();
    });
  }

  // Add Bucket Modal
  const addBucketBtn = document.getElementById('btnAddBucket');
  const bucketModal = document.getElementById('addBucketModal');
  const closeBucketBtn = document.getElementById('closeBucketModalBtn');
  const bucketForm = document.getElementById('addBucketForm');

  if (addBucketBtn) addBucketBtn.addEventListener('click', () => bucketModal.classList.add('open'));
  if (closeBucketBtn) closeBucketBtn.addEventListener('click', () => bucketModal.classList.remove('open'));
  if (bucketForm) {
    bucketForm.addEventListener('submit', e => {
      e.preventDefault();
      const title = document.getElementById('newBucketTitle').value.trim();
      const category = document.getElementById('newBucketCategory').value;

      if (!title) return;

      LoveDataStore.addBucketItem({ title, category });
      bucketModal.classList.remove('open');
      bucketForm.reset();
      checkAuthAndRender();
    });
  }

  // Disconnect / Reset Profile
  const resetBtn = document.getElementById('btnResetProfile');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('Disconnect from this couple session or switch partner?')) {
        LoveDataStore.disconnectSession();
        checkAuthAndRender();
      }
    });
  }
}
