/**
 * LibraryOS — script.js
 * Handles: Auth, Tab switching, Seat rendering, Booking logic
 * Storage: localStorage (frontend simulation)
 */

// ══════════════════════════════════════════════
// SHARED UTILITIES
// ══════════════════════════════════════════════

/** Get current logged-in user from localStorage */
function getCurrentUser() {
  const raw = localStorage.getItem('lib_current_user');
  return raw ? JSON.parse(raw) : null;
}

/** Save current user session */
function setCurrentUser(user) {
  localStorage.setItem('lib_current_user', JSON.stringify(user));
}

/** Get all registered users */
function getAllUsers() {
  const raw = localStorage.getItem('lib_users');
  return raw ? JSON.parse(raw) : {};
}

/** Save registered user to user store */
function saveUser(user) {
  const users = getAllUsers();
  users[user.username] = user;
  localStorage.setItem('lib_users', JSON.stringify(users));
}

/** Get all bookings (all slots, all seats) */
function getAllBookings() {
  const raw = localStorage.getItem('lib_bookings');
  return raw ? JSON.parse(raw) : {};
}

/** Save updated bookings */
function saveBookings(bookings) {
  localStorage.setItem('lib_bookings', JSON.stringify(bookings));
}

/** Booking key = "SLOT::SEAT" */
function bookingKey(slot, seat) {
  return `${slot}::${seat}`;
}


// ══════════════════════════════════════════════
// AUTH PAGE LOGIC (index.html)
// ══════════════════════════════════════════════

/** Switch between Login and Signup tabs */
function switchTab(tab) {
  const loginForm  = document.getElementById('loginForm');
  const signupForm = document.getElementById('signupForm');
  const loginTab   = document.getElementById('loginTab');
  const signupTab  = document.getElementById('signupTab');
  const indicator  = document.getElementById('tabIndicator');

  if (!loginForm) return; // Not on auth page

  if (tab === 'login') {
    loginForm.classList.add('active');
    signupForm.classList.remove('active');
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    indicator.classList.remove('right');
  } else {
    signupForm.classList.add('active');
    loginForm.classList.remove('active');
    signupTab.classList.add('active');
    loginTab.classList.remove('active');
    indicator.classList.add('right');
  }

  // Clear error messages on switch
  document.getElementById('loginError').textContent = '';
  document.getElementById('signupError').textContent = '';
}

/** Handle Login form submission */
function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;
  const errorEl  = document.getElementById('loginError');

  // Validate fields
  if (!username || !password) {
    errorEl.textContent = 'Please fill in all fields.';
    return;
  }

  const users = getAllUsers();
  const user  = users[username];

  if (!user) {
    errorEl.textContent = 'Username not found. Please sign up first.';
    return;
  }

  if (user.password !== password) {
    errorEl.textContent = 'Incorrect password. Please try again.';
    return;
  }

  // Login success
  setCurrentUser(user);
  window.location.href = 'seats.html';
}

/** Handle Signup form submission */
function handleSignup(e) {
  e.preventDefault();
  const username  = document.getElementById('regUsername').value.trim();
  const studentId = document.getElementById('regStudentId').value.trim();
  const cluster   = document.getElementById('regCluster').value;
  const section   = document.getElementById('regSection').value;
  const password  = document.getElementById('regPassword').value;
  const confirm   = document.getElementById('regConfirm').value;
  const errorEl   = document.getElementById('signupError');

  // Validate all fields
  if (!username || !studentId || !cluster || !section || !password || !confirm) {
    errorEl.textContent = 'All fields are required.';
    return;
  }

  if (username.length < 3) {
    errorEl.textContent = 'Username must be at least 3 characters.';
    return;
  }

  if (password.length < 6) {
    errorEl.textContent = 'Password must be at least 6 characters.';
    return;
  }

  if (password !== confirm) {
    errorEl.textContent = 'Passwords do not match.';
    return;
  }

  const users = getAllUsers();
  if (users[username]) {
    errorEl.textContent = 'Username already taken. Please choose another.';
    return;
  }

  // Save user and redirect
  const newUser = { username, studentId, cluster, section, password };
  saveUser(newUser);
  setCurrentUser(newUser);
  window.location.href = 'seats.html';
}


// ══════════════════════════════════════════════
// SEATS PAGE LOGIC (seats.html)
// ══════════════════════════════════════════════

