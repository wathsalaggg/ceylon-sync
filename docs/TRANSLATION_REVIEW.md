# Translation review sheet (Sinhala and Tamil)

Generated 2026-12-10 by `backend/eval/make_translation_review.py` from `frontend/src/i18n/locales/{en,si,ta}.json`. Do not edit by hand; re-run the script:

```
backend/.venv/bin/python backend/eval/make_translation_review.py
```

A phone-friendly and printable copy is in `docs/translation_review.html` (open it in any browser; on a phone the OK / Fix boxes can be filled in and copied into a message).

This is how we check the quality of the language output: automatic checks (below) catch missing, untranslated and broken strings; a native Sinhala speaker and a native Tamil speaker then read every string, most important first, and check that the spoken payslips say the right numbers.

## How to review

- Aim for 15 minutes. Start at the top: the first sections matter most. Stop when time is up and note where you stopped.
- Read only the column for your language (Sinhala or Tamil). English is there so you know the meaning.
- Imagine an older estate worker or small grower reading or hearing each line. Ask yourself:
  - Does it mean the same as the English? (wrong meaning)
  - Would a person say it like this? (unnatural or bookish wording)
  - Is it polite enough for an older worker, but not stiff or official? (formality)
  - In the spoken payslips: do the words say exactly the numbers in the amounts table? (wrong numbers)
  - Would people normally use the English word here, Singlish or Tanglish (for example EPF, kilo, app)? Say so; that is fine.
- How to mark: if a line is fine, tick OK (or write OK). If not, write the better wording in Fix. Write '?' if you are unsure.
- Lines marked NEW were added recently: please always check them.
- When done, fill in the results table at the end (or send the team a photo / the copied notes).

> The Sinhala and Tamil instructions below were machine-written and have not been checked by a native speaker. Please check them too (they are rows I-SI and I-TA in the sheet).

### I-SI: සිංහල උපදෙස් (Sinhala instructions, NEEDS CHECK)

1. විනාඩි 15ක් පමණ ගත කරන්න. උඩ සිට පටන් ගන්න: මුල් කොටස් වඩාත් වැදගත්. කාලය ඉවර වූ විට නැවතුණු තැන සටහන් කරන්න.
2. ඔබේ භාෂාවේ තීරුව (සිංහල) පමණක් කියවන්න. තේරුම දැනගැනීමට ඉංග්‍රීසි දී ඇත.
3. වයසක වතු සේවකයෙක් හෝ කුඩා වතු හිමියෙක් මේ පේළිය කියවනවා හෝ අහනවා යැයි සිතන්න. මෙසේ අසන්න:
4. ඉංග්‍රීසියේ තේරුමම දෙනවාද? (වැරදි තේරුම)
5. සාමාන්‍ය කෙනෙක් මෙහෙම කියනවාද? (අස්වාභාවික හෝ පොත් භාෂාව)
6. වයසක සේවකයෙකුට ප්‍රමාණවත් ගෞරවයක් තිබේද, නමුත් ඕනෑවට වඩා නිල භාෂාවක් නොවේද? (ගෞරවය)
7. කථන වැටුප් පත්‍රිකාවල: වචනවලින් කියන ගණන් මුදල් වගුවේ ඇති ගණන්මද? (වැරදි ගණන්)
8. මෙතැනට ඉංග්‍රීසි වචනය (Singlish, උදා: EPF, කිලෝ, app) සාමාන්‍යයෙන් භාවිතා කරනවා නම් එය සටහන් කරන්න; එය හොඳයි.
9. ලකුණු කරන හැටි: පේළිය හරි නම් OK ලකුණු කරන්න. නැත්නම් Fix තීරුවේ හොඳ වචන ලියන්න. විශ්වාස නැත්නම් '?' ලියන්න.
10. NEW ලෙස සලකුණු කළ පේළි අලුතින් එකතු කළ ඒවා: ඒවා අනිවාර්යයෙන් බලන්න.
11. අවසානයේ ප්‍රතිඵල වගුව පුරවන්න (නැත්නම් කණ්ඩායමට ඡායාරූපයක් / පිටපත් කළ සටහන් යවන්න).

OK? ____  Fix: ________________________________

### I-TA: தமிழ் அறிவுறுத்தல்கள் (Tamil instructions, NEEDS CHECK)

1. சுமார் 15 நிமிடங்கள் செலவிடுங்கள். மேலிருந்து தொடங்குங்கள்: முதல் பகுதிகளே மிக முக்கியம். நேரம் முடிந்ததும் எங்கே நிறுத்தினீர்கள் என்று குறியுங்கள்.
2. உங்கள் மொழியின் நிரலை (தமிழ்) மட்டும் வாசியுங்கள். பொருளைப் புரிந்துகொள்ள ஆங்கிலம் கொடுக்கப்பட்டுள்ளது.
3. வயதான தோட்டத் தொழிலாளி அல்லது சிறு தோட்ட உரிமையாளர் இந்த வரியை வாசிப்பதாக அல்லது கேட்பதாக நினையுங்கள். உங்களையே கேளுங்கள்:
4. ஆங்கிலத்தின் அதே பொருளைத் தருகிறதா? (தவறான பொருள்)
5. சாதாரணமாக ஒருவர் இப்படிப் பேசுவாரா? (இயற்கையற்ற அல்லது புத்தக நடை)
6. வயதான தொழிலாளிக்குப் போதிய மரியாதையுடன் இருக்கிறதா, ஆனால் மிகவும் அலுவலக நடையாக இல்லையா? (மரியாதை)
7. பேசும் சம்பளச் சீட்டுகளில்: சொற்கள் தொகை அட்டவணையில் உள்ள அதே எண்களைச் சொல்கின்றனவா? (தவறான எண்கள்)
8. இங்கே மக்கள் வழக்கமாக ஆங்கிலச் சொல்லைப் பயன்படுத்துவார்களானால் (Tanglish, உதா: EPF, கிலோ, app) குறிப்பிடுங்கள்; அது பரவாயில்லை.
9. குறிக்கும் முறை: வரி சரியானால் OK எனக் குறியுங்கள். இல்லையெனில் Fix நிரலில் சிறந்த சொற்களை எழுதுங்கள். உறுதியில்லையெனில் '?' எழுதுங்கள்.
10. NEW எனக் குறிக்கப்பட்ட வரிகள் புதிதாகச் சேர்க்கப்பட்டவை: அவற்றை எப்போதும் பாருங்கள்.
11. முடிந்ததும் கடைசியில் உள்ள முடிவுகள் அட்டவணையை நிரப்புங்கள் (அல்லது குழுவுக்குப் புகைப்படம் / நகலெடுத்த குறிப்புகளை அனுப்புங்கள்).

OK? ____  Fix: ________________________________

## Automatic checks (problems first)

| Check | Count |
|---|---|
| English keys (rows in this sheet) | 325 |
| Missing or empty in si / ta | 0 / 0 |
| Same as English in si / ta (likely untranslated) | 1 / 1 |
| Placeholder ({{name}}) mismatches in si / ta | 0 / 0 |
| Wrong script (Tamil in si, Sinhala in ta) | 0 |
| Keys in si / ta but not in en | 0 |
| Rows flagged NEW (recently added) | 14 |

- SAME AS ENGLISH (si): `payroll.table.epf` = "EPF (8%)" (not translated?)
- SAME AS ENGLISH (ta): `payroll.table.epf` = "EPF (8%)" (not translated?)

Note: "same as English" ignores the language names (they are meant to be the same everywhere). Brand names such as EPF/ETF inside a translated sentence are not counted.

## Most important strings (check these first)

### 1. First screen: choosing the language

The very first thing every user sees.

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S001 | `languages.si` | සිංහල | සිංහල | සිංහල |  |  |
| S002 | `languages.ta` | தமிழ் | தமிழ் | தமிழ் |  |  |
| S003 | `languages.en` | English | English | English |  |  |
| S004 | `mode.simple` | Simple mode | සරල ක්‍රමය | எளிய முறை |  |  |
| S005 | `mode.advanced` | Full mode | සම්පූර්ණ ක්‍රමය | முழு முறை |  |  |
| S006 | `firstRun.title` | Choose your language | ඔබේ භාෂාව තෝරන්න | உங்கள் மொழியைத் தேர்ந்தெடுக்கவும் |  |  |
| S007 | `firstRun.subtitle` | Tap one | එකක් ඔබන්න | ஒன்றைத் தட்டவும் |  |  |

### 2. Simple mode (what older growers and workers use)

