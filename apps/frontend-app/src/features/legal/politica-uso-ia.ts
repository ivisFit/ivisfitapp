import { POLITICA_USO_IA_VERSION } from "@ivisfit/database/politica-uso-ia";

export { POLITICA_USO_IA_VERSION };

export const POLITICA_USO_IA_PATH = "/politica-uso-ia";
export const POLITICA_USO_IA_PDF_PATH = "/politica-uso-ia.pdf";
export const POLITICA_USO_IA_PDF_FILENAME = "politica-uso-ia-iviis-fit.pdf";

export const POLITICA_USO_IA_TITULO = "Política de uso de inteligencia artificial";
export const POLITICA_USO_IA_RESPONSABLE = "IVIIS FIT";
export const POLITICA_USO_IA_FECHA = "26 de noviembre de 2026";

export const PLACEHOLDER_DATO_LEGAL = "[COMPLETAR]";

export type PoliticaBloque =
  | { tipo: "parrafo"; texto: string }
  | { tipo: "lista"; items: string[] };

export type PoliticaSeccion = {
  titulo: string;
  bloques: PoliticaBloque[];
};

export const POLITICA_USO_IA_INTRO: string[] = [
  "Esta política explica cómo IVIIS FIT usa inteligencia artificial en el sitio web y en la aplicación. Describe qué funciones la usan, qué datos se envían y qué podés pedir.",
  "No es un dictamen de un abogado. Antes de tratarla como texto definitivo hay que completar los datos marcados como [COMPLETAR] y conviene que la revise un profesional en Uruguay.",
  `Versión ${POLITICA_USO_IA_VERSION}. Publicada el ${POLITICA_USO_IA_FECHA}.`,
];

