/* The start of the first page: a greeting with a thought for the day, three small jokes and one useful thing to know.
   They change by themselves at midnight and are the same for everyone, so the family can laugh about the same thing.
   Everything is inside the app: nothing is fetched from other sites, and nobody is told who reads what. */
const Today = (() => {
  /* picture, first line, second line */
  const JOKES = [
    ['alarm', 'Papa: Beta, alarm bajaa phir bhi nahi uthe?', 'Beta: Papa, main ne alarm ko hi sula diya.'],
    ['phone', 'Dadi: Beta, yeh WiFi kya hota hai?', 'Pota: Dadi, jis ke jaate hi poora ghar ek kamre mein aa jaata hai.'],
    ['tea', 'Doctor: Din mein kitni chai peete ho?', 'Patient: Bas do. Ek subah se dopahar tak, ek dopahar se raat tak.'],
    ['cat', 'Billi ne doodh ka glass khaali kar diya. Poocha, kyun piya?', 'Boli: Dekh rahi thi, kahin kharaab toh nahi hua.'],
    ['monkey', 'Teacher: Insaan pehle bandar tha.', 'Student: Sir, mere ghar mein chhota bhai toh abhi bhi hai.'],
    ['parrot', 'Main ne tote ko “Good morning” sikhaya.', 'Ab woh raat ko do baje bhi good morning bolta hai.'],
    ['goat', 'Bakri ne kitaab kyun kha li?', 'Teacher ne kaha tha: Is lesson ko achhe se digest karo.'],
    ['cow', 'Teacher: Gaay par essay likhna tha, page khaali kyun hai?', 'Student: Sir, gaay saari ghaas kha kar chali gayi.'],
    ['camel', 'Oont ke muh mein jeera kyun daalte hain?', 'Tadke mein jeera zyada ho gaya tha.'],
    ['elephant', 'Haathi ne aaj se diet shuru ki.', 'Pehle din sirf ek khet khaya.'],
    ['owl', 'Ullu raat bhar kyun jaagta hai?', 'Us ne bhi yahi socha tha: bas ek episode aur.'],
    ['lion', 'Jungle ka raja sher hai. Phir ghar mein kis ki chalti hai?', 'Ghar mein sab Ammi ki sunte hain. Sher bhi.'],
    ['duck', 'Batakh ne dukaan se saaman liya. Dukaandaar: Paise?', 'Batakh: Mere bill mein jod do.'],
    ['hen', 'Murgi ne sadak kyun paar ki?', 'Us taraf network achha aa raha tha.'],
    ['sheep', 'Insaan ko neend na aaye toh bhed ginta hai. Bhed kya ginti hai?', 'Kambal. Aakhir oon toh usi ki hai.'],
    ['squirrel', 'Gilahri ko yaad nahi ki akhrot kahan chhupaye the.', 'Bilkul waise, jaise hum apna password rakhte hain.'],
    ['rabbit', 'Khargosh race kaise haar gaya?', 'Raaste mein reels dekhne baith gaya tha.'],
    ['tortoise', 'Kachhua: Main late nahi hoon.', 'Main bas low battery mode par chal raha hoon.'],
    ['horse', '“Ghode bech kar sona” kise kehte hain?', 'Itwaar ki subah ko.'],
    ['mule', 'Gadhe se poocha: Itna kaam karte ho, promotion mila?', 'Bola: Haan, ab do logon ka kaam karta hoon.'],
    ['frog', 'Baarish hote hi mendak kya bolta hai?', 'Lo, swimming pool khul gaya!'],
    ['penguin', 'Penguin hamesha suit mein kyun rehta hai?', 'Kya pata kab kahan se shaadi ka card aa jaye.'],
    ['giraffe', 'Giraffe ki gardan itni lambi kyun hai?', 'Us ka sir bahut door hai, jodna toh padega.'],
    ['croc', 'Magarmach ke aansu kyun nikle?', 'Kisi ne use pyaaz kaatne bitha diya tha.'],
    ['snail', 'Boss: Itni der kyun ho gayi?', 'Ghongha: Sir, main kal ki meeting ke liye nikla tha.'],
    ['mango', 'Doctor: Aam kam khaya karo.', 'Patient: Kam hi khata hoon, ek baar mein sirf ek.'],
    ['melon', 'Tarbooz khareedte waqt hum use thapthapate kyun hain?', 'Pata nahi. Sab karte hain, toh hum bhi karte hain.'],
    ['banana', 'Kele ka chhilka bola:', 'Mujhe chhota mat samjho, main ne bade bade logon ko giraya hai.'],
    ['ice', 'Doctor: Thandi cheezein band karo.', 'Patient: Theek hai, ice cream garam kar ke khaunga.'],
    ['cookie', 'Biscuit ka dabba dekh kar khushi se khola.', 'Andar sui, dhaaga aur button nikle. Har ghar ki kahani.'],
    ['cake', 'Beti: Papa, cake ke chaar tukde karun ya aath?', 'Papa: Chaar hi karo, aath main nahi kha paunga.'],
    ['tomato', 'Tamatar itna laal kyun hai?', 'Apna bhaav sun kar sharma gaya.'],
    ['potato', 'Aloo sab ka dost kyun hota hai?', 'Kyunki woh har sabzi ke saath adjust kar leta hai. Aloo bano!'],
    ['umbrella', 'Chhata sab se zyada kab yaad aata hai?', 'Jab woh ghar par ho aur hum baarish mein.'],
    ['train', 'TT: Yeh ticket toh kal ka hai!', 'Yatri: Haan, train bhi kal ki hi hai. Aaj pahunchi hai.'],
    ['bus', 'Conductor: Aage badho, aage badho, jagah do!', 'Yatri: Bhai, ab kya main hi bus chala loon?'],
    ['cycle', 'Cycle apne aap khadi kyun nahi reh sakti?', 'Bechari two-tyred hai.'],
    ['bike', 'Papa: Do pair kis liye mile hain?', 'Beta: Ek kick maarne ke liye, ek brake ke liye.'],
    ['plane', 'Chacha pehli baar plane mein: Neeche log cheenti jaise dikh rahe hain!', 'Air hostess: Sir, woh cheenti hi hain. Plane abhi uda nahi.'],
    ['football', 'Football match dekh kar Dadi boli:', 'Bechare baais log ek ball ke peeche. Sab ko ek ek ball kyun nahi dila dete?'],
    ['tv', 'Ghar mein TV ka asli maalik kaun hai?', 'Jis ke haath mein remote ho.'],
    ['remote', 'Remote kaam nahi kar raha. Desi ilaaj?', 'Do thappad, phir cell ko ghuma do. Lo, chal gaya.'],
    ['fan', 'Har ghar ka sab se purana sawaal?', 'Kamre se nikalte waqt pankha kaun band karega?'],
    ['fridge', 'Raat ko baar baar fridge kyun kholte ho?', 'Dekhne ke liye, ki das minute mein kuch naya toh nahi aa gaya.'],
    ['bulb', 'Bijli wale ne kaha: Light paanch minute mein aa jayegi.', 'Kaun se din ke paanch minute, yeh nahi bataya.'],
    ['bed', 'Duniya ki sab se mushkil exercise kaun si hai?', 'Subah bistar se uthna. Uske baad poora din rest.'],
    ['laptop', 'Computer theek karne ka sab se purana tareeka?', 'Band karo, phir chalu karo. Insaan par bhi chalta hai, use neend kehte hain.'],
    ['book', 'Kal raat padhne ke liye kitaab kholi.', 'Aankh khuli toh subah thi. Itni achhi kitaab thi!'],
    ['pen', 'Teacher: Tum likh kyun nahi rahe?', 'Student: Sir, aap ne hi kaha tha, exam mein apna dimaag use karo, pen nahi.'],
    ['glasses', 'Dada ji poore ghar mein chashma dhoondh rahe hain.', 'Aur poora ghar chashma Dada ji ke sir par dekh raha hai.'],
    ['shoes', 'Shaadi mein dulhe ki sab se keemti cheez kya hoti hai?', 'Us ke joote. Rate saliyan batayengi.'],
    ['chair', 'Kamre ki kursi ka asli kaam kya hai?', 'Woh kapde rakhna, jo na gande hain na saaf.'],
    ['envelope', 'Pehle khat ka jawab ek hafte mein aata tha.', 'Ab blue tick ek second mein, aur jawab ek hafte mein.'],
    ['camera', 'Family photo ka sab se mushkil kaam?', 'Sab ki aankhein ek saath khuli rakhna.'],
    ['steth', 'Patient: Doctor saab, mujhe bhoolne ki bimari hai.', 'Doctor: Kab se? Patient: Kya kab se?'],
    ['apple', 'Doctor: Roz khaali pet do seb khao.', 'Patient: Doosre seb ke waqt pet khaali kaise hoga?'],
    ['candy', 'Dukaandaar: Teen rupaye chhutta nahi, toffee le lo.', 'Grahak: Theek hai. Kal main bhi toffee mein payment karunga.'],
    ['sock', 'Washing machine se har baar ek moza kam kyun nikalta hai?', 'Woh machine ki fees hai.'],
    ['signal', 'Duniya ka sab se chhota waqt kaun sa hai?', 'Signal green hone aur peeche wale ke horn ke beech ka.'],
    ['kite', 'Patang katne par sab se zyada shor kaun machata hai?', 'Jis ki patang thi hi nahi.'],
    ['popcorn', 'Film abhi shuru bhi nahi hui…', '…aur popcorn khatam. Ab teen ghante sirf dabba dekhenge.'],
    ['pizza', 'Tees minute mein delivery, nahi toh free.', 'Zindagi mein pehli baar dil ne kaha: kaash traffic jam ho.'],
    ['clock', 'Band ghadi bhi din mein do baar sahi waqt batati hai.', 'Hum toh roz kehte hain “bas paanch minute mein aaya”.'],
    ['ostrich', 'Shuturmurg sir ret mein kyun chhupata hai?', 'Family group ke paanch sau message dekh liye honge.'],
    ['bee', 'Madhumakkhi se poocha: Kaisi ho?', 'Boli: Bahut bzzzzy hoon.'],
    ['fish', 'Machhli exam mein fail kyun ho gayi?', 'Us ki saari mehnat paani mein gayi.'],
    ['kangaroo', 'Kangaroo kabhi bag kyun nahi khareedta?', 'Us ka company fitted aata hai.'],
    ['zebra', 'Zebra, tum kaale ho safed line wale, ya safed ho kaali line wale?', 'Main toh bas uniform mein hoon. School walon se poocho.'],
    ['panda', 'Panda ki selfie itni achhi kyun aati hai?', 'Black and white filter pehle se laga hai.'],
    ['koala', 'Koala din mein bees ghante tak sota hai.', 'Aur use koi nahi kehta: Beta, kuch kaam bhi kar lo.'],
    ['hippo', 'Dentist: Muh kholo.', 'Hippo ne khola. Dentist: Bas bas, daant dekhne hain, andar nahi aana.'],
    ['sewing', 'Darzi: Fikr mat karo, kapde Eid se pehle mil jayenge.', 'Kaun si Eid, yeh nahi bataya.'],
    ['kettle', 'Ammi: Teen seeti ke baad gas band kar dena.', 'Aaj tak kisi bachche ne teesri seeti nahi suni.'],
    ['salad', 'Main diet par hoon, roz salad khata hoon.', 'Biryani ke saath.'],
    ['bottle', 'Fridge mein khaali bottle kaun rakh deta hai?', 'Har ghar mein ek hi jawab: Main ne nahi rakhi.'],
    ['bag', 'Har ghar mein ek thaili zaroor hoti hai…', '…jis mein sirf thailiyan hoti hain.'],
    ['suitcase', 'Safar do din ka, suitcase baais kilo ka.', 'Kya pata, wahan kisi ki shaadi ho jaye!'],
    ['torch', 'Light gayi. Sab se pehle kya dhoondte hain?', 'Torch. Aur torch dhoondne ke liye phone ki torch.'],
    ['mic', 'Shaadi mein mic haath aate hi Chacha ji:', '“Bas do minute lunga.” Do ghante ho gaye.'],
    ['stairs', 'Safalta ki seedhi par jaldi kaise chadhein?', 'Seedhi se hi jaana padega, lift band hai.'],
    ['lemon', 'Zindagi nimbu de toh kya karein?', 'Pehle bhaav pata karo. Garmi mein toh bech bhi sakte ho.'],
    ['candle', 'Light jaate hi poora mohalla kya karta hai?', 'Khidki se dekhta hai, padosi ki bhi gayi hai ya nahi.'],
    ['taxi', 'Yatri: Bhaiya, meter kharaab hai?', 'Driver: Meter theek hai, aap ka naseeb kharaab hai.'],
    ['rooster', 'Murge ne mobile ke alarm se kaha:', 'Bhai, tu ne toh meri naukri kha li.'],
    ['kitten', 'Billi ke bachche ne laptop par baith kar kya kiya?', 'Online class join ki. Teacher: Aaj kam se kam koi toh dhyaan se dekh raha hai.'],
    ['ape', 'Bandar ne online kela mangwaya.', 'Delivery wala: Sir, ped se neeche aa kar OTP bata dijiye.'],
    ['cup', 'Mehmaan: Arre, chai ki kya zaroorat thi!', 'Phir do cup pee kar bole: Agli baar bhi zaroorat nahi hai.'],
    ['teapot', 'Ek cup chai peene se kya hota hai?', 'Doosre cup ka mann.'],
    ['phone', 'Phone par sirf 1% battery bachi ho…', '…toh insaan charger ki taraf itna tez bhaagta hai, jitna Olympics mein bhi nahi.'],
    ['alarm', 'Subah 6 ka alarm, 6:05 ka alarm, 6:10 ka alarm.', 'Uthna aath baje hi hai. Baaki sab background music hai.'],
    ['book', 'Exam ke baad ka sab se khatarnak sawaal?', 'Dost: Tera teesre ka answer kya aaya?'],
    ['cat', 'Billi subah paanch baje kyun jagati hai?', 'Kyunki office us ko nahi, aap ko jaana hai.'],
    ['goat', 'Bakri itni confident kyun hoti hai?', 'Koi bhi sawaal poocho, bolti hai: Main! Main! Main!'],
    ['camel', 'Oont registaan mein pump par kyun nahi rukta?', 'Woh ghar se tank full karwa kar nikalta hai.'],
    ['elephant', 'Cheenti scooter par thi, haathi ne lift maangi.', 'Cheenti: Baith ja, par helmet pehen le. Aage police khadi hai.'],
    ['owl', 'Papa: Raat ko do baje tak kya kar rahe the?', 'Beta: Padhai. Papa: Ullu toh dikh raha hai, padhai kahan hai?'],
    ['parrot', 'Mehmaan aate hi sab se pehle tote ko biscuit kyun dete hain?', 'Kyunki ghar ke saare raaz usi ko pata hain.'],
    ['fridge', 'Diet ka pehla din. Meethi cheezein fridge se hata di.', 'Kahan rakhi? Pet mein.'],
    ['hen', 'Pehle murgi aayi ya anda?', 'Jo pehle order kiya, woh pehle aaya.'],
    ['mango', 'Teacher: Das aam mein se teen main ne le liye. Kya bacha?', 'Student: Dosti toh nahi bachi, sir.'],
    ['ice', 'Fridge mein ice cream ka dabba dekh kar khush mat ho.', 'Khol kar dekho, andar matar hogi.'],
    ['umbrella', 'Baarish ho rahi thi, chhata kyun nahi khola?', 'Naya hai yaar, bheeg jata.'],
    ['train', 'Announcement: Train do ghante late hai.', 'Yatri: Shukar hai, main bhi late hoon.'],
    ['football', 'Gali ke khel ka sab se pakka rule?', 'Jis ki ball, wahi captain.'],
    ['laptop', 'Online class ka sab se mashhoor dialogue?', '“Sir, aap mute par hain.”'],
    ['rabbit', 'Ammi: Gajar khao, aankhein tez hoti hain.', 'Beta: Sach hai. Khargosh ko kabhi chashme mein nahi dekha.'],
    ['tortoise', 'Kachhua ghar ka kiraya kyun nahi deta?', 'Woh ghar saath le kar chalta hai.'],
    ['bus', 'Shaadi ki baraat wali bus kab nikalti hai?', 'Card par likhe waqt ke theek do ghante baad.'],
    ['camera', 'Photographer: Smile please!', 'Papa: Pehle rate batao, phir dekhte hain.'],
    ['glasses', 'Doctor: Woh sab se neeche wali line padho.', 'Patient: Padh dunga. Pehle batao, deewar kahan hai?'],
    ['clock', 'Ek January: Kal se roz subah paanch baje uthunga.', 'Do January: Kal se pakka.'],
    ['tomato', 'Sabzi wale se poocha: Dhaniya free doge?', 'Bola: Haan, bas tamatar ke paise do baar lunga.'],
    ['sock', 'Moze hamesha jode mein kyun bikte hain?', 'Taaki ek kho jaye toh doosra uska intezaar kare.'],
    ['pizza', 'Pizza gol hota hai, dabba chaukor, aur tukda tikona.', 'Isi liye maths kisi ko samajh nahi aati.'],
    ['tea', 'Barish, pakode aur chai. Ek cheez kam hai?', 'Haan, bartan dhone wala.'],
    ['shoes', 'Naye joote ka pehla din.', 'Joota pair mein tha, par shikayat poore khandaan ne suni.']
  ];
  /* the thought, and what it means when it is an old saying */
  const QUOTES = [
    ['Small steps every day take you further than one big jump.'], ['Boond boond se ghada bharta hai.', 'Drop by drop, the pot fills.'], ['Be the reason someone at home smiles today.'], ['Mehnat ka phal meetha hota hai.', 'The fruit of hard work is sweet.'], ['A kind word costs nothing and stays for years.'], ['Jab jaago tabhi savera.', 'It is never too late to begin.'],
    ['Start where you are, with what you have.'], ['Der aaye, durust aaye.', 'Late, but right, is still right.'], ['Call one person today whom you have not spoken to for a long time.'], ['Ekta mein bal hai.', 'Together we are strong.'], ['Do the hard thing first. The rest of the day feels easy.'], ['Jahan chaah, wahan raah.', 'Where there is a wish, there is a way.'],
    ['Nobody remembers how big the house was. They remember who was in it.'], ['Sabr ka phal meetha hota hai.', 'Patience brings something sweet.'], ['Branches grow in many directions. The root stays one.'], ['Neki kar, dariya mein daal.', 'Do good, and do not keep count.'], ['Forgive early. It makes the heart light.'], ['Kal kare so aaj kar, aaj kare so ab.', 'What you plan for tomorrow, do today.'],
    ['Listen to elders for what they know, and to children for what they see.'], ['Umeed par duniya kaayam hai.', 'The world stands on hope.'], ['If you can’t do it all, do a little.'], ['Doobte ko tinke ka sahaara.', 'Even small help is big for someone in trouble.'], ['Your children copy what you do, not what you say.'], ['Dheere dheere re mana, dheere sab kuch hoye.', 'Slowly, slowly, everything gets done.'],
    ['Anger passes. Words stay.'], ['Jitni chaadar ho, utne pair phailao.', 'Live within what you have.'], ['One page a day is many books a year.'], ['Akela chana bhaad nahi phod sakta.', 'Big things need many hands.'], ['Say thank you one time more than needed.'], ['Aaj ka kaam kal par mat chhodo.', 'Finish today’s work today.'],
    ['A mistake is a lesson you have already paid for. Take the lesson.'], ['Door ke dhol suhaavne.', 'Things look better from far. Be glad for what is near.'], ['Help quietly. It counts more.'], ['Naach na jaane, aangan tedha.', 'Before blaming the floor, practise the step.'], ['Eat together once today, without phones.'], ['Boya ped babool ka, aam kahan se hoye.', 'We harvest what we plant.'],
    ['Walk for ten minutes. Many problems get smaller.'], ['Keep your promise, even the small one.'], ['Ask. It is better to look silly for a minute than to be wrong for a year.'], ['Do not compare your first day with someone’s tenth year.'], ['A clock can be bought. Time can’t. Spend it well.'], ['Honesty sleeps well at night.'], ['Teach someone something you know.'],
    ['A small gift on time is bigger than a big gift that comes late.'], ['Plant a tree, even if you will not sit under it.'], ['Smile first. The other person usually follows.'], ['Hard roads make good stories.'], ['What you do daily matters more than what you do once.'], ['Begin. The courage comes on the way.'], ['Rest is also a part of the work.'],
    ['Save first, then spend.'], ['The best time to save an elder’s story is while they can still tell it.'], ['Be early, be polite, be ready. That is half the work.'], ['Learn one new word today and use it twice.'], ['Good habits are small things, done again.'], ['A good neighbour is worth more than a high wall.'], ['Praise in front of all. Correct in private.'], ['Before you sleep, count three good things of the day.'], ['The family that laughs together stays together.']
  ];
  /* heading, text, who says so. Checked against these sources in December 2026 */
  const TIPS = [
    ['One number for any emergency', 'Dial 112 for police, fire or ambulance, anywhere in India.', 'National Commission for Women'],
    ['Lost money to an online cheat?', 'Call 1930 at once, then report it on cybercrime.gov.in. The first hours decide if the money can be stopped.', 'Ministry of Home Affairs'],
    ['Your UPI PIN is only for paying', 'You never need a PIN or a QR code to receive money. If someone asks for it, it is a trick.', 'NPCI'],
    ['Burnt your hand?', 'Hold it under cool running water for about 20 minutes. No ice, no toothpaste, no oil.', 'World Health Organization'],
    ['Documents in DigiLocker count', 'Papers issued in DigiLocker are treated the same as the paper originals.', 'DigiLocker'],
    ['“Digital arrest” does not exist', 'No police, CBI or court arrests anyone on a video call. Cut the call, tell someone at home and pay nothing.', 'Press Information Bureau'],
    ['Smell of gas at home?', 'Close the regulator, open doors and windows, light nothing and touch no switch. Then call 1906 or your gas agency.', 'Indian Oil, Ujjwala Yojana'],
    ['A new baby in the family?', 'Registering a birth is free within 21 days. After that there is a fee.', 'Civil Registration System'],
    ['Stroke: every minute counts', 'One side of the face drooping, one arm weak, speech not clear? Go to a hospital at once.', 'Ministry of Health'],
    ['Phone lost or stolen?', 'You can block it on sancharsaathi.gov.in, so nobody else can use it.', 'Department of Telecom'],
    ['Stop dengue in ten minutes', 'Empty and scrub the cooler and water pots once a week. The dengue mosquito bites in the daytime.', 'Ministry of Health'],
    ['Does every account have a nominee?', 'You can now name up to four people for a bank account. Check the accounts and lockers of your elders too.', 'Ministry of Finance'],
    ['How many SIMs are in your name?', 'sancharsaathi.gov.in shows every mobile connection in your name. Report the ones you do not know.', 'Department of Telecom'],
    ['Snake bite', 'Keep the person still and go to a hospital at once. Do not cut, suck, wash or tie the wound.', 'Ministry of Health'],
    ['An old account that everyone forgot?', 'On RBI’s UDGAM website you can search many banks at once for the family’s unclaimed deposits.', 'Reserve Bank of India'],
    ['Lock your WhatsApp twice', 'In WhatsApp open Settings, Account, Two-step verification and set a PIN. Never tell anyone the 6-digit code.', 'WhatsApp'],
    ['Less salt, happier heart', 'Grown-ups need less than one teaspoon of salt a day in all. Taste first, then add.', 'World Health Organization'],
    ['For the elders', '14567 is the helpline for senior citizens.', 'Government of India'],
    ['Give a masked Aadhaar', 'When someone asks for a copy, a masked Aadhaar shows only the last four numbers. You can download it from UIDAI.', 'UIDAI'],
    ['Leftover food', 'Put cooked food in the fridge within two hours. Heat it until it steams before you eat it.', 'World Health Organization'],
    ['Accident cover for ₹20 a year', 'PM Suraksha Bima gives ₹2 lakh accident cover through your bank, from age 18 to 70.', 'Press Information Bureau'],
    ['A child in danger?', '1098 is the national child helpline.', 'National Commission for Women'],
    ['Say no to screen sharing', 'Never install an app because a caller asks you to. With screen sharing they can see your PIN and OTP.', 'NPCI'],
    ['Blood pressure hides', 'High blood pressure often has no signs at all. The only way to know is to have it checked.', 'World Health Organization'],
    ['Cheated by a shop or a website?', 'Call the National Consumer Helpline: 1915.', 'Department of Consumer Affairs'],
    ['Children’s Aadhaar', 'Children must update their fingerprints and photo after they turn 5, and again after 15.', 'UIDAI'],
    ['Loose motions?', 'Start ORS early. Mix one packet in exactly the amount of clean water written on it.', 'World Health Organization'],
    ['On a train', '139 is the railway helpline, for questions and for help on the way.', 'Indian Railways'],
    ['Let helpers see your blood group', 'On most Android phones: Settings, Safety and emergency. What you add there can be seen even when the phone is locked.', 'Android'],
    ['25 minutes a day', 'That much brisk walking, six days a week, is what grown-ups need to stay healthy.', 'World Health Organization'],
    ['Money gone from your bank?', 'Tell the bank today, not tomorrow. How well you are protected depends on how fast you report it.', 'Reserve Bank of India'],
    ['Feeling very low?', 'Tele-MANAS, 14416, is a free helpline for the mind. Talking helps.', 'Government of India'],
    ['Find your phone before you lose it', 'Open google.com/android/find once today and check that your phone shows up there.', 'Android'],
    ['Antibiotics', 'Take them only when a doctor gives them, and never share them with someone else.', 'World Health Organization'],
    ['Is your name on the voter list?', 'Check it before the next election. The voter helpline is 1950.', 'Election Commission'],
    ['Phone full?', 'WhatsApp, Settings, Storage and data, Manage storage: delete the big forwarded videos first.', 'WhatsApp'],
    ['Women’s helpline', '181 works across India. 14490 is open day and night.', 'National Commission for Women'],
    ['Wash hands well', 'With soap, for as long as it takes to count slowly to 40.', 'World Health Organization'],
    ['Small letters on the phone?', 'Settings, Display, Font size. It makes a big difference for elders.', ''],
    ['Keep one list', 'Write down where the important papers are, and tell one person you trust.', ''],
    ['Save an old voice', 'Ask an elder for one story and record three minutes of it. You can keep it here for everyone.', ''],
    ['Old photo prints', 'Photograph them in daylight without flash, and write the names while someone still knows them.', ''],
    ['Different doors, different keys', 'Use one password for your email and another for your bank. If one leaks, the other stays safe.', ''],
    ['Charge it in the open', 'Do not keep a phone under the pillow while it charges. It gets hot and needs air.', ''],
    ['Know the blood groups', 'Note everyone’s blood group on their page here. It saves time when it matters.', '']
  ];
  /* free pictures, Creative Commons Attribution 2.0 */
  const CREDIT = { alarm: ['Maryam Abdulghaffar مريم عبدالغفار', 'mel7ares/6315764782', 'The time I kill is killing me.'], ape: ['Antti T. Nissinen', 'veisto/8472278863', '20121231_IMG_2725'], apple: ['Rodrigo Gómez Sanz', 'rodrigomezs/5226698697', 'manzana'], bag: ['Ricardo Ricote Rodríguez', 'ricote/5550869060', 'DSCN0058'], banana: ['Stuart Webster', 'stuartwebster/5653913948', 'Banana'], bed: ['Andrew Hyde', 'bouldair/8778563729', 'Getting the guest room together.'], bee: ['Dejan Hudoletnjak', 'dejanhudoletnjak/16676716939', 'Kranjska čebela - Carniolan honey bee'], bike: ['South Granville', 'southgranvillelive/8078311527', 'Vancouver is cool!'], book: ['Rosenbach Museum &amp; Library', 'rosenbach/9682176534', 'Rosenbach Eliot Indian Bible 2'], bottle: ['Fire_Eyes', 'fire_eyes/17265547760', 'Evian... mmm... Naive ;) live young'], bulb: ['Geoff Wake', '99946551@N05/15508441777', 'single light bulb'], bus: ['Terry Whalebone', 'terry_wha/2468065102', 'Preserved Bristol single-decker'], cake: ['iwaryo', 'iwaryo/3944137627', 'ときのはのマロンムース'], camel: ['Pablo Nicolás Taibi Cicare', 'cirque-du-pablo/2254528745', 'camello en Rajasthan'], camera: ['Emran Kassim', 'emrank/3793586021', 'Olympus - Pen F'], candle: ['Q8y_dream', 'q8y_dream/2317010929', 'hope'], candy: ['chia ying Yang', 'enixii/4426185489', '大吉大利'], cat: ['Ana Rodríguez  Carrington', 'ana_carrington/4899515541', 'Gato de oro'], chair: ['Britt Reints', 'emmandevin/13906679766', 'Step 2.'], clock: ['Relampague', 'relampague/4868939429', 'Tiempo pasado (color)'], cookie: ['Renee', '7775971@N05/3161341919', 'Vegan Chocolate Chip Cookie'], cow: ['Torsten Behrens', 'torsten-behrens/21905235762', '2015-09-29_17-25-05'], croc: ['Monica R.', 'monica_r/5314117609', 'Sleepy alligator on bank'], cup: ['torbakhopper', 'gazeronly/6182515072', 'demi tasse'], cycle: ['freshlyserious(dot)com', 'stevedeezy/5278841988', '0032'], duck: ['Chris Street', '126658590@N05/15310882352', 'Bath - March 2014'], elephant: ['spotter_nl', '30733371@N00/3182671677', 'Maesa Elephant Camp'], envelope: ['Sinchen.Lin', 'linsinchen/12519283504', 'printic'], fan: ['John Loo', 'johnloo/2903170041', 'Fan'], fish: ['Dan Hershman', 'hershman/1176688587', 'Vermillion Rockfish'], football: ['||read||', 'llreadll/3660613389', 'another day'], fridge: ['Infrogmation of New Orleans', 'infrogmation/4668429589', 'Mandeville Maxens refrigerator'], frog: ['James Niland', 'bareego/8212363671', 'A sleepy Frog of some kind'], giraffe: ['Brian Ralphs', 'birdbrian/3568157891', '2009-03-19 Kalahara Maa Maas 198'], glasses: ['Dennis Yang', 'dennis/5569306918', 'mer and me at lunch'], goat: ['rykerstribe', 'rykerstribe/3309669234', 'Bumpy goat'], hen: ['NH53', 'nh53/9597897533', 'IMG_2345'], hippo: ['Nivaldo Arruda', 'nivaldoarruda/7625925932', 'Zoo SP - Hipopótamo'], horse: ['VideoFrog', 'videofrog/54034459', 'My Friend Famous'], ice: ['wyinoue', 'wyi/2762994404', 'Be Careful!'], kangaroo: ['Eulinky', 'eulinky/3325760990', 'Tasmanien 77'], kettle: ['William Booz', 'billbooz/4928829129', '224/365 - 8/25/10 Teapot for my InDesign &quot;Book&quot;'], kite: ['keith.bellvay', 'fromkeith/6114007831', 'IMG_9840'], kitten: ['Jen&#x27;s Art &amp; Soul', 'frazzledjen/29291467', 'Yoda Kitten'], koala: ['Karen Hull', '32972667@N07/3209566484', 'King of the gumtrees'], laptop: ['sylvainratton', 'sylvainratton/3038422194', 'Nouveau Design'], lemon: ['pathlost', 'pathlost/4177620172', '345'], lion: ['Kevin Pluck', 'yaaaay/11232963', 'The King'], mango: ['paz.ca', 'pazca/5757843225', 'Microsoft prova a contrastare Apple con un Mango'], melon: ['Angel Schatz', 'glamourschatz/7547474192', 'IMAG0021'], mic: ['Blake Patterson', 'blakespot/3872692840', 'mic'], monkey: ['JUJUlianar', 'jujulianar/11189319945', 'Monkey see, Monkey Do'], mule: ['Luc.T', 'luctnl/21363143871', 'Looking shabby'], ostrich: ['Tara Reid', 'sleekadesigns/5556997043', 'Scary Ostrich'], owl: ['Mikey', 'raver_mikey/16187484036', 'Owl'], panda: ['Les Haines', 'leshaines123/8648845554', 'Funi Adelaide Zoo #Dailyshoot'], parrot: ['Hasan Raza', 'world_is_beautiful/11409883513', 'green parrot'], pen: ['Holly von Winckel', 'ornatelier/20629761591', 'purple heart gold fountain open'], penguin: ['kroszk@', 'kroszka/10120563344', 'going back in time 2005'], phone: ['Microsoft Sweden', 'microsoftsweden/5333967745', 'Ännu bättre skärmar'], pizza: ['Ray Dehler', 'raybdbomb/2452990685', 'IMG_1374'], plane: ['Little Flight Photography', 'pilotmplphotos/8294623197', 'Southwest 737-300'], popcorn: ['Rex Roof', 'rexroof/259345664', 'Pop Yum Town'], potato: ['mriggen', 'riggenransom/4086452999', 'double potato, 4 Town Farm'], rabbit: ['Jean-Jacques Boujot', 'jean-jacquesboujot/14842391545', 'Lapin de garenne / European Rabbit'], remote: ['Emerx team', '131965217@N07/17069205687', 'Openbox-X800'], rooster: ['John Chu', '22338126@N02/15375708226', 'Wild Rooster on the Pali Lookout'], salad: ['Rachel  Tayse', '11921146@N03/5197190424', 'IMG_0908'], sewing: ['Thomas Quine', 'quinet/17881340600', 'Naumann sewing machine'], sheep: ['Jimmy MacDonald', 'jimmy_macdonald3/8120175685', 'Isle of Harris'], shoes: ['goblinbox_(queen_of_ad_hoc_bento)', 'goblinbox/5357613339', 'New Crocs'], signal: ['Toumi Fethi', '134317410@N02/19132418623', 'DSCF2502'], snail: ['Michael Hodge', 'mhodge/1262146165', 'Snail'], sock: ['Kristen Healy', 'kristenhealy/5540544645', 'BFF Socks'], squirrel: ['Sharon Mollerus', 'clairity/15858488875', 'Squirrel on the Feeder, Hartley, Duluth'], stairs: ['HERBALIFE ( Independent Distributor )', 'goherb/16680857251', 'lomogram'], steth: ['Dr.Farouk', '36243589@N04/14471106513', 'stethoscope'], suitcase: ['Vernon Chan', 'vernieman/5914414894', '100 Random Yellow Things #YellowFever'], taxi: ['Lee Fenner', 'leefenner/2542181927', 'Old volga in Kaunas 2'], tea: ['Wen Tong Neo', 'wentongg/2791433119', 'Dulce de Leche'], teapot: ['Rob Chant', 'cyberpunkdreams/3122254035', 'Hizen Porcelain Teapot'], tomato: ['Audrey', 'audreyjm529/225570639', 'Tomato Straight Off The Vine'], torch: ['Cezary Borysiuk', 'cezaryborysiuk/4497211501', 'Flashlight'], tortoise: ['frefran', '50562790@N00/2110796622', 'Tortoise'], train: ['David Tejera Gonzalez', '117164395@N05/19043599149', 'COMSA 253 102-8 con cisternas Transfesa. Lavern 23/06/2015'], tv: ['akiraak2', 'akiraak/5074995525', '常時テレビから英語の番組が流れるシステムを嫁に作ってもらい中'], umbrella: ['Andrew Hart', 'andrewfhart/7962741614', 'Color Wheel'], zebra: ['Todd Petrie', '58869428@N05/9169427785', 'WildsZebra2'] };

  const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), pick = (l, step, n) => l[(((day() * step + n) % l.length) + l.length) % l.length];
  /* 41 has no common factor with the number of jokes, so all of them come once before any comes again */
  const joke = n => { const L = JOKES.length; return JOKES[(((day() * 3 + n) * 41) % L + L) % L]; };
  const on = k => own(k) !== 'off', send = (t, label) => { const a = wa('', '', t); a.classList.add('round'); a.setAttribute('aria-label', label); a.append(icon('share')); return a; };
  const hello = () => { if (own('greet') !== 'day') return 'Assalamu alaikum'; const t = new Date().getHours(); return t >= 4 && t < 12 ? 'Good morning' : t >= 12 && t < 17 ? 'Good afternoon' : 'Good evening'; };

  /* a small drawing behind the greeting: hills, homes and the family tree, with the sun or the moon as this phone's clock says */
  function scene() {
    const t = new Date().getHours(), night = t >= 19 || t < 5, low = !night && (t < 8 || t >= 17), s = svg('svg', { class: 'scene' + (night ? ' night' : ''), viewBox: '0 0 360 140', preserveAspectRatio: matchMedia('(min-width:521px)').matches ? 'xMaxYMin meet' : 'xMidYMin slice', 'aria-hidden': 'true' });
    const house = (x, y, w, k) => `<path class="hs" d="M${x - 4} ${y}l${w / 2 + 4}-${k}l${w / 2 + 4} ${k}v0h-4v26h-${w}v-26z"/><path class="wi" d="M${x + 5} ${y + 7}h7v8h-7zM${x + w - 12} ${y + 7}h7v8h-7z"/>`;
    const sky = night ? '<path d="M208 9a13 13 0 1 0 14 18 11.5 11.5 0 0 1-14-18z" fill="#fff3cf"/>' + [[26, 22], [74, 9], [122, 27], [166, 12], [250, 26], [286, 8], [334, 24]].map((c, i) => `<circle class="star1" style="animation-delay:${i * .4}s" cx="${c[0]}" cy="${c[1]}" r="${i % 2 ? 1.4 : 2}" fill="#fff"/>`).join('') : `<circle cx="206" cy="${low ? 44 : 22}" r="${low ? 20 : 13}" fill="#f6c65b"/><circle cx="206" cy="${low ? 44 : 22}" r="${low ? 31 : 21}" fill="#f6c65b" opacity=".2"/>` + '<path d="M70 20q5-6 10 0q5-6 10 0M104 10q4-5 8 0q4-5 8 0" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.8"/>';
    s.innerHTML = sky + '<path class="h1" d="M0 62C50 30 96 36 150 52s108-14 210-2v90H0z"/>' + house(40, 50, 30, 15) + house(82, 55, 26, 12) + house(132, 58, 24, 11) + '<path class="h2" d="M0 78C70 58 130 66 200 74s110-8 160-4v70H0z"/><g class="ft"><path d="M288 82V56M288 66l-17-13M288 62l17-15M288 58V40" stroke="#c98f22" stroke-width="5" stroke-linecap="round" fill="none"/><circle cx="288" cy="32" r="11" fill="#e5ab3d"/><circle cx="267" cy="47" r="9.5" fill="#e47a6b"/><circle cx="309" cy="43" r="10" fill="#7fd0b4"/><circle cx="276" cy="27" r="7" fill="#9db4f0"/><circle cx="302" cy="25" r="7" fill="#fff"/></g>'; return s;
  }
  /* the greeting, the thought of the day and the quick ways to add something */
  function top() {
    const p = P(me().personId), q = pick(QUOTES, 11, 0), add = (ic, t, hue, fn) => h('button', { type: 'button', style: { '--t': hue }, onclick: fn }, h('i', {}, icon(ic)), t), may = p && !S.as;
    return h('header', { cls: 'hello' + (may ? ' withq' : '') }, h('div', { cls: 'hi' }, h('div', {}, h('p', { cls: 'when' }, new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })), h('h2', {}, hello() + (p ? ', ' : ''), p ? h('span', { dir: 'auto' }, p.nick || p.name) : null)), p ? h('button', { type: 'button', 'aria-label': 'Open my page', onclick: e => openPerson(p.id, e.currentTarget.querySelector('.face')) }, face(p.id, 30)) : null),
      on('quote') && h('figure', {}, h('blockquote', { dir: 'auto' }, q[0]), q[1] && h('figcaption', {}, q[1]), send('“' + q[0] + '”' + (q[1] ? '\n' + q[1] : ''), 'Send this thought on WhatsApp')), scene(),
      may && h('div', { cls: 'quick' }, add('camera', 'Photo', 20, () => addPhotos(p.id)), add('video', 'Video', 310, () => Video.add(p.id)), add('mic', 'Voice', 60, () => Video.voice(p.id)), add('edit', 'Story', 255, () => editStory(p.id))));
  }

  /* ---------- the closest faces. "New" stays until their page was opened ---------- */
  const WEEK = 7 * 864e5, metKey = () => 'met' + me().userId, metMap = () => { try { return JSON.parse(own(metKey())) || {}; } catch (e) { return {}; } };
  function met(id) { const l = metMap(), now = Date.now(); Object.keys(l).forEach(k => { if (now - l[k] > WEEK) delete l[k]; }); if (S.as || !fresh(id, l)) return; l[id] = now; own(metKey(), JSON.stringify(l)); }
  const fresh = (id, l) => { const from = Math.max(l[id] || 0, Date.now() - WEEK), u = me().userId, x = y => y.at > from && y.by !== u && (y.people || []).includes(id); return S.data.photos.some(y => y.kind !== 'doc' && x(y)) || S.data.stories.some(x); };
  function circle() {
    if (!on('circle')) return null; const ix = S.ix, m = me().personId, l = [], put = id => { if (id !== m && P(id) && !P(id).deceased && !l.includes(id)) l.push(id); };
    if (P(m)) { const kids = Core.kidsOf(ix, m).map(k => k.id); Core.spousesOf(ix, m).forEach(put); kids.forEach(put); Core.parentsOf(ix, m).forEach(put); Core.siblingsOf(ix, m).forEach(put); kids.forEach(k => Core.kidsOf(ix, k).forEach(x => put(x.id))); } if (l.length < 3) sorted().slice(0, 12).forEach(p => put(p.id)); if (l.length < 2) return null;
    const seen = metMap(), cakes = new Set(Core.upcoming(ix, Core.today(Date.now(), -new Date().getTimezoneOffset()), 0).filter(e => e.kind === 'birthday').map(e => e.ids[0]));
    return h('section', { cls: 'sec' }, h('header', {}, h('h2', {}, 'My people'), btn('Everyone', () => setTab('list'), 'small')), h('div', { cls: 'circle', role: 'group', tabindex: 0, 'aria-label': 'My people' }, l.slice(0, 14).map(id => { const p = P(id), cake = cakes.has(id), nu = !cake && fresh(id, seen), r = P(m) && rel(m, id); return h('button', { type: 'button', 'aria-label': p.name + (r ? ', your ' + r.short.toLowerCase() : '') + (cake ? ', birthday today' : nu ? ', something new' : ''), onclick: e => openPerson(id, e.currentTarget.querySelector('.face')) }, face(id, 31), (cake || nu) && h('i', {}, cake ? icon('cake') : 'New'), h('span', { dir: 'auto', style: longWord(p.nick || p.name) && { fontSize: '14px' } }, p.nick || p.name)); })));
  }
  /* the nine ways of looking, as small pictures */
  const ways = () => on('ways') && S.ix.main && people().length > 3 ? h('section', { cls: 'sec' }, h('h2', {}, 'See the family your way'), h('div', { cls: 'wayrow', role: 'group', tabindex: 0, 'aria-label': 'Ways to see the family' }, Ways.LIST.map(x => h('button', { type: 'button', 'aria-label': x[1] + '. ' + x[2], onclick: () => Ways.show(x[0]) }, Ways.mini(x[0]), h('b', {}, x[1]))))) : null;

  /* ---------- something to remember, or somebody to greet: another one every day ---------- */
  function memory() {
    if (!on('memory')) return null; const now = new Date().getFullYear(), m = me().personId, old = S.data.photos.filter(x => x.kind === 'photo' && x.year && x.year < now - 1), tales = S.data.stories.filter(s => s.text && s.text.length > 40), near = P(m) ? Core.mahramSet(S.ix, m) : {}, mine = P(m) && P(m).gender, who = people().filter(p => p.id !== m && !p.part && !p.minor && (!mine || p.gender === mine || (near.has ? near.has(p.id) : near[p.id])) && [p.birth, p.town, p.work, p.village, p.photo, p.education].filter(Boolean).length > 1), order = [['p', S.data.photos.length > 2 ? old : []], ['g', who], ['s', tales], ['g', who]], n = day();
    for (let i = 0; i < 4; i++) { const [k, l] = order[(n + i) % 4]; if (l.length) { const x = pick(l, 7, 3); return k === 'p' ? pictured(x, old) : k === 's' ? told(x) : greet(x); } } return null;
  }
  const names = l => l.filter(P).slice(0, 3).map(i => P(i).nick || P(i).name).join(', ') + (l.length > 3 ? ' and more' : '');
  const few = l => { const n = l.filter(P); return n.length > 2 ? `${shown(P(n[0]))} and ${n.length - 1} others` : names(l); };
  function pictured(x, l) { const i = l.indexOf(x), may = !S.as && me().personId, one = x.people.filter(P)[0]; return h('article', { cls: 'mem' }, h('button', { type: 'button', cls: 'mgo', onclick: () => viewPhotos(l.map(y => y.id), i) }, h('span', { cls: 'mpic' }, img(x.id, capOf(x))), h('span', { cls: 't' }, h('small', {}, 'Do you remember?'), h('b', {}, capOf(x) || 'This day'), h('small', {}, [x.year, few(x.people)].filter(Boolean).join(' · ')))), may && one && h('div', { cls: 'btns fill' }, btn('Say it', () => Video.voice(one, capOf(x)), 'small', 'mic'), btn('Write it', () => editStory(one, null, capOf(x)), 'small', 'edit'))); }
  function told(s) { const t = s.text.replace(/\s+/g, ' '), one = s.people.filter(P)[0]; return h('article', { cls: 'mem' }, h('button', { type: 'button', cls: 'mgo', onclick: () => storyList(s.title || 'A family story', [s]) }, one ? faceLate(one, 34) : h('i', { cls: 'mi' }, icon('book')), h('span', { cls: 't' }, h('small', {}, 'A story from the family'), h('b', {}, s.title || names(s.people)), h('span', { cls: 'bite', dir: 'auto' }, t.length > 120 ? t.slice(0, 118).replace(/\s\S*$/, '') + '…' : t)))); }
  function greet(p) {
    const r = me().personId && P(me().personId) && rel(me().personId, p.id), num = !p.deceased && waNum(p.phone), say = num && !S.as && wa('Say salaam', num, (own('greet') === 'day' ? 'Hello ' : 'Assalamu alaikum ') + (p.nick || p.name) + ', how are you?'); if (say) { say.classList.add('small'); if (own('greet') === 'day') say.firstChild.data = 'Say hello'; }
    return h('article', { cls: 'mem' }, h('button', { type: 'button', cls: 'mgo', onclick: e => openPerson(p.id, e.currentTarget.querySelector('.face')) }, faceLate(p.id, 40), h('span', { cls: 't' }, h('small', {}, p.deceased ? 'Remember today' : 'Somebody to greet today'), h('b', {}, p.name), h('small', {}, [r ? 'Your ' + r.short.toLowerCase() : '', p.deceased ? life(p) : p.town ? 'Lives in ' + p.town : '', p.work].filter(Boolean).join(' · ')))), h('div', { cls: 'btns fill' }, btn('Open the page', () => openPerson(p.id), 'small'), say || (!S.as && mayAddStory(p) ? btn('Add a memory', () => editStory(p.id), 'small') : null)));
  }
  /* somebody to greet: of the same gender, or a close relative by the mahram rule, which the family uses for photos too */
  const mayAddStory = p => isInner() || isRel() && careOf(p.id);
  function card(j) {
    const im = h('img', { src: `pics/${j[0]}.webp`, alt: '', width: 560, height: 350, decoding: 'async', loading: 'lazy' }), a = h('span', { cls: 'a', dir: 'auto' }, j[2]), more = h('span', { cls: 'tap', 'aria-hidden': 'true' }, 'Tap to see 😄');
    im.addEventListener('error', () => im.classList.add('none'));
    const b = h('button', { type: 'button', cls: 'jk', 'aria-expanded': 'false', onclick: () => { const open = !el.classList.contains('open'); el.classList.toggle('open', open); b.setAttribute('aria-expanded', String(open)); a.hidden = !open; more.hidden = open; if (open) { buzz(8); laugh(el); } } }, im, h('span', { cls: 'q', dir: 'auto' }, j[1]), a, more), el = h('article', { cls: 'joke' }, b, send(j[1] + '\n' + j[2] + ' 😄', 'Send this joke on WhatsApp'));
    a.hidden = true; return el;
  }
  function laugh(el) { if (calm()) return; const l = h('span', { cls: 'laugh', 'aria-hidden': 'true' }, ['😂', '😄', '🤣', '😆', '😂'].map((e, i) => h('i', { style: { left: 12 + i * 19 + '%', animationDelay: i * 70 + 'ms' } }, e))); el.append(l); setTimeout(() => l.remove(), 1500); }
  let kept = null; function jokes() {
    if (!on('jokes')) return null; if (kept && kept.d === day()) return kept.el; let n = 0; const row = h('div', { cls: 'jokes', tabindex: 0, role: 'group', 'aria-label': 'Jokes of the day' }), next = () => { const l = [0, 1, 2].map(i => card(joke(n + i))); n += 3; return l; };
    const more = h('button', { type: 'button', cls: 'more3', onclick: () => { const l = next(); more.before(...l); l[0].scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); if (n >= JOKES.length) more.remove(); } }, h('span', { 'aria-hidden': 'true' }, '😄'), 'Three more');
    row.append(...next(), more); kept = { d: day(), el: h('section', { cls: 'sec' }, h('h2', {}, 'Aaj ke teen jokes'), row) }; return kept.el; /* kept as it is when the page is drawn again */
  }
  function tip() {
    if (!on('tip')) return null; const t = pick(TIPS, 7, 0);
    return h('article', { cls: 'tip' }, h('i', {}, icon('bulb')), h('div', {}, h('small', {}, 'Good to know today'), h('b', {}, t[0]), h('p', {}, t[1]), t[2] && h('small', { cls: 'src' }, 'From: ' + t[2])), send(t[0] + '\n' + t[1], 'Send this on WhatsApp'));
  }

  /* what the first page shows: this person's own choice on this phone */
  const PARTS = [['circle', 'My people', 'The faces closest to you'], ['ways', 'Ways to see the family', 'Tree, wheel, generations, places and more'], ['memory', 'Something to remember', 'An old photo, a story, or somebody to greet'], ['ask', 'One small question', 'What is still missing about the family'], ['quote', 'Thought of the day', 'A simple line, new every day'], ['jokes', 'Three jokes', 'In Hinglish, new every day'], ['tip', 'Good to know', 'One useful fact, new every day'], ['week', 'This week’s question', 'Everyone answers with their own memory']];
  function settings() {
    const again = () => { if (S.tab === 'home') setTab('home', true); }, box = ([k, t, s]) => h('label', { cls: 'check' }, h('input', { type: 'checkbox', checked: on(k), onchange: e => { own(k, e.target.checked ? '' : 'off'); again(); } }), h('span', {}, h('b', {}, t), h('br'), h('small', { cls: 'note' }, s)));
    screen('First page', () => h('div', { cls: 'wrap' }, h('section', { cls: 'sec' }, h('h2', {}, 'The app opens with'), seg([['', 'Home'], ['tree', 'The tree']], own('first'), v => { own('first', v); Back.sync(); })), h('section', { cls: 'sec' }, h('h2', {}, 'Greeting'), seg([['', 'Assalamu alaikum'], ['day', 'Good morning']], own('greet'), v => { own('greet', v); again(); })), h('section', { cls: 'sec' }, h('h2', {}, 'On Home I want to see'), PARTS.map(box)), h('p', { cls: 'note' }, 'This is only for your phone.'), btn('Picture credits', credits, 'small')));
  }
  const credits = () => screen('Picture credits', () => h('div', { cls: 'wrap' }, h('p', { cls: 'note' }, 'The photos with the jokes were made by these people and shared on Flickr under the licence Creative Commons Attribution 2.0. They were cut and made smaller. Found through Open Images.'), h('a', { href: 'https://creativecommons.org/licenses/by/2.0/', target: '_blank', rel: 'noopener noreferrer' }, 'Read the licence'), h('div', { cls: 'list' }, Object.keys(CREDIT).map(k => h('a', { cls: 'item', href: 'https://www.flickr.com/photos/' + CREDIT[k][1], target: '_blank', rel: 'noopener noreferrer' }, h('span', { cls: 't' }, h('b', {}, CREDIT[k][0]), h('small', {}, CREDIT[k][2] || k)))))));
  return { top, circle, ways, memory, met, on, jokes, tip, settings, forget: u => own('met' + u, ''), JOKES, TIPS, QUOTES, CREDIT, joke };
})();