Big buttons and spoken sentences. Most of these are read aloud.

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S008 | `seeya.photo` | Photo of the book | පොතේ ඡායාරූපය | புத்தகத்தின் படம் |  |  |
| S009 | `seeya.pay` | Pay | පඩි | சம்பளம் |  |  |
| S010 | `seeya.ask` | Ask | ප්‍රශ්නයක් අහන්න | கேளுங்கள் |  |  |
| S011 | `seeya.business` | How is my business | මගේ ව්‍යාපාරය කොහොමද | என் வணிகம் எப்படி |  |  |
| S012 | `seeya.welcome` | Hello! What would you like to do? | ආයුබෝවන්! ඔබට කුමක් කරන්නද ඕනෙ? | வணக்கம்! நீங்கள் என்ன செய்ய விரும்புகிறீர்கள்? |  |  |
| S013 | `seeya.listen` | Listen | අහන්න | கேளுங்கள் |  |  |
| S014 | `seeya.back` | Back | ආපසු | பின்செல் |  |  |
| S015 | `seeya.yes` | Yes | ඔව් | ஆம் |  |  |
| S016 | `seeya.no` | No | නැහැ | இல்லை |  |  |
| S017 | `seeya.photoTitle` | Take a photo of today's page | අද පිටුවේ ඡායාරූපයක් ගන්න | இன்றைய பக்கத்தை படம் எடுக்கவும் |  |  |
| S018 | `seeya.takePhoto` | Take photo | ඡායාරූපය ගන්න | படம் எடு |  |  |
| S019 | `seeya.reading` | Reading the page. Please wait… | පිටුව කියවමින්. කරුණාකර රැඳී සිටින්න… | பக்கத்தைப் படிக்கிறது. சற்று காத்திருக்கவும்… |  |  |
| S020 | `seeya.readDone` | I read {{count}} rows. | පේළි {{count}}ක් කියෙව්වා. | {{count}} வரிகளைப் படித்தேன். |  |  |
| S021 | `seeya.needCheck` | {{count}} need your check. | {{count}}ක් ඔබ බලන්න ඕනෙ. | {{count}} வரிகளை நீங்கள் சரிபார்க்க வேண்டும். |  |  |
| S022 | `seeya.allGood` | Everything looks right. | හැම දේම හරි වගේ. | எல்லாம் சரியாக உள்ளது. |  |  |
| S023 | `seeya.isThisRight` | Is this right? | මේක හරිද? | இது சரியா? |  |  |
| S024 | `seeya.typeNumber` | Type the right number | හරි අංකය ලියන්න | சரியான எண்ணை உள்ளிடவும் |  |  |
| S025 | `seeya.save` | Save | සුරකින්න | சேமி |  |  |
| S026 **NEW** | `seeya.saved` | Saved. Pay is ready. | සුරැකුවා. පඩි සූදානම්. | சேமிக்கப்பட்டது. சம்பளம் தயார். |  |  |
| S027 | `seeya.absent` | Absent | නැහැ | வரவில்லை |  |  |
| S028 | `seeya.payTitle` | This month's pay | මේ මාසයේ පඩි | இந்த மாத சம்பளம் |  |  |
| S029 | `seeya.hearPay` | Hear pay | පඩි අහන්න | சம்பளத்தைக் கேள் |  |  |
| S030 | `seeya.netPay` | Take home | අතට ලැබෙන | கைக்கு கிடைப்பது |  |  |
| S031 | `seeya.askTitle` | Ask me anything about your land | ඔබේ ඉඩම ගැන ඕනෑම දෙයක් අහන්න | உங்கள் நிலத்தைப் பற்றி எதையும் கேளுங்கள் |  |  |
| S032 | `seeya.tapToSpeak` | Tap and speak | ඔබලා කතා කරන්න | தட்டி பேசுங்கள் |  |  |
| S033 | `seeya.listening` | Listening… tap again when done | අහගෙන ඉන්නවා… ඉවර වුණාම ආයෙ ඔබන්න | கேட்கிறேன்… முடிந்ததும் மீண்டும் தட்டவும் |  |  |
| S034 | `seeya.thinking` | Thinking… | හිතනවා… | யோசிக்கிறேன்… |  |  |
| S035 | `seeya.q1` | Who picked the most this month? | මේ මාසේ වැඩියෙන්ම දළු කැඩුවේ කවුද? | இந்த மாதம் அதிகம் பறித்தவர் யார்? |  |  |
| S036 | `seeya.q2` | How much money is left this month? | මේ මාසේ කොච්චර සල්ලි ඉතුරුද? | இந்த மாதம் எவ்வளவு பணம் மீதம்? |  |  |
| S037 | `seeya.q3` | Which buyer has not paid? | සල්ලි නොගෙවපු ගැනුම්කරු කවුද? | பணம் செலுத்தாத வாங்குபவர் யார்? |  |  |
| S038 | `seeya.businessTitle` | How is my business | මගේ ව්‍යාපාරය කොහොමද | என் வணிகம் எப்படி |  |  |
| S039 | `seeya.moneyIn` | Money in | ලැබුණු මුදල් | வந்த பணம் |  |  |
| S040 | `seeya.moneyOut` | Money out | වියදම් වූ මුදල් | சென்ற பணம் |  |  |
| S041 | `seeya.leftOver` | Left over | ඉතිරි | மீதம் |  |  |
| S042 | `seeya.nextMonth` | Next month (estimate) | ලබන මාසය (ඇස්තමේන්තුව) | அடுத்த மாதம் (மதிப்பீடு) |  |  |
| S043 | `seeya.between` | between {{low}} and {{high}} | {{low}} සහ {{high}} අතර | {{low}} முதல் {{high}} வரை |  |  |
| S044 | `seeya.thingsToKnow` | 3 things to know | දැනගත යුතු දේවල් 3ක් | தெரிந்துகொள்ள வேண்டிய 3 விஷயங்கள் |  |  |
| S045 | `seeya.error` | Something went wrong. Please try again. | යමක් වැරදුණා. ආයෙ උත්සාහ කරන්න. | ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும். |  |  |
| S046 | `seeya.loading` | Loading… | පූරණය වෙමින්… | ஏற்றுகிறது… |  |  |
| S047 | `seeya.rupees` | rupees | රුපියල් | ரூபாய் |  |  |
| S048 | `seeya.rowSay` | {{name}}, {{kg}} kilos. Is this right? | {{name}}. කිලෝ {{kg}}. මේක හරිද? | {{name}}. {{kg}} கிலோ. இது சரியா? |  |  |
| S049 | `seeya.rowAbsent` | {{name}}, absent. Is this right? | {{name}}. වැඩට ආවේ නැහැ. මේක හරිද? | {{name}}. வேலைக்கு வரவில்லை. இது சரியா? |  |  |
| S050 | `seeya.rowGrade` | Grade {{grade}} | ශ්‍රේණිය {{grade}} | தரம் {{grade}} |  |  |
| S051 | `seeya.rowOf` | {{n}} of {{total}} | {{n}} / {{total}} | {{n}} / {{total}} |  |  |
| S052 | `seeya.whatKg` | Tap the right number of kilos | හරි කිලෝ ගණන ඔබන්න | சரியான கிலோ எண்ணை அழுத்துங்கள் |  |  |
| S053 | `seeya.markAbsent` | Absent | වැඩට ආවේ නැහැ | வேலைக்கு வரவில்லை |  |  |
| S054 | `seeya.clear` | Clear | මකන්න | அழி |  |  |
| S055 | `seeya.again` | Take again | නැවත ගන්න | மீண்டும் எடுங்கள் |  |  |
| S056 | `seeya.seePay` | See the pay | පඩි බලන්න | சம்பளத்தைப் பாருங்கள் |  |  |
| S057 | `seeya.checkDone` | Every row is checked. | හැම පේළියක්ම බැලුවා. | எல்லா வரிகளும் சரிபார்க்கப்பட்டன. |  |  |
| S058 | `seeya.payLine` | {{name}} takes home {{amount}}. | {{name}}ට අතට ලැබෙන්නේ {{amount}}. | {{name}} கைக்கு கிடைப்பது {{amount}}. |  |  |
| S059 | `seeya.payTotal` | Total take-home pay for {{count}} workers is {{amount}}. | වැඩකරුවන් {{count}} දෙනාට අතට ලැබෙන මුළු පඩි {{amount}}. | {{count}} தொழிலாளர்களுக்கு கைக்கு கிடைக்கும் மொத்த சம்பளம் {{amount}}. |  |  |
| S060 | `seeya.moneySay` | This month {{in}} came in, {{out}} went out, and {{left}} is left over. | මේ මාසේ ලැබුණේ {{in}}. වියදම් වුණේ {{out}}. ඉතිරි {{left}}. | இந்த மாதம் வந்தது {{in}}. செலவானது {{out}}. மீதி {{left}}. |  |  |
| S061 | `seeya.forecastSay` | Next month, the left over may be between {{low}} and {{high}}. This is only an estimate. | ලබන මාසේ ඉතිරිය {{low}} සහ {{high}} අතර වෙන්න පුළුවන්. මේක ඇස්තමේන්තුවක් විතරයි. | அடுத்த மாதம் மீதி {{low}} முதல் {{high}} வரை இருக்கலாம். இது ஒரு மதிப்பீடு மட்டுமே. |  |  |
| S062 | `seeya.youAsked` | You asked | ඔබ ඇහුවේ | நீங்கள் கேட்டது |  |  |
| S063 | `seeya.micBlocked` | Please allow the microphone | කරුණාකර මයික්‍රෆෝනයට අවසර දෙන්න | தயவுசெய்து மைக்ரோஃபோனுக்கு அனுமதி கொடுங்கள் |  |  |
| S064 | `seeya.orTap` | Or tap a question | නැත්නම් ප්‍රශ්නයක් ඔබන්න | அல்லது ஒரு கேள்வியை அழுத்துங்கள் |  |  |
| S065 | `seeya.sayAgain` | Say it again | ආයෙ අහන්න | மீண்டும் கேளுங்கள் |  |  |
| S066 | `seeya.language` | Language | භාෂාව | மொழி |  |  |
| S067 | `seeya.demoNote` | This is demo data | මේවා උදාහරණ දත්ත | இவை மாதிரித் தரவு |  |  |
| S068 | `seeya.workers` | workers | වැඩකරුවන් | தொழிலாளர்கள் |  |  |
| S069 | `seeya.morning` | Good morning | සුබ උදෑසනක් | காலை வணக்கம் |  |  |
| S070 | `seeya.afternoon` | Good afternoon | සුබ දහවලක් | மதிய வணக்கம் |  |  |
| S071 | `seeya.evening` | Good evening | සුබ සන්ධ්‍යාවක් | மாலை வணக்கம் |  |  |
| S072 | `seeya.whatToday` | What would you like to do today? | අද මොකද කරන්න ඕනේ? | இன்று என்ன செய்ய வேண்டும்? |  |  |
| S073 | `seeya.photoHint` | Read today's checkroll page | අද චෙක්රෝල් පිටුව කියවන්න | இன்றைய செக்ரோல் பக்கத்தைப் படிக்க |  |  |
| S074 | `seeya.payHint` | Each worker's pay, read aloud | සෑම සේවකයෙකුගේම පඩිය, හඬින් | ஒவ்வொரு தொழிலாளரின் சம்பளம், குரலில் |  |  |
| S075 | `seeya.askHint` | Ask by voice, in your own words | ඔබේම වචනවලින් හඬින් අහන්න | உங்கள் சொந்த வார்த்தைகளில் குரலில் கேளுங்கள் |  |  |
| S076 | `seeya.businessHint` | Money in, money out, what's left | ලැබුණු මුදල, වියදම, ඉතිරිය | வந்த பணம், போன பணம், மீதி |  |  |
| S077 | `seeya.photoCaption` | Hill country, early morning | කඳුකරය, අලුයම | மலைநாடு, அதிகாலை |  |  |
| S078 | `seeya.receiptTitle` | Estate account | වතු ගිණුම | தோட்டக் கணக்கு |  |  |