export const POLITICA_USO_IA_SECCIONES: PoliticaSeccion[] = [
  {
    titulo: "1. Alcance",
    bloques: [
      {
        tipo: "parrafo",
        texto: "Aplica a quienes visitan www.ivisfit.com, a las alumnas con cuenta y a la profesional que arma los planes dentro de la app.",
      },
      {
        tipo: "parrafo",
        texto: "La inteligencia artificial propone textos y borradores. No reemplaza el criterio de Ivis ni una consulta médica, nutricional o de salud mental.",
      },
    ],
  },
  {
    titulo: "2. Quién es responsable",
    bloques: [
      {
        tipo: "parrafo",
        texto: "El responsable del tratamiento es IVIIS FIT, en Uruguay.",
      },
      {
        tipo: "lista",
        items: [
          `RUT: ${PLACEHOLDER_DATO_LEGAL}`,
          `Domicilio: ${PLACEHOLDER_DATO_LEGAL}`,
          `Correo para privacidad y para ejercer derechos: ${PLACEHOLDER_DATO_LEGAL}`,
          "Sitio: www.ivisfit.com",
        ],
      },
    ],
  },
  {
    titulo: "3. Para qué usamos inteligencia artificial",
    bloques: [
      {
        tipo: "parrafo",
        texto: "Hoy la app usa la API de Gemini, de Google, en cuatro lugares:",
      },
      {
        tipo: "lista",
        items: [
          "Asistente de la alumna, en la ruta /asistente. Responde dudas de entrenamiento, alimentación, motivación y progreso, con el contexto de esa cuenta.",
          "Coach de progreso. Redacta un mensaje corto a partir de un hecho de la app, por ejemplo una racha, días sin entrenar, un récord de carga o un check-in de alimentación. Se evalúa al abrir la rutina o el asistente.",
          "Planes nutricionales. Arma un borrador para la profesional: comidas, una semana o un resumen de la evaluación. La alumna ve el plan cuando la profesional lo publica.",
          "Chatbot de la web. Conversa con quien visita el sitio para entender qué busca y dejar un contacto. Esa conversación se guarda para el seguimiento comercial.",
        ],
      },
    ],
  },
  {
    titulo: "4. Qué datos se envían",
    bloques: [
      {
        tipo: "parrafo",
        texto: "Al asistente se le puede enviar el nombre, el objetivo, alergias o restricciones, un resumen de la rutina y de los ejercicios, el cumplimiento, los logros, un resumen del plan de alimentación, el peso y los últimos 8 mensajes de la conversación de ese día.",
      },
      {
        tipo: "parrafo",
        texto: "Al coach se le envía un hecho concreto de la actividad en la app, no la historia clínica.",
      },
      {
        tipo: "parrafo",
        texto: "Para un borrador nutricional se puede enviar la evaluación: edad, sexo, estatura, peso actual y objetivo, nivel de actividad, ocupación, objetivo, preferencias, restricciones, alergias, alimentos favoritos o evitados, horarios, cantidad de comidas y tiempo para cocinar, junto con el catálogo de alimentos. El resumen para la profesional también puede incluir composición corporal si hay una medición cargada.",
      },
      {
        tipo: "parrafo",
        texto: "Al chatbot de la web se le envían las respuestas de la conversación y los datos que la persona va dejando, como el nombre o el contacto.",
      },
    ],
  },
  {
    titulo: "5. Qué datos no se envían al modelo",
    bloques: [
      {
        tipo: "parrafo",
        texto: "No se envían al modelo las fotos de progreso, las fotos de pliegues o circunferencias, ni el comprobante de pago.",
      },
      {
        tipo: "parrafo",
        texto: "IVIIS FIT no usa esas conversaciones para entrenar un modelo propio.",
      },
    ],
  },
  {
    titulo: "6. Qué no hace la inteligencia artificial",
    bloques: [
      {
        tipo: "parrafo",
        texto: "Las respuestas pueden ser incorrectas, incompletas o poco adecuadas para tu caso. Hay que leerlas con criterio.",
      },
      {
        tipo: "parrafo",
        texto: "El asistente no diagnostica lesiones, temas médicos, embarazo, trastornos alimentarios, depresión ni ansiedad. Si el mensaje menciona dolor, una lesión, embarazo, un trastorno alimentario o un malestar emocional importante, la app no da un consejo de salud: indica escribirle a Ivis por WhatsApp.",
      },
      {
        tipo: "parrafo",
        texto: "El plan de alimentación que arma la IA es un borrador para la profesional. Hay que revisarlo antes de publicarlo y antes de seguirlo.",
      },
      {
        tipo: "parrafo",
        texto: "El mensaje del coach es un acompañamiento a partir de la actividad en la app. No es una evaluación clínica.",
      },
    ],
  },
  {
    titulo: "7. Proveedor y transferencia",
    bloques: [
      {
        tipo: "parrafo",
        texto: "Estas funciones usan la API de Gemini, de Google. El modelo configurado por defecto es gemini-2.0-flash. Ese identificador puede cambiar si se actualiza la configuración del servidor.",
      },
      {
        tipo: "parrafo",
        texto: "El texto de la consulta y el contexto descrito arriba se envían a Google para generar la respuesta. Eso es una transferencia de datos fuera de Uruguay.",
      },
      {
        tipo: "parrafo",
        texto: "IVIIS FIT no afirma que Google deje de usar esos textos para entrenar sus modelos. Eso depende de las condiciones de la API y de la configuración de la cuenta de Google. Quien opera IVIIS FIT tiene que confirmarlo en esa cuenta.",
      },
      {
        tipo: "parrafo",
        texto: "La base para enviar datos de salud y para esta transferencia es el consentimiento expreso, en el marco de la Ley N.º 18.331 de Protección de Datos Personales y su decreto reglamentario.",
      },
    ],
  },
  {
    titulo: "8. Conservación",
    bloques: [
      {
        tipo: "parrafo",
        texto: "Los mensajes del asistente de la app se borran cada día a las 00:00, hora de Montevideo. Hasta ese horario, los últimos mensajes pueden volver a enviarse a la IA para dar contexto a la respuesta.",
      },
      {
        tipo: "parrafo",
        texto: "La evaluación nutricional, el plan publicado y los datos de la cuenta se guardan en la base de IVIIS FIT aunque se borre el chat. El chatbot de la web guarda la conversación y los datos del contacto para el seguimiento comercial.",
      },
    ],
  },
  {
    titulo: "9. Aceptación y retiro",
    bloques: [
      {
        tipo: "parrafo",
        texto: "Al registrarte tenés que aceptar esta política. Si ya tenías cuenta, la app te la pide antes de usar el asistente.",
      },
      {
        tipo: "parrafo",
        texto: "Sin esa aceptación, IVIIS FIT no envía los datos de esa alumna a la IA: ni el asistente, ni el coach de progreso, ni los borradores nutricionales.",
      },
      {
        tipo: "parrafo",
        texto: `Podés retirar el consentimiento escribiendo a ${PLACEHOLDER_DATO_LEGAL}. A partir de ese retiro se cortan las funciones de IA que usan tus datos. El retiro no borra por sí solo la cuenta ni un plan que ya estaba publicado.`,
      },
    ],
  },
  {
    titulo: "10. Tus derechos",
    bloques: [
      {
        tipo: "parrafo",
        texto: `Podés pedir acceso, rectificación y supresión de tus datos, y retirar el consentimiento, escribiendo a ${PLACEHOLDER_DATO_LEGAL}. También podés reclamar ante la Unidad Reguladora y de Control de Datos Personales de Uruguay.`,
      },
    ],
  },
  {
    titulo: "11. Edad",
    bloques: [
      {
        tipo: "parrafo",
        texto: "El servicio está pensado para personas mayores de 18 años. Si participa una persona menor de edad, quien ejerza su representación tiene que aceptar esta política.",
      },
    ],
  },
  {
    titulo: "12. Cambios",
    bloques: [
      {
        tipo: "parrafo",
        texto: `Si esta política cambia de versión, se vuelve a pedir la aceptación. La versión vigente es ${POLITICA_USO_IA_VERSION}.`,
      },
    ],
  },
  {
    titulo: "13. Contacto",
    bloques: [
      {
        tipo: "parrafo",
        texto: `Para preguntas sobre esta política: ${PLACEHOLDER_DATO_LEGAL}.`,
      },
    ],
  },
];
