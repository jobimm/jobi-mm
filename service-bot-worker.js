// Jobi MM Service bot (@JobiMMService_bot) support webhook — Cloudflare Worker.
// Env: SERVICE_BOT_TOKEN (secret), ADMIN_CHAT_ID, BOT_KV (KV binding).
// Flow: /start -> category menu. The 5 problem categories do stepwise
// self-service Q&A (problem buttons -> solution -> solved / escalate to
// Admin). Only "other" (and escalations) forward the user's text to Admin.

const SERVICE_CATEGORIES = {
  premium: { label: '💎 Premium ဝယ်တာ / ငွေလွှဲတာ' },
  account: { label: '👤 အကောင့် ပြဿနာ' },
  app: { label: '📱 App / Web ပြဿနာ' },
  listing: { label: '💼 အလုပ်ခေါ်စာ ပြဿနာ' },
  scam: { label: '🚨 လိမ်လည်မှု သတိပေးရန်' },
  other: { label: '💬 တခြား အကြံပြုချက် / မေးခွန်း' },
};

const SERVICE_PROBLEMS = {
  premium: [
    { id: 'paid_not_upgraded', label: 'ငွေလွှဲပြီးပေမဲ့ Premium မရသေးဘူး',
      solution: 'Admin က ငွေလွှဲမှန်ကန်မှု စစ်ဆေးပြီးမှ Premium မြှင့်တင်ပေးတာမို့ အချိန်အနည်းငယ် စောင့်ပေးပါ။\n\nဒါတွေကို အရင်စစ်ကြည့်ပါ—\n• App ကို ပိတ်ပြီး ပြန်ဖွင့်ပါ၊ ဒါမှမဟုတ် Logout လုပ်ပြီး ပြန် Login ဝင်ပါ\n• ပြေစာ နောက်ဆုံး ဂဏန်း ၆ လုံး မှန်မှန်ကန်ကန် ပို့ထားရဲ့လား စစ်ပါ\n• Premium ဝယ်တုန်းက သုံးတဲ့ အကောင့်နဲ့ပဲ Login ဝင်ထားတာ ဟုတ်ရဲ့လား စစ်ပါ\n\nဒါမှမရသေးရင် အောက်က "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး App အကောင့်နာမည်၊ ဝယ်ထားတဲ့ Plan၊ ငွေလွှဲချိန်နဲ့ ပြေစာ နောက်ဆုံး ၆ လုံးကို ရေးပို့ပေးပါ။' },
    { id: 'how_to_buy', label: 'Premium ဘယ်လိုဝယ်ရမလဲ',
      solution: 'Premium Plan တွေက—\n• Silver — ၃၀ ရက်၊ 5,000 Ks\n• Gold — ၉၀ ရက် (၃ လ)၊ 13,000 Ks\n• Diamond — ၃၆၅ ရက် (၁ နှစ်)၊ 50,000 Ks\n\nဝယ်နည်းက App/Web ထဲက Premium နေရာမှာ Plan ရွေးပြီး KBZ Pay / AYA Pay / Wave Pay တစ်ခုခုနဲ့ 09756295739 (Aw Wathone) ကို ငွေလွှဲပါ။ ပြီးရင် ငွေလွှဲတဲ့ အကောင့်နာမည်၊ ဖုန်းနံပါတ်နဲ့ ပြေစာ နောက်ဆုံး ဂဏန်း ၆ လုံးကို ဖြည့်ပြီး ပို့လိုက်ပါ။ Admin စစ်ဆေးပြီးရင် Premium မြှင့်တင်ပေးပါမယ်။' },
    { id: 'receipt_wrong', label: 'ပြေစာဂဏန်း မှားပို့မိတယ်',
      solution: 'စိတ်မပူပါနဲ့၊ ပြင်လို့ရပါတယ်။ အောက်က "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး App အကောင့်နာမည်၊ ဝယ်ထားတဲ့ Plan၊ ငွေလွှဲတဲ့ အကောင့်နာမည်နဲ့ ဖုန်းနံပါတ်၊ ပြီးတော့ ပြေစာ နောက်ဆုံး ဂဏန်း ၆ လုံး အမှန်ကို ရေးပို့ပေးပါ။ Admin စစ်ပြီး Premium တင်ပေးပါမယ်။' },
    { id: 'plan_change', label: 'Plan ပြောင်းချင် / သက်တမ်းတိုးချင်တယ်',
      solution: 'သက်တမ်းတိုးချင်ရင် Premium နေရာကနေ Plan အသစ် ထပ်ဝယ်လိုက်ရုံပါပဲ — လက်ရှိ Premium သက်တမ်း ကျန်သေးရင် အဲ့ဒီနောက်ကနေ ဆက်တိုးပေးပါတယ်၊ သက်တမ်းကုန်သွားပြီဆိုရင် ဝယ်တဲ့နေ့ကနေ စတွက်ပါတယ်။\n\nPlan အမျိုးအစား ပြောင်းချင်တာဆိုရင်တော့ အောက်က "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး အသေးစိတ် ရေးပို့ပေးပါ။' },
    { id: 'trial_ended', label: '၇ ရက် အခမဲ့ ကုန်သွားတယ်',
      solution: 'အကောင့်အသစ်တိုင်းကို ၇ ရက် အခမဲ့ Premium အခွင့်အရေး ပေးထားပါတယ်။ ၇ ရက်ကုန်သွားရင် အလုပ်အသေးစိတ်တွေကို ဆက်ကြည့်ဖို့ Premium ဝယ်ရပါမယ်—\n• Silver — ၃၀ ရက်၊ 5,000 Ks\n• Gold — ၉၀ ရက်၊ 13,000 Ks\n• Diamond — ၃၆၅ ရက်၊ 50,000 Ks\n\nApp/Web ထဲက Premium နေရာမှာ ဝယ်လို့ရပါတယ်။' },
  ],
  account: [
    { id: 'login_fail', label: 'Login ဝင်မရဘူး',
      solution: 'ဒါတွေ စစ်ကြည့်ပါ—\n• Email နဲ့ PIN မှန်မှန်ကန်ကန် ရိုက်ထားရဲ့လား\n• အင်တာနက် ချိတ်ထားရဲ့လား\n• Google နဲ့ ဖွင့်ထားတဲ့ အကောင့်ဆိုရင် Google နဲ့ပဲ ပြန်ဝင်ပါ\n• PIN မေ့သွားတာဆိုရင် Login စာမျက်နှာမှာ PIN ပြန်သတ်မှတ်လို့ ရပါတယ်\n\nဒါမှမရရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး သုံးထားတဲ့ Email နဲ့ ပေါ်လာတဲ့ Error စာကို ရေးပို့ပေးပါ။' },
    { id: 'pin_forgot', label: 'PIN မေ့သွားတယ်',
      solution: 'Login စာမျက်နှာမှာ PIN မေ့သွားရင် ပြန်သတ်မှတ်တဲ့ နေရာ ရှိပါတယ်။ အကောင့်ဖွင့်တုန်းက သုံးထားတဲ့ Email ကို ရိုက်ထည့်ပြီး ညွှန်ကြားချက်အတိုင်း PIN အသစ် သတ်မှတ်လိုက်ပါ။\n\nမရသေးရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး Email ကို ရေးပို့ပေးပါ။' },
    { id: 'signup_fail', label: 'အကောင့်အသစ် ဖွင့်မရဘူး',
      solution: 'ဒါတွေ စစ်ကြည့်ပါ—\n• "ဒီ Email နဲ့ အကောင့်ရှိပြီးသား" လို့ ပေါ်ရင် အဲ့ဒီ Email နဲ့ Login ပဲ ဝင်ပါ၊ PIN မေ့ရင် PIN ပြန်သတ်မှတ်ပါ\n• Email ပုံစံ မှန်ရဲ့လား (ဥပမာ name@gmail.com)\n• အင်တာနက် ချိတ်ထားရဲ့လား\n• Profile အချက်အလက်တွေ အကုန်ဖြည့်ပြီးမှ သိမ်းပါ\n\nဒါမှမရရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး ပေါ်လာတဲ့ Error စာကို ရေးပို့ပေးပါ။' },
    { id: 'trial_missing', label: '၇ ရက် အခမဲ့ မရဘူး',
      solution: '၇ ရက် အခမဲ့က အကောင့်အသစ် ဖွင့်ပြီးတာနဲ့ အလိုအလျောက် ရပါတယ်။ မရဘူးထင်ရင်—\n• Profile ကို အပြည့်အစုံ ဖြည့်ပြီး သိမ်းထားရဲ့လား စစ်ပါ\n• Logout လုပ်ပြီး ပြန် Login ဝင်ကြည့်ပါ\n• အရင်က ဖွင့်ထားဖူးတဲ့ အကောင့်ဟောင်း ဖြစ်နေရင်တော့ အခမဲ့ကာလ ကုန်သွားပြီး ဖြစ်နိုင်ပါတယ်\n\nဒါမှမရရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး အကောင့်နာမည်နဲ့ Email ကို ရေးပို့ပေးပါ။' },
    { id: 'delete_account', label: 'အကောင့်ဖျက်ချင်တယ်',
      solution: 'အကောင့်ဖျက်ချင်ရင် Admin က ဖျက်ပေးရပါတယ်။ အောက်က "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး ဖျက်ချင်တဲ့ အကောင့်ရဲ့ Email ကို ရေးပို့ပေးပါ။ ဖျက်ပြီးရင် အဲ့ဒီ Email နဲ့ အကောင့်အသစ် ပြန်ဖွင့်လို့ ရပါတယ်။' },
  ],
  app: [
    { id: 'app_wont_open', label: 'App ဖွင့်မရဘူး',
      solution: 'ဒါတွေ စမ်းကြည့်ပါ—\n• ဖုန်းကို Restart ချပြီး ပြန်ဖွင့်ပါ\n• App ကို နောက်ဆုံး Version အထိ Update လုပ်ပါ\n• ဖုန်းမှာ နေရာလွတ် (Storage) လုံလောက်ရဲ့လား စစ်ပါ\n• အင်တာနက် ချိတ်ထားရဲ့လား စစ်ပါ\n\nဒါမှမရရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး ဖုန်းအမျိုးအစားနဲ့ App Version ကို ရေးပို့ပေးပါ။' },
    { id: 'update_fail', label: 'Update လုပ်မရဘူး',
      solution: 'Update က နောက်ဆုံး Version ကို တန်းပြီး တင်လို့ရပါတယ်၊ အဆင့်ဆင့် တင်စရာ မလိုပါဘူး။\n\n• Version 4.1 သုံးနေတာဆိုရင် အရင်ဆုံး App အဟောင်းကို ဖျက် (Uninstall) ပြီးမှ နောက်ဆုံး Version ကို အသစ် ထည့်ရပါမယ်\n• 4.2 နဲ့ အထက်ဆိုရင် App ထဲက Update ကနေ တန်းတင်လို့ရပါတယ်\n• Web ကနေ Download လုပ်ရင်လည်း အမြဲ နောက်ဆုံး Version ပဲ ရပါတယ်\n\nဒါမှမရရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး လက်ရှိ Version နဲ့ ပေါ်လာတဲ့ Error ကို ရေးပို့ပေးပါ။' },
    { id: 'page_blank', label: 'စာမျက်နှာ မပေါ်ဘူး / အလုပ်တွေ မပေါ်ဘူး',
      solution: 'ဒါတွေ စမ်းကြည့်ပါ—\n• အင်တာနက် ချိတ်ထားရဲ့လား စစ်ပြီး Page ကို Refresh လုပ်ပါ\n• Web သုံးတာဆိုရင် Browser Cache ရှင်းပြီး ပြန်ဖွင့်ပါ\n• App ဆိုရင် နောက်ဆုံး Version အထိ Update လုပ်ပါ\n• ခဏစောင့်ပြီး ပြန်စမ်းကြည့်ပါ\n\nဒါမှမရရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး ဘယ်စာမျက်နှာမှာ ဖြစ်တာလဲ ရေးပို့ပေးပါ။' },
    { id: 'detail_locked', label: 'အလုပ်အသေးစိတ် ကြည့်မရဘူး',
      solution: 'အလုပ်အသေးစိတ် ကြည့်ဖို့ Premium လိုပါတယ်။ အကောင့်အသစ်ဆိုရင် ၇ ရက် အခမဲ့ ရထားပါတယ် — အဲ့ဒီကာလ ကုန်သွားရင် ဒါမှမဟုတ် Premium မရှိရင် အသေးစိတ် ဖွင့်လို့မရပါဘူး။\n\nPremium က Silver 5,000 Ks (၃၀ ရက်) ကနေ စပြီး App/Web ထဲက Premium နေရာမှာ ဝယ်လို့ရပါတယ်။ Premium ရှိရက်နဲ့ ကြည့်မရတာဆိုရင် Logout လုပ်ပြီး ပြန် Login ဝင်ကြည့်ပါ၊ မရရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး အကောင့်နာမည်ကို ရေးပို့ပေးပါ။' },
  ],
  listing: [
    { id: 'agency_suspect', label: 'Agency က အတုလို့ သံသယရှိတယ်',
      solution: 'သတိထားပါ ⚠️ အလုပ်လျှောက်တဲ့အခါ အလုပ်ခေါ်စာတင်ထားသော Agency သည် အစစ်အမှန်ဖြစ်ကြောင်း သေချာစွာ အတည်ပြုပါ။\n\n• Agency ရဲ့ လိုင်စင်၊ လိပ်စာနဲ့ ဖုန်းနံပါတ်ကို စစ်ပါ\n• ကိုယ်ပိုင် အကောင့် (Personal Account) တွေဆီ ငွေလွှဲခိုင်းရင် လုံးဝ မလွှဲပါနဲ့\n• အလုပ်မရခင် ငွေအရင်တောင်းတာမျိုး သတိထားပါ\n\nသံသယရှိတဲ့ အလုပ်ခေါ်စာကို Admin ကို အသိပေးချင်ရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး အလုပ်ခေါင်းစဉ်နဲ့ Agency နာမည်ကို ရေးပို့ပေးပါ။' },
    { id: 'info_wrong', label: 'အလုပ်ခေါ်စာ အချက်အလက် မှားနေတယ်',
      solution: 'အချက်အလက် မှားနေတာကို တွေ့ရင် Admin ကို အသိပေးပါ။ "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး အလုပ်ခေါင်းစဉ်၊ Agency နာမည်နဲ့ ဘယ်အချက်အလက် မှားနေလဲဆိုတာ ရေးပို့ပေးပါ။ Admin စစ်ပြီး ပြင်ပေးပါမယ်။' },
    { id: 'apply_fail', label: 'လျှောက်လို့မရဘူး',
      solution: 'ဒါတွေ စစ်ကြည့်ပါ—\n• အလုပ်အသေးစိတ်ထဲက Apply ခလုတ် / ဆက်သွယ်ရန် နေရာကနေ လျှောက်ပါ\n• Deadline ကျော်သွားပြီလား စစ်ပါ\n• Premium လိုတဲ့ အလုပ်ဆိုရင် Premium ရှိမှ အသေးစိတ်နဲ့ လျှောက်ရန် နေရာ ပေါ်ပါမယ်\n• အင်တာနက် ချိတ်ထားရဲ့လား စစ်ပါ\n\nဒါမှမရရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး အလုပ်ခေါင်းစဉ်ကို ရေးပို့ပေးပါ။' },
    { id: 'deadline_passed', label: 'Deadline ကျော်သွားပြီ / အလုပ်ပိတ်သွားပြီ',
      solution: 'Deadline ကျော်သွားတဲ့ အလုပ်တွေက လျှောက်လို့မရတော့ပါဘူး။ တခြား အလုပ်အသစ်တွေကို App/Web မှာ ဆက်ကြည့်ပြီး ကိုယ်နဲ့ ကိုက်ညီတာကို လျှောက်ပါ။ အလုပ်အသစ်တွေ ပုံမှန် တင်ပေးနေပါတယ်။' },
  ],
  scam: [
    { id: 'asked_money', label: 'ငွေလိမ်တောင်းခံရတယ်',
      solution: 'သတိထားပါ 🚨\n• ကိုယ်ပိုင် အကောင့် (Personal Account) တွေဆီ ငွေလုံးဝ မလွှဲပါနဲ့\n• Jobi MM က Premium ငွေကို App ထဲက ညွှန်ကြားချက်အတိုင်းပဲ လက်ခံပါတယ်၊ တခြားနေရာကနေ ငွေတောင်းရင် အတု ဖြစ်နိုင်ပါတယ်\n• လိမ်တဲ့သူရဲ့ နာမည်၊ ဖုန်းနံပါတ်၊ စာတွေကို သိမ်းထားပါ\n\nAdmin ကို အသိပေးချင်ရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး အသေးစိတ် ရေးပို့ပေးပါ။' },
    { id: 'fake_agency', label: 'အတု Agency တွေ့တယ်',
      solution: 'အတု Agency တွေ့ရင် အဲ့ဒီ Agency နဲ့ ဆက်မဆက်သွယ်ပါနဲ့၊ ငွေလည်း မလွှဲပါနဲ့။ "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး Agency နာမည်၊ ဖုန်းနံပါတ်နဲ့ ဘယ်လို လိမ်တာလဲဆိုတာ ရေးပို့ပေးပါ။ Admin က တခြား User တွေ သတိထားနိုင်အောင် ဆောင်ရွက်ပေးပါမယ်။' },
    { id: 'paid_scam', label: 'ငွေလွှဲပြီးမှ လိမ်ခံရမှန်း သိတယ်',
      solution: 'စိတ်မကောင်းပါဘူး။ အရင်ဆုံး—\n• နောက်ထပ် ငွေထပ်မလွှဲပါနဲ့\n• ငွေလွှဲ ပြေစာ၊ စာတွေ၊ ဖုန်းနံပါတ်တွေကို သိမ်းထားပါ\n• ငွေလွှဲခဲ့တဲ့ Pay အကောင့်ရဲ့ Customer Service ကို ဆက်သွယ်ပြီး အကြောင်းကြားပါ\n\n"Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး ဖြစ်စဉ်အသေးစိတ်ကို ရေးပို့ပေးပါ၊ Admin က ကူညီနိုင်တာ ကူညီပေးပါမယ်။' },
    { id: 'personal_info', label: 'ကိုယ်ရေးအချက်အလက် တောင်းခံရတယ်',
      solution: 'သတိထားပါ 🚨 PIN၊ Password၊ OTP ကုဒ်တွေကို ဘယ်သူ့ကိုမှ လုံးဝ မပေးပါနဲ့ — Jobi MM Admin က အဲ့ဒါတွေကို ဘယ်တော့မှ မတောင်းပါဘူး။ Passport မိတ္တူလို စာရွက်စာတမ်းတွေကိုလည်း Agency အစစ်အမှန် ဖြစ်ကြောင်း သေချာမှ ပို့ပါ။\n\nသံသယရှိရင် "Admin ကို ပြောချင်တယ်" ကိုနှိပ်ပြီး အသေးစိတ် ရေးပို့ပေးပါ။' },
  ],
};