### 3. Payslip and payroll words

Workers hear and see these about their own pay.

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S079 | `payroll.title` | Estate Payroll | වතු වැටුප් ලේඛනය | தோட்டச் சம்பளப் பட்டியல் |  |  |
| S080 | `payroll.subtitle` | Deterministic statutory EPF/ETF and wages computed strictly in integer cents | ශතවලින් නිරවද්‍යව ගණනය කරන ලද නීත්‍යානුකූල EPF/ETF සහ වැටුප් | முழு சதங்களில் துல்லியமாக கணக்கிடப்பட்ட சட்டப்பூர்வ EPF/ETF மற்றும் சம்பளங்கள் |  |  |
| S081 | `payroll.loadDemo` | Load Demo Estate Payroll | ආදර්ශ වතු වැටුප් පූරණය කරන්න | மாதிரி தோட்டச் சம்பளப் பட்டியலை ஏற்று |  |  |
| S082 | `payroll.loadingDemo` | Loading demo estate data... | ආදර්ශ දත්ත පූරණය වෙමින් පවතී... | மாதிரித் தரவு ஏற்றப்படுகிறது... |  |  |
| S083 | `payroll.summary.workers` | Workers | සේවක සංඛ්‍යාව | தொழிலாளர்கள் |  |  |
| S084 | `payroll.summary.daysWorked` | Days Worked | සේවා දින | வேலை நாட்கள் |  |  |
| S085 | `payroll.summary.leafPlucked` | Total Leaf Plucked | මුළු දළු (කිලෝ) | மொத்தக் கொழுந்து (கிலோ) |  |  |
| S086 | `payroll.summary.gross` | Gross Earnings | මුළු දළ ආදායම | மொத்தச் சம்பளம் |  |  |
| S087 | `payroll.summary.epfEmployee` | EPF Employee (8%) | සේවක EPF (8%) | ஊழியர் EPF (8%) |  |  |
| S088 | `payroll.summary.epfEmployer` | EPF Employer (12%) | සේවායෝජක EPF (12%) | முதலாளி EPF (12%) |  |  |
| S089 | `payroll.summary.etf` | ETF (3%) | සේවායෝජක ETF (3%) | முதலாளி ETF (3%) |  |  |
| S090 | `payroll.summary.advances` | Advances Deducted | අත්තිකාරම් අඩුකිරීම් | முற்பணப் பிடித்தம் |  |  |
| S091 | `payroll.summary.netPayable` | Net Payable | ගෙවිය යුතු ශුද්ධ වැටුප | செலுத்த வேண்டிய நிகரச் சம்பளம் |  |  |
| S092 | `payroll.table.worker` | Worker | සේවකයා | தொழிலாளி |  |  |
| S093 | `payroll.table.days` | Days | දින | நாட்கள் |  |  |
| S094 | `payroll.table.leaf` | Leaf (kg) | දළු (කිලෝ) | கொழுந்து (கிலோ) |  |  |
| S095 | `payroll.table.basic` | Basic Wage | මූලික වැටුප | அடிப்படை சம்பளம் |  |  |
| S096 | `payroll.table.overKilo` | Over-kilo Pay | අමතර දළු මුදල | மேலதிகக் கொழுந்துப் பணம் |  |  |
| S097 | `payroll.table.allowance` | Allowance | දීමනා | கொடுப்பனவு |  |  |
| S098 | `payroll.table.gross` | Gross | දළ වැටුප | மொத்தத் தொகை |  |  |
| S099 | `payroll.table.epf` | EPF (8%) | EPF (8%) | EPF (8%) |  |  |
| S100 | `payroll.table.advances` | Advance | අත්තිකාරම් | முற்பணம் |  |  |
| S101 | `payroll.table.net` | Net Pay | ශුද්ධ වැටුප | நிகரச் சம்பளம் |  |  |
| S102 | `payroll.table.actions` | Audio & Breakdown | හඬ හා විස්තරය | குரல் & விவரம் |  |  |
| S103 | `payroll.table.playAudio` | Play Payslip | වැටුප අසන්න | சம்பளத்தைக் கேள் |  |  |
| S104 | `payroll.table.playingAudio` | Playing... | වාදනය වේ... | ஒலிக்கிறது... |  |  |
| S105 | `payroll.table.audioLanguage` | Voice Language | හඬ භාෂාව | குரல் மொழி |  |  |
| S106 | `payroll.table.breakdown` | Breakdown | විස්තරය | விவரம் |  |  |
| S107 | `payroll.table.carriedForward` | Advance Carried Forward | ඉදිරියට ගෙන ගිය අත්තිකාරම් | முன்னெடுத்துச் செல்லப்பட்ட முற்பணம் |  |  |
| S108 | `payroll.emptyNotice` | No payroll calculated yet. You can load demo estate data or process a checkroll in Snap & Review. | තවමත් වැටුප් සකසා නැත. ඔබට ආදර්ශ දත්ත පූරණය කිරීමට හෝ සමාලෝචනය මගින් චෙක්රෝල් එකතු කිරීමට හැකිය. | இன்னும் சம்பளம் கணக்கிடப்படவில்லை. நீங்கள் மாதிரித் தரவை ஏற்றலாம் அல்லது படம் எடுத்து சரிபார்த்தல் பகுதியில் செக்ரோலைச் சேர்க்கலாம். |  |  |
| S109 | `payroll.breakdownTitle` | Payslip Itemized Breakdown | වැටුප් පත්‍රිකාවේ විස්තරාත්මක වාර්තාව | சம்பளப் பட்டியலின் விரிவான விளக்கம் |  |  |
| S110 | `payroll.close` | Close | වසන්න | மூடு |  |  |
| S111 | `payroll.errorLoad` | Could not load the payroll. Please try again. | වැටුප් ලේඛනය පූරණය කළ නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න. | சம்பளப் பட்டியலை ஏற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும். |  |  |
| S112 | `payroll.errorAudio` | Could not play this payslip. Please try again. | මෙම වැටුප් පත්‍රිකාව වාදනය කළ නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න. | இந்தச் சம்பளச் சீட்டை இயக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும். |  |  |
| S113 | `cinnamon.title` | Cinnamon payroll | කුරුඳු පඩි ලැයිස්තුව | கறுவா சம்பளப் பட்டியல் |  |  |
| S114 | `cinnamon.subtitle` | Peelers are paid by grade, or by a share of the sale. Choose how your land pays. | කුරුඳු පොතු ගලවන්නන්ට ශ්‍රේණිය අනුව හෝ විකුණුම් කොටසක් ලෙස ගෙවයි. ඔබේ ඉඩමේ ක්‍රමය තෝරන්න. | உரிப்பவர்களுக்கு தரத்தின்படி அல்லது விற்பனையின் பங்காக வழங்கப்படுகிறது. உங்கள் நிலத்தின் முறையைத் தேர்ந்தெடுக்கவும். |  |  |
| S115 | `cinnamon.pieceRate` | Pay per kg by grade | ශ්‍රේණිය අනුව කිලෝවකට ගෙවීම | தரத்தின்படி கிலோவுக்கு கட்டணம் |  |  |
| S116 | `cinnamon.share` | Share of sale | විකුණුම් කොටස | விற்பனைப் பங்கு |  |  |
| S117 | `cinnamon.totalKg` | Total cinnamon | මුළු කුරුඳු | மொத்த கறுவா |  |  |
| S118 | `cinnamon.gross` | Total pay | මුළු පඩි | மொத்த சம்பளம் |  |  |
| S119 | `cinnamon.net` | Take home | අතට ලැබෙන | கைக்கு கிடைப்பது |  |  |
| S120 | `cinnamon.peeler` | Peeler | පොතු ගලවන්නා | உரிப்பவர் |  |  |
| S121 | `cinnamon.grades` | Grades | ශ්‍රේණි | தரங்கள் |  |  |
| S122 **NEW** | `cinnamon.needsReview` | {{count}} payslips have a grade with no rate set | පඩිපත් {{count}}ක ගාස්තුවක් නැති ශ්‍රේණියක් තිබේ | {{count}} சம்பளச் சீட்டுகளில் கட்டணம் அமைக்கப்படாத தரம் உள்ளது |  |  |
| S123 | `cinnamon.days` | Days | දින | நாட்கள் |  |  |
| S124 | `cinnamon.showDemo` | Show the demo land | ආදර්ශ ඉඩම පෙන්වන්න | மாதிரி நிலத்தைக் காட்டு |  |  |

### 4. Voice questions and answers

