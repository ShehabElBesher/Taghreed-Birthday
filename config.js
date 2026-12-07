/* عدّل من هنا: الأسماء، الرسائل، الألوان، وترتيب الظهور.
   name: اكتب اسم الشخص عشان يظهر فوق رسالته (ممكن تسيبه فاضي).
   img: اسم الصورة في فولدر assets. لو حد متكرر امسح السطر بتاعه. */
const CONFIG = {
  birthdayName: 'تغريد',
  candleWords: 'العمر كله ليكي',   // كل حرف شمعة
  finalMessage: 'كل سنة وإنتي طيبة يا أحلى توتو.\nوجودك فرحة للبيت كله،\nوكلنا بنحبك أوي أوي ❤',
  /* group: اتنين واقفين مع بعض - reply: رد توتو - photo: صورة ذكرى - front: يقف قدّام في الحفلة */
  people: [
    { img:'teta',  name:'', wish:'كل سنة وإنتي طيبة يا حبيبة قلبي، ربنا يحفظك ويفرّح قلبك دايمًا', color:'#ff9f68', style:'dress' },
    { img:'aunt',  name:'', wish:'كل سنة وإنتي منورة دنيتنا يا توتو، بحبك أوي', color:'#4fd1a5', style:'pants' },
    { img:'girl1', name:'', wish:'Happy Birthday يا توتو! عايزة حتة تورتة كبيرة', color:'#5b9dff', style:'dress', kid:true },
    { img:'girl2', name:'', wish:'كل سنة وإنتي طيبة! أنا بحبك قد البحر', color:'#ff6fae', style:'dress', kid:true },
    { img:'young', name:'', wish:'كل سنة وإنتي طيبة يا قمر، عقبال ١٠٠ سنة هزار وضحك', color:'#34495e', style:'pants' },
    { img:'mama',  name:'ماما', wish:'كل سنة وإنتي طيبة يا حبيبة ماما، ربنا يبارك فيكي ويفرّحني بيكي دايمًا', color:'#c9a24b', style:'dress', front:true },
    { group:[ { img:'bride', color:'#a4304f', style:'dress', front:true },
              { img:'husband', color:'#2d2d3a', style:'pants', front:true } ],
      name:'', wish:'كل سنة وإنتي طيبة! عندنا ليكي مفاجأة هتوصل السنة دي على خير بإذن الله 🎁',
      reply:'هتبقى أحلى مفاجأة! تيجي بالسلامة 😍🎉' },
    { img:'blue',  name:'', wish:'ربنا يبارك في عمرك ويجعل أيامك كلها فرح', color:'#4a7bd0', style:'dress' },
    { img:'black', name:'', wish:'كل سنة وإنتي طيبة يا توتا، إنتي الغالية بتاعتنا', color:'#2d2d3a', style:'pants' },
    { img:'suit',  name:'', wish:'عيد ميلاد سعيد! الهدية في السكة… صدّقيني', color:'#8d93a6', style:'pants' },
    { img:'scarf', name:'', wish:'كل سنة وإنتي زي العسل ومفرّحانا', color:'#ef5b45', style:'dress' },
    { img:'shehab', name:'شهاب', wish:'كل سنة وإنتي طيبة إيتي ويتي، بحبك أوي ❤', color:'#4f8f6a', style:'pants', front:true,
      photo:'childhood', caption:'ربنا يخلينا لبعض، ودايمًا مع بعض ❤' }
  ]
};