async function tg(env, method, payload) {
  if (!env.SERVICE_BOT_TOKEN) return null;
  return fetch('https://api.telegram.org/bot' + env.SERVICE_BOT_TOKEN + '/' + method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

async function sendServiceMenu(env, chatId) {
  const rows = Object.keys(SERVICE_CATEGORIES).map(function (key) {
    return [{ text: SERVICE_CATEGORIES[key].label, callback_data: 'cat:' + key }];
  });
  await tg(env, 'sendMessage', {
    chat_id: chatId,
    text: 'မင်္ဂလာပါ 🙏 Jobi MM Service မှ ကြိုဆိုပါတယ်။\n' +
      'ဘယ်လိုပြဿနာ ဖြစ်နေပါသလဲ။ အောက်က ရွေးချယ်စရာတွေထဲက ' +
      'တစ်ခုကို ရွေးပေးပါ။',
    reply_markup: { inline_keyboard: rows },
  });
}

function findProblem(id) {
  const cats = Object.keys(SERVICE_PROBLEMS);
  for (let i = 0; i < cats.length; i++) {
    const list = SERVICE_PROBLEMS[cats[i]];
    for (let j = 0; j < list.length; j++) {
      if (list[j].id === id) return { cat: cats[i], problem: list[j] };
    }
  }
  return null;
}

function yangonNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Yangon', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  }).formatToParts(new Date());
  const p = {};
  parts.forEach(function (x) { p[x.type] = x.value; });
  return p.year + '-' + p.month + '-' + p.day + ' ' +
    p.hour + ':' + p.minute + ':' + p.second;
}

async function handleUpdate(update, env) {
  const adminChatId = String(env.ADMIN_CHAT_ID || '');
  const kv = env.BOT_KV;

  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message.chat.id;
    const data = cq.data || '';
    await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id });

    if (data === 'menu') {
      await sendServiceMenu(env, chatId);
    } else if (data.indexOf('cat:') === 0) {
      const key = data.slice(4);
      if (key === 'other') {
        await kv.put('esc_' + chatId,
          SERVICE_CATEGORIES.other.label, { expirationTtl: 21600 });
        await tg(env, 'sendMessage', {
          chat_id: chatId,
          text: 'အကြံပြုချက်ကို ရေးသားနိုင်ပါပြီ။ ' +
            'ရေးသားထားသော အကြံပြုချက်ကို Admin ဆီ ပြန်ပို့ပေးပါ့မယ်။',
        });
      } else if (SERVICE_PROBLEMS[key]) {
        const rows = SERVICE_PROBLEMS[key].map(function (p) {
          return [{ text: p.label, callback_data: 'prob:' + p.id }];
        });
        rows.push([{ text: '⬅️ Menu သို့ ပြန်သွားရန်', callback_data: 'menu' }]);
        await tg(env, 'sendMessage', {
          chat_id: chatId,
          text: SERVICE_CATEGORIES[key].label + '\n\n' +
            'ဘယ်ပြဿနာ ဖြစ်နေပါသလဲ။ ရွေးပေးပါ။',
          reply_markup: { inline_keyboard: rows },
        });
      }
    } else if (data.indexOf('prob:') === 0) {
      const found = findProblem(data.slice(5));
      if (found) {
        await kv.put('ctx_' + chatId,
          SERVICE_CATEGORIES[found.cat].label + ' — ' +
          found.problem.label, { expirationTtl: 21600 });
        await tg(env, 'sendMessage', {
          chat_id: chatId,
          text: found.problem.solution,
          reply_markup: { inline_keyboard: [
            [{ text: '✅ အဆင်ပြေသွားပြီ', callback_data: 'solved' }],
            [{ text: '🙋 Admin ကို ပြောချင်တယ်', callback_data: 'escalate' }],
            [{ text: '⬅️ Menu သို့ ပြန်သွားရန်', callback_data: 'menu' }],
          ] },
        });
      }
    } else if (data === 'solved') {
      await kv.delete('ctx_' + chatId);
      await kv.delete('esc_' + chatId);
      await tg(env, 'sendMessage', {
        chat_id: chatId,
        text: 'အဆင်ပြေသွားတဲ့အတွက် ဝမ်းသာပါတယ် 🎉 ' +
          'နောက်ထပ် အကူအညီလိုရင် Menu ကနေ ရွေးလို့ရပါတယ်။',
        reply_markup: { inline_keyboard: [
          [{ text: '📋 Menu ပြရန်', callback_data: 'menu' }],
        ] },
      });
    } else if (data === 'escalate') {
      const ctx = await kv.get('ctx_' + chatId) ||
        SERVICE_CATEGORIES.other.label;
      await kv.put('esc_' + chatId, ctx, { expirationTtl: 21600 });
      await tg(env, 'sendMessage', {
        chat_id: chatId,
        text: 'အသေးစိတ်ကို ရေးသားနိုင်ပါပြီ။ ' +
          'ရေးသားထားသည်ကို Admin ဆီ ပြန်ပို့ပေးပါ့မယ်။',
      });
    }
    return;
  }

  const msg = update.message;
  if (!msg || !msg.chat) return;
  const chatId = msg.chat.id;
  const text = (msg.text || '').trim();

  if (/^\/(start|menu)(\s|$)/.test(text) || text.toLowerCase() === 'menu') {
    await sendServiceMenu(env, chatId);
    return;
  }
  if (!text) return;

  // Admin replying to a forwarded message -> relay to that user.
  if (String(chatId) === adminChatId && msg.reply_to_message &&
      msg.reply_to_message.text) {
    const m = msg.reply_to_message.text.match(/Chat ID: (-?\d+)/);
    if (m) {
      await tg(env, 'sendMessage', { chat_id: m[1], text: text });
      await tg(env, 'sendMessage', {
        chat_id: adminChatId, text: '✅ User ဆီ ပို့ပေးပြီးပါပြီ။',
      });
      return;
    }
  }

  // Only "other" and escalations reach Admin; direct typing defaults
  // to "other".
  const ctx = await kv.get('esc_' + chatId) ||
    SERVICE_CATEGORIES.other.label;
  await kv.delete('esc_' + chatId);
  await kv.delete('ctx_' + chatId);
  const from = msg.from || {};
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ') || '-';
  const when = yangonNow();
  const forward = [
    '🆘 Support စာ အသစ်', '',
    '📂 အမျိုးအစား: ' + ctx,
    '👤 နာမည်: ' + name,
    '🔗 Username: ' + (from.username ? '@' + from.username : '-'),
    'Chat ID: ' + chatId,
    '🕐 အချိန်: ' + when, '',
    text, '',
    '↩️ ပြန်ဖြေချင်ရင် ဒီစာကို Reply လုပ်ပြီး ရေးလိုက်ပါ။',
  ].join('\n');
  await tg(env, 'sendMessage', { chat_id: adminChatId, text: forward });
  await tg(env, 'sendMessage', {
    chat_id: chatId,
    text: 'ကျေးဇူးတင်ပါတယ်။ Admin ဆီ ပို့ပေးပြီးပါပြီ။ ' +
      'မကြာခင် ပြန်လည်ဆက်သွယ်ပေးပါမယ်။',
  });
}

export default {
  async fetch(req, env) {
    if (req.method === 'GET') return new Response('ok');
    if (req.method !== 'POST') return new Response('ok');
    try {
      const update = await req.json();
      if (update.update_id) {
        const seen = await env.BOT_KV.get('upd_' + update.update_id);
        if (seen) return new Response('ok');
        await env.BOT_KV.put('upd_' + update.update_id, '1',
          { expirationTtl: 3600 });
      }
      await handleUpdate(update, env);
    } catch (err) {
      console.log('webhook error: ' + err);
    }
    return new Response('ok');
  },
};