The 'Talk to your estate' screen: what the assistant says and asks.

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S125 | `talk.title` | Talk to Your Estate | ඔබේ වතුයාය සමඟ කතාබස් කරන්න | உங்கள் தோட்டத்துடன் பேசுங்கள் |  |  |
| S126 | `talk.subtitle` | Ask operational questions by voice in Sinhala, Tamil, English, or Singlish. | සිංහල, දෙමළ, ඉංග්‍රීසි හෝ සිංග්ලිෂ් භාෂාවෙන් හඬ මගින් මෙහෙයුම් ප්‍රශ්න විමසන්න. | தமிழ், சிங்களம், ஆங்கிலம் அல்லது தங்கிலீஷ் மூலம் குரல்வழியாகக் கேள்விகளைக் கேளுங்கள். |  |  |
| S127 | `talk.recordButton` | Tap to Speak | කතා කිරීමට ස්පර්ශ කරන්න | பேசத் தொடங்குங்கள் |  |  |
| S128 | `talk.recording` | Listening... Tap to Stop | සවන් දෙමින් පවතී... නැවැත්වීමට ස්පර්ශ කරන්න | கேட்கிறது... நிறுத்த அழுத்தவும் |  |  |
| S129 | `talk.processing` | Processing with Gemini Agent & Tools... | Gemini ඒජන්තයා සහ දත්ත මගින් සකසමින් පවතී... | Gemini முகவர் மற்றும் கருவிகள் மூலம் பகுப்பாய்வு செய்யப்படுகிறது... |  |  |
| S130 | `talk.typePrompt` | Or type an operational question... | හෝ මෙහෙයුම් ප්‍රශ්නයක් ටයිප් කරන්න... | அல்லது கேள்வியைத் தட்டச்சு செய்யவும்... |  |  |
| S131 | `talk.send` | Ask | විමසන්න | கேளுங்கள் |  |  |
| S132 | `talk.transcriptLabel` | You asked | ඔබ ඇසූ ප්‍රශ්නය | நீங்கள் கேட்டது |  |  |
| S133 | `talk.answerLabel` | Estate Assistant | වතු සහයක | தோட்ட உதவியாளர் |  |  |
| S134 | `talk.toolCallsTitle` | Numbers came from (Tool Transparency) | සංඛ්‍යා ලබාගත් දත්ත මූලාශ්‍ර (විනිවිදභාවය) | எண்கள் பெறப்பட்ட தரவு மூலங்கள் (வெளிப்படைத்தன்மை) |  |  |
| S135 | `talk.checkedBadge` | Checked against your records | ඔබේ වාර්තා සමඟ පරීක්ෂා කළා | உங்கள் பதிவுகளுடன் சரிபார்க்கப்பட்டது |  |  |
| S136 | `talk.uncheckedBadge` | Could not check against your records | ඔබේ වාර්තා සමඟ පරීක්ෂා කළ නොහැකි විය | உங்கள் பதிவுகளுடன் சரிபார்க்க முடியவில்லை |  |  |
| S137 | `talk.playAgain` | Listen to Answer | පිළිතුර අසන්න | பதிலைக் கேளுங்கள் |  |  |
| S138 | `talk.sampleQuestionsTitle` | Try asking: | මෙම ප්‍රශ්න අසා බලන්න: | முயற்சித்துப் பாருங்கள்: |  |  |
| S139 | `talk.sampleQ1` | Who plucked the most leaf this month? | මේ මාසයේ වැඩිපුරම තේ දළු නෙළුවේ කවුද? | இந்த மாதம் அதிக கொழுந்து பறித்தவர் யார்? |  |  |
| S140 | `talk.sampleQ2` | Which workers took cash advances? | අත්තිකාරම් ලබාගත් සේවකයින් කවුද? | முன்பணம் பெற்ற தொழிலாளர்கள் யார்? |  |  |
| S141 | `talk.sampleQ3` | What is the total leaf harvest and best day? | මුළු දළු අස්වැන්න සහ හොඳම දිනය කුමක්ද? | மொத்த கொழுந்து அறுவடை மற்றும் சிறந்த நாள் எது? |  |  |
| S142 | `talk.errorMic` | Microphone permission is required to speak. | කතා කිරීමට මයික්‍රෆෝන අවසරය අවශ්‍ය වේ. | பேசுவதற்கு மைக்ரோஃபோன் அனுமதி தேவைப்படுகிறது. |  |  |
| S143 | `talk.errorVoice` | Failed to process question. Please try again. | ප්‍රශ්නය සැකසීමට නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න. | கேள்வியை இயக்க முடியவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும். |  |  |

### 5. Other strings about money

Anything else that talks about rupees, pay, losses or prices.

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S144 | `app.description` | Photograph the paper checkroll book, run payroll, let every worker hear their payslip in Tamil or Sinhala, and ask your estate questions by voice. | චෙක්රෝල් පොත ඡායාරූපගත කරන්න, වැටුප් සකසන්න, සෑම සේවකයෙකුටම තමන්ගේ වැටුප් විස්තරය දෙමළ හෝ සිංහල භාෂාවෙන් අසන්නට සලස්වන්න, සහ ඔබේ වතුයායෙන් හඬ මගින් විමසන්න. | செக்ரோல் புத்தகத்தைப் புகைப்படம் எடுங்கள், சம்பளப் பட்டியலைத் தயாரிக்கவும், ஒவ்வொரு தொழிலாளியும் தங்கள் சம்பள விபரத்தை தமிழ் அல்லது சிங்களத்தில் கேட்கச் செய்யவும், உங்கள் தோட்டத்திடம் குரல்வழியாகக் கேள்விகளைக் கேளுங்கள். |  |  |
| S145 | `nav.payroll` | Payroll | වැටුප් ලේඛනය | சம்பளப் பட்டியல் |  |  |
| S146 | `features.payrollTitle` | Payroll Engine | වැටුප් එන්ජිම | சம்பளக் கணிப்புப் பொறிமுறை |  |  |
| S147 | `features.payrollDesc` | Deterministic statutory EPF/ETF and wage math in integer cents | ශතවලින් ගණනය කෙරෙන නීත්‍යානුකූල EPF/ETF හා නිශ්චිත වැටුප් ගණනය | முழு சதங்களில் துல்லியமான சட்டப்பூர்வ EPF/ETF மற்றும் சம்பளக் கணிப்பு |  |  |
| S148 | `features.voiceTitle` | Spoken Payslips | කථන වැටුප් පත්‍රිකා | பேசும் சம்பளப் பட்டியல்கள் |  |  |
| S149 | `features.voiceDesc` | Clear audio payslip breakdown in Tamil & Sinhala | දෙමළ සහ සිංහලෙන් පැහැදිලි ශ්‍රව්‍ය වැටුප් විස්තර | தமிழ் மற்றும் சிங்களத்தில் தெளிவான குரல்வழிச் சம்பள விவரம் |  |  |
| S150 | `review.subtitle` | Upload or snap a checkroll page. Review and confirm flagged cells before calculating payroll. | චෙක්රෝල් පිටුවේ ඡායාරූපයක් එක් කරන්න. වැටුප් ගණනයට පෙර සලකුණු කළ දත්ත පරීක්ෂා කර තහවුරු කරන්න. | செக்ரோல் பக்கத்தைப் படம் எடுங்கள். சம்பளத்தைக் கணக்கிடுவதற்கு முன் சரிபார்க்க வேண்டிய செல்களை உறுதிப்படுத்தவும். |  |  |
| S151 **NEW** | `review.pendingReviewNotice` | {{count}} flagged item(s) require human review before sending to payroll. | වැටුප් ලේඛනය සැකසීමට පෙර සටහන් {{count}}ක් පරිශීලක සමාලෝචනය අවශ්‍යයි. | சம்பளம் கணக்கிடுவதற்கு முன் {{count}} வரிசைகள் மனித சரிபார்ப்புக்கு உட்படுத்தப்பட வேண்டும். |  |  |
| S152 **NEW** | `review.allReviewedNotice` | All items verified! Ready to compute payroll. | සියලුම සටහන් තහවුරු කරන ලදී! වැටුප් ගණනය කිරීමට සූදානම්. | அனைத்து வரிசைகளும் சரிபார்க்கப்பட்டன! சம்பளம் கணக்கிடத் தயார். |  |  |
| S153 | `review.confirmButton` | Confirm All & Send to Payroll | සියල්ල තහවුරු කර වැටුප් ගණනය කරන්න | அனைத்தையும் உறுதிசெய்து சம்பளம் கணக்கிடு |  |  |
| S154 | `review.errorPayroll` | Could not work out the payroll. Please try again. | වැටුප් ගණනය කළ නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න. | சம்பளத்தைக் கணக்கிட முடியவில்லை. மீண்டும் முயற்சிக்கவும். |  |  |
| S155 | `review.processing` | Working out the payroll… | වැටුප් ගණනය කරමින්… | சம்பளம் கணக்கிடப்படுகிறது… |  |  |
| S156 | `factory.title` | Factory Payment Slip Reconciliation | තේ කර්මාන්තශාලා ලදුපත් සැසඳීම | தேயிலை தொழிற்சாலை ரசீது சரிபார்ப்பு |  |  |
| S157 | `factory.estimatedLoss` | Estimated Financial Loss | ඇස්තමේන්තුගත මූල්‍ය පාඩුව | மதிப்பிடப்பட்ட நிதி இழப்பு |  |  |
| S158 | `factory.toleranceNote` | Tolerance: ±0.5 kg moisture loss permitted per day | ඉවසිය හැකි සීමාව: දිනකට තෙතමනය අඩුවීම ±0.5 kg | ஈரப்பதம் குறைவு சகிப்புத்தன்மை: ஒரு நாளைக்கு ±0.5 kg |  |  |
| S159 | `factory.table.rate` | Factory Rate | කිලෝවක මිල | கிலோ விலை |  |  |
| S160 | `factory.table.loss` | Estimated Loss | ඇස්තමේන්තුගත පාඩුව | மதிப்பிடப்பட்ட இழப்பு |  |  |
| S161 **NEW** | `factory.provisionalNotice` | {{count}} slip row(s) need checking: the loss figure is provisional. | ලදුපත් පේළි {{count}} ක් පරීක්ෂා කළ යුතුයි: පාඩුවේ මුදල තවම තාවකාලිකයි. | {{count}} சீட்டு வரிகளைச் சரிபார்க்க வேண்டும்: இழப்புத் தொகை இன்னும் தற்காலிகமானது. |  |  |
| S162 **NEW** | `factory.provisionalHint` | These rows were hard to read on the slip photo. Check them against the paper slip before you raise the loss with the factory. | මෙම පේළි ලදුපත් ඡායාරූපයෙන් පැහැදිලිව කියවීමට අපහසු විය. කර්මාන්තශාලාවට පාඩුව ගැන කීමට පෙර, කඩදාසි ලදුපත සමඟ ඒවා සසඳා බලන්න. | இந்த வரிகளைச் சீட்டுப் புகைப்படத்தில் தெளிவாகப் படிக்க முடியவில்லை. தொழிற்சாலையிடம் இழப்பைப் பற்றிப் பேசுவதற்கு முன், அவற்றைக் காகிதச் சீட்டுடன் ஒப்பிட்டுப் பாருங்கள். |  |  |
| S163 | `business.subtitle` | Money, buyers, harvest and next month's estimate. Every number is calculated by code. | මුදල්, ගැනුම්කරුවන්, අස්වැන්න සහ ලබන මාසයේ ඇස්තමේන්තුව. සෑම අංකයක්ම ගණනය කරන්නේ කේතයෙනි. | பணம், வாங்குபவர்கள், அறுவடை மற்றும் அடுத்த மாத மதிப்பீடு. ஒவ்வொரு எண்ணும் நிரலால் கணக்கிடப்படுகிறது. |  |  |
| S164 | `business.moneyFlow` | Money flow | මුදල් ගලායාම | பணப் புழக்கம் |  |  |
| S165 | `business.owes` | Owes | ගෙවිය යුතු | செலுத்த வேண்டியது |  |  |
| S166 | `business.bestPrice` | Best price per kg | කිලෝවකට හොඳම මිල | ஒரு கிலோவுக்கு சிறந்த விலை |  |  |
| S167 | `business.income` | Income | ආදායම | வருமானம் |  |  |
| S168 | `business.costs` | Costs | වියදම් | செலவுகள் |  |  |
| S169 | `business.leftOver` | Left over | ඉතිරි | மீதம் |  |  |
| S170 | `business.buyersOwe` | Buyers still owe | ගැනුම්කරුවන් තවම ගෙවිය යුතු | வாங்குபவர்கள் இன்னும் செலுத்த வேண்டியது |  |  |
| S171 | `hero.takeHome` | Take home | අතට ලැබෙන මුදල | கைக்குக் கிடைப்பது |  |  |
| S172 | `hero.p2` | Code does every rupee of maths | සෑම රුපියලකම ගණනය කේතය කරයි | ஒவ்வொரு ரூபாய்க் கணக்கையும் நிரல் செய்கிறது |  |  |
| S173 | `hero.stepsTitle` | From paper book to payslip | කඩදාසි පොතේ සිට වැටුප් පත්‍රිකාව දක්වා | காகிதப் புத்தகத்திலிருந்து சம்பளச் சீட்டு வரை |  |  |
| S174 | `hero.s3` | Pay and hear payslips | වැටුප් ගෙවා පත්‍රිකා අසන්න | சம்பளம் வழங்கிச் சீட்டுகளைக் கேளுங்கள் |  |  |
| S175 | `timer.title` | Photo to payroll in {{time}} | ඡායාරූපයේ සිට වැටුප් දක්වා {{time}} | புகைப்படத்திலிருந்து சம்பளம் வரை {{time}} |  |  |
| S176 | `market.infoOnly` | Information only, not used in your payroll. | තොරතුරු සඳහා පමණි, ඔබේ වැටුප් ගණනයට භාවිත නොකෙරේ. | தகவலுக்கு மட்டுமே, உங்கள் சம்பளக் கணக்கில் பயன்படுத்தப்படாது. |  |  |

