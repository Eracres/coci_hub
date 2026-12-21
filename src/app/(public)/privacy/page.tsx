import type {
  Metadata,
} from "next";

import {
  LegalPageLayout,
} from "@/components/legal/legal-page-layout";


export const metadata: Metadata = {
  title:
    "Política de privacidad",

  description:
    "Información sobre privacidad y tratamiento de datos personales en CociHub.",
};


export default function PrivacyPage() {
  return (
    <LegalPageLayout
      document="privacy"
      title="Política de privacidad"
      description="Información sobre cómo CociHub trata los datos personales cuando utiliza sus servicios."
      sections={[
        {
          id: "privacy-1",
          title: "1. Responsable",
          content: (
            <>
              <div data-legal-pending="">
                <p className="font-semibold text-warning">
                  Información pendiente antes
                  del despliegue público
                </p>

                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  Deben añadirse los datos
                  reales del responsable y un
                  correo de contacto para
                  cuestiones relacionadas con
                  privacidad.
                </p>
              </div>
            </>
          ),
        },
        {
          id: "privacy-2",
          title: "2. Datos tratados",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                CociHub podrá tratar los datos
                estrictamente necesarios para el
                funcionamiento, seguridad y
                administración del servicio.
              </p>

              <p className="mt-3 leading-7 text-muted-foreground">
                Las funcionalidades futuras que
                impliquen registro de usuarios,
                publicación de recetas personales
                u otras formas de participación
                requerirán la actualización de
                esta política antes de ponerse a
                disposición del público.
              </p>
            </>
          ),
        },
        {
          id: "privacy-3",
          title: "3. Finalidades",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Cuando exista tratamiento de
                datos personales, se utilizarán
                únicamente para las finalidades
                informadas en cada momento, como
                gestionar el acceso al servicio,
                mantener su seguridad o responder
                a comunicaciones dirigidas a
                CociHub.
              </p>
            </>
          ),
        },
        {
          id: "privacy-4",
          title: "4. Base jurídica",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                La base jurídica dependerá de la
                finalidad concreta del
                tratamiento y podrá incluir la
                ejecución de un servicio
                solicitado, el cumplimiento de
                obligaciones legales, el interés
                legítimo cuando resulte aplicable
                o el consentimiento de la persona
                interesada.
              </p>
            </>
          ),
        },
        {
          id: "privacy-5",
          title: "5. Conservación",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Los datos personales se
                conservarán únicamente durante el
                tiempo necesario para cumplir la
                finalidad para la que fueron
                recogidos y, posteriormente,
                durante los periodos que puedan
                resultar exigibles.
              </p>
            </>
          ),
        },
        {
          id: "privacy-6",
          title: "6. Terceros y proveedores",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Para prestar determinadas
                funciones, CociHub puede apoyarse
                en proveedores tecnológicos.
                Antes del lanzamiento público se
                revisarán los proveedores
                utilizados y la información que
                deba ofrecerse sobre ellos.
              </p>
            </>
          ),
        },
        {
          id: "privacy-7",
          title: "7. Derechos",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Las personas cuyos datos sean
                tratados podrán ejercer los
                derechos que les reconozca la
                normativa aplicable mediante el
                canal de contacto indicado por
                CociHub.
              </p>
            </>
          ),
        },
        {
          id: "privacy-8",
          title: "8. Seguridad",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                CociHub adopta medidas técnicas y
                organizativas destinadas a
                proteger la información y limitar
                el acceso administrativo a las
                personas autorizadas.
              </p>
            </>
          ),
        },
        {
          id: "privacy-9",
          title: "9. Cambios futuros",
          content: (
            <>
              <p className="mt-4 leading-7 text-muted-foreground">
                Esta política deberá revisarse
                cuando CociHub incorpore nuevas
                funcionalidades que impliquen
                tratamientos de datos diferentes
                a los actuales.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}
