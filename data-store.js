// Our Love Journey - Multi-Partner Data Persistence, Pairing Code & Subscription Engine

const STORAGE_KEYS = {
  CURRENT_USER_ID: 'olj_current_user_id',
  COUPLES_DB: 'olj_couples_db',
  REGISTERED_EMAILS: 'olj_registered_emails',
  REGISTERED_PHONES: 'olj_registered_phones'
};

// BroadcastChannel for instant real-time synchronization between separate browser tabs/devices
const loveChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('our_love_journey_sync') : null;

const LoveDataStore = {
  // ---------------------------------------------
  // 1. Email & Phone Uniqueness Validation
  // ---------------------------------------------
  getRegisteredEmails() {
    try {
      const d = localStorage.getItem(STORAGE_KEYS.REGISTERED_EMAILS);
      return d ? JSON.parse(d) : [];
    } catch (e) {
      return [];
    }
  },

  getRegisteredPhones() {
    try {
      const d = localStorage.getItem(STORAGE_KEYS.REGISTERED_PHONES);
      return d ? JSON.parse(d) : [];
    } catch (e) {
      return [];
    }
  },

  isEmailRegistered(email) {
    if (!email) return false;
    const clean = email.trim().toLowerCase();
    return this.getRegisteredEmails().includes(clean);
  },

  isPhoneRegistered(phone) {
    if (!phone) return false;
    const clean = phone.replace(/[^0-9+]/g, '');
    return this.getRegisteredPhones().includes(clean);
  },

  registerContact(email, phone) {
    const emails = this.getRegisteredEmails();
    const phones = this.getRegisteredPhones();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.replace(/[^0-9+]/g, '');

    if (!emails.includes(cleanEmail)) emails.push(cleanEmail);
    if (!phones.includes(cleanPhone)) phones.push(cleanPhone);

    localStorage.setItem(STORAGE_KEYS.REGISTERED_EMAILS, JSON.stringify(emails));
    localStorage.setItem(STORAGE_KEYS.REGISTERED_PHONES, JSON.stringify(phones));
  },

  // ---------------------------------------------
  // 2. Couple Spaces & Pairing Codes Database
  // ---------------------------------------------
  getAllCouples() {
    try {
      const d = localStorage.getItem(STORAGE_KEYS.COUPLES_DB);
      return d ? JSON.parse(d) : {};
    } catch (e) {
      return {};
    }
  },

  saveCouples(couples) {
    localStorage.setItem(STORAGE_KEYS.COUPLES_DB, JSON.stringify(couples));
    this.broadcastUpdate('COUPLES_UPDATED');
  },

  getCurrentUserId() {
    return localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
  },

  setCurrentUserId(userId) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, userId);
  },

  getActiveCouple() {
    const userId = this.getCurrentUserId();
    if (!userId) return null;
    const couples = this.getAllCouples();
    for (const code in couples) {
      const c = couples[code];
      if ((c.partner1 && c.partner1.id === userId) || (c.partner2 && c.partner2.id === userId)) {
        return c;
      }
    }
    return null;
  },

  generatePairingCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let rand = '';
    for (let i = 0; i < 4; i++) {
      rand += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `LOVE-${rand}`;
  },

  // Partner 1 Creates Space & Generates Code
  createCoupleSpace(partner1Data, anniversaryDate) {
    const code = this.generatePairingCode();
    const userId = 'usr_' + Date.now() + '_' + Math.floor(Math.random() * 1000);

    const partner1 = {
      id: userId,
      role: 'partner1',
      firstName: partner1Data.firstName.trim(),
      surname: partner1Data.surname.trim(),
      email: partner1Data.email.trim().toLowerCase(),
      phone: partner1Data.phone.trim(),
      birthday: partner1Data.birthday || '',
      battery: 92,
      isCharging: true,
      coords: { lat: 40.7128, lng: -74.0060 },
      locationName: 'Current Location',
      lastSeen: new Date().toISOString()
    };

    const couple = {
      coupleId: 'cpl_' + Date.now(),
      pairingCode: code,
      status: 'waiting', // 'waiting' or 'connected'
      anniversaryDate: anniversaryDate,
      createdAt: new Date().toISOString(),
      subscription: {
        isPremium: false, // Default Free tier
        plan: null,       // 'monthly' (R10) or 'yearly' (R100)
        priceFormatted: null,
        paidBy: null,     // Partner who made the payment
        paidAt: null,
        expiresAt: null
      },
      partner1: partner1,
      partner2: null,
      events: [
        {
          id: 'ev_anniv',
          title: 'Our Anniversary 💕',
          type: 'anniversary',
          date: anniversaryDate,
          icon: '💍',
          recurring: 'yearly'
        },
        ...(partner1.birthday ? [{
          id: 'ev_bday_p1',
          title: `${partner1.firstName}'s Birthday 🎂`,
          type: 'birthday',
          date: partner1.birthday,
          icon: '🎁',
          recurring: 'yearly'
        }] : [])
      ],
      memories: [
        {
          id: 'mem_1',
          title: 'Our Journey Begins',
          date: anniversaryDate,
          description: 'The moment we decided to walk together and build our story.',
          emoji: '💖'
        }
      ],
      bucketList: [
        { id: 'b_1', title: 'Watch the sunset together on the beach', category: 'dates', completed: true },
        { id: 'b_2', title: 'Take a spontaneous road trip with no destination', category: 'adventure', completed: false },
        { id: 'b_3', title: 'Cook our favorite multi-course meal together', category: 'food', completed: false },
        { id: 'b_4', title: 'Visit our dream vacation destination', category: 'travel', completed: false }
      ]
    };

    const couples = this.getAllCouples();
    couples[code] = couple;
    this.saveCouples(couples);
    this.setCurrentUserId(userId);
    this.registerContact(partner1.email, partner1.phone);

    return couple;
  },

  // Partner 2 Joins Existing Space using Invite Code
  joinCoupleSpace(code, partner2Data) {
    const cleanCode = code.trim().toUpperCase();
    const couples = this.getAllCouples();
    const couple = couples[cleanCode];

    if (!couple) {
      return { success: false, error: 'Pairing code not found. Please double check the code with your partner.' };
    }

    if (couple.partner2) {
      return { success: false, error: 'This couple space already has two connected partners.' };
    }

    const userId = 'usr_' + Date.now() + '_' + Math.floor(Math.random() * 1000);

    const partner2 = {
      id: userId,
      role: 'partner2',
      firstName: partner2Data.firstName.trim(),
      surname: partner2Data.surname.trim(),
      email: partner2Data.email.trim().toLowerCase(),
      phone: partner2Data.phone.trim(),
      birthday: partner2Data.birthday || '',
      battery: 78,
      isCharging: false,
      coords: { lat: 40.7829, lng: -73.9654 },
      locationName: 'City Center',
      lastSeen: new Date().toISOString()
    };

    couple.partner2 = partner2;
    couple.status = 'connected';

    if (partner2.birthday) {
      couple.events.push({
        id: 'ev_bday_p2',
        title: `${partner2.firstName}'s Birthday 🎂`,
        type: 'birthday',
        date: partner2.birthday,
        icon: '🎉',
        recurring: 'yearly'
      });
    }

    couples[cleanCode] = couple;
    this.saveCouples(couples);
    this.setCurrentUserId(userId);
    this.registerContact(partner2.email, partner2.phone);

    return { success: true, couple };
  },

  // ---------------------------------------------
  // 3. Subscription Management (R10/mo, R100/yr)
  // "Once one partner pays, the other partner must not pay"
  // ---------------------------------------------
  isCouplePremium() {
    const active = this.getActiveCouple();
    if (!active || !active.subscription) return false;
    return !!active.subscription.isPremium;
  },

  upgradeSubscription(plan) {
    const active = this.getActiveCouple();
    if (!active) return false;

    const myId = this.getCurrentUserId();
    const couples = this.getAllCouples();
    const couple = couples[active.pairingCode];
    if (!couple) return false;

    const payer = (couple.partner1 && couple.partner1.id === myId) ? couple.partner1 : couple.partner2;
    const now = new Date();
    const expiry = new Date();

    if (plan === 'yearly') {
      expiry.setFullYear(expiry.getFullYear() + 1);
    } else {
      expiry.setMonth(expiry.getMonth() + 1);
    }

    couple.subscription = {
      isPremium: true,
      plan: plan, // 'monthly' or 'yearly'
      priceFormatted: plan === 'yearly' ? 'R100 / Year' : 'R10 / Month',
      paidBy: payer ? `${payer.firstName} ${payer.surname}` : 'Partner',
      paidAt: now.toISOString(),
      expiresAt: expiry.toISOString()
    };

    this.saveCouples(couples);
    this.broadcastUpdate('SUBSCRIPTION_ACTIVATED');
    return true;
  },

  cancelSubscription() {
    const active = this.getActiveCouple();
    if (!active) return;
    const couples = this.getAllCouples();
    const couple = couples[active.pairingCode];
    if (!couple) return;

    couple.subscription = {
      isPremium: false,
      plan: null,
      priceFormatted: null,
      paidBy: null,
      paidAt: null,
      expiresAt: null
    };

    this.saveCouples(couples);
    this.broadcastUpdate('SUBSCRIPTION_CANCELLED');
  },

  // ---------------------------------------------
  // 4. Live Battery & Geolocation Updates
  // ---------------------------------------------
  updateMyLiveStatus(batteryPct, isCharging, coords, locationName) {
    const active = this.getActiveCouple();
    if (!active) return;

    const myId = this.getCurrentUserId();
    const couples = this.getAllCouples();
    const couple = couples[active.pairingCode];
    if (!couple) return;

    let me = (couple.partner1 && couple.partner1.id === myId) ? couple.partner1 : couple.partner2;
    if (me) {
      if (typeof batteryPct === 'number') me.battery = batteryPct;
      if (typeof isCharging === 'boolean') me.isCharging = isCharging;
      if (coords) me.coords = coords;
      if (locationName) me.locationName = locationName;
      me.lastSeen = new Date().toISOString();
      this.saveCouples(couples);
    }
  },

  // Events & Reminders
  addEvent(event) {
    const active = this.getActiveCouple();
    if (!active) return;
    const couples = this.getAllCouples();
    const couple = couples[active.pairingCode];
    if (!couple) return;

    couple.events.push({
      id: 'ev_' + Date.now(),
      ...event
    });
    this.saveCouples(couples);
  },

  deleteEvent(id) {
    const active = this.getActiveCouple();
    if (!active) return;
    const couples = this.getAllCouples();
    const couple = couples[active.pairingCode];
    if (!couple) return;

    couple.events = couple.events.filter(e => e.id !== id);
    this.saveCouples(couples);
  },

  // Memories
  addMemory(mem) {
    const active = this.getActiveCouple();
    if (!active) return;
    const couples = this.getAllCouples();
    const couple = couples[active.pairingCode];
    if (!couple) return;

    couple.memories.unshift({
      id: 'mem_' + Date.now(),
      ...mem
    });
    this.saveCouples(couples);
  },

  // Bucket List
  toggleBucket(id) {
    const active = this.getActiveCouple();
    if (!active) return;
    const couples = this.getAllCouples();
    const couple = couples[active.pairingCode];
    if (!couple) return;

    const item = couple.bucketList.find(b => b.id === id);
    if (item) {
      item.completed = !item.completed;
      this.saveCouples(couples);
    }
  },

  addBucketItem(item) {
    const active = this.getActiveCouple();
    if (!active) return;
    const couples = this.getAllCouples();
    const couple = couples[active.pairingCode];
    if (!couple) return;

    couple.bucketList.push({
      id: 'b_' + Date.now(),
      completed: false,
      ...item
    });
    this.saveCouples(couples);
  },

  // Broadcast inter-tab event
  broadcastUpdate(type) {
    if (loveChannel) {
      loveChannel.postMessage({ type, timestamp: Date.now() });
    }
  },

  // Disconnect / Reset session
  disconnectSession() {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
    this.broadcastUpdate('SESSION_RESET');
  }
};