## Spoken payslip samples (check the numbers)

When Gemini's wording fails the number check, the app speaks these fixed templates (`get_deterministic_explanation` in `backend/app/ai/payslip_voice.py`). The amounts on the left were computed by the payroll code. Check that the sentence says every amount, the same number, and nothing else; and that it sounds right when read aloud. 'Machine check' is the app's own automatic number check. Worker names are spoken in the script they are stored in, so a Tamil name can appear inside a Sinhala sentence (and the other way round): say if that would confuse the listener.

### P1: කුමාර බණ්ඩාර (W001)

| Amount | Computed |
|---|---|
| Days worked | 26 |
| Tea leaf plucked | 580.1 kg |
| Basic wage | Rs. 35,100 |
| Over-kilo pay (extra leaf) | Rs. 8,968 |
| Attendance allowance | Rs. 5,200 |
| Gross (total before deductions) | Rs. 49,268 |
| EPF taken from worker (8%) | Rs. 2,808 |
| Advance taken back | Rs. 3,000 |
| Take-home (net) pay | Rs. 43,460 |

**P1-SI සිංහල (Sinhala)** (machine check: all amounts present)

> ආයුබෝවන් කුමාර බණ්ඩාර. මේ මාසයේ ඔබ දින 26ක් සේවය කර තේ දළු කිලෝ 580.1ක් නෙළා ඇත. ඔබගේ මූලික වැටුප රුපියල් 35,100කි. අමතර දළු දීමනාව රුපියල් 8,968කි. පැමිණීමේ දීමනාව රුපියල් 5,200කි. මුළු දළ ආදායම රුපියල් 49,268කි. සේවක EPF අරමුදල සඳහා රුපියල් 2,808ක් අඩු කර ඇත. ලබාගත් අත්තිකාරම් මුදල් රුපියල් 3,000ක් අඩු කර ඇත. ඒ අනුව ඔබගේ ශුද්ධ වැටුප රුපියල් 43,460කි. ඔබට ස්තූතියි!

Numbers right? ____  Sounds natural? ____  Fix: ______________________________

**P1-TA தமிழ் (Tamil)** (machine check: all amounts present)

> வணக்கம் කුමාර බණ්ඩාර. இந்த மாதம் நீங்கள் 26 நாட்கள் வேலை செய்து 580.1 கிலோ கொழுந்து பறித்துள்ளீர்கள். உங்கள் அடிப்படை சம்பளம் ரூபா 35,100. மேலதிக கொழுந்து கொடுப்பனவு ரூபா 8,968. வருகை கொடுப்பனவு ரூபா 5,200. மொத்த சம்பளம் ரூபா 49,268. ஊழியர் EPF பிடித்தம் ரூபா 2,808. முற்பணம் பிடித்தம் ரூபா 3,000. உங்கள் நிகர சம்பளம் ரூபா 43,460. நன்றி!

Numbers right? ____  Sounds natural? ____  Fix: ______________________________

### P2: செல்வகுமார் ராமசாமி (W007)

| Amount | Computed |
|---|---|
| Days worked | 26 |
| Tea leaf plucked | 653.4 kg |
| Basic wage | Rs. 35,100 |
| Over-kilo pay (extra leaf) | Rs. 14,832 |
| Attendance allowance | Rs. 5,200 |
| Gross (total before deductions) | Rs. 55,132 |
| EPF taken from worker (8%) | Rs. 2,808 |
| Advance taken back | Rs. 6,000 |
| Take-home (net) pay | Rs. 46,324 |

**P2-SI සිංහල (Sinhala)** (machine check: all amounts present)

> ආයුබෝවන් செல்வகுமார் ராமசாமி. මේ මාසයේ ඔබ දින 26ක් සේවය කර තේ දළු කිලෝ 653.4ක් නෙළා ඇත. ඔබගේ මූලික වැටුප රුපියල් 35,100කි. අමතර දළු දීමනාව රුපියල් 14,832කි. පැමිණීමේ දීමනාව රුපියල් 5,200කි. මුළු දළ ආදායම රුපියල් 55,132කි. සේවක EPF අරමුදල සඳහා රුපියල් 2,808ක් අඩු කර ඇත. ලබාගත් අත්තිකාරම් මුදල් රුපියල් 6,000ක් අඩු කර ඇත. ඒ අනුව ඔබගේ ශුද්ධ වැටුප රුපියල් 46,324කි. ඔබට ස්තූතියි!

Numbers right? ____  Sounds natural? ____  Fix: ______________________________

**P2-TA தமிழ் (Tamil)** (machine check: all amounts present)

> வணக்கம் செல்வகுமார் ராமசாமி. இந்த மாதம் நீங்கள் 26 நாட்கள் வேலை செய்து 653.4 கிலோ கொழுந்து பறித்துள்ளீர்கள். உங்கள் அடிப்படை சம்பளம் ரூபா 35,100. மேலதிக கொழுந்து கொடுப்பனவு ரூபா 14,832. வருகை கொடுப்பனவு ரூபா 5,200. மொத்த சம்பளம் ரூபா 55,132. ஊழியர் EPF பிடித்தம் ரூபா 2,808. முற்பணம் பிடித்தம் ரூபா 6,000. உங்கள் நிகர சம்பளம் ரூபா 46,324. நன்றி!

Numbers right? ____  Sounds natural? ____  Fix: ______________________________

## All other strings, by screen

### Other screens: app

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S177 | `app.title` | Ceylon Sync | සීලෝන් සින්ක් | சிலோன் சிங்க் |  |  |
| S178 | `app.tagline` | Voice-first AI estate office for Sri Lankan tea and cinnamon growers | ලංකාවේ තේ සහ කුරුඳු වගාකරුවන් සඳහා හඬ මුල්කරගත් AI වතු කාර්යාලය | இலங்கைத் தேயிலை மற்றும் கறுவா விவசாயிகளுக்கான குரல்வழி AI அலுவலகம் |  |  |
| S179 | `app.badge` | DevFest Sri Lanka 2026 • AI Kasthiram (Track 4: Future of Work) | ඩෙව්ෆෙස්ට් ශ්‍රී ලංකා 2026 • AI කස්තිරම් (තේමාව 4: වැඩලෝකයේ අනාගතය) | டெவ்பெஸ்ட் இலங்கை 2026 • AI கஸ்திரம் (பிரிவு 4: வேலையின் எதிர்காலம்) |  |  |
| S180 | `app.footer` | Built by Team Zen • AI reads and talks; code does the math | Team Zen විසින් නිර්මාණය කරන ලදී • AI කියවයි සහ කතා කරයි; කේතය ගණනය කරයි | Team Zen ஆல் உருவாக்கப்பட்டது • AI வாசிக்கிறது மற்றும் பேசுகிறது; நிரல் கணக்கிடுகிறது |  |  |
| S181 | `app.language` | Language | භාෂාව | மொழி |  |  |
| S182 | `app.selectLanguage` | Select Language | භාෂාව තෝරන්න | மொழியைத் தேர்ந்தெடுக்கவும் |  |  |
| S183 **NEW** | `app.photoCredit` | Photos from Unsplash | ඡායාරූප: Unsplash | புகைப்படங்கள்: Unsplash |  |  |

