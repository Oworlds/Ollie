import React, { useState, useEffect, useMemo, useRef } from "react";

/* Ollie — bilingual (EN/ES) clinical-skills pocket book.
   Static, offline-friendly reference. One card schema with per-locale fields;
   routes are locale-neutral ids (#hx, #hx-pain); search is client-side and bilingual.
   Palette and type follow Oworld / Omino (LIGHT/DARK tokens, Inter, Source Serif 4, IBM Plex Mono). */

const nz = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const store = {
  get() { try { return JSON.parse(window.localStorage.getItem("ollie") || "{}"); } catch (e) { return {}; } },
  set(v) { try { window.localStorage.setItem("ollie", JSON.stringify(v)); } catch (e) { /* storage unavailable: stay in memory */ } },
};

const UI={en:{tg:'Clinical skills app',sd:'Distance',se:'Eye',sw:'New letters',sc:'Match this bar to a credit card (85.6 mm)',sh:'Tap the smallest line the patient reads; tap a letter to mark a miss.',sr:'Result',sx:'On-screen approximation for practice, not for clinical diagnosis. Use 10 ft on small screens.',by:'OLLIE is created by',role:'Medical student | Founder of Verde+',dc:'Join our Discord',sup:'Support Oworld',set:'Settings',lg:'Language',bb:'Show both languages',th:'Theme',au:'Auto',li:'Light',dk:'Dark',on:'On',off:'Off',s:'Search Every Skill',si:'Search in',ev:'Everywhere',tt:'This tab',hint:'Type to search every skill, in English or Spanish.',min:'Type at least 2 letters to search.',sg:'Suggestions',nr:'No results for',b:'Both',res:'results',no:'No matches',bm:'BMI',bw:'Weight',bh:'Height',bmu:'Units',br:'Result',bmf:'BMI = weight (kg) ÷ height (m)². Classified to one decimal.',dn:'done',ca:'Collapse all',ea:'Expand all',rc:'Reset checks',ck:'Mark as done',ex:'Expand',co:'Collapse',ini:'Initial steps',mst:'Complete before any exam',em:'Nothing here yet.',pf:'Filter pathologies…',pa:'All'},
es:{tg:'App de habilidades clínicas',sd:'Distancia',se:'Ojo',sw:'Letras nuevas',sc:'Iguale esta barra al ancho de una tarjeta de crédito (85.6 mm)',sh:'Toque la línea más pequeña que lee el paciente; toque una letra para marcar un error.',sr:'Resultado',sx:'Aproximación en pantalla para practicar, no para diagnóstico clínico. Use 10 pies en pantallas pequeñas.',by:'OLLIE fue creado por',role:'Estudiante de medicina | Fundador de Verde+',dc:'Únete a nuestro Discord',sup:'Apoyar a Oworld',set:'Ajustes',lg:'Idioma',bb:'Mostrar ambos idiomas',th:'Tema',au:'Auto',li:'Claro',dk:'Oscuro',on:'Sí',off:'No',s:'Buscar todas las habilidades',si:'Buscar en',ev:'Todo',tt:'Esta pestaña',hint:'Escriba para buscar cualquier habilidad, en inglés o español.',min:'Escriba al menos 2 letras para buscar.',sg:'Sugerencias',nr:'Sin resultados para',b:'Ambos',res:'resultados',no:'Sin resultados',bm:'IMC',bw:'Peso',bh:'Estatura',bmu:'Unidades',br:'Resultado',bmf:'IMC = peso (kg) ÷ estatura (m)². Clasificado a un decimal.',dn:'completadas',ca:'Contraer todo',ea:'Expandir todo',rc:'Reiniciar marcas',ck:'Marcar como hecha',ex:'Expandir',co:'Contraer',ini:'Pasos iniciales',mst:'Completar antes de cualquier examen',em:'Aún no hay contenido.',pf:'Filtrar patologías…',pa:'Todas'}};
const STEPS=[{en:'Hand hygiene',es:'Higiene de manos'},{en:'Intro & instructions',es:'Presentación e instrucciones'},{en:'Consent',es:'Consentimiento'},{en:'General observations',es:'Observaciones generales'}];
const TABS=[['hx','Hx','History','Historia'],['cvs','CVS','Cardiovascular','Cardiovascular'],['res','RES','Respiratory','Respiratorio'],['git','GIT','Gastrointestinal','Digestivo'],['endo','ENDO','Head, neck & thyroid','Cabeza, cuello y tiroides'],['gyn','GYN','Gynecology','Ginecología'],['msk','MSK','Musculoskeletal','Musculoesquelético'],['neur','NEUR','Neurology','Neurología'],['psy','PSY','Psychiatry','Psiquiatría'],['path','PATH','Pathologies','Patologías'],['more','+','More','Más']];
/* Card schema: {id (locale-neutral route), tab, tag?, t:{en,es}, rows:[{k?, h?:{en,es}, q:{en,es}}]} */
const r=(es,en,k,hes,hen)=>({k,h:hes?{es:hes,en:hen||hes}:null,q:{es,en}});
const c=(id,tab,en,es,tag,rows)=>({id,tab,tag,t:{en,es},rows});
const ex=(id,tab,en,es,xs,xe,ts,te)=>c(id,tab,en,es,'',[r(xs,xe,0,'Examen físico','Physical exam'),r(ts,te,0,'Pruebas complementarias','Complementary tests')]);
const K=[
c('hx-vitals','hx','Before you start','Antes de empezar','',[r('Anotar TA, FC, FR, temperatura y la queja del paciente.','Record BP, HR, RR, temperature and the patient’s chief complaint.')]),
c('hx-open','hx','Introduction & framing','Introducción y encuadre','',[
r('Toc, toc, toc. ¿Puedo pasar?','Knock, knock. May I come in?'),
r('¡Buenos días! Mi nombre es [nombre], estudiante de medicina, y estaré a cargo de su evaluación hoy. ¿Está de acuerdo con esto?','Good morning! My name is [name], a medical student, and I will be conducting your assessment today. Is that okay with you?'),
r('¿Me permite su nombre completo, por favor?','May I have your full name, please?'),
r('¿Existe algún nombre por el cual le gustaría que le llame?','Is there a name you would prefer I call you?'),
r('Yo me identifico con el pronombre «[…]»; ¿con cuál se identifica usted?','I use the pronoun “[…]”; which do you use?'),
r('¿Hay algo que pueda hacer para hacerlo sentir más cómodo?','Is there anything I can do to make you more comfortable?'),
r('¿Qué lo trae por aquí el día de hoy?','What brings you here today?'),
r('Lamento mucho escuchar eso. Haré todo lo que esté en mis manos para hacerle sentir mejor. Aparte de ese malestar, ¿hay algo más que le gustaría que hablemos?','I’m very sorry to hear that. I will do everything I can to help you feel better. Besides that complaint, is there anything else you would like us to discuss?'),
r('Aunque me vea escribiendo, toda mi atención está en usted, y todo lo que hablemos será estrictamente confidencial. ¿Okay?','Even if you see me writing, you have my full attention, and everything we discuss is strictly confidential. Okay?'),
r('Agenda: datos generales, su malestar, historial médico, psiquiátrico, familiar, social y sexual, revisión por sistemas, examen físico, diagnósticos y pruebas. Unos 15 minutos, ¿cuenta con ese tiempo?','Agenda: general data, your complaint, medical, psychiatric, family, social and sexual history, review of systems, physical exam, diagnoses and tests. About 15 minutes — do you have the time?'),
r('¿Le gustaría agregar algo más a nuestra agenda?','Would you like to add anything to our agenda?')]),
c('hx-demo','hx','General data','Datos generales','',[
r('Me comentó que su nombre era [nombre], ¿cierto?','You told me your name was [name], correct?'),
r('¿Cuál es su edad?','How old are you?'),
r('¿A qué se dedica usted?','What do you do for work?'),
r('¿Pertenece a alguna religión en particular?','Do you belong to a particular religion?'),
r('¿Cuál es su estatus marital?','What is your marital status?')]),
c('hx-pain','hx','Present illness: pain','Enfermedad actual: dolor','LIQOPPPRAAA',[
r('Cuénteme todo sobre ese dolor.','Tell me everything about this pain.'),
r('¿Me podría indicar con su dedo dónde le duele exactamente?','Could you point with your finger to exactly where it hurts?','L','Localización','Location'),
r('En la escala del 1 al 10, siendo 1 el dolor más leve y 10 el peor dolor de su vida, ¿cómo lo calificaría?','On a scale of 1 to 10, 1 the mildest and 10 the worst pain of your life, how would you rate it?','I','Intensidad','Intensity'),
r('Si tuviese que describir este dolor en una sola palabra, ¿cuál sería?','If you had to describe this pain in one word, what would it be?','Q','Calidad','Quality'),
r('¿Me podría decir cuándo le inició este dolor?','Could you tell me when this pain started?','O','Inicio','Onset'),
r('¿Qué estaba haciendo cuando le comenzó este dolor?','What were you doing when this pain began?','P','Evento precipitante','Precipitating event'),
r('¿Y le había pasado antes?','Has it happened to you before?','P','Episodios previos','Previous episodes'),
r('¿Siente que este dolor ha mejorado, empeorado o se ha mantenido igual?','Has this pain gotten better, worse, or stayed the same?','P','Progresión','Progression'),
r('Ese dolor, ¿se queda ahí o se mueve hacia otro lado?','Does the pain stay there or move somewhere else?','R','Irradiación','Radiation'),
r('¿Hay algo que lo mejore?','Is there anything that makes it better?','A','Atenuantes','Alleviating factors'),
r('¿Hay algo que lo empeore?','Is there anything that makes it worse?','A','Agravantes','Aggravating factors'),
r('¿Tiene alguna otra molestia que venga acompañada de este dolor?','Do you have any other discomfort that comes with this pain?','A','Síntomas asociados','Associated symptoms')]),
c('hx-nopain','hx','Present illness: not pain','Enfermedad actual: no dolor','DOPAAFA',[
r('¿Cuánto tiempo le dura [el síntoma]?','How long does [the symptom] last?','D','Duración','Duration'),
r('¿Cuándo y cómo empezó?','When and how did it start?','O','Origen / inicio','Onset'),
r('Desde que empezó, ¿ha mejorado o empeorado? ¿Lo ha sentido antes?','Since it started, has it gotten better or worse? Have you had it before?','P','Progresión / episodios previos','Progression / previous episodes'),
r('¿Hay algo que lo empeore?','Is there anything that makes it worse?','A','Agravantes','Aggravating factors'),
r('¿Hay algo que lo mejore o lo alivie?','Is there anything that makes it better or relieves it?','A','Atenuantes','Alleviating factors'),
r('¿Con qué frecuencia le ocurre?','How often does it happen?','F','Frecuencia','Frequency'),
r('¿Tiene algún otro síntoma que lo acompañe?','Do you have any other symptoms with it?','A','Asociados','Associated symptoms')]),
c('hx-pmh','hx','Past medical history','Historia médica pasada','',[
r('¿Hubo alguna complicación en el embarazo de su madre?','Were there any complications during your mother’s pregnancy?'),
r('¿Tuvo alguna complicación en su infancia?','Did you have any complications in childhood?'),
r('Y ahora en la adultez, ¿sufre de algo?','And now as an adult, do you suffer from anything?'),
r('¿Es alérgico a algo en particular?','Are you allergic to anything?'),
r('¿Está bajo alguna medicación actualmente?','Are you currently taking any medication?'),
r('¿Ha sido hospitalizado alguna vez?','Have you ever been hospitalized?'),
r('¿Alguna vez lo han operado?','Have you ever had surgery?'),
r('¿Ha sufrido algún trauma?','Have you had any trauma?'),
r('¿Ha recibido transfusiones de sangre antes?','Have you ever had a blood transfusion?'),
r('¿Ha estado en contacto con personas con los mismos síntomas?','Have you been in contact with people with the same symptoms?'),
r('¿Ha viajado recientemente?','Have you traveled recently?'),
r('¿Tiene todas sus vacunas al día?','Are all your vaccinations up to date?')]),
c('hx-puberty','hx','Puberty & sexual maturation','Pubertad y maduración sexual','',[
r('Ahora le haré preguntas sobre su maduración sexual. ¿Cuándo notó por primera vez cambios en su tono de voz? ¿Y crecimiento de su vello púbico y axilar?','Now I will ask about your sexual maturation. When did you first notice changes in your voice? And growth of pubic and underarm hair?',0,'Hombre','Male'),
r('¿Cuándo notó por primera vez el crecimiento de sus mamas? ¿Y de su vello púbico y axilar?','When did you first notice breast development? And growth of pubic and underarm hair?',0,'Mujer','Female')]),
c('hx-psych','hx','Psychiatric history','Historia psiquiátrica','',[
r('Ahora le haré una pregunta sobre su historia psiquiátrica; recuerde que todo lo que hablemos es estrictamente confidencial, ¿okay?','Now I will ask about your psychiatric history; remember that everything we discuss is strictly confidential, okay?'),
r('¿Alguna vez ha visitado algún psicólogo o psiquiatra?','Have you ever seen a psychologist or psychiatrist?')]),
c('hx-family','hx','Family history','Historia familiar','',[
r('Ahora le haré algunas preguntas sobre su familia, ¿okay?','Now I will ask a few questions about your family, okay?'),
r('Sus abuelos paternos, ¿se encuentran vivos y sanos?','Are your paternal grandparents alive and well?'),
r('Sus abuelos maternos, ¿se encuentran vivos y sanos?','Are your maternal grandparents alive and well?'),
r('Y sus padres, ¿se encuentran vivos y sanos?','And your parents, are they alive and well?'),
r('Y sus hijos, ¿se encuentran vivos y sanos?','And your children, are they alive and well?')]),
c('hx-social','hx','Social history & habits','Historia social y hábitos','',[
r('¿En qué tipo de vivienda reside? ¿De qué está hecha?','What type of home do you live in? What is it made of?'),
r('¿Con cuántas personas vive? ¿Cuántas habitaciones tiene?','How many people live with you? How many rooms does it have?'),
r('¿De dónde es el agua que usted toma?','Where does your drinking water come from?'),
r('¿Tiene mascotas? ¿Están vacunadas?','Do you have pets? Are they vaccinated?'),
r('¿Cómo se ve normalmente un plato de comida en su día a día?','What does a typical plate of food look like for you?'),
r('¿Hace ejercicio? ¿Qué hace, cuántas veces por semana y cuánto dura cada sesión?','Do you exercise? What do you do, how many times a week, and how long is each session?'),
r('¿Toma café? ¿Toma té? ¿Alguna bebida energizante?','Do you drink coffee? Tea? Any energy drinks?')]),
c('hx-subst','hx','Alcohol, tobacco & substances','Alcohol, tabaco y sustancias','CAGE',[
r('¿Toma alcohol?','Do you drink alcohol?'),
r('¿Ha sentido que debería disminuir la cantidad de alcohol que consume?','Have you felt you should cut down on your drinking?','C','Disminuir','Cut down'),
r('¿Le ha molestado que otras personas critiquen su forma de beber?','Have people annoyed you by criticizing your drinking?','A','Molestia','Annoyed'),
r('¿Se ha sentido culpable por su manera de beber?','Have you felt guilty about your drinking?','G','Culpa','Guilty'),
r('¿Ha necesitado beber alcohol en la mañana para sentirse mejor o quitarse la resaca?','Have you needed a drink in the morning to feel better or get rid of a hangover?','E','Al despertar','Eye-opener'),
r('¿Fuma? ¿Qué fuma, cuántas cajetillas al día y desde cuándo? Si ya dejó de fumar: ¿cuándo fue la última vez?','Do you smoke? What, how many packs a day, and since when? If they quit: when was the last time?',0,'Tabaco','Tobacco'),
r('¿Consume alguna sustancia recreativa? ¿Cuál, con qué frecuencia y desde cuándo?','Do you use any recreational substances? Which, how often, and since when?',0,'Sustancias recreativas','Recreational substances')]),
c('hx-sexual','hx','Sexual history','Historia sexual','',[
r('Le haré preguntas sobre su vida sexual. Todo es confidencial y, si en algún momento se siente incómodo, me lo hace saber de inmediato, ¿okay?','I will ask about your sexual life. Everything is confidential, and if you feel uncomfortable at any point, tell me right away, okay?'),
r('¿Es sexualmente activo?','Are you sexually active?'),
r('¿Cuál es su orientación sexual?','What is your sexual orientation?'),
r('¿Con cuántas parejas sexuales ha estado en los últimos 6 meses? ¿Y durante el último año?','How many sexual partners in the last 6 months? And in the last year?'),
r('¿Utiliza algún método de barrera?','Do you use any barrier method?'),
r('¿Alguna vez ha sufrido una enfermedad de transmisión sexual?','Have you ever had a sexually transmitted infection?'),
r('¿Se ha hecho pruebas de infecciones de transmisión sexual? ¿Podría compartir los resultados?','Have you been tested for STIs? Could you share the results?',0,'Normal: 1 al año; alto riesgo: cada 3–6 meses','Normal: yearly; high risk: every 3–6 months'),
r('¿Se ha hecho una prueba de VIH? ¿Hace cuánto? ¿Podría compartir el resultado?','Have you had an HIV test? How long ago? Could you share the result?',0,'Normal: 1 al año; alto riesgo: cada 3–6 meses','Normal: yearly; high risk: every 3–6 months')]),
c('hx-ros','hx','Review of systems','Revisión por sistemas','',[
r('Le haré algunas preguntas rápidas que puede responder con sí o no, ¿de acuerdo?','I will ask some quick questions you can answer yes or no, all right?'),
r('¿Ha ganado o perdido peso recientemente?\n¿Se ha sentido cansado?\n¿Se ha sentido estresado?\n¿Ha tenido problemas para dormir?\n¿Ha notado cambios en su apetito?','Have you recently gained or lost weight?\nHave you felt tired?\nHave you felt stressed?\nHave you had trouble sleeping?\nHave you noticed changes in your appetite?',0,'Constitucionales (5)','Constitutional (5)'),
r('¿Le duele la cabeza?\n¿Siente mareos?\n¿Tiene dificultad para mirar de lejos? ¿De cerca?\n¿Dificultad para detectar los olores?\n¿Secreciones saliendo de su nariz?\n¿Dificultad o dolor al tragar?\n¿Dificultad para detectar los sonidos?\n¿Secreciones saliendo de sus oídos?','Do you have headaches?\nDo you feel dizzy?\nDifficulty seeing far away? Up close?\nDifficulty detecting smells?\nDischarge from your nose?\nDifficulty or pain swallowing?\nDifficulty hearing sounds?\nDischarge from your ears?',0,'Cabeza y sentidos','Head & senses'),
r('¿Siente que el corazón le late rápidamente?\n¿Ha sentido dolor de pecho recientemente?\n¿Dificultad para tomar el aire?\n¿Dificultad para botar el aire?','Does your heart feel like it is beating fast?\nHave you had chest pain recently?\nDifficulty breathing in?\nDifficulty breathing out?',0,'Corazón y pulmón','Heart & lungs'),
r('¿Le duele al orinar?\n¿Ha visto sangre en su orina?','Does it hurt to urinate?\nHave you seen blood in your urine?',0,'Urinario','Urinary'),
r('¿Dificultad para mover alguna parte de su cuerpo?\n¿Debilidad muscular?\n¿Siente fríos los dedos de las manos y los pies?\n¿Siente hinchazón en los pies?','Difficulty moving any part of your body?\nMuscle weakness?\nDo your fingers and toes feel cold?\nSwelling in your feet?',0,'Movimiento y extremidades','Movement & limbs')]),
c('gyn-gpca','gyn','Obstetric history','Historia obstétrica','GPCA',[
r('¿Alguna vez ha quedado embarazada? ¿Cuántas veces?','Have you ever been pregnant? How many times?','G','Gestaciones','Pregnancies'),
r('¿Cuántos de esos embarazos fueron por parto natural?','How many of those were vaginal deliveries?','P','Partos','Deliveries'),
r('¿Cuántos de esos embarazos fueron por cesárea?','How many of those were by cesarean?','C','Cesáreas','Cesareans'),
r('¿Cuántos de esos embarazos ha perdido? Lamento mucho su pérdida.','How many of those pregnancies have you lost? I’m very sorry for your loss.','A','Abortos','Abortions / losses')]),
c('gyn-mens','gyn','Menstrual & gynecologic history','Historia menstrual y ginecológica','',[
r('Para entender mejor su salud ginecológica, le haré unas preguntas sobre su menstruación, ¿está bien?','To understand your gynecologic health better, I will ask about your periods, is that okay?'),
r('¿Cuándo fue su primera menstruación?','When was your first period?',0,'Menarquia','Menarche'),
r('¿Cuándo fue su última menstruación?','When was your last period?',0,'FUM','LMP'),
r('¿Cada cuánto le llega? ¿Es regular su ciclo?','How often does it come? Is your cycle regular?'),
r('¿Cuánto tiempo le dura el sangrado?','How long does the bleeding last?'),
r('¿Qué método utiliza para el sangrado? ¿Cada cuánto lo cambia? ¿Por higiene o por abundancia?','What do you use for the bleeding? How often do you change it? For hygiene or because of heavy flow?'),
r('¿Presenta alguna molestia durante la menstruación?','Do you have any discomfort during your period?'),
r('¿Cuándo fue su último chequeo ginecológico?','When was your last gynecologic checkup?'),
r('¿Se ha hecho un Papanicolaou? ¿Hace cuánto?','Have you had a Pap smear? How long ago?',0,'Normal: cada 3 años','Normal: every 3 years'),
r('¿Se ha hecho una mamografía? ¿Hace cuánto?','Have you had a mammogram? How long ago?',0,'Normal: cada 1–2 años','Normal: every 1–2 years'),
r('¿Utiliza algún método anticonceptivo? ¿Desde cuándo, cuál y cada cuánto?','Do you use contraception? Since when, which one, and how often?')]),
ex('cvs-exam','cvs','Cardiovascular: exam & tests','Cardiovascular: examen y pruebas','Auscultación cardíaca, palpación de pulsos y medición de TA.','Cardiac auscultation, palpation of pulses and BP measurement.','Electrocardiograma · Ecocardiograma · Troponinas y CK-MB · Radiografía PA de tórax','ECG · Echocardiogram · Troponins and CK-MB · PA chest X-ray'),
ex('res-exam','res','Respiratory: exam & tests','Respiratorio: examen y pruebas','Auscultación pulmonar y percusión.','Lung auscultation and percussion.','Radiografía de tórax PA · Espirometría · Serología de esputo · Gasometría arterial','PA chest X-ray · Spirometry · Sputum serology · Arterial blood gas'),
ex('git-exam','git','Abdomen: exam & tests','Abdomen: examen y pruebas','Inspección, auscultación, palpación y percusión.','Inspection, auscultation, palpation and percussion.','Sonografía abdominal · Enzimas hepáticas (AST/ALT) · Amilasa / lipasa · Tomografía abdominal','Abdominal sonography · Liver enzymes (AST/ALT) · Amylase / lipase · Abdominal CT'),
ex('endo-exam','endo','Head & neck: exam & tests','Cabeza y cuello: examen y pruebas','Inspección, palpación de tiroides y ganglios.','Inspection, palpation of thyroid and lymph nodes.','Perfil tiroideo · Ultrasonido tiroideo · Biopsia · Radiografía de senos paranasales · Prueba viral si hay linfadenopatía · Hisopado de mucosa para cultivo','Thyroid profile · Thyroid ultrasound · Biopsy · Sinus X-ray · Viral test if lymphadenopathy · Mucosal swab for culture'),
ex('neur-exam','neur','Neurology: exam & tests','Neurología: examen y pruebas','Evaluación de pares craneales, fuerza, sensibilidad y reflejos.','Cranial nerves, strength, sensation and reflexes.','Tomografía de cráneo sin contraste · Resonancia magnética · Punción lumbar','Non-contrast head CT · MRI · Lumbar puncture')
];
/* ---- Added from the Clinical Skills II/III slide decks ---- */
const x=(hen,hes,en,es)=>r(es,en,0,hes,hen);
K.push(
c('hn-eyes','endo','Eyes: inspection & tests','Ojos: inspección y pruebas','',[
x('Inspect','Inspección','Position and alignment (from above if protruding), eyebrows, lids (fissures, edema, color), lacrimal region, conjunctiva and sclera (depress lower lids), cornea/lens opacities, pupils (size, shape, symmetry)','Posición y alineación (desde arriba si protruyen), cejas, párpados (hendidura, edema, color), región lagrimal, conjuntiva y esclera (bajar párpados inferiores), opacidades de córnea/cristalino, pupilas (tamaño, forma, simetría)'),
x('Visual acuity','Agudeza visual','Well-lit Snellen chart, patient 20 ft away, one eye covered. 20/30 = distance from chart / distance at which a normal eye reads that line','Cartilla de Snellen bien iluminada, paciente a 20 pies, un ojo cubierto. 20/30 = distancia a la cartilla / distancia a la que un ojo normal lee esa línea'),
x('Visual fields','Campos visuales','Confrontation: arm’s length away, you and patient cover opposite eyes, patient stares at your open eye; wiggle fingers ~2 ft apart lateral to the ears. Kinetic: move a 5-mm red pin inward along each quadrant until it looks red','Confrontación: a un brazo de distancia, ambos cubren ojos opuestos y el paciente mira su ojo abierto; mueva los dedos a ~2 pies, lateral a las orejas. Cinética: mueva un alfiler rojo de 5 mm hacia adentro por cada cuadrante hasta que se vea rojo'),
x('Eye movements','Movimientos oculares','Follow your finger through six cardinal directions: conjugate gaze, nystagmus (a few beats at extreme lateral gaze are normal), lid lag, convergence','Siga el dedo en las seis direcciones cardinales: mirada conjugada, nistagmo (unos pocos latidos en mirada lateral extrema son normales), retraso palpebral, convergencia'),
x('Pupillary light reflex','Reflejo pupilar a la luz','Dim light, patient looks far away; shine light obliquely into each pupil. Direct: same eye constricts. Consensual: opposite eye constricts','Luz tenue, paciente mira lejos; luz oblicua en cada pupila. Directo: se contrae el mismo ojo. Consensual: se contrae el ojo opuesto'),
x('Ophthalmoscope','Oftalmoscopio','Darken room, lens disc at 0 diopters. Right hand and eye for the patient’s right eye (left for left). 15 in away, 15° lateral; find the red reflex and follow it inward toward the nasal side','Cuarto oscuro, disco en 0 dioptrías. Mano y ojo derechos para el ojo derecho del paciente (izquierdos para el izquierdo). A 15 pulgadas y 15° lateral; busque el reflejo rojo y sígalo hacia el lado nasal')]),
c('hn-ears','endo','Ears & hearing','Oídos y audición','',[
x('Auricle & canal','Pabellón y canal','Inspect and palpate the auricle. Otoscope: straighten the canal by pulling the auricle up and back, brace your hand, insert the speculum at a slight downward angle','Inspeccione y palpe el pabellón. Otoscopio: enderece el canal jalando el pabellón arriba y atrás, apoye la mano, inserte el espéculo con leve ángulo hacia abajo'),
x('Whispered voice','Voz susurrada','Screening test for hearing loss; exhale before whispering and use a standard method','Tamizaje de pérdida auditiva; exhale antes de susurrar y use un método estándar'),
x('Weber','Weber','Fork on the midline of the head. Normal: midline. Conductive loss: toward the affected ear. Sensorineural: away from the affected ear','Diapasón en la línea media. Normal: línea media. Conductiva: hacia el oído afectado. Neurosensorial: lejos del oído afectado'),
x('Rinne','Rinne','Bone (mastoid) vs air conduction. Normal: AC > BC. Conductive: BC > AC in the affected ear. Sensorineural: AC > BC in both ears','Conducción ósea (mastoides) vs aérea. Normal: CA > CO. Conductiva: CO > CA en el oído afectado. Neurosensorial: CA > CO en ambos')]),
c('hn-nose-mouth','endo','Nose, sinuses, mouth & pharynx','Nariz, senos, boca y faringe','',[
x('Nose','Nariz','Inspect anterior and inferior surfaces; otoscope light for the vestibule, mucosa over septum and turbinates, and the septum','Inspeccione superficies anterior e inferior; luz del otoscopio para vestíbulo, mucosa sobre tabique y cornetes, y tabique'),
x('Sinuses','Senos paranasales','Press up on the frontal sinuses under the brows (avoid the eyes), then on the maxillary sinuses','Presione hacia arriba los senos frontales bajo las cejas (evite los ojos), luego los maxilares'),
x('Mouth','Boca','Lips (color, moisture, lumps, ulcers, cracking), oral mucosa, gums and teeth, roof of mouth, tongue and floor of mouth','Labios (color, humedad, masas, úlceras, fisuras), mucosa oral, encías y dientes, paladar, lengua y piso de la boca'),
x('Pharynx','Faringe','Soft palate, pillars, uvula, tonsils: color, symmetry, exudate, swelling, ulceration, tonsillar enlargement','Paladar blando, pilares, úvula, amígdalas: color, simetría, exudado, edema, ulceración, aumento amigdalino')]),
c('hn-neck','endo','Neck, nodes & thyroid','Cuello, ganglios y tiroides','',[
x('Neck','Cuello','Inspect symmetry, masses, scars, parotid or submandibular enlargement, visible nodes','Inspeccione simetría, masas, cicatrices, aumento de parótida o submandibulares, ganglios visibles'),
x('Lymph nodes','Ganglios','Palpate: preauricular, posterior auricular, occipital, tonsillar, submandibular, submental, superficial cervical, posterior cervical, deep cervical chain, supraclavicular','Palpe: preauricular, auricular posterior, occipital, amigdalino, submandibular, submentoniano, cervical superficial, cervical posterior, cadena cervical profunda, supraclavicular'),
x('Trachea','Tráquea','Inspect and palpate for deviation from the midline','Inspeccione y palpe desviación de la línea media'),
x('Thyroid (posterior approach)','Tiroides (abordaje posterior)','Flex neck slightly forward; index fingers just below the cricoid; patient swallows (isthmus rises); displace trachea right and palpate the right lobe, repeat left. Note size, shape, consistency, nodules, tenderness; if enlarged, listen for a bruit','Flexione el cuello levemente; índices justo bajo el cricoides; el paciente traga (sube el istmo); desplace la tráquea a la derecha y palpe el lóbulo derecho, repita a la izquierda. Note tamaño, forma, consistencia, nódulos, dolor; si hay aumento, ausculte un soplo')]),
c('res-landmarks','res','Chest landmarks & lobes','Referencias torácicas y lóbulos','',[
x('Landmarks','Referencias','C7 spinous process, sternal (Louis) angle, tip of scapula. Vertical lines: midsternal, midclavicular, anterior / mid / posterior axillary, scapular, vertebral','Apófisis espinosa de C7, ángulo esternal (de Louis), punta de la escápula. Líneas verticales: medioesternal, medioclavicular, axilar anterior / media / posterior, escapular, vertebral'),
x('Lobes','Lóbulos','Oblique (major) fissure in both lungs; horizontal (minor) fissure on the right only. Right: upper, middle, lower. Left: upper, lower','Cisura oblicua (mayor) en ambos pulmones; horizontal (menor) solo a la derecha. Derecho: superior, medio, inferior. Izquierdo: superior, inferior')]),
c('res-technique','res','Lungs: technique','Pulmones: técnica','',[
x('Order','Orden','Posterior chest with patient sitting, anterior chest supine. Compare side to side. Inspect, palpate, percuss, auscultate','Tórax posterior sentado, anterior en supino. Compare de lado a lado. Inspeccione, palpe, percuta, ausculte'),
x('Palpate','Palpación','Tender areas; chest expansion (thumbs at the 10th rib, watch them separate on inspiration); tactile fremitus while the patient speaks','Zonas dolorosas; expansión torácica (pulgares a nivel de la 10.ª costilla, vea cómo se separan al inspirar); frémito táctil mientras el paciente habla'),
x('Percuss','Percusión','Side to side, lightest percussion that gives a clear note (reaches 5–7 cm). Flat, dull, resonant, hyperresonant, tympanic. Estimate diaphragmatic excursion','De lado a lado, la percusión más suave que dé un tono claro (llega a 5–7 cm). Mate, submate, resonante, hiperresonante, timpánico. Estime la excursión diafragmática'),
x('Auscultate','Auscultación','Diaphragm, deep breaths through an open mouth, same pattern as percussion, at least one full breath per spot. Vesicular: soft, low, most of the lungs. Bronchial: loud, high, over manubrium. Bronchovesicular: intermediate, 1st–2nd interspaces. Added: crackles, wheezes, rhonchi','Diafragma, respiraciones profundas con la boca abierta, mismo patrón que la percusión, al menos una respiración completa por sitio. Vesicular: suave, grave, casi todo el pulmón. Bronquial: fuerte, agudo, sobre el manubrio. Broncovesicular: intermedio, 1.º–2.º espacios. Agregados: crepitantes, sibilancias, roncus')]),
c('cvs-jvp','cvs','JVP & carotid pulse','PVY y pulso carotídeo','',[
x('JVP','PVY','Reflects right atrial pressure. Head of bed at 30°, head turned slightly left, find the top of the venous pulsations; ruler upright on the sternal angle with a card level from the JVP. 3–4 cm above the angle is normal','Refleja la presión de la aurícula derecha. Cabecera a 30°, cabeza girada levemente a la izquierda, ubique el punto más alto de las pulsaciones venosas; regla vertical en el ángulo esternal con una tarjeta horizontal desde la PVY. 3–4 cm sobre el ángulo es normal'),
x('Carotid','Carótida','Head at 30°; index and middle fingers, right then left, never both at once. Upstroke: brisk = normal, delayed = aortic stenosis, bounding = aortic insufficiency. Listen for bruits','Cabecera a 30°; dedos índice y medio, derecha y luego izquierda, nunca ambas a la vez. Pulso: rápido = normal, retrasado = estenosis aórtica, saltón = insuficiencia aórtica. Ausculte soplos')]),
c('cvs-precordium','cvs','Precordium','Precordio','',[
x('Palpate','Palpación','Finger pads for heaves or lifts, ball of the hand for thrills, over aortic, pulmonic, left parasternal and apical areas','Yemas para elevaciones, base de la mano para frémitos, sobre áreas aórtica, pulmonar, paraesternal izquierda y apical'),
x('PMI','Latido de la punta','Locate by interspace and cm from the midsternal line; assess location, amplitude, duration, diameter. Tapping = normal; sustained = LV hypertrophy (hypertension, aortic stenosis); diffuse = dilated ventricle (heart failure, cardiomyopathy)','Ubique por espacio intercostal y cm desde la línea medioesternal; evalúe ubicación, amplitud, duración, diámetro. Que golpea = normal; sostenido = hipertrofia de VI (hipertensión, estenosis aórtica); difuso = ventrículo dilatado (insuficiencia cardíaca, miocardiopatía)'),
x('Auscultation','Auscultación','Six areas: aortic (R 2nd space), pulmonic (L 2nd), tricuspid (lower L sternal border), mitral (apex, L 5th space midclavicular). Diaphragm for S1, S2, S4 and most murmurs; bell at the apex for S3 and the rumble of mitral stenosis','Seis áreas: aórtica (2.º espacio der.), pulmonar (2.º izq.), tricúspide (borde esternal izq. inferior), mitral (ápex, 5.º espacio izq. medioclavicular). Diafragma para S1, S2, S4 y la mayoría de soplos; campana en el ápex para S3 y el retumbo de la estenosis mitral')]),
c('git-order','git','Abdomen: technique','Abdomen: técnica','',[
x('Prepare','Preparación','Empty bladder, supine and comfortable, hips and knees flexed, warm hands and stethoscope, locate painful areas first','Vejiga vacía, supino y cómodo, caderas y rodillas flexionadas, manos y estetoscopio tibios, ubique primero las zonas dolorosas'),
x('Inspect','Inspección','Skin (scars, striae, veins, rashes), umbilicus, contour (flat, rounded, protuberant, scaphoid), symmetry, peristalsis, pulsations','Piel (cicatrices, estrías, venas, erupciones), ombligo, contorno (plano, redondeado, protuberante, excavado), simetría, peristalsis, pulsaciones'),
x('Auscultate first','Auscultar primero','Always before palpating or percussing. Bowel sounds 5–34 per minute (one spot is enough). Bruits over aorta, iliac and femoral arteries; friction rubs over liver and spleen','Siempre antes de palpar o percutir. Ruidos intestinales 5–34 por minuto (basta un sitio). Soplos sobre aorta, ilíacas y femorales; roces sobre hígado y bazo'),
x('Percuss','Percusión','All 9 regions: tympany vs dullness (stool, mass). Liver span: midclavicular 6–12 cm (larger = enlarged), midsternal 4–8 cm (smaller = small cirrhotic liver). Spleen: dullness in Traube’s space, or splenic percussion sign (tympany turns dull on inspiration)','Las 9 regiones: timpanismo vs matidez (heces, masa). Hepatimetría: medioclavicular 6–12 cm (mayor = hepatomegalia), medioesternal 4–8 cm (menor = hígado cirrótico pequeño). Bazo: matidez en el espacio de Traube, o signo de percusión esplénica (el timpanismo se vuelve mate al inspirar)')]),
c('git-palpation','git','Abdomen: palpation','Abdomen: palpación','',[
x('Light','Superficial','Gentle probing; superficial organs and masses; voluntary vs involuntary guarding (relax: breathe out, mouth open with jaw dropped)','Sondeo suave; órganos superficiales y masas; defensa voluntaria vs involuntaria (relaje: espirar, boca abierta con la mandíbula caída)'),
x('Deep','Profunda','Periumbilical area and both lower quadrants. Rebound tenderness: pain increases when pressure is released','Zona periumbilical y ambos cuadrantes inferiores. Dolor de rebote: aumenta al soltar la presión'),
x('Liver & spleen','Hígado y bazo','Left hand supports the back at the 11th–12th ribs; right hand presses below the liver border and moves up while the patient breathes in deeply. Obese: hooking technique. Spleen the same way from the left; a palpable tip suggests splenomegaly','La mano izquierda sostiene la espalda a nivel de 11.ª–12.ª costillas; la derecha presiona bajo el borde hepático y asciende mientras el paciente inspira profundo. Obeso: técnica del gancho. Bazo igual desde la izquierda; una punta palpable sugiere esplenomegalia'),
x('Kidneys','Riñones','Bimanual: one hand under the 12th rib lifts, the other presses deep in the quadrant at peak inspiration to “capture” the kidney. Check CVA tenderness and suprapubic bladder tenderness','Bimanual: una mano bajo la 12.ª costilla eleva, la otra presiona profundo en el cuadrante en inspiración máxima para “capturar” el riñón. Evalúe dolor en el ángulo costovertebral y la vejiga suprapúbica'),
x('Pain types','Tipos de dolor','Visceral: gnawing or cramping, hard to localize. Parietal: severe, easy to localize (appendicitis). Referred: shared spinal innervation (gallbladder pain in the shoulder)','Visceral: sordo o cólico, difícil de localizar. Parietal: intenso, fácil de localizar (apendicitis). Referido: misma inervación espinal (dolor de vesícula en el hombro)')]),
c('msk-upper','msk','Shoulder, elbow, wrist & hand','Hombro, codo, muñeca y mano','',[
x('General approach','Abordaje general','Inspect symmetry, alignment, deformity, skin changes, nodules, atrophy, crepitus; assess swelling, warmth, tenderness, redness; range of motion and joint-specific maneuvers for stability, ligaments, tendons, bursae','Inspeccione simetría, alineación, deformidad, cambios de piel, nódulos, atrofia, crepitación; evalúe edema, calor, dolor, enrojecimiento; rango de movimiento y maniobras específicas para estabilidad, ligamentos, tendones, bursas'),
x('Shoulder','Hombro','Inspect swelling, deformity, atrophy, position; palpate the three bony landmarks and tender areas. ROM: flexion, extension, abduction, adduction, internal rotation (hands behind back), external rotation (hands behind neck)','Inspeccione edema, deformidad, atrofia, posición; palpe las tres referencias óseas y zonas dolorosas. ROM: flexión, extensión, abducción, aducción, rotación interna (manos tras la espalda), rotación externa (manos tras la nuca)'),
x('Elbow','Codo','Support the forearm with the elbow flexed ~70°; identify medial and lateral epicondyles and the olecranon; palpate the olecranon and press the epicondyles for tenderness','Sostenga el antebrazo con el codo flexionado ~70°; identifique epicóndilos medial y lateral y el olécranon; palpe el olécranon y presione los epicóndilos'),
x('Wrist & hand','Muñeca y mano','Fingers rest slightly flexed, nearly parallel. Palpate distal radius and ulna, eight carpal bones, MCP/PIP/DIP, anatomic snuffbox. ROM: wrist flexion, extension, radial and ulnar deviation; fingers flexion, extension, abduction, adduction; thumb incl. opposition. Test grip and median, ulnar, radial sensation','Los dedos descansan levemente flexionados y casi paralelos. Palpe radio y cúbito distales, ocho huesos del carpo, MCF/IFP/IFD, tabaquera anatómica. ROM: muñeca flexión, extensión, desviación radial y cubital; dedos flexión, extensión, abducción, aducción; pulgar incl. oposición. Pruebe fuerza de agarre y sensibilidad de mediano, cubital, radial')]),
c('msk-lower','msk','Spine, hip, knee & ankle','Columna, cadera, rodilla y tobillo','',[
x('Spine','Columna','Inspect curves from the side; shoulders, iliac crests, gluteal folds from behind. Palpate spinous processes, neck facet joints, lumbar step-offs, paravertebral muscles, sacroiliac joint. ROM: neck flexion, extension, rotation, lateral bending; trunk forward (touch toes), backward, rotation, side bending','Inspeccione curvaturas de lado; hombros, crestas ilíacas, pliegues glúteos por detrás. Palpe apófisis espinosas, facetas cervicales, escalones lumbares, músculos paravertebrales, articulación sacroilíaca. ROM: cuello flexión, extensión, rotación, inclinación lateral; tronco adelante (tocar los pies), atrás, rotación, inclinación lateral'),
x('Hip','Cadera','Gait: swing and stance, base 2–4 in., smooth pelvic shift, knee flexed in stance. Palpate iliac crest, ASIS, greater trochanter, pubic symphysis, PSIS, ischial tuberosity, inguinal ligament. ROM: flexion (check flexion deformity), extension, abduction, adduction, internal and external rotation at 90° flexion','Marcha: oscilación y apoyo, base 2–4 pulg., desplazamiento pélvico suave, rodilla flexionada en el apoyo. Palpe cresta ilíaca, EIAS, trocánter mayor, sínfisis del pubis, EIPS, tuberosidad isquiática, ligamento inguinal. ROM: flexión (busque deformidad en flexión), extensión, abducción, aducción, rotación interna y externa con flexión de 90°'),
x('Knee','Rodilla','Inspect swelling, quadriceps atrophy, gait. Palpate sitting: patellar margins, epicondyles, tibial plateau, tibial tubercle; flexed: joint line, MCL/LCL, patellar tendon, bursae. If swollen: bulge or balloon sign, ballottement of the patella. ROM: flexion, extension, rotation','Inspeccione edema, atrofia del cuádriceps, marcha. Palpe sentado: bordes de la rótula, epicóndilos, platillo tibial, tuberosidad tibial; flexionada: línea articular, LCM/LCL, tendón rotuliano, bursas. Si hay edema: signo del bulto o del balón, peloteo rotuliano. ROM: flexión, extensión, rotación')]),
c('neur-overview','neur','Neurologic exam: overview','Examen neurológico: panorama','',[
x('Equipment','Equipo','Reflex hammer, 128 and 512 (or 1024) Hz tuning forks, Snellen chart, penlight or otoscope, wooden cotton swabs, paper clips','Martillo de reflejos, diapasones de 128 y 512 (o 1024) Hz, cartilla de Snellen, linterna u otoscopio, hisopos de madera, clips'),
x('Seven categories','Siete categorías','Consciousness and cognition, cranial nerves, motor, coordination and gait, reflexes, sensory, special tests. Always compare left to right; think central vs peripheral','Conciencia y cognición, pares craneales, motor, coordinación y marcha, reflejos, sensibilidad, pruebas especiales. Compare siempre izquierda y derecha; piense central vs periférico'),
x('Level of consciousness','Nivel de conciencia','Alert; lethargy (loud voice, call the name); obtundation (shake gently); stupor (painful stimulus: pinch tendon, rub sternum, pencil on nail bed); coma (repeated painful stimuli)','Alerta; letargo (voz fuerte, llamar por nombre); obnubilación (sacudir suavemente); estupor (estímulo doloroso: pellizcar tendón, frotar esternón, lápiz en el lecho ungueal); coma (estímulos dolorosos repetidos)')]),
c('neur-cn','neur','Cranial nerves','Pares craneales','',[
x('I Olfactory','I Olfatorio','Smell test: identify a familiar odor, one nostril at a time','Prueba del olfato: identificar un olor familiar, una fosa nasal a la vez'),
x('II Optic','II Óptico','Acuity, visual fields, pupillary light and accommodation reactions, fundi','Agudeza, campos visuales, reflejos pupilares a la luz y acomodación, fondo de ojo'),
x('III, IV, VI','III, IV, VI','Extraocular movements (IV: inward and down; VI: lateral); III also ptosis and pupils','Movimientos extraoculares (IV: adentro y abajo; VI: lateral); III también ptosis y pupilas'),
x('V Trigeminal','V Trigémino','Temporal and masseter strength; pain sensation in the three divisions; corneal reflex','Fuerza de temporal y masetero; sensibilidad dolorosa en las tres divisiones; reflejo corneal'),
x('VII Facial','VII Facial','Droop or asymmetry; raise eyebrows, close eyes against resistance, smile, frown, show teeth, puff cheeks; taste','Caída o asimetría; elevar cejas, cerrar ojos contra resistencia, sonreír, fruncir el ceño, mostrar dientes, inflar mejillas; gusto'),
x('VIII Acoustic','VIII Acústico','Screen hearing; Weber; Rinne','Tamizaje auditivo; Weber; Rinne'),
x('IX, X','IX, X','Voice (hoarse, nasal), swallowing, say “Ah” (palate rises), gag reflex','Voz (ronca, nasal), deglución, decir “Ah” (sube el paladar), reflejo nauseoso'),
x('XI Accessory','XI Accesorio','Shoulder and neck movements','Movimientos de hombro y cuello'),
x('XII Hypoglossal','XII Hipogloso','Articulation; tongue at rest, protruded, moved side to side','Articulación; lengua en reposo, protruida y movida de lado a lado')]),
c('neur-motor','neur','Motor, reflexes, sensory & coordination','Motor, reflejos, sensibilidad y coordinación','',[
x('Motor','Motor','Position, involuntary movements (tics, tremor, fasciculations), bulk (atrophy), tone (spasticity vs flaccidity), strength 0–5 against resistance, always side to side','Posición, movimientos involuntarios (tics, temblor, fasciculaciones), volumen (atrofia), tono (espasticidad vs flacidez), fuerza 0–5 contra resistencia, siempre comparando lados'),
x('Reflexes','Reflejos','Normal 2+ (scale 0–4+). Biceps C5–C6, triceps C6–C7, brachioradialis C5–C6, patellar L2–L4, ankle S1–S2; plantar response (Babinski)','Normal 2+ (escala 0–4+). Bíceps C5–C6, tríceps C6–C7, braquiorradial C5–C6, rotuliano L2–L4, aquíleo S1–S2; respuesta plantar (Babinski)'),
x('Sensory','Sensibilidad','Pain and temperature (spinothalamic); position and vibration (posterior columns); light touch (both); discriminative: stereognosis, graphesthesia, two-point discrimination, point localization','Dolor y temperatura (espinotalámico); posición y vibración (columnas posteriores); tacto ligero (ambas); discriminativa: estereognosia, grafestesia, discriminación de dos puntos, localización puntual'),
x('Coordination & gait','Coordinación y marcha','Rapid alternating movements, heel-to-shin, finger-to-nose, gait. Romberg: feet together, eyes open then closed (20 s)','Movimientos alternantes rápidos, talón-rodilla, dedo-nariz, marcha. Romberg: pies juntos, ojos abiertos y luego cerrados (20 s)')]),
c('psy-mse','psy','Mental status evaluation','Evaluación del estado mental','',[
x('Orientation','Orientación','Time (date), place (hospital name), person (own name)','Tiempo (fecha), lugar (nombre del hospital), persona (nombre propio)'),
x('Memory','Memoria','Recent: remember 3 objects, ask again in 3 minutes. Remote: recall an event from the past','Reciente: recordar 3 objetos, preguntar de nuevo a los 3 minutos. Remota: recordar un suceso del pasado'),
x('Calculation & concentration','Cálculo y concentración','Simple arithmetic; spell a 5-letter word forward and backward','Cálculos aritméticos simples; deletrear una palabra de 5 letras al derecho y al revés'),
x('Language','Lenguaje','Vocabulary: name as many objects in a category as possible in 1 min. Naming an object. Commands: 1-step, then 3-step. Writing a full sentence (ignore spelling)','Vocabulario: nombrar objetos de una categoría en 1 min. Nominación de un objeto. Comandos: de 1 paso y luego de 3 pasos. Escribir una oración completa (ignorar ortografía)'),
x('Constructive ability','Habilidad constructiva','Draw a clock with numbers and hands, or two intersecting pentagons','Dibujar un reloj con números y manecillas, o dos pentágonos que se intersecan'),
x('Abstraction & judgment','Abstracción y juicio','Meaning of a proverb; what items have in common (cat, dog, pig, rabbit); what to do in a hypothetical situation (e.g., caught in a fire)','Significado de un refrán; qué tienen en común varios objetos (gato, perro, cerdo, conejo); qué haría en una situación hipotética (p. ej., un incendio)')]),
c('more-skin','more','Skin, hair & nails','Piel, cabello y uñas','ABCDE',[
x('Technique','Técnica','Gown and drape; patient seated, or supine then prone. Inspect all skin in natural light (artificial light distorts color), including scalp, palms, soles, web spaces; ruler, magnifier or dermoscope','Bata y campos; paciente sentado, o supino y luego prono. Inspeccione toda la piel con luz natural (la artificial distorsiona el color), incluyendo cuero cabelludo, palmas, plantas, espacios interdigitales; regla, lupa o dermatoscopio'),
x('Inspect & palpate','Inspección y palpación','Color, moisture, temperature, texture, mobility and turgor, lesions','Color, humedad, temperatura, textura, movilidad y turgor, lesiones'),
x('Describe lesions','Describir lesiones','Number, size (mm/cm), color (blanching or not), shape, texture, primary lesion (macule/patch, papule/plaque, vesicle/bulla), location, configuration (grouped, annular, linear)','Número, tamaño (mm/cm), color (con o sin blanqueo), forma, textura, lesión primaria (mácula/parche, pápula/placa, vesícula/ampolla), ubicación, configuración (agrupada, anular, lineal)'),
r('Asimetría, Bordes irregulares, Color (dos o más), Diámetro > 6 mm, Evolución (cambios). Enseñe el autoexamen a quienes tienen alta exposición solar, melanoma previo o familiar, o más de 50 lunares','Asymmetry, uneven Borders, Color (two or more), Diameter > 6 mm, Evolution (change). Teach self-exam to those with high sun exposure, prior or family melanoma, or more than 50 moles',0,'Melanoma','Melanoma')]),
c('more-peds','more','Children: infancy to adolescence','Niños: de la infancia a la adolescencia','',[
x('Stages','Etapas','Newborn; infancy 0–12 months; early childhood 1–4 y; middle childhood 5–10 y; adolescence 11–20 y','Recién nacido; lactancia 0–12 meses; primera infancia 1–4 años; infancia media 5–10 años; adolescencia 11–20 años'),
x('Vital signs','Signos vitales','Weight and height every visit, BMI each visit, head circumference birth to 36 months, BP from age 2. Pulse and respiratory rate are higher in infancy. Temperature: rectal < 2 months, tympanic ≥ 2 months','Peso y talla en cada visita, IMC en cada visita, perímetro cefálico del nacimiento a 36 meses, PA desde los 2 años. Pulso y frecuencia respiratoria más altos en la infancia. Temperatura: rectal < 2 meses, timpánica ≥ 2 meses'),
x('Apgar','Apgar','Heart rate, respiratory effort, muscle tone, reflex irritability, color; 0–2 each. 1 min: 0–4 severe depression, 5–7 some, 8–10 normal. 5 min: 8–10 normal, 0–7 high risk','Frecuencia cardíaca, esfuerzo respiratorio, tono muscular, irritabilidad refleja, color; 0–2 cada uno. 1 min: 0–4 depresión grave, 5–7 moderada, 8–10 normal. 5 min: 8–10 normal, 0–7 alto riesgo'),
x('Newborn sequence','Secuencia del recién nacido','Observe activity; head, neck, heart, lungs, abdomen, genitourinary; lower extremities, back; ears, mouth; eyes when open; skin throughout; nervous system; hips','Observe la actividad; cabeza, cuello, corazón, pulmones, abdomen, genitourinario; extremidades inferiores, espalda; oídos, boca; ojos al abrirse; piel durante todo el examen; sistema nervioso; caderas')]),
c('more-prof','more','Professionalism','Profesionalismo','',[
x('Principles','Principios','Primacy of patient welfare, patient autonomy, social justice','Primacía del bienestar del paciente, autonomía del paciente, justicia social'),
x('Ten commitments','Diez compromisos','Professional competence; honesty with patients; confidentiality; appropriate relationships; improving quality of care; improving access; just distribution of finite resources; scientific knowledge; managing conflicts of interest; professional responsibilities','Competencia profesional; honestidad con los pacientes; confidencialidad; relaciones apropiadas; mejorar la calidad; mejorar el acceso; distribución justa de recursos finitos; conocimiento científico; manejar conflictos de interés; responsabilidades profesionales'),
x('Attributes','Atributos','Honesty and integrity; responsibility and accountability; dedication to optimum performance; knowing your limits; respect, compassion, empathy, altruism','Honestidad e integridad; responsabilidad y rendición de cuentas; dedicación al mejor desempeño; conocer sus límites; respeto, compasión, empatía, altruismo')])
);
/* ---- Scales & classifications (from the handwritten notes) ---- */
const cx=(hen,hes,en,es,col)=>{const w=x(hen,hes,en,es);w.col=col;return w;};
const ck=(k,en,es)=>r(es,en,String(k));
const after=(id,card)=>K.splice(K.findIndex(k=>k.id==id)+1,0,card);
after('neur-overview',c('neur-gcs','neur','Glasgow Coma Scale','Escala de coma de Glasgow','EVM',[
x('Eye opening (E) · 4','Apertura ocular (E) · 4',"4  Spontaneous\n3  To verbal stimuli\n2  To painful stimuli\n1  None","4  Espontánea\n3  Al estímulo verbal\n2  Al estímulo doloroso\n1  Ninguna"),
x('Verbal response (V) · 5','Respuesta verbal (V) · 5',"5  Oriented\n4  Confused\n3  Inappropriate words\n2  Incomprehensible sounds\n1  None","5  Orientada\n4  Confusa\n3  Palabras inapropiadas\n2  Sonidos incomprensibles\n1  Ninguna"),
x('Motor response (M) · 6','Respuesta motora (M) · 6',"6  Follows commands\n5  Localizes pain\n4  Withdrawal to pain\n3  Abnormal flexion (decorticate posture)\n2  Abnormal extension (decerebrate posture)\n1  None","6  Obedece órdenes\n5  Localiza el dolor\n4  Retira ante el dolor\n3  Flexión anormal (postura de decorticación)\n2  Extensión anormal (postura de descerebración)\n1  Ninguna"),
x('GCS-P','GCS-P','GCS-P: GCS adjusted for pupillary reactivity','GCS-P: GCS ajustada por la reactividad pupilar')]));
after('neur-motor',c('neur-motor-exam','neur','Motor exam: grades','Examen motor: grados','',[
ck(0,'No movement','Sin movimiento'),
ck(1,'Hyporeflexia','Hiporreflexia'),
ck(2,'Normal','Normal'),
ck(3,'Hyperreflexia (transitory clonus)','Hiperreflexia (clono transitorio)'),
ck(4,'Hyperreflexia (sustained or permanent clonus)','Hiperreflexia (clono sostenido o permanente)')]));
after('neur-motor-exam',c('neur-mmt','neur','Manual muscle testing (MMT)','Evaluación manual de la fuerza muscular (MMT)','MMT',[
ck(0,'No visible or palpable contraction','Sin contracción visible ni palpable'),
ck(1,'Visible or palpable contraction without motion','Contracción visible o palpable sin movimiento'),
ck(2,'Full range of motion, gravity eliminated','Rango de movimiento completo, sin gravedad'),
ck(3,'Full range of motion, against gravity','Rango de movimiento completo, contra la gravedad'),
ck(4,'Full range of motion, against gravity, moderate resistance','Rango de movimiento completo, contra la gravedad, resistencia moderada'),
ck(5,'Full range of motion, against gravity, maximum resistance','Rango de movimiento completo, contra la gravedad, resistencia máxima')]));
after('psy-mse',c('psy-mmse','psy','Mini-Mental: domains','Mini-Mental: dominios','',[
ck(1,'Orientation','Orientación'),ck(2,'Short-term memory','Memoria corta'),ck(3,'Long-term memory','Memoria larga'),
ck(4,'Calculation','Cálculo'),ck(5,'Vocabulary','Vocabulario'),ck(6,'Concentration','Concentración'),
ck(7,'Naming','Nominación'),ck(8,'Commands','Comando'),ck(9,'Writing','Escritura'),
ck(10,'Constructive capacity','Construcción'),ck(11,'Abstract thought','Abstracto'),ck(12,'Judgement','Juicio'),
ck(13,'Medium-term memory','Memoria mediana')]));
after('cvs-precordium',c('cvs-htn','cvs','Essential hypertension stages','Estadios de la hipertensión esencial','HTN',[
cx('Normal','Normal','Systolic < 120 · Diastolic < 80 (average)','Sistólica < 120 · Diastólica < 80 (promedio)','var(--s0)'),
cx('Prehypertension','Prehipertensión','Systolic 120–129 · Diastolic < 80','Sistólica 120–129 · Diastólica < 80','var(--s1)'),
cx('Hypertension stage 1','Hipertensión estadio 1','Systolic 130–139 · Diastolic 80–89','Sistólica 130–139 · Diastólica 80–89','var(--s2)'),
cx('Hypertension stage 2','Hipertensión estadio 2','Systolic ≥ 140 · Diastolic ≥ 90','Sistólica ≥ 140 · Diastólica ≥ 90','var(--s3)'),
cx('Hypertensive crisis (urgent)','Crisis hipertensiva (urgencia)','Systolic ≥ 180 · Diastolic ≥ 120, no target organ damage','Sistólica ≥ 180 · Diastólica ≥ 120, sin daño a órgano blanco','var(--s4)'),
cx('Hypertensive crisis (emergent)','Crisis hipertensiva (emergencia)','Systolic ≥ 180 · Diastolic ≥ 120, target organ damage','Sistólica ≥ 180 · Diastólica ≥ 120, con daño a órgano blanco','var(--s5)'),
x('White coat hypertension','Hipertensión de bata blanca','Confirm with ambulatory blood pressure (at home)','Confirme con presión arterial ambulatoria (en casa)'),
x('Isolated systolic hypertension','Hipertensión sistólica aislada','Systolic ≥ 140 · Diastolic < 90. More common in the elderly (geriatric); indicative of cardiovascular complications','Sistólica ≥ 140 · Diastólica < 90. Más común en ancianos (geriátrico); indica complicaciones cardiovasculares'),
x('Isolated diastolic hypertension','Hipertensión diastólica aislada','Systolic < 140 · Diastolic ≥ 90. More common in younger patients','Sistólica < 140 · Diastólica ≥ 90. Más común en pacientes jóvenes')]));
const bmi=c('more-bmi','more','BMI classifications & calculator','Clasificación del IMC y calculadora','BMI',[
cx('Underweight','Bajo peso','BMI < 18.5','IMC < 18.5','var(--s6)'),
cx('Normal','Normal','BMI 18.5–24.9','IMC 18.5–24.9','var(--s0)'),
cx('Overweight','Sobrepeso','BMI 25–29.9','IMC 25–29.9','var(--s1)'),
cx('Obesity I','Obesidad I','BMI 30–34.9','IMC 30–34.9','var(--s2)'),
cx('Obesity II','Obesidad II','BMI 35–39.9','IMC 35–39.9','var(--s3)'),
cx('Obesity III','Obesidad III','BMI ≥ 40','IMC ≥ 40','var(--s4)')]);
bmi.tool='bmi';K.splice(K.findIndex(k=>k.id=='more-skin'),0,bmi);
const snc=c('hn-snellen','endo','Snellen chart (interactive)','Cartilla de Snellen (interactiva)','',[
x('Setup','Preparación','Chart well lit at 20 ft (6 m); patient wears usual correction and covers one eye with a card. On screen: calibrate once, then pick the distance','Cartilla bien iluminada a 20 pies (6 m); el paciente usa su corrección habitual y cubre un ojo con una tarjeta. En pantalla: calibre una vez y elija la distancia'),
x('Reading','Lectura','Patient reads the smallest line possible. 20/40 = at 20 ft the patient reads what a normal eye reads at 40 ft. Record each eye (OD, OS, OU) and misses, e.g. 20/40 −2','El paciente lee la línea más pequeña posible. 20/40 = a 20 pies lee lo que un ojo normal lee a 40 pies. Anote cada ojo (OD, OS, OU) y los errores, p. ej. 20/40 −2')]);
snc.tool='snellen';K.splice(K.findIndex(k=>k.id=='hn-eyes')+1,0,snc);
/* ---- Pathologies (from Semiología 1 – Patologías, M. V. Santos) ---- */
const GR=[['headache','Headache','Dolor de cabeza'],['dizzy','Dizziness','Mareos'],['throat','Sore throat','Dolor de garganta'],['chest','Chest pain','Dolor en el pecho'],['palp','Palpitations','Palpitaciones'],['conf','Confusion / memory loss','Confusión / pérdida de memoria'],['vis','Vision loss','Pérdida de visión'],['loc','Loss of consciousness','Pérdida de conciencia'],['weak','Tingling / weakness','Hormigueo / debilidad'],['fat','Fatigue & sleepiness','Fatiga y somnolencia'],['sweat','Night sweats','Sudoración nocturna'],['cough','Cough & dyspnea','Tos y dificultad respiratoria'],['dys','Dysphagia','Disfagia'],['neck','Neck mass','Masa en el cuello'],['nv','Nausea / vomiting','Náusea / vómito'],['abd','Abdominal pain','Dolor abdominal'],['bowel','Constipation / diarrhea','Constipación / diarrea'],['gib','GI bleeding','Sangrado digestivo']];
const y=(h,hs,t)=>x(h,hs,t,t);
const P=(g,id,en,es,a,b,t,d,e)=>{const k=c('p-'+id,'path',en,es,'',[y('Symptoms','Síntomas',a),y('Differential','Dx diferencial',b),y('Tests','Estudios',t),y('Treatment','Tratamiento',d),y('Physical exam','Examen físico',e)]);k.g=g;K.push(k);};
P('headache','migraine','Migraine with aura','Migraña con aura','Cefalea pulsátil unilateral (2–3 h) · aura visual · déficit neurológico transitorio · náuseas y vómitos · antecedentes familiares','Cefalea tensional · cefalea en racimos · pseudotumor cerebri · vasculitis del SNC · crisis parcial · neoplasia intracraneal','CBC · VSG · TC / RM de cráneo · punción lumbar si hay duda','Agudo: AINEs, triptanos\nProfilaxis: propranolol, topiramato, amitriptilina\nEvitar desencadenantes (estrés, alimentos, sueño)','Fotofobia · pares craneales · fondo de ojo · campos visuales · motor y sensitivo · Romberg');
P('headache','cluster','Cluster headache','Cefalea en racimos','Cefalea intensa periorbitaria/temporal (45 min) · misma hora cada noche · rinorrea, lagrimeo e hiperemia conjuntival ipsilaterales','Migraña · cefalea tensional · neoplasia intracraneal · pseudotumor cerebri','CBC · TC / RM de cráneo · VSG · punción lumbar si hay duda','Agudo: oxígeno 100 % con mascarilla, triptanos SC\nProfilaxis: verapamilo, glucocorticoides, litio','Inquietud · ojo rojo y lagrimeo · ptosis parcial (Horner) · obstrucción nasal unilateral');
P('headache','gca','Temporal (giant cell) arteritis','Arteritis temporal','Cefalea temporal intermitente · fiebre · visión borrosa · claudicación mandibular','Migraña · racimos · tensional · meningitis · disección carotídea · pseudotumor · neuralgia del trigémino · TMJ','VSG · PCR · CBC · biopsia de arteria temporal · Doppler de carótidas · RM','Glucocorticoides de inmediato (prednisona; metilprednisolona IV si es grave)\nAspirina si hay riesgo vascular · reducción gradual de esteroides','Arteria temporal enrojecida, dolorosa e indurada · pulsos disminuidos · fondo de ojo (edema de papila, isquemia óptica)');
P('headache','sinusitis','Sinusitis','Sinusitis','Cefalea frontal · fiebre · rinorrea · dolor a la palpación de senos · antecedente de alergias','Migraña · cefalea tensional · meningitis · neoplasia intracraneal','Rx / TC de senos paranasales · CBC · LP si se sospecha meningitis','Amoxicilina-clavulánico o doxiciclina si es bacteriana · descongestionantes · AINEs / paracetamol · irrigación salina','Dolor a la percusión de senos frontales y maxilares · rinoscopía (secreción mucopurulenta) · otoscopía');
P('headache','tension','Tension-type headache','Cefalea tensional','Cefalea bilateral opresiva · 3–4 veces por semana · al final del día · estrés o disminución de cafeína','Migraña · depresión · abstinencia de cafeína o analgésicos · HTA · racimos · pseudotumor · neoplasia','CBC · electrolitos · VSG · TC de cabeza','AINEs / paracetamol · relajación · higiene del sueño · ejercicio · evitar exceso de cafeína','Hipersensibilidad pericraneal, temporal, masetera y cervical · neurológico normal');
P('headache','sah','Subarachnoid hemorrhage','Hemorragia subaracnoidea','Cefalea súbita, la peor de su vida · vómitos · confusión · hemiplejía · rigidez de nuca','Migraña · meningitis · hemorragia intracraneal · disección vertebral · trombosis venosa · crisis hipertensiva · neoplasia','TC sin contraste · LP si la TC es negativa · CBC · PT/PTT/INR · toxicología en orina','Control de PA (labetalol, nicardipino) · neurocirugía o intervención endovascular · reposo · analgesia','Kernig y Brudzinski · rigidez de nuca · fondo de ojo (papiledema, hemorragias retinianas) · déficit focal');
P('headache','meningitis','Meningitis','Meningitis','Fiebre alta · cefalea severa · confusión · fotofobia · rigidez de nuca','Migraña · HSA · encefalitis · sinusitis · absceso intracraneal o epidural','TC · RM · punción lumbar y LCR · CBC · hemocultivos · PCR','Ceftriaxona + vancomicina (± ampicilina si >50 años) · dexametasona · control de fiebre y dolor','Rigidez de nuca · Kernig · Brudzinski · pares VI y VII · papiledema · petequias (Neisseria)');
P('headache','pseudotumor','Pseudotumor cerebri','Pseudotumor cerebri','Cefalea pulsátil · vómitos · visión borrosa · 2–3 semanas · anticonceptivos · obesidad','Cefalea tensional · migraña · racimos · meningitis · trombosis venosa · neoplasia','hCG en orina · CBC · TC · LP con presión de apertura','Acetazolamida · LP terapéutica · pérdida de peso · suspender anticonceptivos · analgesia','Papiledema · par VI (diplopía) · pérdida de campo visual periférico · Romberg');
P('headache','trigeminal','Trigeminal neuralgia','Neuralgia del trigémino','Dolor diario en la mejilla · eléctrico y punzante · se desencadena al afeitarse · segundos a minutos','Cefalea tensional · migraña · racimos · TMJ · neoplasia intracraneal','CBC · VSG · RM cerebral (compresión del nervio, EM, tumores)','Primera línea: carbamazepina u oxcarbazepina\nSi no responde: baclofeno o lamotrigina\nSevero: descompresión microvascular o rizotomía','Hiperalgesia en territorio del V · función motora del VII · puntos gatillo');
P('dizzy','meniere','Ménière disease','Enfermedad de Ménière','Vértigo intermitente · tinnitus · náuseas · pérdida de audición','Neuronitis vestibular · laberintitis · VPPB · neuroma acústico','CBC · VDRL/RPR · RM cerebral · Dix-Hallpike','Diuréticos · dieta baja en sal · antieméticos y antivertiginosos','Nistagmo · Romberg + · Unterberger · Weber hacia el oído sano · Rinne: hipoacusia neurosensorial');
P('dizzy','ortho-dehyd','Orthostatic hypotension (dehydration)','Hipotensión ortostática por deshidratación','Mareo desde hace 1 día · sensación de desmayo · diarrea 2 días · furosemida','Neuronitis · laberintitis · VPPB · insuficiencia vertebrobasilar','Signos ortostáticos · CBC · electrolitos · leucocitos en heces · sangre oculta','Hidratación · ajustar furosemida','PA acostado y de pie (↓ ≥20 sistólica o ≥10 diastólica) · taquicardia · relleno capilar >2 s · pliegue cutáneo lento');
P('dizzy','ortho-drug','Orthostatic hypotension (drug-induced)','Hipotensión ortostática inducida por fármaco','Mareo postural · inestabilidad · hidroclorotiazida desde hace 2 días','Neuronitis · laberintitis · VPPB · tumor de tronco o cerebelo','RM cerebral · signos ortostáticos · CBC · electrolitos · ecocardiograma','Ajustar el antihipertensivo · aumentar líquidos','PA en 3 posiciones (supino, sentado, de pie) · auscultación cardíaca · estado mental');
P('dizzy','vestibular','Vestibular neuritis','Neuronitis vestibular','Mareo al mover la cabeza · la habitación gira · nistagmo y náuseas','Laberintitis · Ménière · VPPB','Dix-Hallpike · RM cerebral · audiograma','Reposo · antieméticos · (VPPB: maniobra de Epley)','Nistagmo horizontal hacia el lado sano · Romberg + (cae al lado afectado) · Fukuda · impulso cefálico + · otoscopía normal');
P('dizzy','labyrinthitis','Labyrinthitis','Laberintitis','Mareo matutino · hipoacusia · náuseas · vómito · URI hace 2 días','Neuronitis · Ménière · neuroma acústico · insuficiencia vertebrobasilar','Audiograma · electronistagmografía · RM / ARM','Sintomático · antibióticos si es bacteriana · antieméticos','Nistagmo horizonto-rotatorio · otoscopía (otitis media) · hipoacusia neurosensorial · Romberg +');
P('throat','mono','Infectious mononucleosis','Mononucleosis infecciosa','Dolor de garganta · fiebre · fatiga severa · anorexia · dolor epigástrico / CSI · adenopatía cervical · erupción','Hepatitis · faringitis · VIH agudo · sífilis secundaria','CBC con frotis · Monospot · cultivo de garganta · AST/ALT/bilirrubina/FA · anti-EBV · VIH · VDRL','Reposo · líquidos · analgésicos','Amígdalas con exudado · adenopatías cervicales posteriores · esplenomegalia');
P('throat','hiv-acute','Acute HIV (retroviral syndrome)','Infección aguda por VIH (síndrome retroviral)','Dolor de garganta · fiebre · erupción · pérdida de peso · uso de drogas IV','Mononucleosis · hepatitis · faringitis · estreptococo / escarlatina · sífilis','Ac y carga viral de VIH · CD4 · CBC con frotis · Monospot · cultivo · VDRL · pruebas hepáticas','Terapia antirretroviral','Rash maculopapular · faringitis sin exudado · linfadenopatía generalizada');
P('throat','pharyngitis','Viral or bacterial pharyngitis','Faringitis viral o bacteriana','Fiebre · dolor de garganta','Neumonía por Mycoplasma · VIH agudo · mononucleosis','Cultivo y antígeno estreptocócico rápido · Monospot · CBC · aglutininas frías · VIH','Analgésicos · antibióticos si es estreptocócica','Viral: eritema sin exudado, adenopatía difusa no dolorosa\nBacteriana: exudado, petequias en paladar, adenopatía anterior dolorosa');
P('chest','mi','Myocardial infarction','Infarto de miocardio','Dolor subesternal súbito (30 min) · irradia al brazo izquierdo · disnea · diaforesis · náuseas · HTA, dislipidemia, tabaquismo','GERD · angina · costocondritis · disección aórtica · pericarditis · TEP · neumotórax','ECG · CPK-MB y troponina ×3 · CXR · CBC · electrolitos · ecocardiograma · cateterismo · D-dímero','Aspirina y anticoagulantes · intervención coronaria percutánea o cirugía','Hipotensión · taquicardia · palidez · diaforesis · S4 · soplo sistólico por insuficiencia mitral');
P('chest','acs-sickle','Acute chest syndrome (sickle cell)','Síndrome de tórax agudo (células falciformes)','Dolor torácico severo agudo · enfermedad de células falciformes · hospitalizaciones previas','TEP · neumonía · IM · neumotórax · disección aórtica','CBC + reticulocitos + frotis · LDH · gasometría · D-dímero · CXR · troponina · ECG · CTA','Oxígeno · analgésicos · antibióticos si hay infección · transfusión si es necesario','Matidez en consolidación · estertores · ↓ murmullo vesicular · taquicardia');
P('chest','gerd','GERD','GERD (reflujo gastroesofágico)','Ardor retroesternal · tras comidas pesadas y al acostarse · alivio con antiácidos','Esofagitis · úlcera péptica · espasmo esofágico · IM y angina','ECG · trago de bario · endoscopía alta · pH esofágico','IBP o antiácidos · evitar comidas pesadas antes de acostarse','Faringe enrojecida · cardiovascular normal');
P('chest','angina','Stable angina','Angina estable','Dolor retroesternal opresivo (2 min) · con ejercicio · se alivia con el reposo · no ligado a comidas','Espasmo esofágico · esofagitis · estrés emocional','ECG · CPK-MB y troponina · CXR · CBC y electrolitos · prueba de esfuerzo','Nitratos, betabloqueantes, aspirina · control de factores de riesgo','Soplo sistólico (estenosis aórtica) · S4 · pulmonar normal');
P('chest','pericarditis','Pericarditis','Pericarditis','Dolor punzante retroesternal · mejora al inclinarse hacia adelante · empeora con la inspiración · URI hace 1 semana','Disección aórtica · IM · costocondritis · GERD · ruptura esofágica','VSG · ECG · troponina · CXR · ecocardiograma · CBC','AINEs · colchicina','Frote pericárdico en borde esternal izquierdo');
P('chest','costochondritis','Costochondritis','Costocondritis','Dolor punzante que empeora al inspirar · mejora con aspirina · URI hace 1 semana · dolor al presionar la pared torácica','Neumonía · IM · TEP · pericarditis / pleuritis · esguince muscular','CBC · ECG · troponina · CXR','AINEs','Dolor reproducible a la palpación de articulaciones condroesternales · auscultación normal');
P('chest','pe','Pulmonary embolism','Embolia pulmonar','Disnea aguda en reposo · dolor pleurítico · taquicardia, hipotensión, taquipnea, fiebre · cirugía reciente de cadera','Neumonía · costocondritis · IM · ICC · disección aórtica','D-dímero · ECG · CXR · gasometría · troponina · CTA de tórax (estándar) · Doppler de piernas','Heparina o rivaroxabán · trombolíticos si es masiva · oxígeno y soporte respiratorio','Taquicardia · taquipnea · hipoxia · auscultación puede ser normal');
P('chest','dissection','Aortic dissection','Disección aórtica','Dolor súbito y severo que irradia a la espalda · HTA no controlada','IM · pericarditis · ruptura esofágica · espasmo esofágico · GERD · pancreatitis','Troponina · CXR (ensanchamiento aórtico) · CTA · ecocardiograma transesofágico · RM/ARM · angiografía','Control urgente de la PA · cirugía si es necesario','Asimetría de pulsos braquiales y femorales · soplo diastólico de insuficiencia aórtica · déficit focal');
P('palp','hypoglycemia','Hypoglycemia','Hipoglucemia','Episodios de palpitaciones y sudoración · uso de insulina (DM2)','Arritmia · angina · hipertiroidismo · hiperventilación · pánico · feocromocitoma · carcinoide','Glucosa · CBC · electrolitos · TSH · ECG · Holter · catecolaminas 24 h · 5-HIAA','Glucosa oral o IV','Taquicardia · diaforesis · confusión e irritabilidad · déficit reversible con glucosa');
P('palp','panic','Panic attack','Ataque de pánico','Episodios de palpitaciones, sudoración y respiración rápida · inesperados, sin desencadenante','TAG · estrés agudo · fobia específica · hipertiroidismo · feocromocitoma','Catecolaminas · CBC · electrolitos · TSH/FT4 · ECG · ecocardiograma · toxicología urinaria','TCC · ansiolíticos','Taquicardia · hiperventilación · temblor y sudoración · hiperreflexia');
P('palp','social','Social phobia','Fobia social','Palpitaciones, rubor y temblor durante presentaciones · preocupación semanas antes','Personalidad evitativa · agorafobia · pánico · TAG · hipertiroidismo','Examen de salud mental · CBC · electrolitos · TSH/FT4 · ECG · ecocardiograma','TCC · ansiolíticos','Taquicardia y rubor en situaciones sociales · temblor fino de manos');
P('palp','mvp','Mitral valve prolapse','Prolapso de la válvula mitral','Palpitaciones episódicas · mareos · dolor torácico atípico · episodios cortos','Hipertiroidismo · pánico · abuso de sustancias · feocromocitoma','ECG · ecocardiograma · Holter · catecolaminas 24 h · TSH/FT4 · CBC y electrolitos','Betabloqueantes · arritmias: según el tipo','Click mesosistólico en foco mitral · soplo sistólico tardío que aumenta de pie');
P('conf','vasc-dem','Vascular dementia','Demencia vascular','Confusión progresiva escalonada tras cada ACV · olvidos y torpeza · HTA, DM · hemiparesia residual','Alzheimer · NPH · hematoma subdural crónico · neoplasia · depresión · B12 / neurosífilis / hipotiroidismo','RM / TC (infartos múltiples) · VDRL/RPR · B12 · TSH','Control de factores vasculares (HTA, DM, dislipidemia) · inhibidores de colinesterasa · rehabilitación cognitiva','Mini-Mental · hiperreflexia · Babinski + · ataxia · marcha de base amplia o espástica');
P('conf','alz','Alzheimer disease','Enfermedad de Alzheimer','Olvidos progresivos (números telefónicos) · dificultad en actividades diarias · curso lento y gradual','Demencia vascular · depresión · hipotiroidismo / B12 / neurosífilis · NPH · subdural crónico · neoplasia','RM (atrofia cortical) · VDRL/RPR · B12 · TSH','Donepezilo, rivastigmina · memantina si es moderada a severa · apoyo familiar y terapia ocupacional','Mini-Mental (memoria, lenguaje, orientación) · motor normal al inicio · praxias alteradas en etapas avanzadas');
P('conf','nph','Normal pressure hydrocephalus','Hidrocefalia normotensiva','Tríada: demencia + marcha inestable + incontinencia urinaria · 6 meses de curso','Alzheimer · demencia vascular · subdural crónico · neoplasia · causas reversibles','TC / RM (ventrículos dilatados sin atrofia) · punción lumbar (presión del LCR)','Derivación ventrículo-peritoneal','Apraxia de la marcha · Mini-Mental · tono aumentado en MMII · pares normales');
P('conf','cjd','Creutzfeldt-Jakob disease','Enfermedad de Creutzfeldt-Jakob','Deterioro mental rápido (2 meses) · mioclonías · ataxia · pérdida de memoria','Demencia vascular · cuerpos de Lewy · Wernicke · NPH · subdural · neoplasia','RM (ganglios basales) · EEG (ondas periódicas) · LCR: proteína 14-3-3','Paliativo','Mioclonías · ataxia cerebelosa · reflejo de sobresalto · hiperreflexia o espasticidad · Mini-Mental global');
P('conf','hypo-conf','Hypoglycemia (confusion)','Hipoglucemia (confusión)','Confusión · mareos · palpitaciones · diaforesis · debilidad · paciente diabético','AIT · arritmia · delirio · angina','Glucosa · CBC · electrolitos · CPK-MB / troponina · ECG · ecocardiograma · RM · Doppler carotídeo','Glucosa oral o IV','Taquicardia · diaforesis · palidez · estado mental fluctuante · déficit focal si es severa');
P('conf','subdural','Subdural hematoma','Hematoma subdural','Alteración mental gradual · cefalea · caída con pérdida de conciencia','SIADH · Creutzfeldt-Jakob · neoplasia intracraneal','TC de cabeza · CBC · electrolitos (Na) · RM · LP','Evacuación quirúrgica si es necesario','Déficit focal (hemiparesia, afasia) · anisocoria (III) · papiledema · hiperreflexia ipsilateral');
P('vis','crao','Central retinal artery occlusion','Oclusión de la arteria retiniana','Pérdida súbita de visión monocular sin dolor · palpitaciones · fibrilación auricular previa','Oclusión venosa · glaucoma de ángulo cerrado · desprendimiento de retina · arteritis temporal','Angiografía con fluoresceína · ecocardiograma · Doppler carotídeo · tonometría · VSG · biopsia temporal','Trombolíticos o vasodilatadores oculares (inmediato) · otras causas: según diagnóstico','Fondo de ojo: retina pálida con mancha rojo cereza · agudeza visual muy disminuida · soplos carotídeos');
P('loc','seizure','Generalized tonic-clonic seizure','Convulsión generalizada tónico-clónica','Caída y pérdida de conciencia · movimientos rítmicos · mordedura de lengua · incontinencia · confusión posictal','Síncope convulsivo · sobredosis · simulación · hipoglucemia','CBC · electrolitos, glucosa · toxicología · EEG · RM · TC · LP · ECG','Anticonvulsivos · tratar causa subyacente','Mordedura lingual · incontinencia · estado posictal · equimosis por caída · déficit unilateral posictal');
P('loc','syn-ortho','Syncope: drug-induced orthostatic hypotension','Síncope: hipotensión ortostática por fármacos','Caída con pérdida de conciencia · dificultad para mantenerse erguido · HTA y DM · furosemida','Hipoglucemia · arritmia · síncope vasovagal · ACV · IM · TEP','Signos ortostáticos · ECG · CBC · electrolitos, glucosa · ecocardiograma · TC · D-dímero · V/Q o CTA','Ajustar antihipertensivo · otras causas: según diagnóstico','Hipotensión postural · auscultación cardíaca · reflejos y pares craneales');
P('loc','arrhythmia','Cardiac arrhythmia','Arritmia cardíaca','Pérdida de conciencia breve sin aviso · palpitaciones · cirugía de bypass previa','Estenosis aórtica severa · síncope vasovagal / ortostático · convulsión · TEP','ECG · Holter · CBC · electrolitos, glucosa · ecocardiograma · TC de cabeza','Antiarrítmicos · marcapasos o desfibrilador · estenosis aórtica: reemplazo valvular','Pulso irregular o ausente (FA, bloqueo AV) · soplos, extrasístoles · hipotensión si es severa');
P('weak','tia','Transient ischemic attack (TIA)','Accidente isquémico transitorio (AIT)','Habla arrastrada · caída de la cara derecha · debilidad y adormecimiento de mano derecha · resolución completa · HTA, DM, tabaquismo','Hipoglucemia · convulsión · ACV · parálisis facial','TC · CBC · electrolitos, glucosa · perfil lipídico · ECG · RM · Doppler carotídeo · ecocardiograma · EEG','Antiagregantes / anticoagulación y control de factores de riesgo (HTA, DM, tabaquismo)','Déficit motor transitorio · pares VII, IX-X · soplo carotídeo');
P('weak','stroke','Stroke','Accidente cerebrovascular (ACV)','Habla arrastrada · caída facial derecha · debilidad de mano derecha persistente · Babinski + · HTA, DM, tabaquismo','AIT · convulsión · tumor · hematoma subdural o epidural','TC · CBC · electrolitos · PT/PTT/INR · perfil lipídico · RM · Doppler carotídeo · ecocardiograma','Trombolíticos o trombectomía · control de factores de riesgo','Desviación de comisura · hemiparesia · parálisis facial central · Babinski + · soplo carotídeo');
P('weak','gbs','Guillain-Barré syndrome','Síndrome de Guillain-Barré','Debilidad ascendente en piernas (2 semanas) · URI reciente','Esclerosis múltiple · polimiositis · miastenia gravis · neuropatía periférica','CBC · electrolitos · CPK · LCR (proteínas altas, células normales) · RM de columna · EMG · conducción nerviosa · B12 · Tensilon','IgIV o plasmaféresis','Debilidad ascendente simétrica · hipo/arreflexia · parestesias en EEII · fuerza diafragmática');
P('weak','ms','Multiple sclerosis','Esclerosis múltiple','Debilidad y hormigueo en pierna izquierda · dolor ocular y visión doble · choques eléctricos al flexionar el cuello (Lhermitte)','ACV · trastorno conversivo · simulación · tumor del SNC · neurosífilis','CBC · VSG · VDRL/RPR · RM cerebro y columna · LCR (bandas oligoclonales) · potenciales evocados','Corticoides en brotes · modificadores de la enfermedad (interferón, glatiramer)','Neuritis óptica · hipoestesia · espasticidad · hiperreflexia · Babinski + · marcha atáxica o espástica');
P('weak','dm-neuropathy','Diabetic peripheral neuropathy','Neuropatía periférica diabética','Hormigueo y entumecimiento en manos y pies (guante y media) · 2 meses · ↓ sensibilidad táctil, vibratoria y propioceptiva','Neuropatía alcohólica · déficit de B12 · hipocalcemia · paraproteinemia / mieloma','HbA1c · VSG · B12 · calcio · UA · electroforesis de proteínas','Control de la diabetes · gabapentina o pregabalina','Úlceras en pies · diapasón · monofilamento 10 g · hiporreflexia aquílea · pulsos periféricos');
P('weak','mg','Myasthenia gravis','Miastenia gravis','Diplopía ocasional · ptosis nocturna que mejora por la mañana · fatigabilidad','Horner · esclerosis múltiple · neoplasia intracraneal · ELA','EMG · Tensilon · Ac anti-receptor de acetilcolina · CXR / TC de tórax (timoma) · RM cerebral','Piridostigmina · prednisona · timectomía','Ptosis fluctuante · movimientos oculares fatigables (III, IV, VI) · debilidad con la repetición · prueba del hielo');
P('weak','todd','Todd paralysis','Parálisis de Todd','Hemiparesia tras convulsión tónico-clónica · resolución en pocas horas','AIT · ACV · migraña complicada · simulación','CBC · electrolitos · EEG · RM · Doppler carotídeo','Monitoreo; no requiere tratamiento específico','Fuerza ↓ en un hemicuerpo · reflejos normales o ↓ · Babinski ausente · letargia posictal');
P('fat','ptsd','Post-traumatic stress disorder','Trastorno de estrés postraumático','Fatiga · insomnio · pesadillas del asesinato presenciado · evita lugares relacionados y salir de noche','Depresión · TAG · psicosis','Beck · examen físico · TSH','TCC centrada en trauma · ISRS · apoyo psicológico','Ansiedad e hipervigilancia · taquicardia · hiperreflexia al sobresalto');
P('fat','colon-ca','Colon cancer','Cáncer de colon','Fatiga · pérdida de peso · estreñimiento · antecedente familiar','Hipotiroidismo · insuficiencia renal · hipercalcemia · depresión','Tacto rectal y sangre oculta · colonoscopia · TC abdomen/pelvis · CBC · electrolitos, BUN/Cr, calcio · TSH','Cirugía, quimioterapia y/o radioterapia según estadio','Palidez · masa en cuadrantes inferiores · hepatomegalia (metástasis) · sangre oculta');
P('fat','hypothyroid','Hypothyroidism','Hipotiroidismo','Fatiga · aumento de peso · intolerancia al frío · estreñimiento · piel seca','Depresión · diabetes · anemia','TSH, FT3, FT4 · CBC · HbA1c','Levotiroxina','Piel seca · cabello quebradizo · cara hinchada · bradicardia · relajación tardía de reflejos · mixedema');
P('fat','osa','Obstructive sleep apnea','Apnea obstructiva del sueño','Fatiga · somnolencia diurna · ronquidos fuertes · siestas sin descanso · HTA','Hipotiroidismo · fatiga crónica · narcolepsia','Polisomnografía · TSH · ECG','CPAP','Obesidad · cuello corto y grueso · amígdalas hipertróficas, paladar blando caído · HTA');
P('sweat','tb-sweat','Tuberculosis (night sweats)','Tuberculosis (sudores nocturnos)','Sudores nocturnos · tos persistente 1 mes · inmigrante reciente de África','VIH agudo · linfoma · leucemia · hipertiroidismo','PPD / QuantiFERON · CBC · CXR · BAAR y cultivo de esputo · Ac VIH','Rifampicina, isoniazida, etambutol, pirazinamida · VIH: antirretrovirales','Pérdida de peso · matidez · estertores en vértices · linfadenopatía cervical');
P('sweat','hyperthyroid','Hyperthyroidism','Hipertiroidismo','Sudoración excesiva · pérdida de peso · palpitaciones · diarrea · disnea','Feocromocitoma · síndrome carcinoide · tuberculosis','TSH, FT4 · catecolaminas 24 h · 5-HIAA · CBC · PPD','Metimazol, PTU · yodo radiactivo o cirugía · feocromocitoma: cirugía + bloqueo alfa y beta · carcinoide: octreótido','Piel caliente y húmeda · taquicardia, FA · hiperreflexia · exoftalmos (Graves)');
P('sweat','insomnia','Stress-induced insomnia','Insomnio inducido por estrés','Dificultad para conciliar el sueño 3 semanas · duerme 7 h · sin pesadillas ni ronquidos · inicio universitario, problemas de pareja · 3-4 cafés al día','Insomnio por cafeína · trastorno circadiano · depresión mayor','TSH · examen mental · toxicología urinaria · CBC','TCC · reducir estrés y cafeína · higiene del sueño','Ojeras · taquicardia por activación simpática · hiperreflexia');
P('cough','asthma','Asthma','Asma','Disnea · tos · sibilancias · peor con aire frío · episodios recurrentes por 4 meses','GERD · bronquitis · neumonitis · cuerpo extraño','CBC · CXR · flujo máximo · PFTs · metacolina','SABA y corticoides inhalados · GERD: IBP','Músculos accesorios · postura en trípode · hiperresonancia · sibilancias espiratorias bilaterales');
P('cough','copd','COPD (chronic bronchitis)','EPOC (bronquitis crónica)','Disnea · tos productiva crónica (>3 meses/año por 2 años) · fumadora habitual','Bronquiectasia · cáncer de pulmón · tuberculosis','CBC · Gram y cultivo de esputo · CXR · PFTs · TC de tórax · PPD','Broncodilatadores · corticoides inhalados · oxígeno si es necesario','Tórax en tonel · cianosis · ↓ expansión · hiperresonancia · roncus y sibilancias · ↓ murmullo vesicular');
P('cough','pneumonia','Pneumonia','Neumonía','Dolor pleurítico · fiebre · escalofríos · esputo purulento amarillo · tabaquismo y EPOC','Exacerbación de EPOC · absceso pulmonar · cáncer de pulmón · tuberculosis','CBC · Gram y cultivo de esputo · CXR · TC de tórax · PPD','Antibióticos (cefalosporinas, macrólidos) · absceso: antibióticos agresivos ± drenaje','Taquipnea · ↑ frémito · matidez · estertores crepitantes · soplo tubárico');
P('cough','atyp-pna','Atypical pneumonia','Neumonía atípica','Tos no productiva 2 semanas · pródromo de dolor de garganta y rinorrea','Enfermedad reactiva de vías aéreas · tos postinfecciosa · goteo postnasal','CBC · Gram · CXR · IgM Mycoplasma · antígeno urinario Legionella','Macrólidos o doxiciclina','Fiebre leve · paciente poco tóxico · sibilancias o estertores finos · sin consolidación marcada');
P('cough','lung-ca','Lung cancer','Cáncer de pulmón','Tos 6 meses · hemoptisis · disnea · debilidad · pérdida de peso · fumador','Absceso · COPD · vasculitis · enfermedad intersticial · CHF','CBC · esputo (Gram, cultivo, citología) · CXR · TC de tórax · PPD · ANCA · broncoscopía · ecocardiograma','Cirugía, quimioterapia o radioterapia según etapa','Caquexia · dedos en palillo de tambor · matidez (derrame) · ↓ murmullo vesicular · soplo tubárico');
P('cough','copd-exac','COPD exacerbation','Exacerbación de EPOC','↑ disnea · ↑ esputo · abandono de inhaladores · dejó de fumar hace 2 días','Cáncer de pulmón · neumonía · URI · CHF','CBC · CXR · gasometría · espirometría · Gram y cultivo de esputo · TC · ecocardiograma','Broncodilatadores · corticoides · antibióticos si hay infección','Disnea · roncus y sibilancias · ↓ murmullo vesicular (el PDF lo rotula Tuberculosis)');
P('cough','tb','Tuberculosis','Tuberculosis','Disnea · tos persistente · exposición reciente a TB','Neumonía por Pneumocystis · bronquitis / asma · VIH agudo · CHF','CBC · PPD / QuantiFERON · BAAR, plata y cultivo de esputo · CXR · Ac VIH · ecocardiograma','Rifampicina, isoniazida, pirazinamida, etambutol · Pneumocystis: TMP-SMX','Pérdida de peso · fiebre · diaforesis nocturna · matidez y estertores en ápices');
P('cough','chf','Congestive heart failure','Insuficiencia cardíaca congestiva','Tos que empeora al acostarse (mejora con 3 almohadas) · disnea de esfuerzo','Valvulopatía · GERD · fibrosis pulmonar · COPD · goteo postnasal','CBC · CXR · ECG · ecocardiograma · PFTs · BNP · TC de tórax','Diuréticos · IECA · betabloqueantes · seguimiento cardiovascular','Ortopnea · edema periférico · hepatomegalia · estertores bibasales · S3');
P('cough','pulm-edema','Pulmonary edema','Edema pulmonar','Disnea que empeora en 6 h · tos con esputo rosado y espumoso','Estenosis mitral · arritmias · asma · neumonía','ECG · CXR · CBC · gasometría · PFTs · BNP','Furosemida · oxígeno · tratar causa (ICC, SCA)','Disnea severa · ortopnea · matidez en bases · estertores gruesos · S3 · taquicardia');
P('dys','esoph-ca','Esophageal cancer','Cáncer esofágico','Disfagia progresiva (sólidos y líquidos) · pérdida de peso · alcoholismo y tabaquismo','Acalasia · esofagitis · esclerosis sistémica · estenosis · ELA','CBC · CXR · endoscopía con biopsia · trago de bario','Cirugía, quimioterapia, radioterapia según etapa','Pérdida de peso · palidez · hepatomegalia · adenopatía supraclavicular izquierda (Virchow)');
P('dys','pv','Plummer-Vinson syndrome','Síndrome de Plummer-Vinson','Disfagia 2 semanas · dolor de boca y garganta · fatiga · pica (hielo, arcilla)','Cáncer esofágico · esofagitis · acalasia · esclerosis sistémica','CBC · hierro, ferritina, TIBC · trago de bario · endoscopía · videofluoroscopía','Suplemento de hierro · dilatación esofágica si es necesaria','Glositis · queilitis angular · uñas en cuchara (coiloniquia)');
P('dys','achalasia','Achalasia','Acalasia','Disfagia progresiva a sólidos y líquidos · dificultad para eructar · regurgitación nocturna de alimento no digerido · pérdida de peso','Cáncer esofágico · divertículo de Zenker · esclerosis sistémica · estenosis','Rx de cuello · endoscopía · trago de bario · manometría esofágica','Dilatación neumática · cirugía de Heller','Signos vitales normales · caquexia en casos avanzados · abdomen blando');
P('dys','esophagitis','Esophagitis','Esofagitis','Disfagia · dolor al tragar sólidos más que líquidos · úlceras orales','GERD · esclerosis sistémica · divertículo de Zenker','CBC · endoscopía · trago de bario · Ac VIH y carga viral · CD4','Antiviral o IBP según causa (CMV, HSV, VIH, píldoras, GERD)','Faringe eritematosa · epigastrio sensible');
P('neck','hodgkin','Hodgkin lymphoma','Linfoma de Hodgkin','Masa cervical de 2 cm, indolora y móvil · sudores nocturnos · fiebre · pérdida de peso y apetito · saciedad temprana','Tuberculosis · nódulo o cáncer de tiroides · cáncer gástrico','CBC con diferencial · electrolitos · VSG, PCR · biopsia ganglionar · PPD · CXR · TSH · U/S tiroides · endoscopía','Quimioterapia · radioterapia · trasplante de células madre si es necesario','Adenopatías cervicales firmes e indoloras · esplenomegalia · adenopatía supraclavicular · hepatoesplenomegalia');
P('nv','pregnancy','Pregnancy','Embarazo','Náuseas y vómitos matutinos · fatiga · poliuria · senos llenos y sensibles · FUM hace 6 semanas','Gastritis · hipercalcemia · diabetes · ITU · depresión','hCG en orina · examen y U/S pélvico · CBC · electrolitos, calcio, glucosa · UA y urocultivo · Ac VIH','Según resultado de hCG y plan de la paciente','Útero palpable (>12 semanas) · ↑ volumen uterino · signo de Chadwick');
P('abd','stones','Nephrolithiasis','Nefrolitiasis','Dolor cólico en flanco derecho · irradia a testículos · náuseas y vómitos · hematuria · puño percusión +','Carcinoma renal · pielonefritis · apendicitis','UA y urocultivo · BUN/Cr · citología · TC de abdomen · U/S renal · KUB · urografía IV','Analgesia · hidratación · litotricia o nefrolitotomía si es necesario','Taquicardia · puño percusión positiva (ángulo costovertebral)');
P('abd','panc-ca','Pancreatic cancer','Cáncer pancreático','Dolor epigástrico irradiado a la espalda · pérdida de peso · orina oscura · heces acólicas · ictericia','Hepatitis · colangiocarcinoma · colecistitis · úlcera péptica','CBC · electrolitos · amilasa, lipasa · AST/ALT/bilirrubina/FA · TC · U/S abdominal','Cirugía si es resecable · quimioterapia y/o radioterapia','Pérdida de peso · ictericia escleral · vesícula palpable indolora (Courvoisier)');
P('abd','acute-panc','Acute pancreatitis','Pancreatitis aguda','Dolor epigástrico intenso irradiado a la espalda · alivia al inclinarse · anorexia, náuseas, vómitos · alcohol reciente','Úlcera péptica · colecistitis · Boerhaave','CBC · electrolitos, BUN/Cr · amilasa, lipasa · pruebas hepáticas · U/S · TC · endoscopía · ECG','Líquidos IV · analgesia · cirugía en casos graves','Taquicardia · fiebre · dolor epigástrico con defensa · signos de Cullen y Grey Turner');
P('abd','cholecystitis','Acute cholecystitis','Colecistitis aguda','Dolor en CSD irradiado a escápula derecha · náuseas, vómitos · fiebre 101.5°F · tras comidas grasas · Murphy +','Coledocolitiasis · hepatitis · colangitis · úlcera péptica · Fitz-Hugh–Curtis · apendicitis subhepática','Hemograma (leucocitosis) · AST/ALT, bilirrubinas, FA · hemocultivo · U/S (1ª elección) · TC','Ayuno · líquidos IV · analgésicos y antibióticos (ceftriaxona + metronidazol) · colecistectomía laparoscópica','Fiebre · taquicardia · dolor en hipocondrio derecho · signo de Murphy +');
P('abd','cholangitis','Ascending cholangitis','Colangitis ascendente','Dolor en CSD · fiebre · ictericia · hipotensión','Colecistitis · hepatitis · colangitis esclerosante · Fitz-Hugh–Curtis','Hemograma · AST/ALT, bilirrubinas, FA (↑ marcada) · hemocultivo · serologías · U/S · MRCP · ERCP','Líquidos IV · antibióticos de amplio espectro · ERCP urgente · colecistectomía electiva','Tríada de Charcot (fiebre + dolor CSD + ictericia) · pentada de Reynolds (+ hipotensión + alteración mental) · hepatomegalia');
P('abd','hepatitis','Acute hepatitis','Hepatitis aguda','Dolor en CSD · fiebre · anorexia, náuseas, vómitos · orina oscura · heces acólicas','Colecistitis · colangitis · coledocolitiasis · pancreatitis · glomerulonefritis','Hemograma · AST/ALT (ALT > AST), bilirrubinas, FA · serologías virales · amilasa/lipasa · UA · U/S','Soporte (reposo, hidratación) · monitoreo hepático · antivirales si B o C crónica','Ictericia · astenia · hepatomegalia dolorosa · esplenomegalia ocasional');
P('abd','pud','Peptic ulcer','Úlcera péptica','Dolor epigástrico ardoroso 2-3 h tras comer · alivia con comida y antiácidos','Gastritis · ERGE · colecistitis · pancreatitis crónica · isquemia mesentérica','Sangre oculta en heces · amilasa, lipasa, lactato · pruebas hepáticas · endoscopía con H. pylori · serie EGD','IBP · erradicar H. pylori · evitar AINEs, alcohol, tabaco','Dolor epigástrico a la palpación profunda · sin defensa');
P('abd','perforation','Perforated peptic ulcer','Perforación de úlcera péptica','Dolor epigástrico severo · náuseas, vómitos · fiebre leve · aspecto tóxico · AINEs y tabaquismo','Pancreatitis · hepatitis · colecistitis · colangitis · isquemia mesentérica','Examen rectal · CBC · electrolitos · amilasa, lipasa · lactato · CXR (neumoperitoneo) · KUB · TC · endoscopía · hemocultivo','Líquidos · IBP IV · antibióticos amplios · cirugía urgente','Taquicardia · fiebre · rigidez epigástrica · Blumberg + · abdomen en tabla · hipotensión');
P('abd','splenic','Splenic rupture','Ruptura esplénica','Dolor severo en hipocondrio izquierdo · irradia a escápula izquierda · mononucleosis hace 3 semanas','Cálculo renal · fractura costal · neumonía · úlcera perforada · infarto esplénico','CBC · electrolitos · CXR · TC · U/S si es inestable','Estable: reposo y seguimiento · inestable: esplenectomía o embolización','Hipotensión · taquicardia · dolor en HI · signo de Kehr (hombro izquierdo)');
P('abd','obstruction','Bowel obstruction','Obstrucción intestinal','Dolor cólico · náuseas, vómitos · distensión · sin evacuar ni gases · múltiples cirugías previas','Cáncer · vólvulo · gastroenteritis · íleo · hernia','Examen rectal · CBC · electrolitos · Rx de abdomen (niveles hidroaéreos) · TC con contraste','Líquidos · sonda nasogástrica · cirugía si es completa o estrangulada','Distensión · ruidos metálicos aumentados · timpanismo generalizado');
P('abd','mesenteric','Mesenteric ischemia','Isquemia mesentérica','Dolor severo agudo · diarrea con sangre · IC y FA · dolor desproporcionado al examen','Diverticulitis · úlcera péptica · gastroenteritis · pancreatitis · colecistitis','Examen rectal · CBC · amilasa, lipasa, lactato · ECG · Rx · TC · angiografía mesentérica','Anticoagulación · líquidos · cirugía si hay necrosis','Hipotensión · taquicardia · abdomen blando con dolor desproporcionado · peristalsis ↓ tardía');
P('abd','ovarian-torsion','Ovarian torsion','Torsión ovárica','Dolor agudo en FID · náuseas y vómitos · sin fiebre, síntomas urinarios ni sangrado · quiste ovárico previo','Apendicitis · nefrolitiasis · ectópico · PID · isquemia intestinal','Examen pélvico · hCG · U/S Doppler pélvico · rectal · EGO · BH · TC · laparoscopía · clamidia y gonorrea','Cirugía laparoscópica de emergencia · quiste roto sin torsión: conservador','Dolor en fosa iliaca sin peritonismo · dolor a la palpación profunda');
P('abd','diverticulitis','Diverticulitis','Diverticulitis','Dolor en FII · fiebre y escalofríos · alternancia diarrea/estreñimiento · dieta baja en fibra, alta en grasa','Crohn / colitis ulcerosa · gastroenteritis · absceso','Examen rectal · BH · electrolitos · CXR · Rx · TC · hemocultivo','Leve: antibióticos VO + dieta líquida · grave/absceso: hospitalización, antibióticos IV, drenaje','Dolor en fosa iliaca izquierda · Blumberg + si hay complicación');
P('abd','appendicitis','Acute appendicitis','Apendicitis aguda','Dolor periumbilical que migra a FID · náuseas y vómitos · McBurney y psoas +','Gastroenteritis · diverticulitis · nefrolitiasis · obstrucción intestinal','BH · electrolitos · TC · Rx · USG · hemocultivo','Apendicectomía laparoscópica · absceso: antibióticos y drenaje','Fiebre · taquicardia · McBurney +, Rovsing +, psoas y obturador + (retrocecal)');
P('abd','ibs-pain','Irritable bowel syndrome','Síndrome de intestino irritable','Dolor periumbilical crónico · alterna diarrea/estreñimiento · alivia al defecar · sin pérdida de peso ni síntomas nocturnos','Crohn · celiaquía · pancreatitis crónica · parásitos · endometriosis','Tacto rectal y sangre oculta · examen pélvico · hCG · BH y electrolitos · colonoscopía · TC · heces para parásitos','Dieta · antiespasmódicos · manejo del estrés','Abdomen blando sin irritación peritoneal');
P('abd','pid','Pelvic inflammatory disease','Enfermedad inflamatoria pélvica','Dolor bajo bilateral · inicia con la menstruación · fiebre · flujo verde-amarillento · sexo sin protección, múltiples parejas','Endometriosis · dismenorrea · vaginitis · cistitis · aborto espontáneo · pielonefritis','Examen pélvico · hCG · cultivos cervicales (gonorrea, clamidia) · CBC · VSG · UA y urocultivo · eco pélvica','Ceftriaxona IM + doxiciclina + metronidazol · AINEs · hospitalizar si hay absceso o inestabilidad','Fiebre · taquicardia · signo de Chandelier + (dolor a la movilización cervical) · flujo anormal');
P('bowel','crc','Colorectal cancer','Cáncer colorrectal','Alterna diarrea/estreñimiento · heces delgadas · sangre en heces · pérdida de peso · dieta baja en fibra · antecedente familiar','SII · diverticulosis · parásitos · EII','Tacto rectal y sangre oculta · colonoscopía con biopsia · hemograma (anemia) · electrolitos · pruebas hepáticas · TC','Cirugía · quimioterapia si hay metástasis · radioterapia seleccionada','Palidez · hepatomegalia si hay metástasis · sangre oculta en tacto rectal');
P('bowel','low-fiber','Low-fiber diet constipation','Estreñimiento por dieta baja en fibra','Estreñimiento 3 semanas · comida chatarra · muerte reciente de la madre · sin síntomas sistémicos','Depresión · opioides · SII · hipotiroidismo','Examen rectal · TSH · electrolitos · toxicología urinaria','Fibra y agua · ejercicio · laxantes osmóticos · apoyo psicológico (duelo)','Sin hallazgos específicos');
P('bowel','ibs','Irritable bowel syndrome (bowel habit)','Síndrome de intestino irritable (hábito intestinal)','Alterna estreñimiento/diarrea · dolor aliviado al defecar · sin náuseas, vómitos, pérdida de peso ni sangre','EII · celíaca · pancreatitis crónica · parásitos · intolerancia a lactosa','Tacto rectal y sangre oculta · CBC, electrolitos · colonoscopía · heces · TC','Fibra y evitar irritantes · manejo del estrés · antiespasmódicos','Abdomen blando sin irritación peritoneal');
P('bowel','gastroenteritis','Infectious gastroenteritis','Gastroenteritis infecciosa','Diarrea acuosa · vómitos · dolor difuso · inicio súbito · fiebre · brote en compañeros de trabajo','Intoxicación alimentaria · C. difficile · SII · EII','Tacto rectal · coprocultivo, leucocitos en heces · CBC, electrolitos','Hidratación oral o IV · reponer electrolitos · antibióticos solo si disentería, fiebre alta o deshidratación grave','Signos de deshidratación · dolor abdominal difuso');
P('bowel','cdiff','Pseudomembranous colitis (C. difficile)','Colitis pseudomembranosa (C. difficile)','Diarrea acuosa · cólicos · antibióticos recientes','Gastroenteritis · criptosporidiosis · intoxicación alimentaria · EII','Electrolitos · toxina de C. difficile · tacto rectal · coprocultivo · CBC','Suspender el antibiótico · metronidazol o vancomicina oral · hidratación','Fiebre · taquicardia · dolor abdominal difuso');
P('bowel','travelers','Traveler diarrhea','Diarrea del viajero','Diarrea acuosa · cólicos · viaje reciente a México','Giardiasis · amebiasis · intoxicación alimentaria · hepatitis A','Examen rectal · coprocultivo · antígeno de Giardia y Entamoeba · CBC, electrolitos · pruebas hepáticas','Hidratación · ciprofloxacina o azitromicina si es necesario · antiparasitarios si se confirma','Hipotensión por deshidratación · distensión leve sin defensa');
P('bowel','lactose','Lactose intolerance','Intolerancia a la lactosa','Diarrea acuosa · cólicos · distensión · peor con lácteos · mejora con ayuno','Gastroenteritis · EII · SII · hipertiroidismo','Examen rectal · coprocultivo · prueba de hidrógeno en aliento · TSH','Eliminar lácteos o lactasa · fuentes alternativas de calcio y vitamina D','Sin hallazgos específicos');
P('bowel','crohn','Crohn disease','Enfermedad de Crohn','Diarrea acuosa · dolor difuso · pérdida de peso · úlceras aftosas','Gastroenteritis · colitis ulcerosa · celíaca · C. difficile · hipertiroidismo · linfoma · carcinoide','Tacto rectal · leucocitos en heces y coprocultivo · CBC · electrolitos · colonoscopía · TC · TSH · serie de intestino delgado · 5-HIAA','Corticoides · azatioprina · infliximab','Úlceras aftosas · dolor abdominal · lesiones salteadas, transmurales, fístulas');
P('gib','bleeding-pud','Bleeding peptic ulcer','Úlcera péptica sangrante','Hematemesis en posos de café · melena · dolor epigástrico aliviado con comida y antiácidos','Gastritis erosiva · cáncer gástrico · várices esofágicas','Tacto rectal · hemograma, grupo y cruce · electrolitos · pruebas hepáticas · INR · endoscopía con H. pylori','IBP · erradicar H. pylori · transfusión si es necesario','Hemodinamia · palidez · dolor epigástrico');
P('gib','gastritis','Gastritis','Gastritis','Hematemesis en posos de café · AINEs crónicos · alcoholismo','Úlcera péptica · Mallory-Weiss · várices esofágicas · cáncer gástrico','Tacto rectal · hemograma, grupo y cruce · electrolitos · pruebas hepáticas · INR · endoscopía','Suspender AINEs · IBP · Mallory-Weiss: observación o hemostasia endoscópica','Dolor epigástrico inespecífico');
P('gib','lgib-crc','Colorectal cancer (rectal bleeding)','Cáncer colorrectal (rectorragia)','Rectorragia · pérdida de peso · estreñimiento crónico','Diverticulosis · angiodisplasia · hemorroides · fisura','Tacto rectal · hemograma · pruebas hepáticas · INR · colonoscopía · CEA · TC','Cirugía · quimioterapia','Palidez · sangre en tacto rectal');
P('gib','uc','Ulcerative colitis','Colitis ulcerosa','Rectorragia · diarrea · dolor abdominal bajo · tenesmo','Crohn · proctitis infecciosa · disentería','Tacto rectal · hemograma · PT/PTT · colonoscopía · TC','Mesalazina · corticoides · inmunomoduladores · proctitis infecciosa: antibióticos','Dolor abdominal bajo · sangre en tacto rectal');
P('gib','diverticulosis','Diverticulosis','Diverticulosis','Rectorragia indolora · estreñimiento crónico · dieta baja en fibra','Hemorroides · angiodisplasia · cáncer','Tacto rectal · hemograma, grupo y cruce · PT/PTT · electrolitos · colonoscopía · TC','Fibra · hemorroides/fisura: conservador · angiodisplasia: cauterización','Sin dolor · sangre intermitente');
/* ---- Pathologies, part 2 (from Semiología – Cuadros comparativos: piel, MSK, genital M/F, embarazo). Treatment rows added as standard references, not in the source PDF ---- */
GR.push(['skin','Skin','Piel'],['mskj','Musculoskeletal','Musculoesquelético'],['male','Male genital','Genital masculino'],['fem','Female genital','Genital femenino'],['preg','Pregnancy complications','Patología del embarazo']);
const Q=(g,id,en,es,o,tag)=>{const rw=[['d','Definition','Definición'],['hx','Symptoms','Síntomas'],['ddx','Differential','Dx diferencial'],['t','Tests','Estudios'],['rl','Rule-out tests','Para descartar'],['tx','Treatment','Tratamiento'],['ex','Physical exam','Examen físico'],['lc','Usual location','Localización habitual'],['nt','Key points','Datos importantes']].filter(a=>o[a[0]]).map(a=>y(a[1],a[2],o[a[0]]));const k=c('p-'+id,'path',en,es,tag||'',rw);k.g=g;K.push(k);};
/* Skin */
Q('skin','sk-normal','Healthy skin (verbalization)','Piel sana (verbalización)',{ex:'Piel de aspecto íntegro, normocoloreada, de temperatura tibia al tacto, sin presencia de lesiones cutáneas como máculas, pápulas ni eritema. Uñas bien implantadas, de coloración y forma normal.'},'Normal');
Q('skin','sk-melanoma','Melanoma','Melanoma',{d:'Tumor maligno de melanocitos',hx:'Exposición solar intensa · cambios en un lunar preexistente · antecedente familiar',ex:'Lesión pigmentada asimétrica · bordes irregulares · cambios de color · diámetro >6 mm · evolución (ABCDE)',t:'Dermatoscopia · biopsia excisional',ddx:'Nevus displásico · carcinoma basocelular · queratosis seborreica',rl:'Biopsia para histopatología · dermatoscopia',tx:'Escisión quirúrgica con márgenes según espesor de Breslow · biopsia de ganglio centinela según espesor · inmunoterapia o terapia dirigida (BRAF) en enfermedad avanzada'});
Q('skin','sk-acd','Allergic contact dermatitis','Dermatitis alérgica de contacto',{d:'Inflamación por contacto con un alérgeno',hx:'Inicio tras contacto con una sustancia específica (jabón, metal, cosméticos)',ex:'Eritema · prurito intenso · vesículas · edema localizado',t:'Pruebas de parche (patch test)',ddx:'Dermatitis irritativa · psoriasis · tiña corporis',rl:'KOH para hongos · patch test · biopsia si hay duda',tx:'Identificar y evitar el alérgeno · corticoides tópicos · antihistamínicos para el prurito · corticoide sistémico si es extensa'});
Q('skin','sk-pityriasis','Pityriasis versicolor','Pitiriasis versicolor',{d:'Infección fúngica superficial por Malassezia spp.',hx:'Inicio en clima cálido y húmedo · sudoración · recidivante',ex:'Máculas hipo o hiperpigmentadas · escamas finas · distribución troncal',t:'Luz de Wood · KOH',ddx:'Vitiligo · dermatitis seborreica · tiña',rl:'Luz de Wood · KOH · biopsia',tx:'Antifúngicos tópicos (ketoconazol, sulfuro de selenio) · oral si es extensa o recidivante'});
Q('skin','sk-seb','Seborrheic dermatitis','Dermatitis seborreica',{d:'Inflamación crónica en zonas ricas en sebo',hx:'Inicio en adolescencia o adultez · empeora con el estrés',ex:'Placas eritematosas con escamas grasosas',t:'Clínico · respuesta a antifúngicos',ddx:'Psoriasis · lupus discoide · tiña capitis',rl:'KOH · biopsia · ANA',tx:'Ketoconazol tópico (crema o champú) · corticoide tópico suave en ciclos cortos · inhibidores de calcineurina'});
Q('skin','sk-vitiligo','Vitiligo','Vitiligo',{d:'Destrucción autoinmune de melanocitos',hx:'Inicio gradual · antecedente familiar de enfermedades autoinmunes',ex:'Máculas acrómicas bien delimitadas, simétricas',t:'Luz de Wood · biopsia',ddx:'Pitiriasis alba · pitiriasis versicolor · lepra',rl:'KOH · baciloscopia · examen neurológico',tx:'Corticoides o inhibidores de calcineurina tópicos · fototerapia UVB de banda estrecha · fotoprotección'});
Q('skin','sk-tinea-cruris','Tinea cruris','Tiña inguinal',{d:'Infección dermatofítica de los pliegues inguinales',hx:'Ambiente húmedo · ropa ajustada · antecedente de tiña en otras áreas',ex:'Placa eritematosa con borde activo · prurito · descamación',t:'KOH de escamas · cultivo micológico',ddx:'Candidiasis · intertrigo · psoriasis inversa',rl:'Tinción de Gram · KOH · biopsia',tx:'Antifúngicos tópicos (terbinafina, clotrimazol) · mantener la zona seca · oral si es extensa o refractaria'});
Q('skin','sk-bcc','Basal cell carcinoma','Carcinoma basocelular',{d:'Tumor maligno más común de la piel',hx:'Exposición solar crónica · lesiones que no cicatrizan',ex:'Pápula perlada · telangiectasias · úlcera central',t:'Biopsia · dermatoscopia',ddx:'Queratosis actínica · melanoma · carcinoma epidermoide',rl:'Biopsia · dermatoscopia',tx:'Escisión quirúrgica o cirugía de Mohs · curetaje o imiquimod en lesiones superficiales'});
Q('skin','sk-molluscum','Molluscum contagiosum','Molusco contagioso',{d:'Infección viral por poxvirus',hx:'Frecuente en niños, inmunosuprimidos o por transmisión sexual en adultos',ex:'Pápulas umbilicadas, firmes e indoloras',t:'Clínico · dermatoscopia',ddx:'Verrugas · foliculitis · milia',rl:'Dermatoscopia · biopsia',tx:'Autolimitado: observación · curetaje, crioterapia o cantaridina si se desea tratar'});
Q('skin','sk-psoriasis','Psoriasis','Psoriasis',{d:'Enfermedad inflamatoria crónica autoinmune',hx:'Antecedente familiar · empeora con estrés o infecciones',ex:'Placas eritematosas con escamas plateadas',t:'Clínico · biopsia si hay duda',ddx:'Dermatitis seborreica · tiña · lupus',rl:'KOH · ANA · biopsia',tx:'Corticoides tópicos y análogos de vitamina D · fototerapia · metotrexato o biológicos en enfermedad moderada a grave'});
Q('skin','sk-atopic','Atopic dermatitis','Dermatitis atópica',{d:'Trastorno inflamatorio crónico de la piel',hx:'Antecedente personal o familiar de asma o rinitis alérgica · inicio en la infancia',ex:'Piel seca · prurito · eccema en flexuras',t:'Historia clínica · IgE sérica',ddx:'Psoriasis · escabiosis · dermatitis por contacto',rl:'Pruebas alérgicas · KOH · examen de ácaros',tx:'Emolientes · corticoides tópicos o inhibidores de calcineurina · evitar desencadenantes · antihistamínicos para el prurito'});
Q('skin','sk-hsv','Herpes simplex','Herpes simple',{d:'Infección viral por VHS',hx:'Hormigueo previo · lesiones orales o genitales recurrentes',ex:'Vesículas agrupadas · base eritematosa · ardor',t:'Tzanck · PCR · cultivo viral',ddx:'Impétigo · herpes zóster · dermatitis',rl:'Cultivo bacteriano · distribución del dolor',tx:'Aciclovir o valaciclovir'});
Q('skin','sk-zoster','Herpes zoster','Herpes zóster',{d:'Reactivación del VVZ; afecta un dermatoma',hx:'Dolor localizado que precede a las vesículas · antecedente de varicela',ex:'Vesículas unilaterales y dolorosas siguiendo un dermatoma',t:'PCR · Tzanck · historia clínica',ddx:'Herpes simple · dermatitis por contacto · celulitis',rl:'Distribución · cultivo bacteriano · Tzanck',tx:'Valaciclovir o aciclovir (idealmente en <72 h) · analgesia · vacuna para prevención'});
Q('skin','sk-ivy','Poison ivy contact dermatitis','Dermatitis por contacto con hiedra venenosa',{d:'Dermatitis alérgica por urushiol',hx:'Exposición reciente a vegetación · actividades al aire libre',ex:'Eritema · vesículas lineales · prurito severo',t:'Clínico · patch test si hay duda',ddx:'Escabiosis · herpes zóster · eccema',rl:'Distribución · Tzanck · examen físico',tx:'Lavar la piel y la ropa · corticoides tópicos potentes · corticoide sistémico si es extensa o facial'});
Q('skin','sk-ak','Actinic keratosis','Queratosis actínica',{d:'Lesión premaligna inducida por el sol',hx:'Ancianos · piel clara · exposición solar crónica',ex:'Placa áspera, escamosa y mal delimitada',t:'Biopsia',ddx:'Carcinoma de células escamosas · psoriasis',rl:'Biopsia · dermatoscopia',tx:'Crioterapia · 5-fluorouracilo o imiquimod tópicos · fotoprotección'});
Q('skin','sk-scc','Squamous cell carcinoma','Carcinoma de células escamosas',{d:'Tumor maligno epidérmico con posible metástasis',hx:'Lesión de larga evolución que sangra o crece rápidamente',ex:'Lesión ulcerada o hiperqueratósica, sangrante',t:'Biopsia',ddx:'Queratosis actínica · carcinoma basocelular · verruga',rl:'Biopsia · dermatoscopia',tx:'Escisión quirúrgica o cirugía de Mohs · radioterapia si no es candidato a cirugía'});
Q('skin','sk-sk','Seborrheic keratosis','Queratosis seborreica',{d:'Tumor epidérmico benigno, común en ancianos',hx:'Aparición lenta · múltiples lesiones en tronco o cara',ex:'Placa verrugosa «pegada», marrón o negra',t:'Clínico · dermatoscopia · biopsia si hay duda',ddx:'Melanoma · carcinoma basocelular',rl:'Biopsia · dermatoscopia',tx:'Observación · crioterapia o curetaje si molesta o por estética'});
/* Musculoskeletal */
Q('mskj','mk-normal','Healthy musculoskeletal exam (verbalization)','Musculoesquelético sano (verbalización)',{ex:'Extremidades simétricas, sin deformidades ni signos de inflamación, sin aumento de temperatura, con tono y trofismo conservados.'},'Normal');
Q('mskj','mk-ra','Rheumatoid arthritis','Artritis reumatoide',{d:'Enfermedad inflamatoria autoinmune crónica que afecta las sinoviales',hx:'Dolor · rigidez matutina >1 hora · fatiga · afectación simétrica',ex:'Tumefacción · dolor · deformidades en manos (nudillos, MCF, IFP)',t:'Factor reumatoide · anti-CCP · radiografía · PCR · VSG',ddx:'Osteoartritis · lupus · artritis psoriásica',rl:'Autoanticuerpos · imagenología',lc:'Pequeñas articulaciones de manos y pies, simétricas',tx:'FARME (metotrexato) de inicio temprano · biológicos si no hay respuesta · AINEs o corticoides como puente'});
Q('mskj','mk-oa','Osteoarthritis','Artrosis (osteoartritis)',{d:'Degeneración progresiva del cartílago articular',hx:'Dolor mecánico · rigidez breve · empeora con la actividad',ex:'Crepitación · deformidades · nódulos de Heberden y Bouchard',t:'Radiografía (pérdida de espacio articular, osteofitos)',ddx:'Artritis reumatoide · gota · condromalacia',rl:'Pruebas serológicas · análisis de líquido articular',lc:'Rodillas, caderas, manos (IFD, IFP), columna lumbar',tx:'Ejercicio y pérdida de peso · paracetamol o AINEs · infiltraciones · prótesis en enfermedad avanzada'});
Q('mskj','mk-gout','Gouty arthritis','Artritis gotosa',{d:'Inflamación por depósito de cristales de urato monosódico',hx:'Dolor súbito · edema · eritema · antecedente de hiperuricemia',ex:'Inflamación articular aguda · tofos en la forma crónica',t:'Ácido úrico sérico · líquido articular (cristales birrefringentes negativos)',ddx:'Artritis séptica · pseudogota · osteoartritis',rl:'Cultivo · cristalografía · radiografía',lc:'Metatarsofalángica (podagra), tobillos, rodillas',tx:'Crisis: AINEs, colchicina o corticoides · crónica: alopurinol o febuxostat · dieta y reducción de alcohol'});
Q('mskj','mk-pmr','Polymyalgia rheumatica','Polimialgia reumática',{d:'Inflamación de músculos proximales, idiopática',hx:'Dolor y rigidez en hombros y caderas · rigidez matutina',ex:'Limitación dolorosa de movimientos proximales, sin debilidad real',t:'VSG y PCR elevadas · respuesta a corticoides',ddx:'Artritis reumatoide · fibromialgia · miositis',rl:'Laboratorio inflamatorio · electromiografía',lc:'Hombros, caderas',tx:'Prednisona en dosis baja con descenso gradual · vigilar arteritis temporal asociada'});
Q('mskj','mk-fibro','Fibromyalgia','Síndrome de fibromialgia',{d:'Trastorno crónico de dolor musculoesquelético generalizado',hx:'Dolor difuso · fatiga · trastornos del sueño · estrés',ex:'Puntos gatillo dolorosos, sin inflamación ni deformidades',t:'Diagnóstico clínico · exclusión de otras causas',ddx:'Artritis reumatoide · lupus · polimialgia',rl:'Pruebas autoinmunes normales · laboratorio normal',lc:'Generalizado: músculos, tendones',tx:'Ejercicio aeróbico · TCC · higiene del sueño · amitriptilina, duloxetina o pregabalina'});
Q('mskj','mk-pseudogout','Pseudogout (chondrocalcinosis)','Pseudogota (condrocalcinosis)',{d:'Depósito de cristales de pirofosfato de calcio en las articulaciones',hx:'Dolor e inflamación articular · episodios agudos',ex:'Inflamación articular, a veces crónica · rigidez',t:'Líquido articular (cristales birrefringentes positivos) · radiografía con condrocalcinosis',ddx:'Artritis gotosa · osteoartritis · artritis séptica',rl:'Cultivo · análisis cristalográfico · radiografía',lc:'Rodillas, muñecas, codos',tx:'AINEs, colchicina o corticoides · artrocentesis o infiltración intraarticular'});
Q('mskj','mk-osteoporosis','Osteoporosis','Osteoporosis',{d:'Enfermedad metabólica con pérdida ósea y fragilidad',hx:'Fracturas frecuentes · dolor óseo · antecedente de menopausia',ex:'Deformidades óseas · pérdida de estatura · dolor óseo',t:'Densitometría ósea · radiografía',ddx:'Metástasis óseas · osteomalacia',rl:'Marcadores tumorales · vitamina D · calcio sérico',lc:'Columna vertebral, cadera, muñeca',tx:'Calcio y vitamina D · bisfosfonatos · ejercicio con carga · prevención de caídas'});
Q('mskj','mk-scoliosis','Scoliosis','Escoliosis',{d:'Deformidad tridimensional de la columna vertebral',hx:'Asimetría de hombros o pelvis · dolor ocasional',ex:'Curvatura lateral de la columna · gibosidad (prueba de Adams)',t:'Radiografía de columna completa',ddx:'Cifosis · lordosis · escoliosis funcional',rl:'Examen físico · radiografía dinámica',lc:'Columna torácica y lumbar',tx:'Según ángulo de Cobb y crecimiento: observación · corsé · cirugía si la curva es severa'});
Q('mskj','mk-as','Ankylosing spondylitis','Espondilitis anquilosante',{d:'Artritis inflamatoria crónica que afecta principalmente columna y sacroilíacas',hx:'Dolor lumbar inflamatorio · rigidez matutina · mejora con el ejercicio',ex:'Limitación de la movilidad de la columna · sacroileítis · postura encorvada («signo de interrogación»)',t:'HLA-B27 · radiografía de sacroilíacas · resonancia magnética',ddx:'Artritis reumatoide · artrosis lumbar',rl:'Serología negativa · imagenología',lc:'Columna lumbar, sacroilíacas',tx:'AINEs · fisioterapia y ejercicio · anti-TNF o anti-IL-17 si no hay respuesta'});
Q('mskj','mk-psa','Psoriatic arthritis','Artritis psoriásica',{d:'Artritis inflamatoria asociada a psoriasis',hx:'Antecedente o presencia de psoriasis · dactilitis · uñas con pitting',ex:'Artritis asimétrica · dactilitis · entesitis · deformidades en manos',t:'Radiografía · PCR · VSG · examen dermatológico',ddx:'Artritis reumatoide · osteoartritis',rl:'Autoanticuerpos negativos · imágenes',lc:'Articulaciones periféricas (manos, pies), columna',tx:'AINEs · metotrexato · biológicos (anti-TNF, anti-IL-17) según gravedad'});
Q('mskj','mk-rea','Reactive arthritis','Artritis reactiva',{d:'Artritis postinfecciosa, autoinmune, suele afectar grandes articulaciones',hx:'Infección urinaria o gastrointestinal reciente',ex:'Artritis asimétrica · entesitis · conjuntivitis · uretritis',t:'HLA-B27 · cultivo infeccioso · PCR',ddx:'Artritis séptica · artritis reumatoide',rl:'Cultivo · pruebas serológicas',lc:'Rodillas, tobillos, pies',tx:'AINEs · tratar la infección desencadenante si persiste · sulfasalazina en casos crónicos'});
Q('mskj','mk-entero','Enteropathic arthritis','Artritis enteropática',{d:'Artritis asociada a enfermedades inflamatorias intestinales',hx:'Antecedente de enfermedad inflamatoria intestinal (Crohn, colitis ulcerosa)',ex:'Artritis periférica o axial · entesitis · uveítis',t:'Endoscopía · radiografía · HLA-B27',ddx:'Artritis reumatoide · osteoartritis',rl:'Evaluación intestinal · serología',lc:'Columna lumbar, articulaciones periféricas',tx:'Controlar la enfermedad intestinal · sulfasalazina · anti-TNF · uso cauteloso de AINEs'});
/* Male genital */
Q('male','ml-normal','Healthy male genital exam (verbalization)','Genital masculino sano (verbalización)',{ex:'Genitales externos masculinos sin lesiones ni secreciones. Testículos simétricos, de tamaño y consistencia normales. No se palpan masas ni dolor. Epidídimos y cordones espermáticos sin alteraciones.'},'Normal');
Q('male','ml-hsv','Genital herpes (male)','Herpes simple genital (hombre)',{hx:'Dolor y ardor genital · disuria · fiebre · vesículas tras contacto sexual',ex:'Vesículas agrupadas · úlceras dolorosas · base eritematosa',t:'PCR · cultivo viral · tinción de Tzanck',ddx:'Sífilis primaria · chancroide · VPH',rl:'VDRL/FTA-ABS · cultivo para H. ducreyi · examen físico de verrugas',tx:'Aciclovir o valaciclovir · analgesia · abstinencia durante las lesiones'});
Q('male','ml-syphilis','Primary syphilis (male)','Sífilis primaria (hombre)',{hx:'Úlcera indolora tras relación sexual de riesgo',ex:'Chancro duro, único, de bordes definidos · adenopatía no dolorosa',t:'VDRL · FTA-ABS',ddx:'Herpes genital · chancroide',rl:'PCR de herpes · cultivo de H. ducreyi',tx:'Penicilina G benzatínica IM · seguimiento serológico · tratar parejas'});
Q('male','ml-chancroid','Chancroid (male)','Chancroide (hombre)',{hx:'Úlcera dolorosa con exudado · adenopatía dolorosa',ex:'Úlcera blanda, de bordes irregulares y base purulenta',t:'Cultivo para H. ducreyi · PCR',ddx:'Herpes · sífilis · VPH',rl:'PCR de herpes · serología de sífilis · inspección de verrugas',tx:'Azitromicina en dosis única o ceftriaxona IM · tratar parejas'});
Q('male','ml-peyronie','Peyronie disease','Enfermedad de Peyronie',{hx:'Dolor durante la erección · curvatura del pene · disfunción eréctil progresiva',ex:'Curvatura del pene · placa fibrosa palpable',t:'Ecografía peneana · examen físico',ddx:'Fractura de pene · fibrosis postraumática',rl:'Historia de trauma · ecografía · ausencia de hematoma agudo',tx:'Fase aguda: observación y analgesia · fase estable: colagenasa intralesional o cirugía si la curvatura impide el coito'});
Q('male','ml-penile-ca','Penile cancer','Cáncer de pene',{hx:'Lesión persistente · sangrado · mal olor · fimosis secundaria',ex:'Lesión ulcerada o vegetante · puede haber secreción',t:'Biopsia de la lesión · penoscopía',ddx:'VPH · chancroide · balanitis crónica',rl:'PCR de VPH · cultivo de H. ducreyi · cultivo y tinción de Gram',tx:'Cirugía (escisión local o penectomía parcial) · linfadenectomía inguinal según estadio · radioterapia o quimioterapia'});
Q('male','ml-testicular-ca','Testicular cancer','Cáncer de testículo',{hx:'Masa testicular indolora · aumento de volumen progresivo',ex:'Masa dura, no dolorosa, no transiluminable',t:'Ecografía testicular · marcadores tumorales (AFP, hCG)',ddx:'Orquitis · hidrocele · espermatocele',rl:'Eco testicular · ausencia de inflamación y de transiluminación',tx:'Orquiectomía radical inguinal · quimioterapia o radioterapia según histología y estadio'});
Q('male','ml-chlamydia','Chlamydia (male)','Clamidia (hombre)',{hx:'Secreción uretral clara · disuria leve · dolor testicular leve o ausente',ex:'Uretritis no purulenta · escasa secreción',t:'PCR de exudado uretral u orina',ddx:'Gonorrea · prostatitis',rl:'Gram · PCR de gonorrea · tacto rectal (dolor prostático)',tx:'Azitromicina en dosis única o doxiciclina 7 días · tratar parejas'});
Q('male','ml-candida','Genital candidiasis (male)','Candidiasis genital (hombre)',{hx:'Prurito · ardor · eritema · antecedente de antibióticos o inmunosupresión',ex:'Eritema en glande · placas blancas removibles · prepucio inflamado',t:'KOH directo · cultivo de exudado',ddx:'Herpes · balanitis bacteriana',rl:'Tzanck · cultivo bacteriano',tx:'Antifúngico tópico (clotrimazol, miconazol) · higiene · fluconazol oral si es refractaria · descartar diabetes'});
Q('male','ml-hpv','HPV (genital warts, male)','VPH: verrugas genitales (hombre)',{hx:'Lesiones verrugosas indoloras · relaciones sexuales sin condón',ex:'Condilomas acuminados: verrugas blandas, húmedas o secas',t:'Clínico · PCR para tipificación',ddx:'Sífilis · molusco contagioso',rl:'VDRL · dermatoscopía · biopsia si es atípica',tx:'Podofilotoxina o imiquimod tópicos · crioterapia o escisión · vacunación preventiva'});
Q('male','ml-gonorrhea','Gonorrhea (male)','Gonorrea (hombre)',{hx:'Disuria intensa · secreción uretral purulenta · dolor al orinar',ex:'Uretra inflamada · secreción amarilla o verde espesa',t:'Gram · cultivo · PCR',ddx:'Clamidia · prostatitis · ITU',rl:'PCR de clamidia · urocultivo · tacto rectal',tx:'Ceftriaxona IM en dosis única · cubrir clamidia si no se descartó · tratar parejas'});
Q('male','ml-uti','Urinary tract infection (male)','ITU en hombres',{hx:'Disuria · polaquiuria · urgencia · fiebre · dolor suprapúbico',ex:'Dolor a la palpación suprapúbica',t:'Urocultivo · EGO · nitritos y esterasa leucocitaria',ddx:'Prostatitis · clamidia · cistitis no bacteriana',rl:'Tacto rectal · PCR de ETS · urocultivo negativo en cistitis abacteriana',tx:'Antibiótico guiado por urocultivo (TMP-SMX o fluoroquinolona) · duración más larga que en mujeres · estudiar causa estructural'});
Q('male','ml-bph','Benign prostatic hyperplasia','Hiperplasia prostática benigna',{hx:'Polaquiuria · nicturia · chorro urinario débil · vaciamiento incompleto',ex:'Globo vesical · aumento de tamaño prostático al tacto rectal',t:'PSA · ecografía prostática · flujometría urinaria',ddx:'Cáncer prostático · ITU',rl:'Biopsia prostática · urocultivo · PSA elevado',tx:'Alfa-bloqueantes (tamsulosina) · inhibidores de 5-alfa-reductasa (finasterida) · resección transuretral si es refractaria o complicada'});
/* Female genital */
Q('fem','fm-normal','Healthy female genital exam (verbalization)','Genital femenino sano (verbalización)',{ex:'Vulva simétrica, sin lesiones, masas ni secreciones anormales. Monte de Venus, labios mayores y menores sin alteraciones. Clítoris visible, sin signos inflamatorios. Meato uretral y orificio vaginal sin secreción ni lesiones visibles.'},'Normal');
Q('fem','fm-trich','Trichomonas vaginitis','Vaginitis por Tricomonas',{hx:'Flujo amarillo verdoso, espumoso y maloliente · prurito · disuria',ex:'Eritema vaginal · cérvix «en fresa» · secreción espumosa',t:'Examen en fresco · pH vaginal >4.5 · prueba de aminas · cultivo',ddx:'Vaginosis bacteriana · candidiasis',rl:'Frotis en fresco · cultivo · pH vaginal',tx:'Metronidazol oral · tratar a la pareja'});
Q('fem','fm-candida','Vaginal candidiasis','Candidiasis vaginal',{hx:'Flujo blanco grumoso · prurito intenso · disuria · ardor',ex:'Eritema · edema vulvar · placas blanquecinas adherentes',t:'KOH directo · cultivo · pH vaginal <4.5',ddx:'Vaginosis · tricomoniasis',rl:'pH · KOH · hifas al microscopio',tx:'Fluconazol oral en dosis única o azol tópico'});
Q('fem','fm-bv','Bacterial vaginosis','Vaginosis bacteriana',{hx:'Flujo blanco-grisáceo, maloliente, sin prurito',ex:'Flujo homogéneo · sin inflamación',t:'Prueba de aminas (+) · pH >4.5 · células clave en frotis',ddx:'Candidiasis · tricomoniasis',rl:'KOH · pH · examen directo',tx:'Metronidazol (oral o vaginal) o clindamicina'});
Q('fem','fm-cyst','Epidermoid cyst (vulvar)','Quiste epidermoide',{hx:'Masa vulvar pequeña, indolora, de crecimiento lento',ex:'Nódulo firme, móvil, sin inflamación',t:'Clínico · ecografía si es necesario',ddx:'Bartolinitis · lipoma',rl:'Dolor · localización · ecografía',tx:'Observación · escisión o drenaje si es sintomático o se infecta'});
Q('fem','fm-condyloma','Condyloma acuminatum (HPV)','Condiloma acuminado (VPH)',{hx:'Lesiones verrugosas indoloras · crecimiento progresivo',ex:'Verrugas blandas, húmedas o secas',t:'Clínico · colposcopía · PCR para VPH',ddx:'Molusco contagioso · sífilis secundaria',rl:'Dermatoscopía · serologías',tx:'Imiquimod o podofilotoxina · crioterapia o escisión · tamizaje cervical · vacunación'});
Q('fem','fm-chancre','Syphilitic chancre','Chancro sifilítico',{hx:'Úlcera indolora única · relación sexual reciente',ex:'Úlcera limpia, de bordes bien definidos, base no purulenta',t:'VDRL · FTA-Abs · examen directo',ddx:'Herpes · chancroide',rl:'PCR de herpes · cultivo de Haemophilus ducreyi',tx:'Penicilina G benzatínica IM · tratar parejas'});
Q('fem','fm-syph2','Secondary syphilis','Sífilis secundaria',{hx:'Erupción cutánea · condilomas planos · malestar general',ex:'Lesiones papuloescamosas · condilomas planos · adenopatías',t:'VDRL · FTA-Abs',ddx:'VPH · dermatitis · escabiosis',rl:'Serología · examen físico',tx:'Penicilina G benzatínica IM · seguimiento serológico'});
Q('fem','fm-hsv','Genital herpes (female)','Herpes genital (mujer)',{hx:'Vesículas dolorosas · disuria · fiebre en la primoinfección',ex:'Vesículas o úlceras múltiples en genitales',t:'PCR · cultivo viral · Tzanck',ddx:'Sífilis · candidiasis · VPH',rl:'Serologías · cultivo',tx:'Aciclovir o valaciclovir · analgesia · en el embarazo, valorar profilaxis al final de la gestación'});
Q('fem','fm-vulvar-ca','Vulvar carcinoma','Carcinoma de vulva',{hx:'Masa o úlcera vulvar · prurito persistente · sangrado',ex:'Lesión indurada, ulcerada, de crecimiento progresivo',t:'Biopsia',ddx:'VPH · quiste · liquen escleroso',rl:'Histología',tx:'Escisión local amplia · linfadenectomía inguinal según estadio · quimiorradioterapia en avanzados'});
Q('fem','fm-pcos','Polycystic ovary syndrome','Ovarios poliquísticos',{hx:'Amenorrea u oligomenorrea · hirsutismo · acné · infertilidad',ex:'Hirsutismo · acné · obesidad',t:'Ecografía transvaginal · perfil hormonal',ddx:'Hiperplasia suprarrenal · hipotiroidismo',rl:'Perfil hormonal · TSH',tx:'Cambios de estilo de vida y pérdida de peso · anticonceptivos orales · metformina · espironolactona para hirsutismo · inducción de ovulación si desea embarazo'});
Q('fem','fm-amenorrhea','Amenorrhea','Amenorrea',{hx:'Ausencia de menstruación >3 meses',ex:'Signos según la causa (IMC bajo, galactorrea, hirsutismo)',t:'FSH · LH · TSH · prolactina · prueba de progesterona',ddx:'SOP · hipotiroidismo · embarazo',rl:'Beta-hCG · ecografía · perfil hormonal',tx:'Descartar embarazo y tratar la causa subyacente'});
Q('fem','fm-menopause','Menopause','Menopausia',{hx:'Cese de la menstruación >12 meses · bochornos · sequedad vaginal',ex:'Atrofia vulvar · piel fina · disminución de la turgencia',t:'FSH elevada · estradiol bajo',ddx:'Amenorrea secundaria · falla ovárica prematura',rl:'Edad · perfil hormonal',tx:'Terapia hormonal en síntomas moderados a severos sin contraindicaciones · estrógeno vaginal local · calcio, vitamina D y ejercicio'});
Q('fem','fm-chlamydia','Chlamydia (female)','Clamidia (mujer)',{hx:'Flujo mucopurulento · disuria · dolor pélvico leve · muchas veces asintomática',ex:'Eritema cervical · secreción endocervical',t:'PCR de exudado endocervical u orina',ddx:'Gonorrea · vaginosis',rl:'Cultivo · Gram · PCR',tx:'Azitromicina en dosis única (o doxiciclina 7 días si no está embarazada) · tratar parejas'});
Q('fem','fm-gonorrhea','Gonorrhea (female)','Gonorrea (mujer)',{hx:'Flujo purulento · disuria · sangrado postcoital',ex:'Cervicitis mucopurulenta · friabilidad cervical',t:'PCR · cultivo en Thayer-Martin',ddx:'Clamidia · tricomonas',rl:'PCR diferencial · cultivo',tx:'Ceftriaxona IM en dosis única · cubrir clamidia si no se descartó · tratar parejas'});
Q('fem','fm-cystitis','Cystitis (UTI)','ITU (cistitis)',{hx:'Disuria · urgencia · frecuencia urinaria · sin flujo vaginal',ex:'Hipogastralgia · ocasional dolor a la palpación suprapúbica',t:'EGO · urocultivo',ddx:'Clamidia · vaginitis',rl:'Cultivo negativo · sin secreción vaginal',tx:'Nitrofurantoína, TMP-SMX o fosfomicina · hidratación'});
/* Pregnancy */
Q('preg','pg-normal','Healthy pregnant exam (verbalization)','Embarazada sana (verbalización)',{ex:'A la inspección, la piel se encuentra íntegra, sin lesiones, sin palidez, cianosis ni ictericia. El abdomen es globoso, simétrico, con aumento de volumen acorde a la edad gestacional. No se evidencian edemas ni alteraciones en la coloración.'},'Normal');
Q('preg','pg-preeclampsia','Preeclampsia','Preeclampsia',{d:'HTA a partir de las 20 semanas + proteinuria o daño de órgano blanco',hx:'Cefalea · edema · visión borrosa · HTA',ex:'HTA (>140/90) · edema · reflejos exaltados',nt:'Riesgo de eclampsia y HELLP',t:'Proteinuria (tira o 24 h) · laboratorio · USG Doppler fetal',ddx:'Hipertensión crónica · enfermedad renal',tx:'Antihipertensivos (labetalol, nifedipino, metildopa) · sulfato de magnesio si hay criterios de gravedad · el parto es el tratamiento definitivo, según edad gestacional y gravedad'});
Q('preg','pg-eclampsia','Eclampsia','Eclampsia',{d:'Preeclampsia + convulsiones',hx:'Crisis convulsiva · pérdida de conciencia',ex:'HTA · rigidez · estado posictal',nt:'Urgencia obstétrica · sulfato de magnesio',t:'Clínico · EEG (para descartar epilepsia) · laboratorio',ddx:'Epilepsia · crisis convulsivas no obstétricas',tx:'ABC · sulfato de magnesio · control de la PA · parto una vez estabilizada'});
Q('preg','pg-abortion','Spontaneous abortion','Aborto espontáneo',{d:'Pérdida del embarazo <20 semanas sin intención',hx:'Sangrado vaginal · dolor tipo cólico · expulsión de tejido',ex:'Sangrado vaginal · útero más pequeño que la edad gestacional',nt:'Puede ser completo, incompleto, retenido o amenaza de aborto',t:'USG transvaginal · BhCG sérico',ddx:'Embarazo ectópico · amenaza de aborto',tx:'Conducta expectante, misoprostol o legrado según el tipo · inmunoglobulina anti-D si es Rh negativa'});
Q('preg','pg-molar','Molar pregnancy','Embarazo molar',{d:'Proliferación anormal del trofoblasto',hx:'Sangrado oscuro · náuseas severas · útero mayor que la edad gestacional',ex:'Útero aumentado · ausencia de latido fetal',nt:'BhCG muy alta · imagen en «tormenta de nieve»',t:'BhCG sérico · USG con patrón característico',ddx:'Embarazo múltiple · aborto incompleto',tx:'Evacuación uterina por aspiración · seguimiento seriado de BhCG hasta normalizar (vigilar neoplasia trofoblástica)'});
Q('preg','pg-ectopic','Ectopic pregnancy','Embarazo ectópico',{d:'Implantación fuera del útero (trompas)',hx:'Dolor abdominal · sangrado · masa anexial',ex:'Dolor a la palpación · abdomen agudo si hay rotura',nt:'Test de embarazo + · BhCG sin duplicarse',t:'USG transvaginal · BhCG seriado · laparoscopía si hay duda',ddx:'Aborto espontáneo · quiste ovárico hemorrágico',tx:'Metotrexato si está estable y cumple criterios · cirugía (salpingostomía o salpingectomía) si hay inestabilidad o rotura'});
Q('preg','pg-iufd','Intrauterine fetal death','Óbito fetal intrauterino',{d:'Muerte fetal intraútero >20 semanas',hx:'Ausencia de movimientos fetales',ex:'Fondo uterino estático · sin FCF',nt:'Confirmado por USG sin latido',t:'USG para confirmar la ausencia de latido fetal',ddx:'Embarazo retenido · embarazo molar',tx:'Inducción del parto · estudio de la causa · apoyo psicológico a la pareja'});
Q('preg','pg-previa','Placenta previa','Placenta previa',{d:'Placenta inserta en la parte baja del útero',hx:'Sangrado rojo brillante, indoloro',ex:'Sin dolor · sin aumento del tono uterino',nt:'NO realizar tacto vaginal · confirmado por USG',t:'USG transvaginal · evaluación clínica',ddx:'Desprendimiento placentario · labor prematuro',tx:'Reposo pélvico · hospitalización si hay sangrado · cesárea (programada o urgente según estabilidad)'});
Q('preg','pg-abruption','Placental abruption','Desprendimiento placentario',{d:'Separación prematura de la placenta',hx:'Dolor abdominal súbito + sangrado oscuro',ex:'Útero duro, doloroso, hipertónico',nt:'Urgencia · posible sufrimiento fetal',t:'USG · monitoreo fetal · laboratorio (coagulación)',ddx:'Placenta previa · rotura uterina',tx:'Estabilización materna (líquidos, hemoderivados) · parto urgente (cesárea si hay compromiso fetal o materno)'});
Q('preg','pg-prom','Rupture of membranes','Ruptura de membranas',{d:'Pérdida espontánea de líquido amniótico',hx:'Sensación de «rompimiento» · salida de líquido claro',ex:'Líquido en genitales · test de nitrazina +',nt:'Riesgo de infección si es prolongada',t:'Test de nitrazina · pH vaginal · USG',ddx:'Infección vaginal · pérdida urinaria',tx:'Según edad gestacional: vigilancia, antibióticos de latencia, corticoides prenatales <34 semanas · parto a término'});
K.forEach(k=>{k.n=nz(k.t.en+k.t.es+k.tag+(k.g?GR.find(g=>g[0]==k.g).slice(1).join(' '):''));k.rows.forEach(w=>{w.n=nz((w.h?w.h.en+w.h.es:'')+w.q.en+w.q.es+(w.k||''));w.c={en:nz((w.h?w.h.en:'')+w.q.en),es:nz((w.h?w.h.es:'')+w.q.es)}})});

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;800&family=Source+Serif+4:wght@600&family=IBM+Plex+Mono:wght@600&display=swap');
.ol{--navy:#1B3A56;--paper:#F4F6F8;--card:#fff;--bd:#C9D3DA;--ink:#16232E;--mu:#5B6B76;--mbg:#EBEEF0;--blue:#2D6CB4;--onb:#fff;--ont:#fff;--red:#B23B35;--redl:#F8E8E6;--c-hx:#1B3A56;--c-cvs:#B23B35;--c-res:#2D6CB4;--c-git:#2E7D4F;--c-endo:#9C6510;--c-gyn:#B14F8C;--c-msk:#C2410C;--c-neur:#7B3FB8;--c-psy:#1F8A8A;--c-path:#0E7490;--c-more:#5B6B76;--s0:#2E7D4F;--s1:#8A8A1F;--s2:#C2410C;--s3:#B23B35;--s4:#7F1D1D;--s5:#3F0A0A;--s6:#5B6B76;min-height:100vh;background:var(--paper);color:var(--ink);font:15px/1.5 Inter,Arial,'Segoe UI',sans-serif;color-scheme:light}
@media (prefers-color-scheme:dark){.ol:not([data-theme="light"]){--navy:#0A0A0A;--paper:#000;--card:#121212;--bd:#27272A;--ink:#fff;--mu:#A1A1AA;--mbg:#1C1C1F;--blue:#38BDF8;--onb:#04141C;--ont:#04141C;--red:#FF7A70;--redl:#431A1A;--c-hx:#94A3B8;--c-cvs:#FF7A70;--c-res:#38BDF8;--c-git:#5FD38A;--c-endo:#F5B84D;--c-gyn:#F9A8D4;--c-msk:#fb923c;--c-neur:#C39BF0;--c-psy:#2DD4BF;--c-path:#22D3EE;--c-more:#A1A1AA;--s0:#5FD38A;--s1:#D4D45A;--s2:#fb923c;--s3:#FF7A70;--s4:#E5484D;--s5:#FF2D2D;--s6:#A1A1AA;color-scheme:dark}}
.ol[data-theme="dark"]{--navy:#0A0A0A;--paper:#000;--card:#121212;--bd:#27272A;--ink:#fff;--mu:#A1A1AA;--mbg:#1C1C1F;--blue:#38BDF8;--onb:#04141C;--ont:#04141C;--red:#FF7A70;--redl:#431A1A;--c-hx:#94A3B8;--c-cvs:#FF7A70;--c-res:#38BDF8;--c-git:#5FD38A;--c-endo:#F5B84D;--c-gyn:#F9A8D4;--c-msk:#fb923c;--c-neur:#C39BF0;--c-psy:#2DD4BF;--c-path:#22D3EE;--c-more:#A1A1AA;--s0:#5FD38A;--s1:#D4D45A;--s2:#fb923c;--s3:#FF7A70;--s4:#E5484D;--s5:#FF2D2D;--s6:#A1A1AA;color-scheme:dark}
.ol *{box-sizing:border-box}
.ol header{position:sticky;top:0;z-index:11;background:var(--navy);color:#fff;padding:14px 16px 12px;border-bottom:1px solid var(--bd)}
.ol .hd{max-width:none;margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:10px}
.ol .logo{font-weight:800;font-size:22px;letter-spacing:.1em;color:#fff;text-decoration:none}
.ol .ctl{position:relative}
.ol #gear{display:flex;color:#fff;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.25);border-radius:8px;padding:7px;cursor:pointer}
.ol #gear[aria-expanded="true"]{background:var(--blue);border-color:var(--blue);color:var(--onb)}
.ol #sp{position:absolute;right:0;top:42px;width:min(300px,calc(100vw - 32px));z-index:130;background:var(--card);color:var(--ink);border:1px solid var(--bd);border-radius:12px;padding:4px 14px;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.ol .sr{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--bd);font-size:13.5px}
.ol .sr:last-child{border-bottom:none}
.ol .seg{display:flex;gap:4px}
.ol #sp button,.ol .sc button{font:600 12.5px Inter,sans-serif;padding:5px 11px;border-radius:999px;cursor:pointer;border:1px solid var(--bd);background:transparent;color:var(--ink)}
.ol #sp button[aria-pressed="true"],.ol .sc button[aria-pressed="true"]{border-color:var(--blue);background:var(--mbg);color:var(--blue)}
.ol .sb{position:relative;max-width:none;margin:12px auto 0}
.ol .pill{display:flex;align-items:center;gap:10px;height:40px;padding:0 8px 0 16px;border-radius:999px;background:var(--card);border:1px solid var(--bd);color:var(--mu)}
.ol .pill.o{border-color:var(--blue)}
.ol #q{flex:1;min-width:0;border:none;outline:none;background:transparent;color:var(--ink);font:16px Inter,Arial,sans-serif}
.ol #q::placeholder{color:var(--mu)}
.ol #qx{display:flex;background:none;border:none;color:var(--mu);padding:6px;cursor:pointer}
.ol #pn{position:absolute;top:46px;left:0;right:0;max-height:min(70vh,calc(100vh - 150px));overflow-y:auto;z-index:130;background:var(--card);color:var(--ink);border:1px solid var(--bd);border-radius:12px;padding:14px;box-shadow:0 12px 40px rgba(0,0,0,.35)}
.ol .sc{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;font-size:12px;color:var(--mu)}
.ol .gl{font:700 11px Inter,sans-serif;color:var(--mu);text-transform:uppercase;letter-spacing:.05em;margin:14px 0 4px}
.ol .pr{display:block;width:100%;text-align:left;background:transparent;border:none;border-bottom:1px solid var(--bd);padding:10px 4px;cursor:pointer;font:inherit;color:var(--ink)}
.ol .pr.a{background:var(--mbg)}
.ol .pr b{display:block;font-size:13.5px}
.ol .pr span{display:block;font-size:12px;color:var(--mu);margin-top:2px;overflow-wrap:anywhere}
.ol .pr.sg{display:flex;align-items:center;gap:10px;border:none;border-radius:8px;padding:8px}
.ol .pr.sg span{margin:0;font-size:13.5px;color:var(--ink)}
.ol .pr.sg span.t{flex:1;min-width:0}
.ol .pr.sg span.k{font-size:11.5px;color:var(--mu)}
.ol .pn-m{margin:12px 2px 2px;text-align:center;font-size:13px;color:var(--mu)}
.ol .wrap{max-width:none;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) auto;padding:14px 0 40px 12px}
.ol nav{display:flex;flex-direction:column;position:sticky;top:calc(var(--hh) + 8px);align-self:start;max-height:calc(100vh - var(--hh) - 16px);max-height:calc(100dvh - var(--hh) - 16px);overflow-y:auto;overflow-x:hidden;scrollbar-width:none;overscroll-behavior:contain}
.ol nav::-webkit-scrollbar{display:none}
.ol .tb{display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;flex:0 1 56px;width:36px;padding:8px 0;margin-bottom:3px;background:var(--tc);color:var(--ont);font:700 12.5px Inter,sans-serif;letter-spacing:.06em;text-decoration:none;border-radius:0 10px 10px 0;opacity:.6;transition:width .15s,opacity .15s}
.ol .tb.on{width:44px;opacity:1}
.ol h1{font:600 24px 'Source Serif 4',Georgia,serif;margin:0 12px 12px 0}
.ol .cnt{color:var(--mu);margin:0 12px 10px 0;font-size:13px}
.ol .steps{margin:0 12px 14px 0;padding:10px 12px;background:var(--redl);border:1px solid var(--red);border-radius:10px}
.ol .steps b{display:block;font-size:13px;color:var(--red)}
.ol .steps span{display:block;font-size:12px;color:var(--mu);margin-bottom:6px}
.ol .steps ol{margin:0;padding-left:20px;display:grid;grid-template-columns:1fr 1fr;gap:2px 14px;font-size:14px}
.ol .card{background:var(--card);border:1px solid var(--bd);border-left:4px solid var(--tc);border-radius:10px;padding:14px 14px 4px;margin:0 12px 14px 0;scroll-margin-top:calc(var(--hh) + 12px)}
.ol .card.f{outline:2px solid var(--blue)}
.ol .card h2{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0 0 8px;font:600 19px/1.25 'Source Serif 4',Georgia,serif}
.ol .card h2 a{color:var(--ink);text-decoration:none}
.ol .tag{font:600 12px 'IBM Plex Mono',monospace;color:var(--tc)}
.ol .r{display:flex;gap:10px;padding:9px 0;border-top:1px solid var(--bd)}
.ol .ch{flex:none;width:26px;height:26px;display:grid;place-items:center;font:600 13px 'IBM Plex Mono',monospace;color:var(--tc);background:var(--mbg);border-radius:6px}
.ol small{display:block;font:600 12px Inter,sans-serif;color:var(--mu);margin-bottom:2px}
.ol .r p{margin:0;white-space:pre-line}
.ol .r .o{color:var(--mu);font-size:13.5px;margin-top:3px}
.ol :focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.ol .sn{margin:6px 0 14px;border-top:1px solid var(--bd);padding-top:12px}
.ol .sbar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px;font-size:13px;color:var(--mu)}
.ol .sbar button{font:600 12.5px Inter,sans-serif;padding:5px 11px;border-radius:999px;cursor:pointer;border:1px solid var(--bd);background:transparent;color:var(--ink)}
.ol .sbar button[aria-pressed="true"]{border-color:var(--blue);background:var(--mbg);color:var(--blue)}
.ol .scal{margin:10px 0;font-size:12.5px;color:var(--mu)}
.ol .scal input{width:100%;margin-top:6px}
.ol .snb{height:14px;border-radius:3px;background:var(--blue);margin-bottom:6px;max-width:100%}
.ol .snw{overflow-x:auto;background:#fff;color:#000;border:1px solid var(--bd);border-radius:8px;padding:16px 8px}
.ol .snin{min-width:max-content;margin:0 auto}
.ol .snl{position:relative;display:flex;justify-content:center;align-items:center;cursor:pointer;border-radius:6px}
.ol .snl.on{background:#DCEAF6}
.ol .snl em{position:absolute;left:4px;font:600 11px Inter,sans-serif;color:#5B6B76;font-style:normal}
.ol .snl em.r{left:auto;right:4px}
.ol .sno{display:flex;font-family:Arial,Helvetica,'Liberation Sans',sans-serif;font-weight:700;color:#000}
.ol .sno span{cursor:pointer}
.ol .sno span.x{text-decoration:line-through;opacity:.35}
.ol .snres{margin:10px 0 4px;font:600 14px Inter,sans-serif}
.ol .snn{margin:0;font-size:11.5px;color:var(--mu)}
.ol .foot{max-width:none;margin:0 auto;padding:0 16px 28px;text-align:center}
.ol .foot p{margin:0;border-top:1px solid var(--bd);padding-top:12px;font-size:12px;color:var(--mu);line-height:1.7}
.ol .foot strong{color:var(--ink);font-weight:700}
.ol .foot a{color:var(--mu);text-decoration:none;white-space:nowrap}
.ol .foot a:hover{color:var(--ink)}
.ol .foot a.sup{display:inline-flex;align-items:center;gap:5px;font-size:11.5px}
.ol .foot i{margin:0 8px;font-style:normal}
.ol{isolation:isolate}
.ol::before{content:"";position:fixed;inset:0;z-index:-1;background:var(--paper);pointer-events:none}
html:has(.ol),body:has(.ol){background:#F4F6F8;overflow-x:clip}
@media (prefers-color-scheme:dark){html:has(.ol:not([data-theme="light"])),body:has(.ol:not([data-theme="light"])){background:#000}}
html:has(.ol[data-theme="dark"]),body:has(.ol[data-theme="dark"]){background:#000}
.ol header{width:100vw;margin-left:calc(50% - 50vw);padding:16px max(28px,env(safe-area-inset-right,0px)) 16px max(28px,env(safe-area-inset-left,0px))}
.ol .hd{display:grid;grid-template-columns:1fr minmax(0,520px) 1fr;align-items:center;gap:16px}
.ol .hd .logo{grid-column:1;justify-self:start;font-size:26px;letter-spacing:.01em;line-height:1}
.ol .hd .sb{grid-column:2;margin:0;max-width:none}
.ol .hd .ctl{grid-column:3;justify-self:end}
.ol .pill{height:45px}
.ol #gear{width:45px;height:45px;padding:0;align-items:center;justify-content:center;border-radius:50%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14)}
.ol #sp{top:54px}
.ol #pn{top:52px}
@media (max-width:700px){.ol header{padding:12px 16px}.ol .hd{grid-template-columns:1fr auto;gap:10px 12px}.ol .hd .logo{font-size:22px}.ol .hd .sb{grid-column:1 / -1;grid-row:2}.ol .hd .ctl{grid-column:2;grid-row:1}.ol #gear{width:40px;height:40px}.ol .pill{height:40px}.ol #sp{top:48px}.ol #pn{top:46px}}
.ol .r.cl{border-left:4px solid var(--rc);padding-left:10px}
.ol .bm{margin:6px 0 14px;border-top:1px solid var(--bd);padding-top:12px}
.ol .bmg{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:6px}
.ol .bmg label{display:flex;flex-direction:column;gap:3px;flex:1 1 110px;font:600 12px Inter,sans-serif;color:var(--mu)}
.ol .bmg input{width:100%;font:16px Inter,Arial,sans-serif;padding:8px 10px;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--ink)}
.ol .dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px}
.ol .card h2 .ck{flex:none;width:24px;height:24px;padding:0;border-radius:50%;border:2px solid var(--tc);background:transparent;color:var(--ont);display:grid;place-items:center;cursor:pointer;align-self:center}
.ol .card h2 .ck[aria-checked="true"]{background:var(--tc)}
.ol .card h2 .fb{margin-left:auto;display:flex;align-self:center;padding:4px;background:none;border:none;color:var(--mu);cursor:pointer}
.ol .fb svg{transition:transform .15s}
.ol .fb[aria-expanded="false"] svg{transform:rotate(-90deg)}
.ol .card.fd{padding-bottom:10px}
.ol .card.fd h2{margin:0}
.ol .card.dn h2 a{color:var(--mu)}
.ol .tbr{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:0 12px 12px 0;font-size:13px;color:var(--mu)}
.ol .tbr span{margin-right:4px}
.ol .tbr button{font:600 12.5px Inter,sans-serif;padding:5px 11px;border-radius:999px;cursor:pointer;border:1px solid var(--bd);background:transparent;color:var(--ink)}
.ol .pf{margin:0 12px 10px 0}
.ol .pf input{width:100%;font:16px Inter,Arial,sans-serif;padding:9px 14px;border:1px solid var(--bd);border-radius:999px;background:var(--card);color:var(--ink)}
.ol .gch{display:flex;flex-wrap:wrap;gap:6px;margin:0 12px 14px 0}
.ol .gch button{font:600 12.5px Inter,sans-serif;padding:5px 11px;border-radius:999px;cursor:pointer;border:1px solid var(--bd);background:transparent;color:var(--ink)}
.ol .gch button[aria-pressed="true"]{border-color:var(--tc);background:var(--mbg);color:var(--tc)}
.ol h3.grp{margin:18px 12px 8px 0;font:700 12px Inter,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:var(--tc);display:flex;align-items:center;gap:8px}
.ol h3.grp::after{content:"";flex:1;height:1px;background:var(--bd)}
.ol .ctl{display:flex;align-items:center;gap:8px}
.ol #sbtn{display:none;align-items:center;justify-content:center;flex:none;width:45px;height:45px;padding:0;border-radius:50%;color:#fff;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);cursor:pointer}
.ol #sbtn[aria-pressed="true"]{background:var(--blue);border-color:var(--blue);color:var(--onb)}
@media (max-width:700px){.ol #sbtn{display:flex;width:40px;height:40px}.ol .hd .sb{display:none}.ol .hd .sb.sx{display:block}}
`;

const Svg = ({ s = 16, children }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const SearchGlyph = ({ s }) => <Svg s={s}><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></Svg>;


const SNL = [[200, 1], [100, 2], [70, 3], [50, 4], [40, 5], [30, 6], [25, 7], [20, 8], [15, 8], [10, 8]];
const snGen = () => SNL.map(([, n]) => { const a = []; let p = ""; for (let i = 0; i < n; i++) { let c; do { c = "CDHKNORSVZ"[Math.floor(Math.random() * 10)]; } while (c === p); a.push(c); p = c; } return a; });
/* Interactive Snellen chart: letter height = 5 arcmin at the chosen distance (X * 0.4433 mm per line at 20 ft),
   scaled by the on-screen calibration (pixels per mm, matched to a credit card). */
function Snellen({ u }) {
  const [d, setD] = useState(20);
  const [ppm, setPpm] = useState(() => { try { return parseFloat(window.localStorage.getItem("ollie-ppm")) || 96 / 25.4; } catch (e) { return 96 / 25.4; } });
  const [eye, setEye] = useState("OD");
  const [rows, setRows] = useState(snGen);
  const [res, setRes] = useState({});
  const [miss, setMiss] = useState({});
  const calib = (v) => { setPpm(v); try { window.localStorage.setItem("ollie-ppm", String(v)); } catch (e) { /* storage unavailable */ } };
  const cnt = (e, r) => Object.keys(miss).filter((k) => k.indexOf(e + "-" + r + "-") === 0).length;
  const fmt = (e) => { const r = res[e]; if (r == null) return e + " —"; const m = cnt(e, r); return e + " 20/" + SNL[r][0] + (m ? " \u2212" + m : ""); };
  const sel = res[eye];
  const metric = (x) => "6/" + +(x * 0.3).toFixed(1);
  return (
    <div className="sn">
      <div className="sbar"><span>{u.sd}</span>{[20, 10, 5].map((v) => <button key={v} aria-pressed={d === v} onClick={() => setD(v)}>{v} ft</button>)}</div>
      <div className="sbar"><span>{u.se}</span>{["OD", "OS", "OU"].map((e) => <button key={e} aria-pressed={eye === e} onClick={() => setEye(e)}>{e}</button>)}
        <button onClick={() => { setRows(snGen()); setMiss({}); }}>{u.sw}</button></div>
      <div className="scal"><div className="snb" style={{ width: 85.6 * ppm }} /><label>{u.sc}<input type="range" min="2" max="8" step="0.01" value={ppm} onChange={(e) => calib(+e.target.value)} /></label></div>
      <div className="snw"><div className="snin">
        {SNL.map(([X], i) => {
          const h = X * 0.4433 * (d / 20) * ppm;
          return (
            <div key={X} className={"snl" + (sel === i ? " on" : "")} style={{ marginBottom: h * 0.6, height: h }} onClick={() => setRes({ ...res, [eye]: sel === i ? null : i })}>
              <em>20/{X}</em>
              <div className="sno" style={{ gap: h * 0.9, fontSize: h / 0.716, lineHeight: h + "px" }}>
                {rows[i].map((ch, j) => {
                  const k = eye + "-" + i + "-" + j;
                  return <span key={j} className={miss[k] ? "x" : ""} onClick={(ev) => { ev.stopPropagation(); const n = { ...miss }; if (n[k]) delete n[k]; else n[k] = true; setMiss(n); setRes({ ...res, [eye]: i }); }}>{ch}</span>;
                })}
              </div>
              <em className="r">{metric(X)}</em>
            </div>
          );
        })}
      </div></div>
      <p className="snres">{u.sr}: {["OD", "OS", "OU"].map(fmt).join(" · ")}{sel != null ? "  (" + metric(SNL[sel][0]) + " · " + (20 / SNL[sel][0]).toFixed(2) + ")" : ""}</p>
      <p className="snn">{u.sh}</p>
      <p className="snn">{u.sx}</p>
    </div>
  );
}

const BMC = [[18.5, "Underweight", "Bajo peso", "--s6"], [25, "Normal", "Normal", "--s0"], [30, "Overweight", "Sobrepeso", "--s1"], [35, "Obesity I", "Obesidad I", "--s2"], [40, "Obesity II", "Obesidad II", "--s3"], [Infinity, "Obesity III", "Obesidad III", "--s4"]];
/* BMI = kg / m². Classified on the value rounded to 1 decimal so the badge always matches the table. */
function Bmi({ u, loc }) {
  const [sys, setSys] = useState("m");
  const [wt, setWt] = useState(""), [cm, setCm] = useState(""), [ft, setFt] = useState(""), [inch, setInch] = useState("");
  const n = (s) => { const v = parseFloat(String(s).replace(",", ".")); return isFinite(v) && v > 0 ? v : 0; };
  const kg = sys === "m" ? n(wt) : n(wt) * 0.45359237;
  const m = sys === "m" ? n(cm) / 100 : (n(ft) * 12 + n(inch)) * 0.0254;
  const b = kg > 0 && kg < 700 && m > 0.4 && m < 2.8 ? Math.round((kg / (m * m)) * 10) / 10 : null;
  const cat = b == null ? null : BMC.find((z) => b < z[0]);
  const chg = (s) => { setSys(s); setWt(""); setCm(""); setFt(""); setInch(""); };
  const fld = (label, v, set) => <label>{label}<input inputMode="decimal" autoComplete="off" value={v} onChange={(e) => set(e.target.value)} /></label>;
  return (
    <div className="bm">
      <div className="sbar"><span>{u.bmu}</span>{[["m", "kg · cm"], ["i", "lb · ft/in"]].map(([id, l]) => <button key={id} aria-pressed={sys === id} onClick={() => chg(id)}>{l}</button>)}</div>
      <div className="bmg">
        {fld(u.bw + (sys === "m" ? " (kg)" : " (lb)"), wt, setWt)}
        {sys === "m" ? fld(u.bh + " (cm)", cm, setCm) : <>{fld(u.bh + " (ft)", ft, setFt)}{fld(u.bh + " (in)", inch, setInch)}</>}
      </div>
      <p className="snres">{u.br}: {b == null ? "—" : <><span className="dot" style={{ background: "var(" + cat[3] + ")" }} />{u.bm} {b.toFixed(1)} · {cat[loc === "en" ? 1 : 2]}</>}</p>
      <p className="snn">{u.bmf}</p>
    </div>
  );
}

export default function Ollie() {
  const saved = useMemo(() => store.get(), []);
  const [loc, setLoc] = useState(saved.loc || ((typeof navigator !== "undefined" && /^es/i.test(navigator.language || "")) ? "es" : "en"));
  const [both, setBoth] = useState(!!saved.both);
  const [theme, setTheme] = useState(saved.theme || null); // null = follow system
  const [route, setRoute] = useState(() => { try { return window.location.hash.slice(1); } catch (e) { return ""; } });
  const [bump, setBump] = useState(0);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState("all");
  const [act, setAct] = useState(-1);
  const [sOpen, setSOpen] = useState(false);
  const [sx, setSx] = useState(false); // small screens: search bar expanded
  const [hh, setHh] = useState(110);
  const [done, setDone] = useState(saved.done || {});
  const [fold, setFold] = useState(saved.fold || {});
  const [grp, setGrp] = useState("all");
  const [pq, setPq] = useState("");
  const rootRef = useRef(null), hdrRef = useRef(null), sbRef = useRef(null), ctlRef = useRef(null), pnRef = useRef(null), inRef = useRef(null);

  const u = UI[loc], O = loc === "en" ? "es" : "en", li = loc === "en" ? 2 : 3;
  const card = K.find((k) => k.id === route);
  const tab = TABS.find((x) => x[0] === route) || TABS.find((x) => card && x[0] === card.tab) || TABS[0];

  useEffect(() => { store.set({ loc, both, theme, done, fold }); }, [loc, both, theme, done, fold]);
  useEffect(() => { document.title = "Ollie · " + u.tg; }, [u]);
  useEffect(() => {
    const f = () => setRoute(window.location.hash.slice(1));
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  useEffect(() => {
    const m = () => hdrRef.current && setHh(hdrRef.current.offsetHeight);
    m(); window.addEventListener("resize", m);
    let ro = null;
    if (typeof ResizeObserver !== "undefined" && hdrRef.current) { ro = new ResizeObserver(m); ro.observe(hdrRef.current); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(m);
    return () => { window.removeEventListener("resize", m); if (ro) ro.disconnect(); };
  }, []);
  useEffect(() => {
    const el = card && rootRef.current && rootRef.current.querySelector("#c-" + card.id);
    if (el) el.scrollIntoView({ block: "start" }); else window.scrollTo(0, 0);
  }, [route, bump]); // eslint-disable-line
  useEffect(() => { if (sx && inRef.current) inRef.current.focus(); }, [sx]);
  useEffect(() => {
    const d = (e) => {
      if (sbRef.current && !sbRef.current.contains(e.target)) { setOpen(false); setAct(-1); }
      if (ctlRef.current && !ctlRef.current.contains(e.target)) setSOpen(false);
    };
    const k = (e) => { if (e.key === "Escape") { setSOpen(false); setSx(false); } };
    document.addEventListener("pointerdown", d); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("pointerdown", d); document.removeEventListener("keydown", k); };
  }, []);

  const nq = nz(q.trim());
  const res = useMemo(() => {
    if (nq.length < 2) return null;
    const ks = K.filter((k) => scope === "all" || k.tab === tab[0]);
    const sg = ks.filter((k) => k.n.includes(nq)).slice(0, 5);
    const gr = TABS.map((t) => ({ t, list: ks.filter((k) => k.tab === t[0]).map((k) => ({ k, w: k.rows.find((w) => w.n.includes(nq)) })).filter((x) => x.w) })).filter((g) => g.list.length);
    return { sg, gr, items: [...sg.map((k) => k.id), ...gr.flatMap((g) => g.list.map((x) => x.k.id))] };
  }, [nq, scope, tab]);
  const items = res ? res.items : [];
  useEffect(() => { const a = pnRef.current && pnRef.current.querySelector(".a"); if (a) a.scrollIntoView({ block: "nearest" }); }, [act]);

  const go = (id, keepQ) => {
    if (!keepQ) setQ("");
    setGrp("all"); setPq(""); setOpen(false); setSx(false); setAct(-1); setRoute(id); setBump((b) => b + 1);
    setFold((f) => { if (!f[id]) return f; const n = { ...f }; delete n[id]; return n; });
    try { window.location.hash = id; } catch (e) { /* hash unavailable */ }
  };
  const pick = (id) => { if (inRef.current) inRef.current.blur(); go(id, true); };
  const onKey = (e) => {
    const n = items.length;
    if (e.key === "Escape") { setOpen(false); setAct(-1); e.target.blur(); }
    else if (e.key === "ArrowDown" && n) { e.preventDefault(); setAct((a) => (a + 1) % n); }
    else if (e.key === "ArrowUp" && n) { e.preventDefault(); setAct((a) => (a <= 0 ? n - 1 : a - 1)); }
    else if (e.key === "Enter" && n) { e.preventDefault(); pick(items[act >= 0 ? act : 0]); }
  };
  const link = (id) => ({ href: "#" + id, onClick: (e) => { e.preventDefault(); go(id); } });

  const isP = tab[0] === "path", npq = nz(pq.trim());
  const tabAll = K.filter((k) => k.tab === tab[0]);
  const tabCards = isP ? tabAll.filter((k) => (grp === "all" || k.g === grp) && (!npq || k.n.includes(npq))) : tabAll;
  const nDone = tabCards.filter((k) => done[k.id]).length;
  const toggleDone = (id) => {
    const d = { ...done }, f = { ...fold };
    if (d[id]) { delete d[id]; delete f[id]; } else { d[id] = true; f[id] = true; }
    setDone(d); setFold(f);
  };
  const toggleFold = (id) => setFold((f) => { const n = { ...f }; if (n[id]) delete n[id]; else n[id] = true; return n; });
  const setAllFold = (on) => setFold((f) => { const n = { ...f }; tabCards.forEach((k) => { if (on) n[k.id] = true; else delete n[k.id]; }); return n; });
  const resetChecks = () => { const d = { ...done }, f = { ...fold }; tabCards.forEach((k) => { delete d[k.id]; delete f[k.id]; }); setDone(d); setFold(f); };

  let ix = res ? res.sg.length : 0;
  return (
    <div className="ol" ref={rootRef} data-theme={theme || undefined} style={{ "--hh": hh + "px" }}>
      <style>{CSS}</style>
      <header ref={hdrRef}>
        <div className="hd">
          <a className="logo" aria-label="Ollie, home" {...link("hx")}>OLLIE</a>
        <div className={"sb" + (sx ? " sx" : "")} ref={sbRef}>
          <div className={"pill" + (open ? " o" : "")}>
            <SearchGlyph s={17} />
            <input id="q" ref={inRef} role="combobox" aria-expanded={open} aria-controls="pn" aria-label="Search" autoComplete="off" spellCheck={false} maxLength={80}
              placeholder={u.s} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setAct(-1); }} onFocus={() => setOpen(true)} onKeyDown={onKey} />
            {q && <button id="qx" aria-label="Clear search" onClick={() => { setQ(""); setAct(-1); setOpen(true); if (inRef.current) inRef.current.focus(); }}><Svg><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Svg></button>}
          </div>
          {open && (
            <div id="pn" role="dialog" aria-label="Search" ref={pnRef}>
              <div className="sc" role="group" aria-label={u.si}>
                <span>{u.si}</span>
                {[["all", u.ev], ["tab", u.tt]].map(([id, l]) => <button key={id} aria-pressed={scope === id} onClick={() => { setScope(id); setAct(-1); if (inRef.current) inRef.current.focus(); }}>{l}</button>)}
              </div>
              {!res && <p className="pn-m">{nq.length ? u.min : u.hint}</p>}
              {res && res.sg.length > 0 && <div className="gl">{u.sg}</div>}
              {res && res.sg.map((k, i) => {
                const t = k.t[loc], at = nz(t).indexOf(nq), n = nq.length;
                return (
                  <button key={"s" + k.id} className={"pr sg" + (i === act ? " a" : "")} role="option" aria-selected={i === act} onMouseEnter={() => setAct(i)} onClick={() => pick(k.id)}>
                    <SearchGlyph s={14} />
                    <span className="t">{at < 0 ? t : <>{t.slice(0, at)}<strong>{t.slice(at, at + n)}</strong>{t.slice(at + n)}</>}</span>
                    <span className="k">{TABS.find((x) => x[0] === k.tab)[1]}</span>
                  </button>
                );
              })}
              {res && res.gr.map((g) => (
                <React.Fragment key={g.t[0]}>
                  <div className="gl">{g.t[li]}</div>
                  {g.list.map((x) => {
                    const i = ix++, oo = !x.w.c[loc].includes(nq);
                    let s = (oo ? O.toUpperCase() + " · " + x.w.q[O] : x.w.q[loc]).replace(/\n/g, " / ");
                    if (s.length > 110) s = s.slice(0, 110) + "…";
                    return (
                      <button key={"r" + x.k.id} className={"pr" + (i === act ? " a" : "")} role="option" aria-selected={i === act} onMouseEnter={() => setAct(i)} onClick={() => pick(x.k.id)}>
                        <b>{x.k.t[loc]}</b><span>{s}</span>
                      </button>
                    );
                  })}
                </React.Fragment>
              ))}
              {res && !items.length && <p className="pn-m">{u.nr} “{q.trim()}”.</p>}
            </div>
          )}
        </div>
          <div className="ctl" ref={ctlRef}>
            <button id="sbtn" aria-label={u.s} aria-expanded={sx} aria-controls="q" aria-pressed={sx} onClick={() => { setSOpen(false); if (sx) { setSx(false); setOpen(false); setAct(-1); } else setSx(true); }}>
              <SearchGlyph s={20} />
            </button>
            <button id="gear" aria-label={u.set} aria-expanded={sOpen} aria-controls="sp" onClick={() => setSOpen(!sOpen)}>
              <Svg s={22}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" /><circle cx="12" cy="12" r="3" /></Svg>
            </button>
            {sOpen && (
              <div id="sp" role="dialog" aria-label={u.set}>
                <div className="sr"><span>{u.lg}</span><div className="seg">{["en", "es"].map((l) => <button key={l} aria-pressed={loc === l} onClick={() => setLoc(l)}>{l.toUpperCase()}</button>)}</div></div>
                <div className="sr"><span>{u.bb}</span><button aria-pressed={both} onClick={() => setBoth(!both)}>{both ? u.on : u.off}</button></div>
                <div className="sr"><span>{u.th}</span><div className="seg">{[["auto", u.au], ["light", u.li], ["dark", u.dk]].map(([id, l]) => <button key={id} aria-pressed={(theme || "auto") === id} onClick={() => setTheme(id === "auto" ? null : id)}>{l}</button>)}</div></div>
              </div>
            )}
          </div>
        </div>
      </header>
      <div className="wrap">
        <main>
          <h1>{tab[li]}</h1>
          {!isP && <div className="steps"><b>{u.ini}</b><span>{u.mst}</span><ol>{STEPS.map((s, i) => <li key={i}>{s[loc]}</li>)}</ol></div>}
          {isP && (
            <>
              <div className="pf"><input type="search" aria-label={u.pf} placeholder={u.pf} value={pq} onChange={(e) => setPq(e.target.value)} /></div>
              <div className="gch" role="group" style={{ "--tc": "var(--c-path)" }}>
                <button aria-pressed={grp === "all"} onClick={() => setGrp("all")}>{u.pa} · {tabAll.length}</button>
                {GR.map((g) => <button key={g[0]} aria-pressed={grp === g[0]} onClick={() => setGrp(g[0])}>{g[li - 1]} · {tabAll.filter((k) => k.g === g[0]).length}</button>)}
              </div>
            </>
          )}
          {tabCards.length > 0 && (
            <div className="tbr">
              <span>{nDone} / {tabCards.length} {u.dn}</span>
              <button onClick={() => setAllFold(true)}>{u.ca}</button>
              <button onClick={() => setAllFold(false)}>{u.ea}</button>
              {nDone > 0 && <button onClick={resetChecks}>{u.rc}</button>}
            </div>
          )}
          {tabCards.map((k, i) => (
            <React.Fragment key={k.id}>
            {isP && (i === 0 || tabCards[i - 1].g !== k.g) && <h3 className="grp" style={{ "--tc": "var(--c-path)" }}>{GR.find((g) => g[0] === k.g)[li - 1]}</h3>}
            <article id={"c-" + k.id} className={"card" + (card && card.id === k.id ? " f" : "") + (fold[k.id] ? " fd" : "") + (done[k.id] ? " dn" : "")} style={{ "--tc": "var(--c-" + k.tab + ")" }}>
              <h2>
                <button className="ck" role="checkbox" aria-checked={!!done[k.id]} aria-label={u.ck + ": " + k.t[loc]} onClick={() => toggleDone(k.id)}>{done[k.id] && <Svg s={14}><path d="M20 6 9 17l-5-5" /></Svg>}</button>
                <a {...link(k.id)}>{k.t[loc]}</a>{k.tag ? <span className="tag">{k.tag}</span> : null}
                <button className="fb" aria-expanded={!fold[k.id]} aria-label={(fold[k.id] ? u.ex : u.co) + ": " + k.t[loc]} onClick={() => toggleFold(k.id)}><Svg s={18}><path d="m6 9 6 6 6-6" /></Svg></button>
              </h2>
              {!fold[k.id] && k.rows.map((w, i) => (
                <div className={"r" + (w.col ? " cl" : "")} style={w.col ? { "--rc": w.col } : undefined} key={i}>
                  {w.k ? <b className="ch">{w.k}</b> : null}
                  <div>
                    {w.h && <small>{w.h[loc]}{both ? " · " + w.h[O] : ""}</small>}
                    <p>{w.q[loc]}</p>
                    {both && <p className="o">{w.q[O]}</p>}
                  </div>
                </div>
              ))}
              {!fold[k.id] && k.tool === "snellen" ? <Snellen u={u} /> : null}
              {!fold[k.id] && k.tool === "bmi" ? <Bmi u={u} loc={loc} /> : null}
            </article>
            </React.Fragment>
          ))}
          {isP && !tabCards.length && <p className="cnt">{u.no}</p>}
          {!K.some((k) => k.tab === tab[0]) && <p className="cnt">{u.em}</p>}
        </main>
        <nav>
          {TABS.map((x) => <a key={x[0]} className={"tb" + (x[0] === tab[0] ? " on" : "")} style={{ "--tc": "var(--c-" + x[0] + ")" }} aria-label={x[li]} {...link(x[0])}>{x[1]}</a>)}
        </nav>
      </div>
      <footer className="foot">
        <p>
          {u.by} <strong>Oscar Perez</strong> — {u.role}
          <i aria-hidden="true">•</i>
          <a href="https://discord.gg/ecYDZgumB" target="_blank" rel="noopener noreferrer">{u.dc}</a>
          <i aria-hidden="true">•</i>
          <a className="sup" href="https://www.patreon.com/cw/Oworld" target="_blank" rel="noopener noreferrer">
            <Svg s={12}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" /></Svg>
            {u.sup}
          </a>
        </p>
      </footer>
    </div>
  );
}
