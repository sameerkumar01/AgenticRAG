window.BOT_USERNAME = "agenticragdb_bot";

window.LANGUAGE_PACKS = [
  {
    code: "en",
    name: "English",
    native: "English",
    hub: "Pan-India / Global",
    queries: [
      {
        text: "Who are the loyal customers?",
        meaning: "Tests RAG definition (> 5 orders) + customer aggregation",
      },
      {
        text: "Show the top 5 products by total revenue in INR",
        meaning: "Multi-table join across products and order_items",
      },
      {
        text: "List all high-value orders that have Failed payments",
        meaning: "Tests RAG threshold (> 500 INR) + payments join",
      },
      {
        text: "Which product categories have well-rated products on average?",
        meaning: "Tests RAG rating threshold (avg > 4) + GROUP BY",
      },
      {
        text: "Compare profit margin percentage across all products and their suppliers",
        meaning: "Tests RAG margin formula + suppliers join",
      },
    ],
  },
  {
    code: "hinglish",
    name: "Hinglish",
    native: "Hinglish",
    hub: "Delhi NCR · Bengaluru · Pune",
    queries: [
      {
        text: "Loyal customers kaun hai aur unke total orders kitne hain?",
        meaning: "Who are the loyal customers and how many orders do they have?",
      },
      {
        text: "UPI se kitne orders ka payment Paid hua hai?",
        meaning: "How many orders were paid via UPI?",
      },
      {
        text: "Electronics category mein sabse zyada stock kis product ka hai?",
        meaning: "Which Electronics product has the highest stock?",
      },
      {
        text: "Last 30 days ke recent orders aur unka status dikhao",
        meaning: "Show recent orders from the last 30 days and their status",
      },
      {
        text: "Platinum tier customers ne total kitna spend kiya hai?",
        meaning: "How much have Platinum tier customers spent in total?",
      },
    ],
  },
  {
    code: "hi",
    name: "Hindi",
    native: "हिन्दी",
    hub: "Delhi NCR · Noida · Gurugram",
    queries: [
      {
        text: "लॉयल कस्टमर कौन हैं? उनके नाम और ऑर्डर गिनती दिखाओ।",
        meaning: "Who are the loyal customers? Show their names and order counts.",
      },
      {
        text: "सबसे ज़्यादा मुनाफे (profit margin) वाले टॉप 5 प्रोडक्ट कौन से हैं?",
        meaning: "Which are the top 5 products by profit margin?",
      },
      {
        text: "पिछले 30 दिनों के सभी रीसेंट ऑर्डर और उनकी स्थिति बताओ।",
        meaning: "Show all recent orders in the last 30 days and their status.",
      },
      {
        text: "किस पेमेंट मेथड (UPI, Credit Card, COD) से सबसे ज़्यादा पेमेंट सफल हुए हैं?",
        meaning: "Which payment method has the most successful payments?",
      },
      {
        text: "अच्छी रेटिंग (well-rated) वाले प्रोडक्ट और उनके सप्लायर की सूची दो।",
        meaning: "List well-rated products and their suppliers.",
      },
    ],
  },
  {
    code: "kn",
    name: "Kannada",
    native: "ಕನ್ನಡ",
    hub: "Bengaluru",
    queries: [
      {
        text: "ಲಾಯಲ್ ಗ್ರಾಹಕರು (loyal customers) ಯಾರು ಮತ್ತು ಅವರ ಒಟ್ಟು ಆರ್ಡರ್‌ಗಳು ಎಷ್ಟು?",
        meaning: "Who are the loyal customers and how many orders do they have?",
      },
      {
        text: "ಅತಿ ಹೆಚ್ಚು ಲಾಭದ ಮಾರ್ಜಿನ್ ಇರುವ ಟಾಪ್ 5 ಉತ್ಪನ್ನಗಳನ್ನು ತೋರಿಸಿ.",
        meaning: "Show the top 5 products with the highest profit margin.",
      },
      {
        text: "ಕಳೆದ 30 ದಿನಗಳ ಇತ್ತೀಚಿನ ಆರ್ಡರ್‌ಗಳು ಮತ್ತು ಅವುಗಳ ಸ್ಥಿತಿಯನ್ನು ತೋರಿಸಿ.",
        meaning: "Show recent orders from the last 30 days and their statuses.",
      },
      {
        text: "ಉತ್ತಮ ರೇಟಿಂಗ್ (well-rated) ಹೊಂದಿರುವ Audio ಮತ್ತು Electronics ಉತ್ಪನ್ನಗಳು ಯಾವುವು?",
        meaning: "Which Audio and Electronics products are well-rated?",
      },
      {
        text: "ಪ್ರತಿ ಪಾವತಿ ವಿಧಾನದ (payment_method) ಮೂಲಕ ಬಂದ ಒಟ್ಟು ಪಾವತಿ ಮೊತ್ತ ಎಷ್ಟು?",
        meaning: "What is the total payment amount received per payment method?",
      },
    ],
  },
  {
    code: "ta",
    name: "Tamil",
    native: "தமிழ்",
    hub: "Chennai · Coimbatore",
    queries: [
      {
        text: "விசுவாசமான வாடிக்கையாளர்கள் (loyal customers) யார் மற்றும் அவர்களின் ஆர்டர் எண்ணிக்கை என்ன?",
        meaning: "Who are the loyal customers and what is their order count?",
      },
      {
        text: "அதிக மதிப்புள்ள ஆர்டர்கள் (high-value orders) எத்தனை மற்றும் அவற்றின் நிலை என்ன?",
        meaning: "How many high-value orders are there and what are their statuses?",
      },
      {
        text: "ஒவ்வொரு வகையிலும் (category) அதிக விற்பனையான பொருட்களைக் காட்டு.",
        meaning: "Show top-selling products in each category.",
      },
      {
        text: "நல்ல மதிப்பீடு (well-rated) பெற்ற பொருட்கள் மற்றும் சப்ளையர் விவரங்களைத் தா.",
        meaning: "Give well-rated products and their supplier details.",
      },
      {
        text: "UPI மற்றும் Credit Card மூலம் செலுத்தப்பட்ட வெற்றிகரமான தொகை எவ்வளவு?",
        meaning: "How much total amount was paid successfully via UPI and Credit Card?",
      },
    ],
  },
  {
    code: "te",
    name: "Telugu",
    native: "తెలుగు",
    hub: "Hyderabad",
    queries: [
      {
        text: "లాయల్ కస్టమర్లు (loyal customers) ఎవరు మరియు వారి ఆర్డర్ల సంఖ్య ఎంత?",
        meaning: "Who are the loyal customers and how many orders did they place?",
      },
      {
        text: "అత్యధిక లాభం (profit margin) ఉన్న టాప్ 5 ప్రోడక్టులను చూపించు.",
        meaning: "Show the top 5 products with the highest profit margin.",
      },
      {
        text: "గత 30 రోజుల్లో వచ్చిన రీసెంట్ ఆర్డర్లు మరియు వాటి స్టేటస్ ఏమిటి?",
        meaning: "What are the recent orders in the last 30 days and their status?",
      },
      {
        text: "Platinum మరియు Gold కస్టమర్ల మొత్తం ఖర్చు ఎంత?",
        meaning: "What is the total spend by Platinum and Gold customers?",
      },
      {
        text: "మంచి రేటింగ్ (well-rated) ఉన్న ప్రోడక్టులు ఏవి?",
        meaning: "Which products are well-rated?",
      },
    ],
  },
  {
    code: "mr",
    name: "Marathi",
    native: "मराठी",
    hub: "Pune · Mumbai",
    queries: [
      {
        text: "लॉयल ग्राहक (loyal customers) कोण आहेत आणि त्यांचे एकूण ऑर्डर्स किती आहेत?",
        meaning: "Who are the loyal customers and how many total orders do they have?",
      },
      {
        text: "सर्वाधिक नफा (profit margin) देणारे टॉप 5 प्रॉडक्ट्स दाखवा.",
        meaning: "Show the top 5 products with the highest profit margin.",
      },
      {
        text: "हाय-व्हॅल्यू ऑर्डर्स (high-value orders) ज्यांचे पेमेंट फेल झाले आहे ते दाखवा.",
        meaning: "Show high-value orders whose payments failed.",
      },
      {
        text: "गेल्या 30 दिवसांतील अलीकडील ऑर्डर्स आणि त्यांची स्थिती काय आहे?",
        meaning: "What are the recent orders from the last 30 days and their statuses?",
      },
      {
        text: "प्रत्येक सप्लायरचा सरासरी डिलिव्हरी कालावधी (lead_time_days) आणि प्रॉडक्ट संख्या सांगा.",
        meaning: "Show each supplier's lead time in days and product count.",
      },
    ],
  },
  {
    code: "bn",
    name: "Bengali",
    native: "বাংলা",
    hub: "Kolkata",
    queries: [
      {
        text: "লয়াল কাস্টমার (loyal customers) কারা এবং তাদের মোট অর্ডার সংখ্যা কত?",
        meaning: "Who are the loyal customers and what is their total order count?",
      },
      {
        text: "সর্বোচ্চ প্রফিট মার্জিন যুক্ত শীর্ষ ৫টি প্রোডাক্ট দেখাও।",
        meaning: "Show the top 5 products by profit margin.",
      },
      {
        text: "গত ৩০ দিনের সাম্প্রতিক অর্ডার এবং সেগুলোর স্ট্যাটাস কী?",
        meaning: "What are the recent orders in the last 30 days and their statuses?",
      },
      {
        text: "কোন পেমেন্ট মেথডে সবচেয়ে বেশি সফল পেমেন্ট হয়েছে?",
        meaning: "Which payment method has the highest number of paid orders?",
      },
      {
        text: "ভালো রেটিং (well-rated) প্রাপ্ত প্রোডাক্টগুলোর তালিকা দাও।",
        meaning: "List the well-rated products.",
      },
    ],
  },
  {
    code: "or",
    name: "Odia",
    native: "ଓଡ଼ିଆ",
    hub: "Bhubaneswar · Cuttack",
    queries: [
      {
        text: "ଲୟାଲ୍ ଗ୍ରାହକ (loyal customers) କିଏ ଏବଂ ସେମାନଙ୍କର ମୋଟ ଅର୍ଡର କେତେ?",
        meaning: "Who are the loyal customers and how many total orders do they have?",
      },
      {
        text: "ସବୁଠାରୁ ଅଧିକ ଲାଭ (profit margin) ଦେଉଥିବା ଟପ୍ ୫ଟି ପ୍ରଡକ୍ଟ ଦେଖାଅ।",
        meaning: "Show the top 5 products with the highest profit margin.",
      },
      {
        text: "ଗତ ୩୦ ଦିନର ସାମ୍ପ୍ରତିକ ଅର୍ଡର ଏବଂ ସେଗୁଡ଼ିକର ସ୍ଥିତି କଣ?",
        meaning: "What are the recent orders from the last 30 days and their statuses?",
      },
      {
        text: "କେଉଁ ପେମେଣ୍ଟ ମାଧ୍ୟମ (UPI, COD, Card) ରେ ସବୁଠାରୁ ଅଧିକ ପେମେଣ୍ଟ ସଫଳ ହୋଇଛି?",
        meaning: "Which payment method has the most successful payments?",
      },
      {
        text: "ଭଲ ରେଟିଂ (well-rated) ଥିବା ପ୍ରଡକ୍ଟ ଏବଂ ସେଗୁଡ଼ିକର ବର୍ଗ (category) ଦେଖାଅ।",
        meaning: "Show well-rated products and their categories.",
      },
    ],
  },
  {
    code: "ml",
    name: "Malayalam",
    native: "മലയാളം",
    hub: "Kochi · Thiruvananthapuram",
    queries: [
      {
        text: "ലോയൽ കസ്റ്റമേഴ്സ് (loyal customers) ആരൊക്കെയാണ്, അവരുടെ ആകെ ഓർഡറുകൾ എത്ര?",
        meaning: "Who are the loyal customers and how many total orders do they have?",
      },
      {
        text: "ഏറ്റവും കൂടുതൽ ലാഭവിഹിതം (profit margin) ഉള്ള മികച്ച 5 ഉൽപ്പന്നങ്ങൾ കാണിക്കൂ.",
        meaning: "Show the top 5 products by profit margin.",
      },
      {
        text: "കഴിഞ്ഞ 30 ദിവസത്തെ പുതിയ ഓർഡറുകളും അവയുടെ നിലവിലെ അവസ്ഥയും കാണിക്കൂ.",
        meaning: "Show recent orders from the last 30 days and their status.",
      },
      {
        text: "ഉയർന്ന മൂല്യമുള്ള ഓർഡറുകൾ (high-value orders) എത്രയാണ്?",
        meaning: "How many high-value orders are there?",
      },
      {
        text: "മികച്ച റേറ്റിംഗ് (well-rated) ഉള്ള ഉൽപ്പന്നങ്ങളുടെ പട്ടിക നൽകൂ.",
        meaning: "Provide a list of well-rated products.",
      },
    ],
  },
];