### Other screens: nav

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S184 | `nav.home` | Home | මුල් පිටුව | முகப்பு |  |  |
| S185 **NEW** | `nav.snapReview` | Snap & Review | පොත කියවීම හා සමාලෝචනය | படம் எடுத்து சரிபார்த்தல் |  |  |
| S186 | `nav.factory` | Factory Check | කර්මාන්තශාලා පරීක්ෂාව | தொழிற்சாலை சரிபார்ப்பு |  |  |
| S187 | `nav.talk` | Talk to Estate | වතුයාය සමඟ කතාබස් | தோட்டத்துடன் பேசுங்கள் |  |  |
| S188 | `nav.business` | Business | ව්‍යාපාරය | வணிகம் |  |  |
| S189 | `nav.cinnamon` | Cinnamon | කුරුඳු | கறுவா |  |  |
| S190 | `nav.sections` | Sections | කොටස් | பகுதிகள் |  |  |

### Other screens: features

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S191 | `features.visionTitle` | Snap the Book | පොත ඡායාරූපගත කිරීම | புத்தகத்தைப் படம் எடுத்தல் |  |  |
| S192 | `features.visionDesc` | Handwritten checkroll OCR with confidence scoring | විශ්වසනීයත්ව ලකුණු සහිත අත්අකුරු චෙක්රෝල් OCR කියවීම | நம்பகத்தன்மை மதிப்பீட்டுடன் கூடிய கையெழுத்துச் செக்ரோல் OCR வாசிப்பு |  |  |
| S193 | `features.liveTitle` | Talk to Your Estate | වතුයාය සමඟ කතාබස් | தோட்டத்துடன் பேசுங்கள் |  |  |
| S194 **NEW** | `features.liveDesc` | Voice operational queries via Gemini + ADK | Gemini සහ ADK මගින් මෙහෙයුම් ප්‍රශ්නවලට හඬ පිළිතුරු | Gemini மற்றும் ADK மூலம் செயல்பாட்டுக் கேள்விகளுக்குக் குரல்வழிப் பதில்கள் |  |  |

### Other screens: review

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S195 | `review.title` | Checkroll Review | චෙක්රෝල් සමාලෝචනය | செக்ரோல் சரிபார்ப்பு |  |  |
| S196 | `review.uploadPrompt` | Upload Checkroll Photo | චෙක්රෝල් ඡායාරූපය එක් කරන්න | செக்ரோல் படத்தைப் பதிவேற்றவும் |  |  |
| S197 | `review.dragDrop` | Click to select or drag and drop checkroll photo (JPEG, PNG, WEBP) | ඡායාරූපය තෝරන්න හෝ මෙතැනට ඇදගෙන එන්න (JPEG, PNG, WEBP) | படத்தைத் தேர்ந்தெடுக்கவும் அல்லது இங்கே இழுத்துப் போடவும் (JPEG, PNG, WEBP) |  |  |
| S198 | `review.extracting` | Extracting checkroll with Gemini Vision... | Gemini Vision මගින් දත්ත කියවමින් පවතී... | Gemini Vision மூலம் செக்ரோல் வாசிக்கப்படுகிறது... |  |  |
| S199 | `review.loadSample` | Load Sample Checkroll | ආදර්ශ චෙක්රෝල් පූරණය | மாதிரி செக்ரோலை ஏற்று |  |  |
| S200 | `review.totalExtracted` | Total Rows Extracted | මුළු සටහන් ගණන | மொத்த வரிசைகள் |  |  |
| S201 | `review.flaggedCount` | Flagged for Review | සමාලෝචනය කළ යුතුයි | சரிபார்க்கப்பட வேண்டியவை |  |  |
| S202 | `review.nameCheckSkipped` | Names were not checked against the worker list this time (AI service unavailable). Please check the names yourself. | මෙවර නම් සේවක ලැයිස්තුව සමඟ පරීක්ෂා කළේ නැත (AI සේවාව ලබා ගත නොහැකි විය). කරුණාකර නම් ඔබම පරීක්ෂා කරන්න. | இம்முறை பெயர்கள் தொழிலாளர் பட்டியலுடன் சரிபார்க்கப்படவில்லை (AI சேவை கிடைக்கவில்லை). தயவுசெய்து பெயர்களை நீங்களே சரிபார்க்கவும். |  |  |
| S203 | `review.table.workerNo` | Worker ID | සේවක අංකය | தொழிலாளி எண் |  |  |
| S204 | `review.table.name` | Worker Name | සේවක නම | தொழிலாளி பெயர் |  |  |
| S205 | `review.table.date` | Date | දිනය | திகதி |  |  |
| S206 | `review.table.present` | Present | පැමිණීම | வருகை |  |  |
| S207 | `review.table.kg` | Plucked Kg | දළු කිලෝ | கொழுந்து கிலோ |  |  |
| S208 | `review.table.confidence` | Confidence | විශ්වසනීයත්වය | நம்பகத்தன்மை |  |  |
| S209 | `review.table.rawText` | Raw Text | මුල් ලියවිල්ල | மூல எழுத்து |  |  |
| S210 | `review.table.status` | Audit Status | තත්ත්වය | நிலை |  |  |
| S211 **NEW** | `review.table.reviewed` | Verified | තහවුරු කළා | உறுதியானது |  |  |
| S212 **NEW** | `review.table.needsReview` | Needs Review | සමාලෝචනය | சரிபார்க்கவும் |  |  |
| S213 | `review.table.reasons` | Audit Reason | හේතුව | காரணம் |  |  |
| S214 | `review.table.correction` | Corrected / Smudged | සංශෝධිතයි / මැකුණු | திருத்தப்பட்டது / மங்கியது |  |  |
| S215 | `review.table.actions` | Actions | ක්‍රියා | செயல்கள் |  |  |
| S216 | `review.confirmDisabled` | Please resolve all flagged cells to enable confirmation | තහවුරු කිරීම සක්‍රීය කිරීමට සමාලෝචනය කළ යුතු සටහන් විසඳන්න | உறுதிப்படுத்துதலைச் செயல்படுத்த சரிபார்க்க வேண்டிய செல்களைத் தீர்க்கவும் |  |  |
| S217 | `review.errorUpload` | Failed to extract checkroll data. Please check your image and try again. | දත්ත කියවීමට නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න. | செக்ரோல் தகவலைப் பிரித்தெடுக்க முடியவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும். |  |  |
| S218 | `review.noData` | No checkroll data loaded yet. Upload an image above to start. | තවමත් දත්ත පූරණය කර නැත. ඉහතින් ඡායාරූපයක් එක් කරන්න. | இன்னும் தரவு ஏற்றப்படவில்லை. மேலே உள்ள பகுதியிலிருந்து படத்தைப் பதிவேற்றவும். |  |  |
| S219 | `review.gradeTitle` | Quality grade: {{grade}} | ගුණාත්මක ශ්‍රේණිය: {{grade}} | தர நிலை: {{grade}} |  |  |

