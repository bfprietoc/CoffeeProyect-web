import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description:
    "Qué datos recogemos, para qué los usamos y cómo ejercer tus derechos — Beardtisan.",
};

/**
 * Política de privacidad requerida por Google Auth Platform para publicar la
 * app OAuth en producción, y por simple decentencia para una tienda real.
 * Página estática; sin lógica.
 */
export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="font-display text-4xl uppercase">Política de privacidad</h1>
      <p className="mt-2 font-mono text-sm text-muted-foreground">
        Última actualización: 15 de diciembre de 2026
      </p>

      <div className="mt-8 flex flex-col gap-6 text-sm leading-relaxed">
        <section>
          <h2 className="font-display text-2xl uppercase">Quiénes somos</h2>
          <p className="mt-2">
            Beardtisan es un tostador de café de especialidad con operación en
            Bogotá, Colombia. Esta política describe qué datos personales
            recogemos cuando usas nuestro sitio y cómo los tratamos, conforme a
            la Ley 1581 de 2012 (habeas data) y demás normativa colombiana
            aplicable.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl uppercase">Datos que recogemos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Cuenta:</strong> nombre y correo electrónico (si te
              registras con correo y contraseña, o inicias sesión con Google).
            </li>
            <li>
              <strong>Dirección de envío:</strong> calle, ciudad, departamento y
              país que registras para recibir tu pedido.
            </li>
            <li>
              <strong>Pedidos:</strong> qué cafés pediste, cantidades y
              montos.
            </li>
          </ul>
          <p className="mt-2">
            <strong>No recogemos datos de tarjetas:</strong> el pago en línea se
            procesa directamente con Wompi (tarjeta, PSE o Nequi) y nosotros
            únicamente recibimos la confirmación del pago. Si coordinas el pago
            por WhatsApp, este se resuelve fuera del sitio y no almacenamos
            ahí números ni capturas.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl uppercase">Para qué los usamos</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Preparar y despachar tu pedido.</li>
            <li>Confirmar el pago y emitir el seguimiento del envío.</li>
            <li>Coordinar contigo cambios o dudas sobre tu pedido.</li>
          </ul>
          <p className="mt-2">
            No vendemos ni rentamos tus datos, y no usamos rastreadores
            publicitarios.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl uppercase">
            Cookies y almacenamiento
          </h2>
          <p className="mt-2">
            Solo guardamos lo estrictamente necesario para la sesión (un token
            de autenticación en tu navegador). No hay cookies de terceros con
            fines publicitarios.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl uppercase">Terceros que intervienen</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Wompi:</strong> procesamiento de pagos en línea (su propia
              política de privacidad aplica al pagar).
            </li>
            <li>
              <strong>Google:</strong> inicio de sesión opcional (solo recibe
              que autenticaste tu cuenta).
            </li>
            <li>
              <strong>Cloudflare:</strong> red y transporte del sitio.
            </li>
            <li>
              <strong>Transportista:</strong> la empresa de envíos recibe tu
              nombre y dirección para la entrega.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-2xl uppercase">Tus derechos</h2>
          <p className="mt-2">
            Puedes pedir acceso, corrección, cancelación o eliminación de tus
            datos, y revocar la autorización cuando quieras. Escríbenos a{" "}
            <a
              className="underline"
              href="mailto:bfprietoc@gmail.com"
            >
              bfprietoc@gmail.com
            </a>{" "}
            y responderemos en un plazo razonable conforme a la ley.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl uppercase">Cambios</h2>
          <p className="mt-2">
            Si esta política cambia de forma importante, lo publicaremos en
            esta misma página con fecha actualizada.
          </p>
        </section>
      </div>
    </main>
  );
}