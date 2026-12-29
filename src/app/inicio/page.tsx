import type { Metadata } from "next";
import Image from "next/image";
import { Barlow_Condensed, Nunito } from "next/font/google";
import "./inicio.css";

// Página pública. El middleware la muestra en "/" a quien no ha iniciado sesión.
const titulos = Barlow_Condensed({ variable: "--f-titulos", subsets: ["latin"], weight: ["800"] });
const textos = Nunito({ variable: "--f-textos", subsets: ["latin"], weight: ["500", "800"] });

const TITULO = "desQbro | Natación para bebés y niños, y fútbol infantil en Neiva";
const DESCRIPCION =
  "Escuela de natación y fútbol para niños en Neiva. Estimulación acuática para bebés desde los 4 meses, natación de 4 a 12 años y Güipas Soccer desde los 2½ años.";
const MAPA = "https://www.google.com/maps/search/?api=1&query=Hotel+Turquesa+Neiva+Huila";
const REDES = ["https://www.instagram.com/desqbro/", "https://www.tiktok.com/@desqbro", "https://www.youtube.com/@desqbro"];
const whatsapp = (mensaje: string) => `https://wa.me/573244702095?text=${encodeURIComponent(mensaje)}`;
const HOLA = "Hola, desQbro. Quiero conocer la clase de experiencia para mi hijo o hija.";

export const metadata: Metadata = {
  metadataBase: new URL("https://desqbro.online"),
  title: TITULO,
  description: DESCRIPCION,
  alternates: { canonical: "/" },
  // Verificación de Google Search Console: no quitar, se perdería el acceso.
  verification: { google: "jGthdawO7GbsElRUr0Fw_Z3sRGeJedGNVYN8tT5OheY" },
  openGraph: { title: TITULO, description: DESCRIPCION, url: "/", siteName: "desQbro", locale: "es_CO", type: "website", images: [{ url: "/web/compartir.jpg", width: 1200, height: 630 }] },
};

const PROGRAMAS = [
  { id: "bebes", nombre: "Bebés", que: "Estimulación acuática", edad: "4 meses a 3 años", texto: "Tu bebé descubre el agua con juego, a su ritmo y contigo cerca.", foto: "/web/programa-bebes.webp", alt: "Mamá con su bebé en la piscina de desQbro en Neiva", posicion: "50% 0%" },
  { id: "aqua", nombre: "AQUA", que: "Natación para niños", edad: "4 a 12 años", texto: "Gana confianza en el agua y aprende a nadar paso a paso.", foto: "/web/programa-aqua.webp", alt: "Niñas con gorro y gafas en clase de natación en Neiva", posicion: "50% 0%" },
  { id: "guipas", nombre: "Güipas Soccer", que: "Fútbol infantil", edad: "2½ a 9 años", texto: "Juega, hace amigos y se enamora del fútbol sin presiones.", foto: "/web/programa-guipas.webp", alt: "Niños de Güipas Soccer abrazados en la cancha en Neiva", posicion: "40% 30%" },
];

const PREGUNTAS = [
  { p: "¿Desde qué edad pueden empezar?", r: "Desde los 4 meses en natación y desde los 2½ años en fútbol." },
  { p: "¿Y si le da miedo el agua?", r: "Empezamos por la confianza. Cada niño avanza a su ritmo, con juego y sin obligarlo." },
  { p: "¿Qué debe llevar?", r: "Para el agua: traje de baño, gorro, toalla y, si es bebé, pañal de agua. Para la cancha: ropa cómoda, tenis e hidratación." },
  { p: "¿Dónde son las clases?", r: "En la piscina y las canchas del Hotel Turquesa, al sur de Neiva." },
];

const DATOS = {
  "@context": "https://schema.org",
  "@type": "SportsActivityLocation",
  name: "desQbro",
  description: DESCRIPCION,
  url: "https://desqbro.online/",
  telephone: "+573244702095",
  image: "https://desqbro.online/web/compartir.jpg",
  logo: "https://desqbro.online/web/logo.webp",
  address: { "@type": "PostalAddress", streetAddress: "Hotel Turquesa, sur de Neiva", addressLocality: "Neiva", addressRegion: "Huila", addressCountry: "CO" },
  areaServed: "Neiva",
  hasMap: MAPA,
  sameAs: REDES,
};

