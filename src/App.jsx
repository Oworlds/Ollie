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

const UI={en:{tg:'Clinical skills app',sd:'Distance',se:'Eye',sw:'New letters',sc:'Match this bar to a credit card (85.6 mm)',sh:'Tap the smallest line the patient reads; tap a letter to mark a miss.',sr:'Result',sx:'On-screen approximation for practice, not for clinical diagnosis. Use 10 ft on small screens.',by:'OLLIE is created by',role:'Medical student | Founder of Verde+',dc:'Join our Discord',sup:'Support Oworld',set:'Settings',lg:'Language',bb:'Show both languages',th:'Theme',au:'Auto',li:'Light',dk:'Dark',on:'On',off:'Off',s:'Search Every Skill',si:'Search in',ev:'Everywhere',tt:'This tab',hint:'Type to search every skill, in English or Spanish.',min:'Type at least 2 letters to search.',sg:'Suggestions',nr:'No results for',b:'Both',res:'results',no:'No matches',bm:'BMI',bw:'Weight',bh:'Height',bmu:'Units',br:'Result',bmf:'BMI = weight (kg) ÷ height (m)². Classified to one decimal.',dn:'done',ca:'Collapse all',ea:'Expand all',rc:'Reset checks',ck:'Mark as done',ex:'Expand',co:'Collapse',ini:'Initial steps',mst:'Complete before any exam',em:'Nothing here yet.'},
es:{tg:'App de habilidades clínicas',sd:'Distancia',se:'Ojo',sw:'Letras nuevas',sc:'Iguale esta barra al ancho de una tarjeta de crédito (85.6 mm)',sh:'Toque la línea más pequeña que lee el paciente; toque una letra para marcar un error.',sr:'Resultado',sx:'Aproximación en pantalla para practicar, no para diagnóstico clínico. Use 10 pies en pantallas pequeñas.',by:'OLLIE fue creado por',role:'Estudiante de medicina | Fundador de Verde+',dc:'Únete a nuestro Discord',sup:'Apoyar a Oworld',set:'Ajustes',lg:'Idioma',bb:'Mostrar ambos idiomas',th:'Tema',au:'Auto',li:'Claro',dk:'Oscuro',on:'Sí',off:'No',s:'Buscar todas las habilidades',si:'Buscar en',ev:'Todo',tt:'Esta pestaña',hint:'Escriba para buscar cualquier habilidad, en inglés o español.',min:'Escriba al menos 2 letras para buscar.',sg:'Sugerencias',nr:'Sin resultados para',b:'Ambos',res:'resultados',no:'Sin resultados',bm:'IMC',bw:'Peso',bh:'Estatura',bmu:'Unidades',br:'Resultado',bmf:'IMC = peso (kg) ÷ estatura (m)². Clasificado a un decimal.',dn:'completadas',ca:'Contraer todo',ea:'Expandir todo',rc:'Reiniciar marcas',ck:'Marcar como hecha',ex:'Expandir',co:'Contraer',ini:'Pasos iniciales',mst:'Completar antes de cualquier examen',em:'Aún no hay contenido.'}};
const STEPS=[{en:'Hand hygiene',es:'Higiene de manos'},{en:'Intro & instructions',es:'Presentación e instrucciones'},{en:'Consent',es:'Consentimiento'},{en:'General observations',es:'Observaciones generales'}];
const TABS=[['hx','Hx','History','Historia'],['cvs','CVS','Cardiovascular','Cardiovascular'],['res','RES','Respiratory','Respiratorio'],['git','GIT','Gastrointestinal','Digestivo'],['endo','ENDO','Head, neck & thyroid','Cabeza, cuello y tiroides'],['gyn','GYN','Gynecology','Ginecología'],['msk','MSK','Musculoskeletal','Musculoesquelético'],['neur','NEUR','Neurology','Neurología'],['psy','PSY','Psychiatry','Psiquiatría'],['more','+','More','Más']];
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
c('psy-hx','psy','Psychiatric history','Historia psiquiátrica','',[
r('Ahora le haré una pregunta sobre su historia psiquiátrica; recuerde que todo lo que hablemos es estrictamente confidencial, ¿okay?','Now I will ask about your psychiatric history; remember that everything we discuss is strictly confidential, okay?'),
r('¿Alguna vez ha visitado algún psicólogo o psiquiatra?','Have you ever seen a psychologist or psychiatrist?')]),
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
K.forEach(k=>{k.n=nz(k.t.en+k.t.es+k.tag);k.rows.forEach(w=>{w.n=nz((w.h?w.h.en+w.h.es:'')+w.q.en+w.q.es+(w.k||''));w.c={en:nz((w.h?w.h.en:'')+w.q.en),es:nz((w.h?w.h.es:'')+w.q.es)}})});

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;800&family=Source+Serif+4:wght@600&family=IBM+Plex+Mono:wght@600&display=swap');
.ol{--navy:#1B3A56;--paper:#F4F6F8;--card:#fff;--bd:#C9D3DA;--ink:#16232E;--mu:#5B6B76;--mbg:#EBEEF0;--blue:#2D6CB4;--onb:#fff;--ont:#fff;--red:#B23B35;--redl:#F8E8E6;--c-hx:#1B3A56;--c-cvs:#B23B35;--c-res:#2D6CB4;--c-git:#2E7D4F;--c-endo:#9C6510;--c-gyn:#B14F8C;--c-msk:#C2410C;--c-neur:#7B3FB8;--c-psy:#1F8A8A;--c-more:#5B6B76;--s0:#2E7D4F;--s1:#8A8A1F;--s2:#C2410C;--s3:#B23B35;--s4:#7F1D1D;--s5:#3F0A0A;--s6:#5B6B76;min-height:100vh;background:var(--paper);color:var(--ink);font:15px/1.5 Inter,Arial,'Segoe UI',sans-serif;color-scheme:light}
@media (prefers-color-scheme:dark){.ol:not([data-theme="light"]){--navy:#0A0A0A;--paper:#000;--card:#121212;--bd:#27272A;--ink:#fff;--mu:#A1A1AA;--mbg:#1C1C1F;--blue:#38BDF8;--onb:#04141C;--ont:#04141C;--red:#FF7A70;--redl:#431A1A;--c-hx:#94A3B8;--c-cvs:#FF7A70;--c-res:#38BDF8;--c-git:#5FD38A;--c-endo:#F5B84D;--c-gyn:#F9A8D4;--c-msk:#fb923c;--c-neur:#C39BF0;--c-psy:#2DD4BF;--c-more:#A1A1AA;--s0:#5FD38A;--s1:#D4D45A;--s2:#fb923c;--s3:#FF7A70;--s4:#E5484D;--s5:#FF2D2D;--s6:#A1A1AA;color-scheme:dark}}
.ol[data-theme="dark"]{--navy:#0A0A0A;--paper:#000;--card:#121212;--bd:#27272A;--ink:#fff;--mu:#A1A1AA;--mbg:#1C1C1F;--blue:#38BDF8;--onb:#04141C;--ont:#04141C;--red:#FF7A70;--redl:#431A1A;--c-hx:#94A3B8;--c-cvs:#FF7A70;--c-res:#38BDF8;--c-git:#5FD38A;--c-endo:#F5B84D;--c-gyn:#F9A8D4;--c-msk:#fb923c;--c-neur:#C39BF0;--c-psy:#2DD4BF;--c-more:#A1A1AA;--s0:#5FD38A;--s1:#D4D45A;--s2:#fb923c;--s3:#FF7A70;--s4:#E5484D;--s5:#FF2D2D;--s6:#A1A1AA;color-scheme:dark}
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
.ol nav{display:flex;flex-direction:column;position:sticky;top:calc(var(--hh) + 8px);align-self:start}
.ol .tb{display:flex;align-items:center;justify-content:center;writing-mode:vertical-rl;width:36px;min-height:56px;padding:8px 0;margin-bottom:3px;background:var(--tc);color:var(--ont);font:700 12.5px Inter,sans-serif;letter-spacing:.06em;text-decoration:none;border-radius:0 10px 10px 0;opacity:.6;transition:width .15s,opacity .15s}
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
  const [hh, setHh] = useState(110);
  const [done, setDone] = useState(saved.done || {});
  const [fold, setFold] = useState(saved.fold || {});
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
    return () => window.removeEventListener("resize", m);
  }, []);
  useEffect(() => {
    const el = card && rootRef.current && rootRef.current.querySelector("#c-" + card.id);
    if (el) el.scrollIntoView({ block: "start" }); else window.scrollTo(0, 0);
  }, [route, bump]); // eslint-disable-line
  useEffect(() => {
    const d = (e) => {
      if (sbRef.current && !sbRef.current.contains(e.target)) { setOpen(false); setAct(-1); }
      if (ctlRef.current && !ctlRef.current.contains(e.target)) setSOpen(false);
    };
    const k = (e) => { if (e.key === "Escape") setSOpen(false); };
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
    setOpen(false); setAct(-1); setRoute(id); setBump((b) => b + 1);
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

  const tabCards = K.filter((k) => k.tab === tab[0]);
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
        <div className="sb" ref={sbRef}>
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
          <div className="steps"><b>{u.ini}</b><span>{u.mst}</span><ol>{STEPS.map((s, i) => <li key={i}>{s[loc]}</li>)}</ol></div>
          {tabCards.length > 0 && (
            <div className="tbr">
              <span>{nDone} / {tabCards.length} {u.dn}</span>
              <button onClick={() => setAllFold(true)}>{u.ca}</button>
              <button onClick={() => setAllFold(false)}>{u.ea}</button>
              {nDone > 0 && <button onClick={resetChecks}>{u.rc}</button>}
            </div>
          )}
          {tabCards.map((k) => (
            <article key={k.id} id={"c-" + k.id} className={"card" + (card && card.id === k.id ? " f" : "") + (fold[k.id] ? " fd" : "") + (done[k.id] ? " dn" : "")} style={{ "--tc": "var(--c-" + k.tab + ")" }}>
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
          ))}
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
