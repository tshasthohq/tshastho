// English -> Bangla for hospital pages. Longer phrases win over shorter ones.
// Add more pairs any time; anything missing simply stays English.
const pairs: [string, string][] = [
  // common
  ["Dashboard", "ড্যাশবোর্ড"], ["Loading...", "লোড হচ্ছে..."], ["Saving...", "সেভ হচ্ছে..."],
  ["Cancel", "বাতিল"], ["Close", "বন্ধ করুন"], ["Phone", "ফোন"], ["Email", "ইমেইল"],
  ["All branches", "সব শাখা"], ["Change", "পরিবর্তন"], ["Find", "খুঁজুন"],
  ["Activate", "সক্রিয় করুন"], ["Deactivate", "নিষ্ক্রিয় করুন"], ["INACTIVE", "নিষ্ক্রিয়"],
  // dashboard buttons
  ["Emergency", "জরুরি বিভাগ"], ["Ambulance", "অ্যাম্বুলেন্স"], ["Insurance", "বিমা"],
  // emergency page
  ["+ New patient", "+ নতুন রোগী"], ["Live board", "লাইভ বোর্ড"], ["Closed", "সমাপ্ত"],
  ["No cases.", "কোনো কেস নেই।"], ["Start treatment", "চিকিৎসা শুরু করুন"], ["Admit", "ভর্তি করুন"],
  ["Discharge", "ছাড়পত্র দিন"], ["Refer", "রেফার করুন"], ["Deceased", "মৃত"], ["waiting", "অপেক্ষায়"],
  ["Assign a bed →", "বেড দিন →"], ["Waiting", "অপেক্ষমাণ"], ["In treatment", "চিকিৎসাধীন"],
  ["Admitted", "ভর্তি"], ["Discharged", "ছাড়া পেয়েছে"], ["Referred", "রেফার করা হয়েছে"],
  ["Register emergency patient", "জরুরি রোগী নিবন্ধন"], ["Patient name *", "রোগীর নাম *"],
  ["Age", "বয়স"], ["Gender", "লিঙ্গ"], ["Male", "পুরুষ"], ["Female", "নারী"], ["Other", "অন্যান্য"],
  ["Complaint *", "সমস্যা *"], ["Red · Critical", "লাল · সংকটাপন্ন"], ["Orange · Urgent", "কমলা · জরুরি"],
  ["Yellow · Semi-urgent", "হলুদ · আধা-জরুরি"], ["Green · Minor", "সবুজ · সামান্য"],
  ["BP", "রক্তচাপ"], ["Pulse", "নাড়ির গতি"], ["Temp", "তাপমাত্রা"],
  ["Register & add to queue", "নিবন্ধন করে সারিতে যোগ করুন"],
  // ambulance page
  ["+ New request", "+ নতুন অনুরোধ"], ["+ Add ambulance", "+ অ্যাম্বুলেন্স যোগ করুন"],
  ["Live trips", "চলমান ট্রিপ"], ["History", "ইতিহাস"], ["Fleet", "গাড়ির তালিকা"],
  ["No trips.", "কোনো ট্রিপ নেই।"], ["Dispatch", "পাঠান"], ["Complete", "সম্পন্ন করুন"], ["Driver:", "চালক:"],
  ["REQUESTED", "অনুরোধ করা হয়েছে"], ["DISPATCHED", "পাঠানো হয়েছে"], ["COMPLETED", "সম্পন্ন"],
  ["CANCELLED", "বাতিল"], ["AVAILABLE", "খালি"], ["ON_TRIP", "ট্রিপে"], ["MAINTENANCE", "মেরামতে"],
  ["No ambulances yet.", "এখনো কোনো অ্যাম্বুলেন্স নেই।"], ["Mark available", "খালি করুন"],
  ["Maintenance", "মেরামতে দিন"], ["New ambulance request", "নতুন অ্যাম্বুলেন্স অনুরোধ"],
  ["No ambulance is free right now.", "এখন কোনো অ্যাম্বুলেন্স খালি নেই।"],
  ["Choose ambulance", "অ্যাম্বুলেন্স বাছুন"], ["Pickup *", "পিকআপ স্থান *"], ["Destination *", "গন্তব্য *"],
  ["Fare (BDT, optional)", "ভাড়া (টাকা, ঐচ্ছিক)"], ["Create request", "অনুরোধ তৈরি করুন"],
  ["Add ambulance", "অ্যাম্বুলেন্স যোগ করুন"], ["Reg. no *", "রেজিস্ট্রেশন নং *"],
  ["Driver name *", "চালকের নাম *"], ["Driver phone", "চালকের ফোন"], ["Basic", "বেসিক"], ["ICU", "আইসিইউ"], ["Freezer", "ফ্রিজার"],
  // insurance page
  ["Insurance & Corporate", "বিমা ও কর্পোরেট"], ["Claims", "দাবি"], ["Companies", "কোম্পানি"], ["Policies", "পলিসি"],
  ["+ New claim", "+ নতুন দাবি"], ["+ Company", "+ কোম্পানি"], ["+ Policy", "+ পলিসি"],
  ["All statuses", "সব অবস্থা"], ["No claims.", "কোনো দাবি নেই।"], ["Approve", "অনুমোদন"], ["Reject", "প্রত্যাখ্যান"],
  ["Settle (received)", "নিষ্পত্তি (টাকা পাওয়া গেছে)"], ["SUBMITTED", "জমা দেওয়া হয়েছে"], ["APPROVED", "অনুমোদিত"],
  ["REJECTED", "প্রত্যাখ্যাত"], ["SETTLED", "নিষ্পত্তি হয়েছে"], ["Patient pays", "রোগী দেবে"], ["Approved", "অনুমোদিত"],
  ["Claim", "দাবি"], ["No companies yet.", "এখনো কোনো কোম্পানি নেই।"], ["No policies.", "কোনো পলিসি নেই।"],
  ["Search name, policy no or phone", "নাম, পলিসি নং বা ফোন খুঁজুন"], ["Valid till", "মেয়াদ"], ["No expiry", "মেয়াদ নেই"],
  ["No contact", "যোগাযোগ নেই"], ["INSURANCE", "বিমা"], ["CORPORATE", "কর্পোরেট"],
  ["Add insurance / corporate company", "বিমা / কর্পোরেট কোম্পানি যোগ করুন"], ["Company name *", "কোম্পানির নাম *"],
  ["Corporate", "কর্পোরেট"], ["Contact person", "যোগাযোগকারী"], ["Add company", "কোম্পানি যোগ করুন"],
  ["Add patient policy", "রোগীর পলিসি যোগ করুন"], ["Add a company first.", "আগে একটি কোম্পানি যোগ করুন।"],
  ["Choose company", "কোম্পানি বাছুন"], ["Policy / card no *", "পলিসি / কার্ড নং *"], ["Coverage %", "কভারেজ %"],
  ["Add policy", "পলিসি যোগ করুন"], ["New claim", "নতুন দাবি"], ["Search invoice no.", "ইনভয়েস নং খুঁজুন"],
  ["Policy (optional)", "পলিসি (ঐচ্ছিক)"], ["Claim amount (blank = policy coverage %)", "দাবির পরিমাণ (ফাঁকা = পলিসি কভারেজ %)"],
  ["Submit claim", "দাবি জমা দিন"],
];

const hospitalBn: Record<string, string> = Object.fromEntries(pairs);
export default hospitalBn;
