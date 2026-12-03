import type { Metadata } from "next";
import Link from "next/link";
import { PROVEEDORES } from "@/lib/legal";
import { DatosResponsable, Encabezado, Seccion } from "../componentes";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PaginaPrivacidad() {
  return (
    <article className="space-y-8">
      <Encabezado titulo="Política de privacidad">
        <p className="text-slate-700">
          Cómo Agenda Med trata los datos personales de médicos, secretarias y pacientes, conforme a la ley chilena de
          protección de datos personales (Ley 19.628, modificada por la Ley 21.719) y a la Ley 20.584 sobre derechos y
          deberes de los pacientes.
        </p>
      </Encabezado>

      <Seccion titulo="1. Quién es responsable de tus datos">
        <ul>
          <li>
            <strong>Datos de las cuentas</strong> (médicos, secretarias y pacientes del portal): el responsable es quien
            ofrece Agenda Med (ver el punto 11).
          </li>
          <li>
            <strong>Datos que cada consulta registra sobre sus pacientes</strong> (ficha, citas, evoluciones, recetas,
            resultados): el responsable es el médico o la consulta. Agenda Med los trata solo por su encargo y para prestar
            el servicio.
          </li>
        </ul>
      </Seccion>

      <Seccion titulo="2. Qué datos tratamos">
        <ul>
          <li>
            <strong>Cuenta:</strong> nombre, correo, contraseña (guardada cifrada, nadie puede leerla) y, en el portal de
            pacientes, RUT y teléfono.
          </li>
          <li>
            <strong>Pacientes de una consulta:</strong> identificación (nombre, RUT, fecha de nacimiento, sexo), contacto,
            previsión, citas, controles, ficha clínica, evoluciones, recetas, certificados y resultados de exámenes.
          </li>
          <li>
            <strong>Datos técnicos mínimos:</strong> registros de acceso y de errores necesarios para la seguridad y el
            funcionamiento del servicio.
          </li>
        </ul>
        <p>
          Los datos de salud son datos sensibles: tienen la protección más alta de la ley y solo se usan para la atención
          del paciente.
        </p>
      </Seccion>

      <Seccion titulo="3. Para qué los usamos">
        <ul>
          <li>Llevar la agenda, la ficha y los documentos de la consulta.</li>
          <li>Enviar recordatorios de controles y de horas, solo a quienes los autorizaron.</li>
          <li>Permitir que los pacientes pidan hora y vean sus horas en el portal.</li>
          <li>Mantener la seguridad del servicio y dar soporte.</li>
        </ul>
        <p>
          <strong>No vendemos ni compartimos datos</strong> con terceros para publicidad u otros fines, ni hacemos
          perfiles comerciales.
        </p>
      </Seccion>

      <Seccion titulo="4. Base legal">
        <ul>
          <li>La atención de salud que el médico presta al paciente, para la ficha y la agenda de la consulta.</li>
          <li>
            El consentimiento del titular: al crear una cuenta en el portal de pacientes y al autorizar los recordatorios
            por correo. Puedes retirarlo cuando quieras.
          </li>
          <li>El cumplimiento de obligaciones legales, como la conservación de la ficha clínica.</li>
        </ul>
      </Seccion>

      <Seccion titulo="5. Quién ve qué">
        <ul>
          <li>El médico ve los datos de los pacientes de su consulta.</li>
          <li>
            La secretaria ve la agenda y los datos de contacto, pero no la ficha clínica, las evoluciones, las recetas ni los
            resultados de exámenes.
          </li>
          <li>El paciente ve sus horas, su próximo control y los exámenes que debe traer; nunca la ficha ni las notas del médico.</li>
          <li>Otras consultas no ven nada. Esta separación la aplica la propia base de datos, no solo la aplicación.</li>
          <li>
            El equipo técnico de Agenda Med accede a los datos solo cuando es necesario para soporte o mantención, con los
            resguardos del caso.
          </li>
        </ul>
      </Seccion>

      <Seccion titulo="6. Proveedores y transferencia internacional">
        <p>Para funcionar, Agenda Med usa estos proveedores, que tratan los datos por nuestro encargo:</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[28rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-3 font-semibold">Proveedor</th>
                <th className="py-2 pr-3 font-semibold">Para qué</th>
                <th className="py-2 font-semibold">Dónde</th>
              </tr>
            </thead>
            <tbody>
              {PROVEEDORES.map((p) => (
                <tr key={p.nombre} className="border-b border-slate-100">
                  <td className="py-2 pr-3 font-semibold text-slate-900">{p.nombre}</td>
                  <td className="py-2 pr-3">{p.para}</td>
                  <td className="py-2">{p.donde}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Esto implica que los datos se guardan y procesan fuera de Chile, con medidas de seguridad equivalentes a las
          descritas en el punto 7.
        </p>
      </Seccion>

      <Seccion titulo="7. Seguridad">
        <ul>
          <li>La información viaja cifrada (HTTPS) y se guarda cifrada.</li>
          <li>Cada consulta solo puede leer sus propios datos, por reglas de la base de datos.</li>
          <li>Puedes activar la verificación en dos pasos con una app de autenticación.</li>
          <li>
            Los enlaces de los correos (por ejemplo, para confirmar una hora) son únicos, sirven solo para esa hora y no
            permiten ver la ficha.
          </li>
        </ul>
      </Seccion>

      <Seccion titulo="8. Cuánto tiempo guardamos los datos">
        <p>
          Mientras la cuenta esté activa. La ficha clínica debe conservarse al menos 15 años según la normativa chilena;
          ese deber es del médico, que puede descargar todos sus datos en Excel. Si se cierra una cuenta, eliminamos sus
          datos dentro de 30 días, salvo que la ley obligue a conservarlos.
        </p>
      </Seccion>

      <Seccion titulo="9. Tus derechos">
        <p>
          Puedes pedir acceso a tus datos, su rectificación, supresión, portabilidad o bloqueo, y oponerte a su
          tratamiento.
        </p>
        <ul>
          <li>
            <strong>Si eres paciente de una consulta</strong>, pídelo primero a tu médico, que es el responsable de tu
            ficha; nosotros lo apoyamos para responder.
          </li>
          <li>
            <strong>Si es sobre tu cuenta</strong>, escríbenos (ver el punto 11). Responderemos dentro de los plazos que fija
            la ley.
          </li>
        </ul>
        <p>Si no quedas conforme, puedes reclamar ante la Agencia de Protección de Datos Personales.</p>
      </Seccion>

      <Seccion titulo="10. Cookies">
        <p>
          Usamos solo las cookies y el almacenamiento del navegador necesarios para mantener tu sesión iniciada y recordar
          preferencias, como el tema claro u oscuro o la vista de la agenda. No usamos cookies de publicidad ni de
          analítica de terceros.
        </p>
      </Seccion>

      <Seccion titulo="11. Responsable y contacto">
        <DatosResponsable />
        <p>
          Ver también los{" "}
          <Link href="/terminos" className="font-semibold text-marca-700 underline-offset-2 hover:underline">
            Términos de uso
          </Link>
          .
        </p>
      </Seccion>
    </article>
  );
}