### Other screens: factory

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S220 | `factory.subtitle` | Cross-reference daily estate green leaf harvests against factory delivery receipts to spot shortages and prevent underpayment. | වතුයායේ නෙලූ දළු බර සහ තේ කර්මාන්තශාලාව පිළිගත් බර අතර වෙනස පරීක්ෂා කර පාඩු හඳුනාගන්න. | தோட்டத்தில் பறிக்கப்பட்ட கொழுந்து எடை மற்றும் தொழிற்சாலை ஏற்றுக்கொண்ட எடையை ஒப்பிட்டு இழப்புகளைக் கண்டறியுங்கள். |  |  |
| S221 | `factory.loadDemo` | Load demo factory slips | පේද්‍රෝ නිම්න කර්මාන්තශාලා ලදුපත් පෙන්වන්න | மாதிரி தொழிற்சாலை ரசீதுகளைக் காட்டு |  |  |
| S222 | `factory.uploadSlip` | Upload Factory Slip | කර්මාන්තශාලා ලදුපතක් උඩුගත කරන්න | தொழிற்சாலை ரசீதை பதிவேற்று |  |  |
| S223 | `factory.dragDrop` | Click to select or drag and drop factory slip receipt photo (JPEG, PNG) | කර්මාන්තශාලා ලදුපතේ ඡායාරූපයක් තෝරන්න හෝ මෙතැනට දමන්න (JPEG, PNG) | தொழிற்சாலை ரசீது புகைப்படத்தை தேர்வு செய்யவும் (JPEG, PNG) |  |  |
| S224 | `factory.checking` | Analyzing factory receipt and reconciling against harvest... | කර්මාන්තශාලා ලදුපත කියවා සැසඳීම කරමින්... | ரசீது ஆய்வு செய்யப்பட்டு சரிபார்க்கப்படுகிறது... |  |  |
| S225 | `factory.summaryTitle` | Delivery Audit Summary | දළු සැසඳීමේ සාරාංශය | கொழுந்து ஒப்பீட்டு அறிக்கை |  |  |
| S226 | `factory.factoryName` | Receiving Factory | තේ කර්මාන්තශාලාව | பெறும் தொழிற்சாலை |  |  |
| S227 | `factory.reportingMonth` | Reporting Month | වාර්තා මාසය | அறிக்கை மாதம் |  |  |
| S228 | `factory.totalEstateKg` | Estate Plucked Leaf | වතුයායේ නෙලූ දළු | தோட்டத்தின் கொழுந்து |  |  |
| S229 | `factory.totalFactoryKg` | Factory Accepted Leaf | කර්මාන්තශාලාව පිළිගත් දළු | தொழிற்சாலை கொழுந்து |  |  |
| S230 | `factory.missingKg` | Total Missing Leaf | අඩු වූ දළු ප්‍රමාණය | குறைந்த கொழுந்து எடை |  |  |
| S231 | `factory.discrepancies` | Shortage Days | අඩුපාඩු සහිත දින | குறைபாடுள்ள நாட்கள் |  |  |
| S232 | `factory.table.date` | Date | දිනය | தேதி |  |  |
| S233 | `factory.table.estateKg` | Estate Kg | වතුයායේ කිලෝ | தோட்ட கிலோ |  |  |
| S234 | `factory.table.factoryKg` | Factory Kg | කර්මාන්තශාලා කිලෝ | தொழிற்சாலை கிலோ |  |  |
| S235 | `factory.table.diffKg` | Difference | වෙනස | வேறுபாடு |  |  |
| S236 | `factory.table.missingKg` | Missing Kg | අඩු වූ කිලෝ | குறைந்த கிலோ |  |  |
| S237 | `factory.table.status` | Status | තත්ත්වය | நிலை |  |  |
| S238 | `factory.table.matched` | Matched | ගැළපේ | பொருந்தியது |  |  |
| S239 | `factory.table.shortage` | Shortage | අඩුපාඩුවක් | குறைவு |  |  |
| S240 | `factory.table.excess` | Bonus / Excess | අතිරික්ත | கூடுதல் |  |  |
| S241 | `factory.noDiscrepancy` | All deliveries match factory receipts within moisture tolerance. | සියලු දළු භාරදීම් කර්මාන්තශාලා ලදුපත් සමඟ මැනවින් ගැළපේ. | அனைத்து விநியோகங்களும் தொழிற்சாலை ரசீதுகளுடன் சரியாக ஒத்துப்போகின்றன. |  |  |
| S242 | `factory.shortageAlert` | Discrepancy detected: {{count}} day(s) have unpaid leaf shortages totaling {{missing}} kg. | අඩුපාඩු හමුවිය: දින {{count}} කදී මුළු දළු කිලෝ {{missing}} ක අඩුවක් (පාඩුවක්) පවතී. | குறைபாடுகள் கண்டறியப்பட்டன: {{count}} நாட்களில் மொத்தம் {{missing}} கிலோ கொழுந்து குறைவு ஏற்பட்டுள்ளது. |  |  |
| S243 | `factory.errorLoad` | Could not load the factory check. Please try again. | කර්මාන්තශාලා පරීක්ෂාව පූරණය කළ නොහැකි විය. කරුණාකර නැවත උත්සාහ කරන්න. | தொழிற்சாலைச் சரிபார்ப்பை ஏற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும். |  |  |
| S244 | `factory.errorCheck` | Could not check this factory slip. Please try a clearer photo. | මෙම කර්මාන්තශාලා පත්‍රිකාව පරීක්ෂා කළ නොහැකි විය. වඩා පැහැදිලි ඡායාරූපයක් උත්සාහ කරන්න. | இந்தத் தொழிற்சாலைச் சீட்டைச் சரிபார்க்க முடியவில்லை. தெளிவான புகைப்படத்தை முயற்சிக்கவும். |  |  |
| S245 | `factory.unplacedTitle` | Slip rows that could not be matched to a day | දිනයකට ගැළපිය නොහැකි වූ ලදුපත් පේළි | எந்த நாளுடனும் பொருத்த முடியாத சீட்டு வரிகள் |  |  |
| S246 **NEW** | `factory.slipReview.needsReview` | Needs checking | පරීක්ෂා කළ යුතුයි | சரிபார்க்க வேண்டும் |  |  |
| S247 | `factory.slipReview.reasons` | Why check this row | මෙම පේළිය පරීක්ෂා කළ යුත්තේ ඇයි | இந்த வரியை ஏன் சரிபார்க்க வேண்டும் |  |  |
| S248 | `factory.slipReview.confidence` | AI confidence {{pct}}% | AI විශ්වාසය {{pct}}% | AI நம்பிக்கை {{pct}}% |  |  |
| S249 | `factory.slipReview.unknownDate` | Date unreadable | දිනය කියවිය නොහැක | தேதியைப் படிக்க முடியவில்லை |  |  |
| S250 | `factory.slipReview.codes.low_confidence` | The AI is not sure it read this row correctly | මෙම පේළිය නිවැරදිව කියවූ බවට AI හට විශ්වාසයක් නැත | இந்த வரியைச் சரியாகப் படித்ததாக AI-க்கு உறுதி இல்லை |  |  |
| S251 | `factory.slipReview.codes.correction` | A number on the slip is crossed out, overwritten or smudged | ලදුපතේ අංකයක් කපා හැර, උඩින් ලියා හෝ පැල්ලම් වී ඇත | சீட்டில் ஒரு எண் அடிக்கப்பட்டுள்ளது, மேலெழுதப்பட்டுள்ளது அல்லது அழிந்துள்ளது |  |  |
| S252 | `factory.slipReview.codes.kg_missing` | Accepted kg is missing or unreadable | පිළිගත් කිලෝ ප්‍රමාණය නැත හෝ කියවිය නොහැක | ஏற்றுக்கொண்ட கிலோ இல்லை அல்லது படிக்க முடியவில்லை |  |  |
| S253 | `factory.slipReview.codes.kg_negative` | Accepted kg is a negative number | පිළිගත් කිලෝ ප්‍රමාණය සෘණ අගයකි | ஏற்றுக்கொண்ட கிலோ எதிர்மறை எண்ணாக உள்ளது |  |  |
| S254 | `factory.slipReview.codes.kg_too_high` | Accepted kg is too high for one day | එක් දිනකට පිළිගත් කිලෝ ප්‍රමාණය ඉතා වැඩියි | ஒரு நாளுக்கு ஏற்றுக்கொண்ட கிலோ மிக அதிகமாக உள்ளது |  |  |
| S255 | `factory.slipReview.codes.accepted_over_delivered` | Accepted kg is more than the delivered kg | පිළිගත් කිලෝ ප්‍රමාණය භාරදුන් කිලෝ ප්‍රමාණයට වඩා වැඩියි | ஏற்றுக்கொண்ட கிலோ, வழங்கிய கிலோவை விட அதிகமாக உள்ளது |  |  |
| S256 | `factory.slipReview.codes.date_unreadable` | Delivery date is missing or unreadable | භාරදුන් දිනය නැත හෝ කියවිය නොහැක | விநியோகத் தேதி இல்லை அல்லது படிக்க முடியவில்லை |  |  |

### Other screens: crop

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S257 | `crop.tea` | Tea | තේ | தேயிலை |  |  |
| S258 | `crop.cinnamon` | Cinnamon | කුරුඳු | கறுவா |  |  |
| S259 | `crop.choose` | Which book is this? | මේ කුමන පොතද? | இது எந்தப் புத்தகம்? |  |  |

### Other screens: business

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S260 | `business.title` | Business overview | ව්‍යාපාර දළ විශ්ලේෂණය | வணிகக் கண்ணோட்டம் |  |  |
| S261 | `business.buyers` | Buyers | ගැනුම්කරුවන් | வாங்குபவர்கள் |  |  |
| S262 | `business.overdue` | Overdue | කල් ඉකුත් | தாமதம் |  |  |
| S263 | `business.daysOverdue` | {{days}} days late | දින {{days}}ක් පරක්කුයි | {{days}} நாட்கள் தாமதம் |  |  |
| S264 | `business.harvest` | Tea harvest by block | කොටස් අනුව තේ අස්වැන්න | பிரிவு வாரியான தேயிலை அறுவடை |  |  |
| S265 | `business.kgPerWorkerDay` | kg per worker per day | සේවකයෙකුට දිනකට කිලෝ | ஒரு தொழிலாளிக்கு நாளொன்றுக்கு கிலோ |  |  |
| S266 | `business.vsAverage` | vs estate average | වත්තේ සාමාන්‍යයට සාපේක්ෂව | தோட்ட சராசரியுடன் ஒப்பிடுகையில் |  |  |
| S267 | `business.forecast` | Next month (estimate) | ලබන මාසය (ඇස්තමේන්තුව) | அடுத்த மாதம் (மதிப்பீடு) |  |  |
| S268 | `business.estimateNote` | Estimates from 12 months of history. Shown as a range, not a promise. | මාස 12ක ඉතිහාසයෙන් ඇස්තමේන්තු. පොරොන්දුවක් නොව පරාසයක් ලෙස පෙන්වයි. | 12 மாத வரலாற்றிலிருந்து மதிப்பீடுகள். உறுதிமொழி அல்ல, ஒரு வரம்பாகக் காட்டப்படுகிறது. |  |  |
| S269 | `business.low` | Low | අඩුම | குறைந்தது |  |  |
| S270 | `business.likely` | Likely | බොහෝ විට | பெரும்பாலும் |  |  |
| S271 | `business.high` | High | වැඩිම | அதிகபட்சம் |  |  |
| S272 | `business.insights` | 3 things to know this week | මේ සතියේ දැනගත යුතු දේවල් 3ක් | இந்த வாரம் தெரிந்துகொள்ள வேண்டிய 3 விஷயங்கள் |  |  |
| S273 | `business.aiWritten` | Worded by Gemini, numbers checked by code | වචන Gemini, අංක කේතයෙන් පරීක්ෂා කළා | சொற்கள் Gemini, எண்கள் நிரலால் சரிபார்க்கப்பட்டன |  |  |
| S274 | `business.fromCode` | Plain fact from code | කේතයෙන් සරල කරුණ | நிரலிலிருந்து நேரடி உண்மை |  |  |
| S275 | `business.source` | Source | මූලාශ්‍රය | மூலம் |  |  |
| S276 | `business.teaKg` | Tea (kg) | තේ (කි.ග්‍රෑ.) | தேயிலை (கிலோ) |  |  |
| S277 | `business.cinnamonKg` | Cinnamon (kg) | කුරුඳු (කි.ග්‍රෑ.) | கறுவா (கிலோ) |  |  |
| S278 | `business.secondHalf` | Second half of the month vs first half | මාසයේ දෙවන භාගය පළමු භාගයට සාපේක්ෂව | மாதத்தின் இரண்டாம் பாதி மற்றும் முதல் பாதி |  |  |
| S279 | `business.blockName` | Block {{block}} | කොටස {{block}} | பிரிவு {{block}} |  |  |