// State
let selectedSlot = null;
let selectedSeat = null;

// Configuration
const TOTAL_TABLES = 20;   // 20 tables
const SEATS_PER_TABLE = 4; // 4 chairs per table

/** Initialize the seat reservation page */
function initSeatsPage() {
  // Guard: redirect if not logged in
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'index.html';
    return;
  }

  // Show username in header
  document.getElementById('headerUsername').textContent = user.username;

  // Build the seat layout
  renderSeatFloor();

  // Render existing user bookings
  renderMyBookings();
}

/** Logout user */
function logout() {
  localStorage.removeItem('lib_current_user');
  window.location.href = 'index.html';
}

/** Render all table units into the seat floor */
function renderSeatFloor() {
  const floor = document.getElementById('seatFloor');
  if (!floor) return;

  floor.innerHTML = '';

  for (let t = 1; t <= TOTAL_TABLES; t++) {
    const tableDiv = document.createElement('div');
    tableDiv.className = 'table-unit';
    tableDiv.id = `table-${t}`;

    // Table label
    const label = document.createElement('div');
    label.className = 'table-label';
    label.textContent = `Table ${t}`;

    // Top row of seats (A, B)
    const topRow = document.createElement('div');
    topRow.className = 'table-seats-top';

    const seatA = createSeatBtn(t, 'A');
    const seatB = createSeatBtn(t, 'B');
    topRow.appendChild(seatA);
    topRow.appendChild(seatB);

    // Table graphic
    const tableGraphic = document.createElement('div');
    tableGraphic.className = 'table-graphic';
    tableGraphic.textContent = '▬▬▬';

    // Bottom row of seats (C, D)
    const bottomRow = document.createElement('div');
    bottomRow.className = 'table-seats-bottom';

    const seatC = createSeatBtn(t, 'C');
    const seatD = createSeatBtn(t, 'D');
    bottomRow.appendChild(seatC);
    bottomRow.appendChild(seatD);

    tableDiv.appendChild(label);
    tableDiv.appendChild(topRow);
    tableDiv.appendChild(tableGraphic);
    tableDiv.appendChild(bottomRow);
    floor.appendChild(tableDiv);
  }
}

/** Create a single seat button element */
function createSeatBtn(tableNum, position) {
  const seatId = `T${tableNum}${position}`; // e.g. T1A, T3C
  const btn = document.createElement('button');
  btn.className = 'seat available';
  btn.id = `seat-${seatId}`;
  btn.textContent = position;
  btn.setAttribute('data-seat', seatId);
  btn.setAttribute('aria-label', `Table ${tableNum}, Seat ${position}`);
  btn.onclick = () => selectSeat(seatId, btn);
  return btn;
}

/** Update all seat visuals based on current slot bookings */
function updateSeatStates() {
  const bookings = getAllBookings();

  for (let t = 1; t <= TOTAL_TABLES; t++) {
    for (const pos of ['A', 'B', 'C', 'D']) {
      const seatId = `T${t}${pos}`;
      const btn = document.getElementById(`seat-${seatId}`);
      if (!btn) continue;

      const key = bookingKey(selectedSlot, seatId);
      const isBooked = bookings.hasOwnProperty(key);
      const isSelected = (seatId === selectedSeat);

      btn.className = 'seat';
      btn.disabled = false;

      if (isBooked) {
        btn.classList.add('booked');
        btn.disabled = true;
        btn.title = `Booked`;
      } else if (isSelected) {
        btn.classList.add('selected');
      } else {
        btn.classList.add('available');
      }
    }
  }
}

/** Reset all seats to 'available' (no slot selected) */
function resetSeatStates() {
  for (let t = 1; t <= TOTAL_TABLES; t++) {
    for (const pos of ['A', 'B', 'C', 'D']) {
      const seatId = `T${t}${pos}`;
      const btn = document.getElementById(`seat-${seatId}`);
      if (!btn) continue;
      btn.className = 'seat available';
      btn.disabled = false;
    }
  }
}

/** Handle time slot selection */
function selectSlot(btn) {
  // Deactivate other slot buttons
  document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  selectedSlot = btn.getAttribute('data-slot');
  selectedSeat = null; // Reset seat selection when slot changes

  // Update UI
  document.getElementById('slotLabel').textContent = `Showing availability for: ${selectedSlot}`;
  document.getElementById('summarySlot').textContent = selectedSlot;
  document.getElementById('summarySeat').textContent = '—';
  document.getElementById('bookBtn').disabled = true;

  // Refresh seat states
  updateSeatStates();
}

