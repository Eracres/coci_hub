import type {
  Metadata,
} from "next";

import {
  LegalPageLayout,
} from "@/components/legal/legal-page-layout";


export const metadata: Metadata = {
  title:
    "Política de cookies",

  description:
    "Información sobre el uso de cookies y tecnologías similares en CociHub.",
};


export default function CookiesPage() {
  return (
    <LegalPageLayout
      document="cookies"
      title="Política de cookies"
      description="Información sobre las cookies y tecnologías similares que pueden utilizarse durante la navegación por CociHub."
      sections={[
        {
          id: "cookies-1",
          title: "1. Qué son las cookies",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Las cookies son pequeños archivos
                que pueden almacenarse en el
                dispositivo del usuario cuando
                visita determinados sitios web y
                que permiten realizar distintas
                funciones relacionadas con la
                navegación.
              </p>
            </>
          ),
        },
        {
          id: "cookies-2",
          title: "2. Cookies técnicas",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                CociHub puede utilizar cookies o
                mecanismos equivalentes
                estrictamente necesarios para
                funciones técnicas como la
                seguridad, el mantenimiento de
                sesiones administrativas o el
                funcionamiento correcto de la
                aplicación.
              </p>
            </>
          ),
        },
        {
          id: "cookies-3",
          title: "3. Cookies no necesarias",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Antes de incorporar herramientas
                de analítica, publicidad u otras
                tecnologías que requieran
                consentimiento, CociHub deberá
                actualizar esta política e
                implementar el mecanismo de
                consentimiento correspondiente.
              </p>
            </>
          ),
        },
        {
          id: "cookies-4",
          title: "4. Gestión del consentimiento",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Si en el futuro se utilizan
                cookies que requieran
                consentimiento, el usuario deberá
                poder aceptarlas o rechazarlas de
                forma clara antes de que se
                instalen, así como modificar sus
                preferencias posteriormente.
              </p>
            </>
          ),
        },
        {
          id: "cookies-5",
          title: "5. Servicios de terceros",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                La utilización futura de
                servicios externos que instalen
                sus propias cookies deberá quedar
                identificada en esta política,
                indicando su finalidad y la
                información necesaria para que el
                usuario pueda tomar una decisión
                informada.
              </p>
            </>
          ),
        },
        {
          id: "cookies-6",
          title: "6. Actualizaciones",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Esta política se actualizará
                cuando cambien las tecnologías o
                servicios utilizados por CociHub.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