### Other screens: hero

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S280 | `hero.sheetTitle` | Checkroll | චෙක්රෝල් | செக்ரோல் |  |  |
| S281 | `hero.sheetDate` | Day 02 | දිනය 02 | நாள் 02 |  |  |
| S282 | `hero.flag` | Check | පරීක්ෂා කරන්න | சரிபார்க்கவும் |  |  |
| S283 | `hero.principlesTitle` | How it stays honest | එය අවංකව පවතින ආකාරය | இது எப்படி நேர்மையாக இருக்கிறது |  |  |
| S284 | `hero.p1` | AI reads the page and talks | AI පිටුව කියවා කතා කරයි | AI பக்கத்தை வாசித்துப் பேசுகிறது |  |  |
| S285 | `hero.p3` | A person confirms anything unclear | අපැහැදිලි දේ පුද්ගලයෙකු තහවුරු කරයි | தெளிவில்லாதவற்றை ஒருவர் உறுதிப்படுத்துகிறார் |  |  |
| S286 | `hero.s1` | Snap the page | පිටුව ඡායාරූපගත කරන්න | பக்கத்தைப் படம் எடுங்கள் |  |  |
| S287 | `hero.s2` | Check flagged rows | සලකුණු කළ පේළි පරීක්ෂා කරන්න | குறிக்கப்பட்ட வரிகளைச் சரிபாருங்கள் |  |  |
| S288 | `hero.open` | Open | විවෘත කරන්න | திற |  |  |
| S289 **NEW** | `hero.cropsTitle` | Tea and cinnamon, one office | තේ සහ කුරුඳු, එකම කාර්යාලයක් | தேயிலையும் கறுவாவும், ஒரே அலுவலகம் |  |  |

### Other screens: timer

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S290 | `timer.fromPhoto` | This checkroll photo | මෙම චෙක්රෝල් ඡායාරූපය | இந்த செக்ரோல் புகைப்படம் |  |  |
| S291 | `timer.fromSample` | Sample page (no photo) | නියැදි පිටුව (ඡායාරූපයක් නැත) | மாதிரிப் பக்கம் (புகைப்படம் இல்லை) |  |  |
| S292 | `timer.rows` | rows read | කියවූ පේළි | வாசிக்கப்பட்ட வரிகள் |  |  |
| S293 | `timer.readTime` | for Gemini to read the page | Gemini පිටුව කියවීමට ගත් කාලය | Gemini பக்கத்தை வாசிக்க எடுத்த நேரம் |  |  |
| S294 | `timer.checked` | rows a person checked | කෙනෙක් පරීක්ෂා කළ පේළි | ஒருவர் சரிபார்த்த வரிகள் |  |  |
| S295 | `timer.changed` | values a person changed | කෙනෙක් වෙනස් කළ අගයන් | ஒருவர் மாற்றிய மதிப்புகள் |  |  |
| S296 | `timer.manualLabel` | By hand, one page takes | අතින් කළොත් එක් පිටුවකට | கையால் செய்தால் ஒரு பக்கத்துக்கு |  |  |
| S297 | `timer.minutes` | minutes | මිනිත්තු | நிமிடங்கள் |  |  |
| S298 | `timer.manualHint` | Time one page by hand with a stopwatch and enter it here to compare. | එක් පිටුවක් අතින් කිරීමට ගතවන කාලය මැන මෙහි ඇතුළත් කරන්න. | ஒரு பக்கத்தைக் கையால் செய்ய எடுக்கும் நேரத்தை அளந்து இங்கே உள்ளிடவும். |  |  |
| S299 **NEW** | `timer.saved` | {{time}} saved on this page ({{times}}× faster) | මෙම පිටුවෙන් {{time}} ඉතිරි විය ({{times}} ගුණයක් වේගවත්) | இந்தப் பக்கத்தில் {{time}} மிச்சம் ({{times}} மடங்கு வேகம்) |  |  |
| S300 | `timer.sampleHint` | The sample page has no photo, so it is not compared. Snap a real page to see the time saved. | නියැදි පිටුවට ඡායාරූපයක් නැති නිසා සසඳන්නේ නැත. ඉතිරි වන කාලය බැලීමට සැබෑ පිටුවක ඡායාරූපයක් ගන්න. | மாதிரிப் பக்கத்துக்குப் புகைப்படம் இல்லை, அதனால் ஒப்பிடப்படவில்லை. மிச்சமாகும் நேரத்தைப் பார்க்க உண்மையான பக்கத்தைப் படம் எடுங்கள். |  |  |

### Other screens: audit

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S301 | `audit.download` | Download audit trail (CSV) | විගණන වාර්තාව බාගන්න (CSV) | தணிக்கைப் பதிவைப் பதிவிறக்கவும் (CSV) |  |  |
| S302 | `audit.title` | Audit trail: what the AI read and what a person changed | විගණන වාර්තාව: AI කියවූ දේ සහ කෙනෙක් වෙනස් කළ දේ | தணிக்கைப் பதிவு: AI வாசித்ததும் ஒருவர் மாற்றியதும் |  |  |
| S303 | `audit.noChanges` | No values were changed. Every row was kept as the AI read it. | කිසිදු අගයක් වෙනස් කළේ නැත. සෑම පේළියක්ම AI කියවූ ලෙසම තැබුවා. | எந்த மதிப்பும் மாற்றப்படவில்லை. எல்லா வரிகளும் AI வாசித்தபடியே உள்ளன. |  |  |
| S304 | `audit.note` | The CSV keeps, for every row: the AI's value, its confidence, why it was flagged, and the value a person confirmed. | CSV ගොනුවේ සෑම පේළියකටම AI අගය, එහි විශ්වාසය, සලකුණු කළ හේතුව සහ කෙනෙක් තහවුරු කළ අගය ඇත. | CSV கோப்பில் ஒவ்வொரு வரிக்கும் AI மதிப்பு, அதன் நம்பகத்தன்மை, குறிக்கப்பட்ட காரணம், ஒருவர் உறுதிப்படுத்திய மதிப்பு உள்ளன. |  |  |
| S305 | `audit.blank` | (blank) | (හිස්) | (வெற்று) |  |  |
| S306 | `audit.field.name` | Name | නම | பெயர் |  |  |
| S307 | `audit.field.present` | Present | පැමිණීම | வருகை |  |  |
| S308 | `audit.field.kg` | Kilos | කිලෝ | கிலோ |  |  |
| S309 | `audit.field.grade` | Grade | ශ්‍රේණිය | தரம் |  |  |

### Other screens: market

| # | Key | English | සිංහල | தமிழ் | OK? | Fix |
|---|---|---|---|---|---|---|
| S310 | `market.title` | Tea auction prices | තේ වෙන්දේසි මිල | தேயிலை ஏல விலைகள் |  |  |
| S311 | `market.intro` | Latest Colombo Tea Auction averages, found with Google Search. Press the button to check. | Google සෙවුමෙන් සොයාගත් නවතම කොළඹ තේ වෙන්දේසි සාමාන්‍ය මිල. බැලීමට බොත්තම ඔබන්න. | Google தேடல் மூலம் கண்டறிந்த சமீபத்திய கொழும்பு தேயிலை ஏல சராசரி விலைகள். பார்க்க பொத்தானை அழுத்தவும். |  |  |
| S312 | `market.check` | Check latest prices | නවතම මිල බලන්න | சமீபத்திய விலைகளைப் பார்க்கவும் |  |  |
| S313 | `market.refresh` | Check again | නැවත බලන්න | மீண்டும் பார்க்கவும் |  |  |
| S314 | `market.loading` | Searching the web for the latest auction… | නවතම වෙන්දේසිය අන්තර්ජාලයේ සොයමින්… | சமீபத்திய ஏலத்தை இணையத்தில் தேடுகிறது… |  |  |
| S315 | `market.error` | Could not get prices right now. Please try again later. | දැන් මිල ලබාගත නොහැක. කරුණාකර පසුව නැවත උත්සාහ කරන්න. | இப்போது விலைகளைப் பெற முடியவில்லை. பின்னர் மீண்டும் முயற்சிக்கவும். |  |  |
| S316 | `market.notAvailable` | No prices with a trustworthy source were found, so none are shown. Please ask your broker or factory. | විශ්වාසදායක මූලාශ්‍රයක් සහිත මිල හමු නොවූ නිසා කිසිවක් පෙන්වන්නේ නැත. කරුණාකර ඔබේ තැරැව්කරුගෙන් හෝ කර්මාන්තශාලාවෙන් අසන්න. | நம்பகமான ஆதாரத்துடன் விலைகள் கிடைக்கவில்லை, எனவே எதுவும் காட்டப்படவில்லை. உங்கள் தரகர் அல்லது தொழிற்சாலையிடம் கேளுங்கள். |  |  |
| S317 | `market.high` | High grown | උඩරට තේ | உயர் நிலத் தேயிலை |  |  |
| S318 | `market.medium` | Medium grown | මැදරට තේ | நடு நிலத் தேயிலை |  |  |
| S319 | `market.low` | Low grown | පහතරට තේ | தாழ் நிலத் தேயிலை |  |  |
| S320 | `market.perKg` | per kg (average) | කිලෝවකට (සාමාන්‍ය) | ஒரு கிலோவுக்கு (சராசரி) |  |  |
| S321 | `market.saleDate` | Sale date | වෙන්දේසි දිනය | ஏல தேதி |  |  |
| S322 | `market.saleNumber` | Sale no. {{number}} | වෙන්දේසි අංක {{number}} | ஏல எண் {{number}} |  |  |
| S323 | `market.sources` | Where this came from | මෙම තොරතුරු ලැබුණු ස්ථාන | இந்தத் தகவல் கிடைத்த இடங்கள் |  |  |
| S324 | `market.webNote` | From Google Search · may be out of date. Check with your broker or factory. | Google සෙවුමෙන් · යාවත්කාලීන නොවිය හැක. ඔබේ තැරැව්කරු හෝ කර්මාන්තශාලාව සමඟ තහවුරු කරගන්න. | Google தேடலிலிருந்து · பழையதாக இருக்கலாம். உங்கள் தரகர் அல்லது தொழிற்சாலையிடம் உறுதிப்படுத்தவும். |  |  |
| S325 | `market.cached` | Saved result from {{time}} | {{time}} සුරැකි ප්‍රතිඵලය | {{time}} சேமித்த முடிவு |  |  |

## Results (filled in by the team after the review)

Not yet reviewed. Fill in one row per reviewer; do not fill in until a real review has been done.

| Reviewer name | Language | Date | Strings checked | Problems found | Fixed? (commit / who) |
|---|---|---|---|---|---|
|  |  |  |  |  |  |
|  |  |  |  |  |  |

Total strings in sheet: 325 UI strings + 4 spoken payslip samples + 2 instruction blocks.
