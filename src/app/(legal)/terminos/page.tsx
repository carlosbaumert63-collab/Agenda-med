import type { Metadata } from "next";
import Link from "next/link";
import { DatosResponsable, Encabezado, Seccion } from "../componentes";

export const metadata: Metadata = { title: "Términos de uso" };

export default function PaginaTerminos() {
  return (
    <article className="space-y-8">
      <Encabezado titulo="Términos de uso">
        <p className="text-slate-700">
          Estos términos regulan el uso de Agenda Med por médicos, secretarias y pacientes. Al crear una cuenta los
          aceptas, junto con la{" "}
          <Link href="/privacidad" className="font-semibold text-marca-700 underline-offset-2 hover:underline">
            Política de privacidad
          </Link>
          .
        </p>
      </Encabezado>

      <Seccion titulo="1. Qué es Agenda Med">
        <p>
          Agenda Med es una aplicación para consultas médicas: agenda de horas, fichas de pacientes, controles,
          recordatorios por correo, recetas y otros documentos en PDF, y un portal donde los pacientes piden hora a su
          médico.
        </p>
        <p>
          Durante la versión de prueba el servicio es gratuito, puede cambiar, tener errores o interrumpirse
          temporalmente. Te recomendamos descargar el respaldo en Excel de tu consulta con regularidad.
        </p>
      </Seccion>

      <Seccion titulo="2. Cuentas">
        <ul>
          <li>Los datos con que te registras deben ser verdaderos y tuyos. Cada persona usa su propia cuenta.</li>
          <li>
            Eres responsable de mantener tu contraseña en secreto y de lo que se haga con tu cuenta. Te recomendamos
            activar la verificación en dos pasos (en Ajustes).
          </li>
          <li>
            El médico invita a su secretaria y puede quitarle el acceso en cualquier momento. La secretaria no ve la
            ficha clínica, las evoluciones, las recetas ni los resultados de exámenes.
          </li>
        </ul>
      </Seccion>

      <Seccion titulo="3. Uso clínico">
        <ul>
          <li>
            Agenda Med es una herramienta de apoyo. Las decisiones clínicas y el contenido de fichas, evoluciones,
            recetas, órdenes y certificados son responsabilidad del profesional que los emite.
          </li>
          <li>
            Una firma escaneada en un PDF no es una firma electrónica avanzada. Algunas instituciones o farmacias pueden
            exigir el documento firmado a mano.
          </li>
          <li>Agenda Med no es un servicio de urgencias. Ante una urgencia, llama al 131 o acude al servicio de urgencia más cercano.</li>
        </ul>
      </Seccion>

      <Seccion titulo="4. Datos de los pacientes">
        <ul>
          <li>
            Cada médico es responsable de los datos que registra sobre sus pacientes: debe tener una base legal para
            tratarlos (como la atención de salud o el consentimiento del paciente) e informarles cuando corresponda.
          </li>
          <li>
            Agenda Med trata esos datos solo por encargo del médico y para prestar el servicio: no los vende, no los
            comparte con terceros para otros fines ni los usa para publicidad.
          </li>
          <li>
            Los recordatorios por correo se envían solo a pacientes que los autorizaron. El médico o la secretaria
            registran esa autorización en la ficha.
          </li>
          <li>
            La ficha clínica debe conservarse por el plazo que exige la normativa chilena (al menos 15 años). Antes de
            cerrar una cuenta, el médico debe descargar el respaldo de sus datos.
          </li>
        </ul>
      </Seccion>

      <Seccion titulo="5. Portal de pacientes">
        <ul>
          <li>
            El paciente puede buscar médicos que aparecen en el buscador y pedirles hora. La consulta decide si la acepta
            y a qué hora; pedir hora no garantiza la atención.
          </li>
          <li>
            Si tu ficha está unida a tu cuenta, ves tus horas y tu próximo control. Nunca ves la ficha clínica ni las notas
            del médico.
          </li>
          <li>El portal es para mayores de 18 años. Las horas de menores de edad las gestiona su representante con la consulta.</li>
        </ul>
      </Seccion>

      <Seccion titulo="6. Lo que no está permitido">
        <ul>
          <li>Usar la cuenta de otra persona o hacerse pasar por otra persona o profesional.</li>
          <li>Intentar ver datos de otras consultas o pacientes, o vulnerar la seguridad del servicio.</li>
          <li>Registrar información falsa, ilícita o que no tengas derecho a tratar.</li>
        </ul>
        <p>Podemos suspender una cuenta que infrinja estas reglas, avisando al titular cuando sea posible.</p>
      </Seccion>

      <Seccion titulo="7. Precios">
        <p>
          Durante la versión de prueba no se cobra. Los precios de lanzamiento están en{" "}
          <Link href="/precios" className="font-semibold text-marca-700 underline-offset-2 hover:underline">
            Planes y precios
          </Link>
          . Nunca se hará un cobro sin que lo aceptes expresamente.
        </p>
      </Seccion>

      <Seccion titulo="8. Término del servicio">
        <p>
          Puedes dejar de usar Agenda Med cuando quieras y pedir que eliminemos tu cuenta. El médico puede descargar
          antes todos los datos de su consulta en Excel.
        </p>
      </Seccion>

      <Seccion titulo="9. Responsabilidad">
        <p>
          Tomamos medidas razonables para que el servicio funcione y los datos estén seguros (ver la Política de
          privacidad). Durante la versión de prueba el servicio se entrega tal como está, sin garantía de disponibilidad
          continua.
        </p>
      </Seccion>

      <Seccion titulo="10. Cambios y ley aplicable">
        <p>
          Si cambiamos estos términos, publicaremos la nueva versión con su fecha y te avisaremos. Estos términos se rigen
          por las leyes de la República de Chile.
        </p>
      </Seccion>

      <Seccion titulo="11. Quién ofrece Agenda Med">
        <DatosResponsable />
      </Seccion>
    </article>
  );
}
