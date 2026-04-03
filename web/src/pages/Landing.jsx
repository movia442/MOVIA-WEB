import { Link } from 'react-router-dom';
import './Landing.css';

export default function Landing() {
  return (
    <div className="landing">
      <a className="skip-link" href="#contenido">Saltar al contenido principal</a>

      <header className="landing-header">
        <div className="landing-container landing-header__inner">
          <a className="landing-logo" href="#inicio" aria-label="Ir al inicio">
            MOVIA
          </a>

          <input type="checkbox" id="nav-toggle" className="landing-nav-toggle" aria-label="Abrir menú" />
          <label htmlFor="nav-toggle" className="landing-nav-toggle-label" aria-hidden="true">
            <span> </span>
          </label>

          <nav className="landing-nav" aria-label="Navegación principal">
            <ul>
              <li><a href="#introduccion">Introducción</a></li>
              <li><a href="#objetivo">Objetivo</a></li>
              <li><a href="#descripcion">Proyecto</a></li>
              <li><a href="#tecnologias">Tecnologías</a></li>
              <li><a href="#funcionamiento">Funcionamiento</a></li>
              <li><a href="#equipo">Equipo</a></li>
              <li>
                <Link to="/auth" className="landing-btn landing-btn--small landing-btn--primary">
                  Iniciar sesion/registrarme
                </Link>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <section id="inicio" className="landing-hero">
        <div className="landing-container landing-hero__inner">
          <h1 className="landing-hero__title">
            Fitness guiado con <span className="landing-grad">Realidad Aumentada</span> + <span className="landing-grad">IA</span>
          </h1>
          <p className="landing-hero__subtitle">
            Entrena desde casa con guía visual y retroalimentación en tiempo real para mejorar tu postura, evitar lesiones y mantener la motivación.
          </p>
          <div className="landing-hero__cta">
            <a href="#funcionamiento" className="landing-btn landing-btn--ghost">Cómo funciona</a>
          </div>
        </div>
      </section>

      <main id="contenido">
        <section id="introduccion" className="landing-section">
          <div className="landing-container landing-grid landing-grid--2">
            <div>
              <h2>Introducción</h2>
              <p>
                Muchas personas que desean mantenerse activas no siempre pueden asistir constantemente a gimnasios o entrenamientos presenciales. Esto puede llevar a realizar ejercicios de forma incorrecta en casa, reduciendo su efectividad o incluso generando lesiones. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a>
              </p>
              <p>
                Para resolverlo, nuestra app utiliza la cámara del dispositivo para analizar movimientos y brindar retroalimentación en tiempo real, combinando estimación de postura con realidad aumentada para guiar al usuario durante las rutinas. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a>
              </p>
            </div>
            <div className="landing-card">
              <h3>¿Qué ofrece MOVIA?</h3>
              <ul className="landing-checklist">
                <li>Guía visual superpuesta (RA)</li>
                <li>Correcciones en tiempo real</li>
                <li>Contador de repeticiones válido</li>
                <li>Registro de progreso</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="objetivo" className="landing-section landing-section--alt">
          <div className="landing-container landing-grid landing-grid--2">
            <div>
              <h2>Objetivo General</h2>
              <p>
                Desarrollar una app móvil basada en realidad aumentada y estimación de postura que guíe a los usuarios en la correcta ejecución de rutinas en casa, con retroalimentación en tiempo real y registro de progreso, ofreciendo entrenamientos más seguros, efectivos y accesibles. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a>
              </p>
            </div>
            <div className="landing-card">
              <h3>Resultados esperados</h3>
              <p>Más seguridad, mayor efectividad y motivación constante durante el entrenamiento en el hogar. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
            </div>
          </div>
        </section>

        <section id="objetivos" className="landing-section">
          <div className="landing-container">
            <h2>Objetivos Específicos</h2>
            <div className="landing-cards landing-cards--3">
              <article className="landing-card">
                <h3>Detección de Postura</h3>
                <p>Implementar un sistema de detección de articulaciones con <strong>MediaPipe Pose</strong> para reconocer posturas durante ejercicios en casa. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
              <article className="landing-card">
                <h3>Rangos de Movimiento</h3>
                <p>Definir rangos adecuados para ejercicios básicos (sentadillas, flexiones, levantamiento de rodillas). <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
              <article className="landing-card">
                <h3>Repeticiones Válidas</h3>
                <p>Crear un contador automático que registre solo movimientos correctos, con retroalimentación visual y auditiva. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
              <article className="landing-card">
                <h3>Pruebas con Usuarios</h3>
                <p>Evaluar la experiencia y la precisión del sistema con un pequeño grupo de usuarios. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
            </div>
          </div>
        </section>

        <section id="descripcion" className="landing-section landing-section--alt">
          <div className="landing-container landing-grid landing-grid--2">
            <div>
              <h2>Descripción del Proyecto</h2>
              <p>
                La app para Android utiliza la cámara del celular para detectar la postura del usuario. Mediante estimación de pose, identifica articulaciones como hombros, codos, rodillas y caderas, calcula ángulos y verifica si el ejercicio se realiza correctamente. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a>
              </p>
              <p>
                Con realidad aumentada, se muestran guías visuales (líneas, colores, flechas) que orientan al usuario. Si el movimiento es correcto, se cuenta la repetición y se otorga retroalimentación positiva; si es incorrecto, se muestran señales para corregir la postura. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a>
              </p>
            </div>
            <div className="landing-card">
              <h3>Plataformas y futuro</h3>
              <ul className="landing-bullets">
                <li>Android (APK)</li>
                <li>Adaptación a laptops/PCs (cámara web)</li>
                <li>Interfaz responsive</li>
              </ul>
            </div>
          </div>
        </section>

        <section id="tecnologias" className="landing-section">
          <div className="landing-container">
            <h2>Tecnologías a Utilizar</h2>
            <div className="landing-cards landing-cards--3">
              <article className="landing-card landing-tech">
                <div className="landing-tech__icon">🎨</div>
                <h3>UI/UX</h3>
                <p>Diseños adaptados a móvil y desktop.</p>
              </article>
              <article className="landing-card landing-tech">
                <div className="landing-tech__icon">💻</div>
                <h3>Lógica</h3>
                <p>Kotlin/Java (nativo) o Python (IA).</p>
              </article>
              <article className="landing-card landing-tech">
                <div className="landing-tech__icon">🧍‍♂️</div>
                <h3>MediaPipe Pose</h3>
                <p>Detección de articulaciones y estimación de postura. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
              <article className="landing-card landing-tech">
                <div className="landing-tech__icon">🕶️</div>
                <h3>Realidad Aumentada</h3>
                <p>Superposición de guías (líneas, flechas, colores). <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
              <article className="landing-card landing-tech">
                <div className="landing-tech__icon">🔊</div>
                <h3>Feedback y Contador</h3>
                <p>Retroalimentación visual/auditiva y conteo validado. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
              <article className="landing-card landing-tech">
                <div className="landing-tech__icon">📦</div>
                <h3>APK</h3>
                <p>Compilación y empaquetado para Android. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
            </div>
          </div>
        </section>

        <section id="funcionamiento" className="landing-section landing-section--alt">
          <div className="landing-container">
            <h2>Funcionamiento General</h2>
            <ol className="landing-steps">
              <li>El usuario abre la app y selecciona la rutina de ejercicio. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></li>
              <li>La cámara se activa y detecta la postura en tiempo real. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></li>
              <li>Se muestran guías visuales mediante RA para dirigir el movimiento. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></li>
              <li>Se calculan ángulos de articulaciones y se valida la ejecución. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></li>
              <li>Si la ejecución es correcta, se cuenta la repetición y se da feedback; si no, se sugieren correcciones. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></li>
              <li>Se registra el progreso: repeticiones y calidad de la rutina. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></li>
            </ol>
          </div>
        </section>

        <section id="equipo" className="landing-section">
          <div className="landing-container">
            <h2>Equipo</h2>
            <div className="landing-cards landing-cards--3">
              <article className="landing-card landing-person">
                <h3>Luis Angel Cuadra Hernández</h3>
                <p>Estudiante — UNITEC, Ing. en Sistemas Computacionales. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
              <article className="landing-card landing-person">
                <h3>Monserratth Hernández Ramírez</h3>
                <p>Estudiante — UNITEC, Ing. en Sistemas Computacionales. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
              <article className="landing-card landing-person">
                <h3>Guillermo Uriel Roque Lira</h3>
                <p>Estudiante — UNITEC, Ing. en Sistemas Computacionales. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
              </article>
            </div>
          </div>
        </section>

        <section id="conclusion" className="landing-section landing-section--alt">
          <div className="landing-container landing-grid landing-grid--2">
            <div>
              <h2>Conclusión</h2>
              <p>
                MOVIA integra tecnología móvil y bienestar físico para apoyar el entrenamiento en casa de forma accesible. Con RA y estimación de postura, permite realizar rutinas correctamente, recibir retroalimentación inmediata y llevar control del progreso; no sustituye asesoría profesional, sino que la complementa. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a>
              </p>
            </div>
            <div className="landing-card landing-highlight">
              <h3>Beneficio clave</h3>
              <p>Entrenamientos más seguros, efectivos y motivadores desde casa. <a href="https://myunitecedu-my.sharepoint.com/personal/luis_cuadra36_my_unitec_edu_mx/_layouts/15/Doc.aspx?sourcedoc=%7BAA2D8C3C-54D6-4124-BD3D-E3008DC47A5B%7D&file=MOVIA.docx&action=default&mobileredirect=true" target="_blank" rel="noreferrer">[1]</a></p>
            </div>
          </div>
        </section>

        <section id="contacto" className="landing-section">
          <div className="landing-container landing-cta">
            <h2>¿Listo para empezar con MOVIA?</h2>
            <p>Presiona el boton para iniciar sesion o registrarte y continuar con el flujo de la app.</p>
            <Link to="/auth" className="landing-btn landing-btn--primary">Iniciar sesion/registrarme</Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer__inner">
          <p>© {new Date().getFullYear()} MOVIA — Proyecto académico.</p>
          <a href="#inicio" className="landing-to-top" aria-label="Volver arriba">↑</a>
        </div>
      </footer>
    </div>
  );
}
