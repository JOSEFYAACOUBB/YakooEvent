import type { SiteLang } from "./i18n";

/*
 * Pages légales. Textes de départ, modifiables dans l'admin (Contenu du site > Pages légales).
 * « ## » commence un titre. Une ligne contenant {societe}, {matricule} ou {responsable}
 * disparaît tant que l'information n'est pas renseignée.
 */
export { LEGAL, type LegalPage } from "./legal-paths";
import type { LegalPage } from "./legal-paths";
export const LEGAL_FIELDS = [
  ["legal_company", "Nom officiel de l'entreprise (raison sociale)"],
  ["legal_tax_id", "Matricule fiscal"],
  ["legal_manager", "Responsable de la publication"],
] as const;

export const LEGAL_TEXTS: Record<LegalPage, Record<SiteLang, string>> = {
  mentions: {
    fr: `## Éditeur du site
Ce site est édité par Yakoo Events, agence événementielle tunisienne.
Raison sociale : {societe}
Matricule fiscal : {matricule}
Responsable de la publication : {responsable}
Adresse : {adresse}
Téléphone : {telephone}
Email : {email}

## Hébergement
Le site et ses données sont hébergés par des prestataires spécialisés. Leurs coordonnées sont communiquées sur simple demande.

## Contenu
Les textes, dessins et photos de ce site ne peuvent pas être réutilisés sans notre accord écrit. Certaines photos d'illustration viennent d'Unsplash.

## Signaler un problème
Si vous apparaissez sur une photo et souhaitez son retrait, ou si une information est inexacte, écrivez-nous à {email}.`,
    en: `## Publisher
This website is published by Yakoo Events, a Tunisian events agency.
Registered name: {societe}
Tax ID: {matricule}
Publication manager: {responsable}
Address: {adresse}
Phone: {telephone}
Email: {email}

## Hosting
The website and its data are hosted by specialised providers. Their contact details are available on request.

## Content
The text, drawings and photos on this website may not be reused without our written permission. Some illustration photos come from Unsplash.

## Report a problem
If you appear in a photo and want it removed, or if something here is wrong, write to us at {email}.`,
    ar: `## ناشر الموقع
تنشر هذا الموقع Yakoo Events، وهي وكالة فعاليات تونسية.
الاسم القانوني: {societe}
المعرف الجبائي: {matricule}
المسؤول عن النشر: {responsable}
العنوان: {adresse}
الهاتف: {telephone}
البريد الإلكتروني: {email}

## الاستضافة
يستضيف الموقع وبياناته مزودو خدمات متخصصون، ونوفر بيانات الاتصال بهم عند الطلب.

## المحتوى
لا يجوز إعادة استعمال نصوص هذا الموقع ورسومه وصوره دون موافقتنا الكتابية. بعض الصور التوضيحية من موقع Unsplash.

## الإبلاغ عن مشكلة
إذا ظهرتم في صورة وترغبون في حذفها، أو إذا وجدتم معلومة غير صحيحة، راسلونا على {email}.`,
  },
  privacy: {
    fr: `Cette page explique quelles informations nous recevons quand vous utilisez ce site, et ce que nous en faisons. Vos données sont protégées par la loi tunisienne n° 2004-63 du 27 juillet 2004.

## Ce que vous nous donnez
Réservation : votre nom, votre téléphone, votre email si vous le souhaitez, la date, le nombre de personnes, vos choix et votre message.
Contact et devis : votre nom, votre email, votre téléphone si vous l'indiquez, et votre message.
Avis : votre nom, l'activité, votre note et votre texte. Le nom et le texte sont publiés sur le site après validation.

## Pourquoi nous les utilisons
Pour répondre à votre demande, organiser votre journée et vous confirmer votre réservation. Si vous laissez votre email, vous recevez aussi un rappel la veille et une seule demande d'avis après la sortie. Nous ne vendons pas vos données et nous ne les utilisons pas pour de la publicité.

## Qui peut les voir
Notre équipe, et les prestataires techniques qui font fonctionner le site (hébergement, données, emails, photos). Leurs serveurs peuvent se trouver hors de Tunisie. Si vous nous écrivez sur WhatsApp, les règles de WhatsApp s'appliquent aussi.

## Combien de temps
Nous gardons vos demandes le temps nécessaire à votre réservation, à son suivi et à nos obligations légales. Vous pouvez demander leur suppression plus tôt.

## Cookies et statistiques
Ce site n'utilise pas de cookie publicitaire. Votre navigateur retient seulement votre langue, votre choix d'animations et les activités ajoutées à « Ma journée », votre liste de sac et le lien de suivi de votre dernière réservation.
Nous comptons les visites, les pages et les activités consultées sous forme de totaux par jour, sans enregistrer qui vous êtes.
Pour bloquer les robots, une empreinte codée de votre adresse de connexion est gardée environ 24 heures quand vous envoyez un formulaire.

## Vos droits
Vous pouvez demander à voir, corriger ou supprimer vos données, ou vous opposer à leur utilisation. Écrivez à {email} ou appelez le {telephone}.
Si notre réponse ne vous convient pas, vous pouvez contacter l'Instance nationale de protection des données personnelles (INPDP).`,
    en: `This page explains what information we receive when you use this website and what we do with it. Your data is protected by Tunisian law no. 2004-63 of 27 July 2004.

## What you give us
Booking: your name, your phone number, your email if you wish, the date, the number of people, your choices and your message.
Contact and quotes: your name, your email, your phone number if you add it, and your message.
Reviews: your name, the activity, your rating and your text. The name and text are published on the website once approved.

## Why we use it
To answer your request, organise your day and confirm your booking. If you leave your email, you also get a reminder the day before and a single review request after the outing. We do not sell your data or use it for advertising.

## Who can see it
Our team, and the technical providers that run the website (hosting, data, emails, photos). Their servers may be outside Tunisia. If you write to us on WhatsApp, WhatsApp's own rules also apply.

## How long we keep it
We keep your requests for as long as needed for your booking, its follow-up and our legal obligations. You can ask us to delete them sooner.

## Cookies and statistics
This website uses no advertising cookies. Your browser only remembers your language, your animation choice and the activities added to "My day", your packing list and the tracking link of your last booking.
We count visits, pages and activities viewed as daily totals, without recording who you are.
To block robots, a coded fingerprint of your connection address is kept for about 24 hours when you send a form.

## Your rights
You can ask to see, correct or delete your data, or object to its use. Write to {email} or call {telephone}.
If our answer does not satisfy you, you can contact Tunisia's data protection authority, the INPDP.`,
    ar: `توضح هذه الصفحة المعلومات التي نتلقاها عند استعمالكم هذا الموقع وما نفعله بها. بياناتكم محمية بالقانون التونسي عدد 63 لسنة 2004 المؤرخ في 27 جويلية 2004.

## ما تقدمونه لنا
الحجز: الاسم والهاتف والبريد الإلكتروني إن رغبتم، والتاريخ وعدد الأشخاص واختياراتكم ورسالتكم.
الاتصال وطلب عرض السعر: الاسم والبريد الإلكتروني والهاتف إن ذكرتموه ورسالتكم.
الآراء: الاسم والنشاط والتقييم والنص. يُنشر الاسم والنص على الموقع بعد الموافقة عليهما.

## لماذا نستعملها
للرد على طلبكم وتنظيم يومكم وتأكيد حجزكم. إذا تركتم بريدكم الإلكتروني، تصلكم أيضا رسالة تذكير قبل يوم وطلب رأي واحد بعد الخرجة. لا نبيع بياناتكم ولا نستعملها للإعلانات.

## من يمكنه الاطلاع عليها
فريقنا ومزودو الخدمات التقنية الذين يشغّلون الموقع (الاستضافة والبيانات والبريد الإلكتروني والصور). قد توجد خوادمها خارج تونس. وإذا راسلتمونا على واتساب فتنطبق أيضا قواعد واتساب.

## مدة الحفظ
نحتفظ بطلباتكم طوال المدة اللازمة للحجز ومتابعته ولالتزاماتنا القانونية. ويمكنكم طلب حذفها قبل ذلك.

## ملفات تعريف الارتباط والإحصائيات
لا يستعمل هذا الموقع ملفات تعريف ارتباط إعلانية. يحفظ متصفحكم فقط اللغة واختياركم للحركة والأنشطة المضافة إلى «يومي» وقائمة حقيبتكم ورابط متابعة آخر حجز.
نحسب الزيارات والصفحات والأنشطة التي تمت مشاهدتها كمجموع يومي، دون تسجيل هويتكم.
ولمنع الروبوتات، نحتفظ ببصمة مشفرة لعنوان اتصالكم لنحو 24 ساعة عند إرسال استمارة.

## حقوقكم
يمكنكم طلب الاطلاع على بياناتكم أو تصحيحها أو حذفها، أو الاعتراض على استعمالها. راسلونا على {email} أو اتصلوا على {telephone}.
وإذا لم يرضكم ردنا، يمكنكم الاتصال بالهيئة الوطنية لحماية المعطيات الشخصية.`,
  },
  terms: {
    fr: `Ces conditions s'appliquent aux activités, packs, locations et événements proposés par Yakoo Events.

## Réservation
Le formulaire du site envoie une demande. Elle n'est pas encore une réservation ferme.
Notre équipe vous contacte pour vérifier la date, le nombre de personnes et le prix. La réservation est ferme quand nous vous l'avons confirmée.

## Prix et paiement
Les prix du site sont en dinars tunisiens et donnés à titre indicatif. Le prix final, ce qu'il comprend, l'acompte éventuel et le mode de paiement vous sont indiqués avant la confirmation. Aucun paiement n'est demandé sur ce site.

## Changement et annulation
Prévenez-nous dès que possible au {telephone}. Les conditions d'annulation et de remboursement vous sont communiquées avant la confirmation.
Si la météo ou la sécurité nous oblige à annuler une activité, nous vous proposons une autre date ou une autre solution.

## Sécurité
Chacun doit respecter les consignes des encadrants, l'âge minimum et l'équipement demandé. Signalez avant l'activité tout problème de santé, grossesse ou allergie.
Les mineurs participent avec l'accord et sous la responsabilité d'un parent ou d'un accompagnateur.
L'encadrant peut refuser ou arrêter une activité si la sécurité n'est plus assurée.

## Matériel loué
Le matériel est rendu à la date prévue et dans l'état où il a été reçu. Un matériel perdu ou abîmé peut être facturé.

## Photos
Nous pouvons prendre des photos pendant les activités. Dites-nous avant de commencer si vous ne souhaitez pas y apparaître.

## Litige
Contactez-nous d'abord : nous cherchons toujours une solution à l'amiable. Le droit tunisien s'applique.`,
    en: `These terms apply to the activities, packages, rentals and events offered by Yakoo Events.

## Booking
The form on this website sends a request. It is not yet a firm booking.
Our team contacts you to check the date, the number of people and the price. The booking is firm once we have confirmed it to you.

## Prices and payment
Prices on the website are in Tunisian dinars and are indicative. The final price, what it includes, any deposit and how to pay are given to you before confirmation. No payment is taken on this website.

## Changes and cancellation
Tell us as soon as possible on {telephone}. The cancellation and refund terms are given to you before confirmation.
If weather or safety forces us to cancel an activity, we offer you another date or another solution.

## Safety
Everyone must follow the instructors' directions, the minimum age and the required equipment. Tell us before the activity about any health problem, pregnancy or allergy.
Minors take part with the consent and under the responsibility of a parent or accompanying adult.
The instructor may refuse or stop an activity if it is no longer safe.

## Rented equipment
Equipment is returned on the agreed date and in the condition it was received. Lost or damaged equipment may be charged.

## Photos
We may take photos during activities. Tell us before we start if you do not want to appear in them.

## Disputes
Please contact us first: we always look for a friendly solution. Tunisian law applies.`,
    ar: `تنطبق هذه الشروط على الأنشطة والباقات والإيجارات والفعاليات التي تقدمها Yakoo Events.

## الحجز
ترسل استمارة الموقع طلبا، ولا يُعد ذلك حجزا نهائيا بعد.
يتصل بكم فريقنا للتثبت من التاريخ وعدد الأشخاص والسعر. ويصبح الحجز نهائيا عندما نؤكده لكم.

## الأسعار والدفع
الأسعار على الموقع بالدينار التونسي وهي تقريبية. نعلمكم قبل التأكيد بالسعر النهائي وما يشمله والتسبقة إن وجدت وطريقة الدفع. لا يُطلب أي دفع على هذا الموقع.

## التغيير والإلغاء
أعلمونا في أقرب وقت على {telephone}. نعلمكم بشروط الإلغاء والاسترجاع قبل التأكيد.
إذا اضطررنا إلى إلغاء نشاط بسبب الطقس أو السلامة، نقترح عليكم تاريخا آخر أو حلا آخر.

## السلامة
على الجميع احترام تعليمات المؤطرين والحد الأدنى للسن والمعدات المطلوبة. أعلمونا قبل النشاط بأي مشكلة صحية أو حمل أو حساسية.
يشارك القاصرون بموافقة أحد الوالدين أو المرافق وتحت مسؤوليته.
يمكن للمؤطر رفض نشاط أو إيقافه إذا لم تعد السلامة مضمونة.

## المعدات المستأجرة
تُعاد المعدات في التاريخ المتفق عليه وبالحالة التي استُلمت بها. وقد تُحتسب تكلفة المعدات الضائعة أو المتضررة.

## الصور
قد نلتقط صورا أثناء الأنشطة. أعلمونا قبل البداية إذا كنتم لا ترغبون في الظهور فيها.

## النزاعات
اتصلوا بنا أولا، فنحن نبحث دائما عن حل ودي. ويُطبق القانون التونسي.`,
  },
};