/** Handle seat click */
function selectSeat(seatId, btn) {
  if (!selectedSlot) {
    // Pulse the slot section to hint user
    document.querySelector('.slot-grid').style.outline = '2px solid var(--accent)';
    setTimeout(() => document.querySelector('.slot-grid').style.outline = 'none', 1200);
    return;
  }

  if (btn.classList.contains('booked')) return;

  // If clicking the already selected seat, deselect it
  if (selectedSeat === seatId) {
    selectedSeat = null;
    document.getElementById('summarySeat').textContent = '—';
    document.getElementById('bookBtn').disabled = true;
    updateSeatStates();
    return;
  }

  selectedSeat = seatId;

  // Update summary
  document.getElementById('summarySeat').textContent = seatId;
  document.getElementById('bookBtn').disabled = false;

  // Refresh visuals
  updateSeatStates();
}

/** Handle Confirm Booking */
function bookSeat() {
  if (!selectedSlot || !selectedSeat) return;

  const user = getCurrentUser();
  const bookings = getAllBookings();
  const key = bookingKey(selectedSlot, selectedSeat);

  // Double-check seat isn't already taken
  if (bookings.hasOwnProperty(key)) {
    alert('Sorry! This seat was just taken. Please select another.');
    updateSeatStates();
    return;
  }

  // Save booking
  bookings[key] = {
    username:  user.username,
    studentId: user.studentId,
    seat:      selectedSeat,
    slot:      selectedSlot,
    bookedAt:  new Date().toISOString()
  };
  saveBookings(bookings);

  // Show confirmation modal
  showConfirmModal(user, selectedSeat, selectedSlot);

  // Refresh
  updateSeatStates();
  renderMyBookings();

  // Reset selection
  selectedSeat = null;
  document.getElementById('summarySeat').textContent = '—';
  document.getElementById('bookBtn').disabled = true;
}

/** Show the confirmation modal */
function showConfirmModal(user, seat, slot) {
  const detailsEl = document.getElementById('confirmDetails');
  detailsEl.innerHTML = `
    <div class="confirm-row">
      <span class="confirm-key">👤 Name</span>
      <span class="confirm-val">${user.username}</span>
    </div>
    <div class="confirm-row">
      <span class="confirm-key">🪪 Student ID</span>
      <span class="confirm-val">${user.studentId || '—'}</span>
    </div>
    <div class="confirm-row">
      <span class="confirm-key">🪑 Seat</span>
      <span class="confirm-val">${seat}</span>
    </div>
    <div class="confirm-row">
      <span class="confirm-key">⏰ Time Slot</span>
      <span class="confirm-val">${slot}</span>
    </div>
  `;

  const modal = document.getElementById('confirmModal');
  modal.classList.add('open');
}

/** Close the confirmation modal */
function closeModal() {
  document.getElementById('confirmModal').classList.remove('open');
}

/** Render the user's bookings in the sidebar */
function renderMyBookings() {
  const container = document.getElementById('myBookings');
  if (!container) return;

  const user = getCurrentUser();
  const bookings = getAllBookings();

  // Filter bookings belonging to current user
  const myBookings = Object.values(bookings).filter(b => b.username === user.username);

  if (myBookings.length === 0) {
    container.innerHTML = '<p class="empty-note">No bookings yet.</p>';
    return;
  }

  container.innerHTML = myBookings.map(b => `
    <div class="booking-chip">
      <strong>Seat ${b.seat}</strong><br/>
      ${b.slot}
    </div>
  `).join('');
}


// ══════════════════════════════════════════════
// PAGE DETECTION & INIT
// ══════════════════════════════════════════════

/** Determine which page we're on and initialize accordingly */
document.addEventListener('DOMContentLoaded', () => {
  const path = window.location.pathname;

  if (path.includes('seats.html')) {
    // Seat reservation page
    initSeatsPage();
  } else {
    // Auth page (index.html)
    // If user is already logged in, redirect
    const user = getCurrentUser();
    if (user) {
      window.location.href = 'seats.html';
    }
  }
});
