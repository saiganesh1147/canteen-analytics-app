export default {
  // Navigation
  navigation: {
    dashboard: 'डैशबोर्ड',
    items: 'आइटम',
    reports: 'रिपोर्ट',
    stock: 'स्टॉक',
    profile: 'प्रोफाइल',
  },
  
  // Headers
  headers: {
    dashboard: 'डैशबोर्ड',
    dashboardSubtitle: 'आज का व्यापार अवलोकन',
    items: 'आइटम',
    itemsSubtitle: 'अपने मेनू और प्रदर्शन को प्रबंधित करें',
    reports: 'रिपोर्ट',
    reportsSubtitle: 'बिक्री अंतर्दृष्टि और रुझान',
    stock: 'स्टॉक इन्वेंटरी',
    stockSubtitle: '{{count}} आइटम ट्रैक किए गए',
    profile: 'प्रोफाइल',
    profileSubtitle: 'अपनी खाता सेटिंग प्रबंधित करें',
    editProfile: 'प्रोफाइल संपादित करें',
  },
  
  // Buttons
  buttons: {
    edit: 'संपादित करें',
    save: 'परिवर्तन सहेजें',
    cancel: 'रद्द करें',
    logout: 'लॉगआउट',
    export: 'निर्यात',
    filter: 'फ़िल्टर',
    back: 'वापस',
  },
  
  // Profile Screen
  profile: {
    email: 'ईमेल',
    name: 'नाम',
    phone: 'फोन नंबर',
    notSet: 'सेट नहीं किया गया',
    theme: 'थीम',
    themeDark: 'डार्क',
    themeLight: 'लाइट',
    language: 'भाषा',
    languageEnglish: 'English',
    languageTelugu: 'తెలుగు',
    languageHindi: 'हिंदी',
  },
  
  // Dashboard
  dashboard: {
    totalRevenue: 'कुल राजस्व',
    totalOrders: 'कुल ऑर्डर',
    totalCustomers: 'कुल ग्राहक',
    avgOrderValue: 'औसत ऑर्डर मूल्य',
    today: 'आज',
    week: 'सप्ताह',
    month: 'महीना',
    year: 'वर्ष',
    all: 'सभी',
    topSellingItems: 'सर्वाधिक बिकने वाले आइटम',
    revenueOverTime: 'समय के साथ राजस्व',
    orders: 'ऑर्डर',
    customers: 'ग्राहक',
    items: 'आइटम',
  },
  
  // Items Screen
  items: {
    topSellingItems: 'सर्वाधिक बिकने वाले आइटम',
    sold: 'बिका',
    revenue: 'राजस्व',
    emptyTitle: 'कोई आइटम नहीं मिला',
    emptySubtitle: 'टॉप सेलर्स देखने के लिए मेनू आइटम जोड़ना शुरू करें',
  },
  
  // Reports Screen
  reports: {
    topSellingItems: 'सर्वाधिक बिकने वाले आइटम',
    lastWeek: 'पिछले 7 दिन',
    lastMonth: 'पिछले 30 दिन',
    lastYear: 'पिछला वर्ष',
    allTime: 'सभी समय',
    itemsCount: '{{count}} आइटम',
    quantitySold: 'बेची गई मात्रा',
    emptyTitle: 'बिक्री डेटा उपलब्ध नहीं है',
    emptySubtitle: 'ऑर्डर देने के बाद बिक्री डेटा यहां दिखाई देगा',
  },
  
  // Stock Screen
  stock: {
    stockInventory: 'स्टॉक इन्वेंटरी',
    outOfStock: 'स्टॉक खत्म',
    lowStock: 'कम स्टॉक',
    inStock: 'स्टॉक में',
    units: 'यूनिट',
    emptyTitle: 'कोई स्टॉक आइटम उपलब्ध नहीं है',
    emptySubtitle: 'इन्वेंटरी ट्रैक करने के लिए आइटम जोड़ें',
    filterByCategory: 'श्रेणी के अनुसार फ़िल्टर करें',
    all: 'सभी',
    lunch: 'लंच',
    breakfast: 'नाश्ता',
    snacks: 'स्नैक्स',
    stationary: 'स्टेशनरी',
    beverages: 'बेवरेज',
  },
  
  // Orders Screen
  orders: {
    title: 'ऑर्डर',
    pending: 'लंबित',
    completed: 'पूर्ण',
    cancelled: 'रद्द',
    emptyTitle: 'कोई ऑर्डर नहीं मिला',
    emptySubtitle: 'ऑर्डर यहां दिखाई देंगे',
  },
  
  // Customers Screen
  customers: {
    title: 'ग्राहक',
    emptyTitle: 'कोई ग्राहक नहीं मिला',
    emptySubtitle: 'ग्राहक डेटा यहां दिखाई देगा',
  },
  
  // Edit Profile
  editProfile: {
    updateName: 'नाम अपडेट करें',
    updatePhone: 'फोन नंबर अपडेट करें',
    namePlaceholder: 'अपना नाम दर्ज करें',
    phonePlaceholder: 'अपना फोन नंबर दर्ज करें',
    success: 'प्रोफाइल सफलतापूर्वक अपडेट हुआ!',
    error: 'प्रोफाइल अपडेट करने में विफल। कृपया पुनः प्रयास करें।',
  },
  
  // Common
  common: {
    loading: 'लोड हो रहा है...',
    error: 'त्रुटि',
    success: 'सफलता',
    noData: 'कोई डेटा उपलब्ध नहीं',
    tryAgain: 'पुनः प्रयास करें',
  },
  
  // Alerts
  alerts: {
    exportTitle: 'निर्यात',
    exportMessage: 'निर्यात हो रहा है...',
    logoutConfirm: 'क्या आप वाकई लॉगआउट करना चाहते हैं?',
    yes: 'हाँ',
    no: 'नहीं',
  },
};