export default function InicioPage() {
  return (
    <div className={`ini ${titulos.variable} ${textos.variable}`}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(DATOS).replace(/</g, "\\u003c") }} />

      <header className="ini-barra">
        <Image src="/web/logo.webp" alt="desQbro" width={480} height={172} className="ini-logo" loading="eager" />
        {/* <a> y no <Link>: el ingreso debe cargar limpio, sin guardar esta página como inicio */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/brujula/login" className="ini-ingresar">Soy familia desQbro</a>
      </header>

      <main>
        <section className="ini-hero">
          <div className="ini-hero-texto">
            <h1>Natación y fútbol para niños en Neiva</h1>
            <p>Desde los 4 meses, jugando y a su ritmo.</p>
            <a className="ini-boton" href={whatsapp(HOLA)}>Agenda su clase de experiencia</a>
          </div>
          <div className="ini-ninos">
            <Image src="/web/aqua.webp" alt="Niña de natación AQUA con gorro y gafas" width={800} height={992} className="ini-nino-aqua" loading="eager" />
            <Image src="/web/guipas.webp" alt="Niño con el uniforme de Güipas Soccer" width={500} height={1145} className="ini-nino-guipas" loading="eager" />
            <Image src="/web/bebe.webp" alt="Bebé con gorro y gafas de natación" width={700} height={700} className="ini-nino-bebe" loading="eager" />
          </div>
        </section>

        <section className="ini-seccion">
          <h2>¿Qué edad tiene?</h2>
          <div className="ini-programas">
            {PROGRAMAS.map((p) => (
              <article key={p.id} className={`ini-programa ini-${p.id}`}>
                <div className="ini-foto">
                  <Image src={p.foto} alt={p.alt} fill sizes="(max-width: 800px) 100vw, 380px" style={{ objectPosition: p.posicion }} />
                </div>
                <div className="ini-programa-texto">
                  <p className="ini-edad">{p.edad}</p>
                  <h3>{p.nombre}</h3>
                  <p className="ini-que">{p.que}</p>
                  <p>{p.texto}</p>
                  <a href={whatsapp(`Hola, desQbro. Quiero información de ${p.nombre}. Mi hijo o hija tiene: `)}>Preguntar por {p.nombre}</a>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="ini-familia">
          <div className="ini-familia-texto">
            <h2>Aquí la familia también participa</h2>
            <p>En la Escuela de Padres aprendes a acompañarlo en casa, y en la app desQbro ves su avance.</p>
          </div>
          <div className="ini-familia-fotos">
            <figure><Image src="/web/escuela-padres.webp" alt="Familias reunidas en la Escuela de Padres de desQbro" fill sizes="(max-width: 800px) 100vw, 560px" style={{ objectPosition: "50% 80%" }} /><figcaption>Escuela de Padres</figcaption></figure>
            <figure><Image src="/web/dia-familia.webp" alt="Familias desQbro en la piscina durante el Día de la Familia" fill sizes="(max-width: 800px) 100vw, 560px" /><figcaption>Día de la Familia</figcaption></figure>
          </div>
        </section>

        <section className="ini-seccion ini-preguntas">
          <h2>Lo que más nos preguntan</h2>
          <dl>
            {PREGUNTAS.map((x) => (
              <div key={x.p}><dt>{x.p}</dt><dd>{x.r}</dd></div>
            ))}
          </dl>
        </section>

        <section className="ini-cierre">
          <h2>Ven a conocernos</h2>
          <p>Hotel Turquesa, sur de Neiva</p>
          <div className="ini-cierre-botones">
            <a className="ini-boton" href={whatsapp(HOLA)}>WhatsApp 324 470 2095</a>
            <a className="ini-boton ini-boton-linea" href={MAPA}>Cómo llegar</a>
          </div>
        </section>
      </main>

      <footer className="ini-pie">
        <nav aria-label="Redes sociales">
          <a href={REDES[0]}>Instagram</a>
          <a href={REDES[1]}>TikTok</a>
          <a href={REDES[2]}>YouTube</a>
        </nav>
        <a href="/login">Ingreso del equipo</a>
      </footer>
    </div>
  );
}
