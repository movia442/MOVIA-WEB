import threading
from pathlib import Path
from typing import Optional

# Configurar teclado ANTES de importar Kivy (permite escribir en TextInput en escritorio)
from kivy.config import Config
Config.set("kivy", "keyboard_mode", "system")
Config.set("kivy", "desktop", 1)

import cv2
import numpy as np
from kivy.animation import Animation
from kivy.app import App
from kivy.clock import Clock
from kivy.core.audio import SoundLoader
from kivy.graphics.texture import Texture
from kivy.lang import Builder
from kivy.properties import ListProperty, StringProperty
from kivy.uix.behaviors import ButtonBehavior
from kivy.uix.boxlayout import BoxLayout
from kivy.uix.label import Label
from kivy.uix.popup import Popup
from kivy.uix.screenmanager import ScreenManager, Screen

from movia_calibration import UserCalibration, CALIBRATION_SAMPLES
from movia_exercises import ExerciseCounter, get_available_exercises
from movia_google_auth import do_google_oauth, has_valid_google_credentials
from movia_guide import get_guide_video_path, process_guide_video, create_dummy_guide_video
from movia_pose import PoseEstimator, draw_pose_overlay
from movia_storage import ProgressStorage
from movia_user_storage import (
    has_profile_level,
    load_user,
    save_user_from_form,
    save_user_from_google,
    set_profile_level,
)


KV_FILE = Path(__file__).with_name("movia_ui.kv")


class AuthRequiredScreen(Screen):
    """Pantalla inicial: aviso de autenticación durante ~5 segundos."""

    pass


class AuthScreen(Screen):
    pass


class RegisterScreen(Screen):
    pass


class ProfileScreen(Screen):
    pass


class MenuScreen(Screen):
    pass


class ExerciseScreen(Screen):
    pass


class GuideScreen(Screen):
    pass


class WorkoutScreen(Screen):
    pass


class PillButton(ButtonBehavior, BoxLayout):
    """Botón tipo pill iOS: fondo redondeado + Label encima para texto siempre visible."""
    text = StringProperty("")
    bg_color = ListProperty([0, 0.48, 1, 1])
    text_color = ListProperty([1, 1, 1, 1])


class MovIAApp(App):
    exercise_names = list(get_available_exercises().keys())
    current_exercise_name = StringProperty("sentadilla")

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.pose_estimator = PoseEstimator()
        self.calibration = UserCalibration()
        self.exercise_counter = ExerciseCounter(self.exercise_names[0], calibration=self.calibration)
        self.storage = ProgressStorage()
        self._calibration_frames = 0
        self.capture = None
        self.running = False
        self._update_event = None
        self.sound_ok = SoundLoader.load(str(Path(__file__).with_name("ok.wav")))
        self.sound_bad = SoundLoader.load(str(Path(__file__).with_name("bad.wav")))
        # Video de guía
        self.guide_frames = []
        self.guide_frame_index = 0
        self.guide_playing = False
        self._guide_event = None
        self._google_user = None
        self._auth_popup = None
        self._splash_event = None

    def build(self):
        if KV_FILE.exists():
            root = Builder.load_file(str(KV_FILE))
            if root:
                root.current = "auth_required"
            return root
        return ScreenManager()

    def on_start(self):
        self._update_stats_label()
        self._schedule_splash_to_auth()

    def _schedule_splash_to_auth(self):
        """Programa la transición de la pantalla de aviso al login en 5 segundos."""
        if self._splash_event:
            self._splash_event.cancel()
        self._splash_event = Clock.schedule_once(
            lambda dt: self._go_to_auth_from_splash(), 10.0
        )

    def _go_to_auth_from_splash(self):
        """Pasa de la pantalla de aviso al login."""
        if self._splash_event:
            self._splash_event.cancel()
            self._splash_event = None
        if self.root and self.root.current == "auth_required":
            self.root.current = "auth"

    def go_to_auth_from_splash(self):
        """Llamado al pulsar 'Iniciar Sesión' en la pantalla de aviso."""
        self._go_to_auth_from_splash()

    # ---- Autenticación ----

    def _get_auth_ids(self):
        if not self.root:
            return {}
        try:
            screen = self.root.get_screen("auth")
            return screen.ids
        except Exception:
            return {}

    def _get_register_ids(self):
        if not self.root:
            return {}
        try:
            screen = self.root.get_screen("register")
            return screen.ids
        except Exception:
            return {}

    def _get_field(self, ids: dict, key: str, default: str = "") -> str:
        """Obtiene el texto de un campo del formulario."""
        w = ids.get(key)
        return (getattr(w, "text", None) or "").strip() if w else default

    def _show_validation_error(self, msg: str):
        """Muestra un popup de error de validación."""
        content = BoxLayout(orientation="vertical", padding=20)
        content.add_widget(Label(
            text=msg,
            color=(0.2, 0.2, 0.25, 1),
            font_size="15sp",
            text_size=(400, None),
        ))
        Popup(
            title="Completa los datos",
            content=content,
            size_hint=(0.9, 0.45),
            title_color=(0.8, 0.3, 0.2, 1),
        ).open()

    def _goto_after_auth(self):
        """Después de login/registro: va a perfil si falta, sino al menú."""
        if self.root:
            self.root.current = "profile" if not has_profile_level() else "menu"

    def do_login(self):
        """Inicia sesión: solo email y contraseña. Los datos completos se piden al registrarse."""
        ids = self._get_auth_ids()
        email = self._get_field(ids, "auth_email")
        password = self._get_field(ids, "auth_password")

        if not email:
            self._show_validation_error("Ingresa tu correo electrónico.")
            return
        if not password:
            self._show_validation_error("Ingresa tu contraseña.")
            return

        # Verificar si el usuario existe (se registró antes)
        user = load_user()
        if user and user.get("email", "").strip().lower() == email.strip().lower():
            self._goto_after_auth()
        else:
            self._show_validation_error(
                "No tienes cuenta con ese correo.\n\nHaz clic en 'Regístrate gratis' para crear una."
            )

    def do_register(self):
        """Registra usuario: valida campos obligatorios, guarda datos, va a perfil o menú."""
        ids = self._get_register_ids()
        name = self._get_field(ids, "reg_name")
        lastname = self._get_field(ids, "reg_lastname")
        birthdate = self._get_field(ids, "reg_birthdate")
        email = self._get_field(ids, "reg_email")
        password = self._get_field(ids, "reg_password")

        if not name:
            self._show_validation_error("Ingresa tu nombre.")
            return
        if not lastname:
            self._show_validation_error("Ingresa tus apellidos.")
            return
        if not birthdate:
            self._show_validation_error("Ingresa tu fecha de nacimiento (DD/MM/AAAA).")
            return
        if not email:
            self._show_validation_error("Ingresa tu correo electrónico.")
            return
        if not password or len(password) < 6:
            self._show_validation_error("La contraseña debe tener al menos 6 caracteres.")
            return

        save_user_from_form(name, lastname, birthdate, email, source="register")
        self._goto_after_auth()

    def do_google_login(self):
        """Inicio de sesión con Google: abre el navegador para autenticarse."""
        if not has_valid_google_credentials():
            self._show_validation_error(
                "Las credenciales de Google no están configuradas.\n\n"
                "Para usar inicio con Google:\n"
                "1. Ve a https://console.cloud.google.com/\n"
                "2. Crea un proyecto > Credenciales > ID de cliente OAuth\n"
                "3. Tipo: Aplicación de escritorio\n"
                "4. Descarga el JSON y renómbralo a 'client_secrets.json'\n"
                "5. Colócalo en la carpeta del proyecto movIA"
            )
            return

        def _run_oauth():
            ok, user_data, err = do_google_oauth()
            # Actualizar UI en el hilo principal
            Clock.schedule_once(lambda dt: self._on_google_login_done(ok, user_data, err), 0)

        # Mostrar mensaje mientras se abre el navegador
        self._auth_popup = Popup(
            title="Iniciando sesión con Google",
            content=Label(
                text="Se abrirá tu navegador.\nInicia sesión con tu cuenta de Google.",
                color=(0.2, 0.2, 0.25, 1),
                font_size="16sp",
            ),
            size_hint=(0.85, 0.35),
            title_color=(0.35, 0.2, 0.6, 1),
            auto_dismiss=False,
        )
        self._auth_popup.open()

        threading.Thread(target=_run_oauth, daemon=True).start()

    def _on_google_login_done(self, ok, user_data, err):
        """Callback cuando termina el login de Google."""
        if hasattr(self, "_auth_popup") and self._auth_popup:
            self._auth_popup.dismiss()
            self._auth_popup = None

        if ok:
            self._google_user = user_data
            save_user_from_google(
                user_data.get("email", ""),
                user_data.get("name", ""),
                user_data.get("picture", ""),
            )
            self._goto_after_auth()
        else:
            msg = str(err) if err else "Error al iniciar sesión con Google."
            content = BoxLayout(orientation="vertical", padding=20)
            content.add_widget(Label(
                text=msg,
                color=(0.2, 0.2, 0.25, 1),
                font_size="14sp",
                text_size=(400, None),
                halign="center",
            ))
            Popup(
                title="Error",
                content=content,
                size_hint=(0.9, 0.5),
                title_color=(0.8, 0.2, 0.2, 1),
            ).open()

    def show_forgot_password(self):
        """Muestra mensaje de recuperar contraseña."""
        content = Label(
            text="Ingresa tu correo y te enviaremos un enlace\npara restablecer tu contraseña.\n\n(En esta versión demo no está implementado.)",
            color=(0.2, 0.2, 0.25, 1),
            font_size="16sp",
        )
        popup = Popup(
            title="Recuperar contraseña",
            content=content,
            size_hint=(0.85, 0.4),
            title_color=(0.35, 0.2, 0.6, 1),
        )
        popup.open()

    def go_to_auth(self):
        if self.root:
            self.root.current = "auth"

    def go_to_register(self):
        if self.root:
            self.root.current = "register"

    def set_profile(self, level: str):
        """Guarda el nivel de perfil y va al menú."""
        set_profile_level(level)
        if self.root:
            self.root.current = "menu"

    # ---- Navegación entre pantallas ----

    def go_to_menu(self):
        self.stop_session()
        if self.root:
            self.root.current = "menu"

    def on_menu_enter(self):
        """Animación de entrada estilo iOS: fade-in del menú."""
        try:
            content = self.root.get_screen("menu").ids.menu_content
            content.opacity = 0
            Animation(opacity=1, duration=0.5, transition="out_cubic").start(content)
        except Exception:
            pass

    def _menu_btn_press(self, btn):
        """Micro-interacción: reduce opacidad al pulsar."""
        Animation(opacity=0.88, duration=0.08).start(btn)

    def _menu_btn_release(self, btn):
        """Restaura opacidad al soltar."""
        Animation(opacity=1, duration=0.15).start(btn)

    def _menu_btn_scale_down(self, scatter):
        """Efecto active:scale-95 al presionar (como app nativa iOS)."""
        if scatter is not None and hasattr(scatter, "scale"):
            Animation(scale=0.95, duration=0.1, transition="out_cubic").start(scatter)

    def _menu_btn_scale_up(self, scatter):
        """Restaura escala al soltar."""
        if scatter is not None and hasattr(scatter, "scale"):
            Animation(scale=1, duration=0.2, transition="out_cubic").start(scatter)

    def go_to_exercises(self):
        self.stop_session()
        if self.root:
            self.root.current = "exercises"

    def start_workout(self, exercise_name: str):
        """
        Llamado desde el menú de ejercicios. Primero muestra el video de guía,
        luego abre la cámara y empieza a contar repeticiones.
        """
        self.exercise_counter.set_exercise(exercise_name)
        self.current_exercise_name = exercise_name
        self._update_stats_label()
        
        # Cargar y mostrar video de guía
        self._load_and_show_guide(exercise_name)
    
    def _load_and_show_guide(self, exercise_name: str):
        """
        Carga el video de guía y muestra la pantalla de guía.
        """
        video_path = get_guide_video_path(exercise_name)
        
        if not video_path or not video_path.exists():
            # Crear video dummy si no existe
            create_dummy_guide_video(exercise_name)
            video_path = get_guide_video_path(exercise_name)
        
        if video_path and video_path.exists():
            # Procesar video con MediaPipe en un hilo separado
            def process_video():
                self.guide_frames = process_guide_video(video_path, self.pose_estimator)
                # Cuando termine el procesamiento, mostrar la pantalla de guía
                Clock.schedule_once(lambda dt: self._show_guide_screen(), 0)
            
            threading.Thread(target=process_video, daemon=True).start()
        else:
            # Si no hay video, ir directo al workout
            self._start_workout_direct()
    
    def _show_guide_screen(self):
        """
        Muestra la pantalla de guía y empieza a reproducir el video.
        """
        if self.root:
            self.root.current = "guide"
        self.guide_frame_index = 0
        self.guide_playing = True
        self._guide_event = Clock.schedule_interval(self._update_guide_frame, 1.0 / 30.0)
    
    def _update_guide_frame(self, dt):
        """
        Actualiza el frame del video de guía.
        """
        if not self.guide_frames or not self.guide_playing:
            return
        
        if self.guide_frame_index >= len(self.guide_frames):
            # Video terminó, reiniciar
            self.guide_frame_index = 0
        
        frame = self.guide_frames[self.guide_frame_index]
        self._show_frame(frame, screen_name="guide")
        self.guide_frame_index += 1
    
    def skip_guide(self):
        """
        Salta el video de guía y va directo al workout.
        """
        self._stop_guide()
        self._start_workout_direct()
    
    def _stop_guide(self):
        """
        Detiene la reproducción del video de guía.
        """
        self.guide_playing = False
        if self._guide_event is not None:
            self._guide_event.cancel()
            self._guide_event = None
    
    def _start_workout_direct(self):
        """
        Inicia el workout directamente (sin guía).
        """
        self._stop_guide()
        if self.root:
            self.root.current = "workout"
        self.start_session()

    def show_config(self):
        content = BoxLayout(orientation="vertical", spacing=10, padding=10)
        content.add_widget(Label(
            text="Configuración básica de movIA.\n\n"
                 "Puedes ajustar ejercicios y umbrales\nen el código Python.",
            color=(0.09, 0.09, 0.1, 1),
            font_size="16sp",
        ))
        btn_logout = Button(
            text="Cerrar sesión",
            size_hint_y=None,
            height=44,
            background_color=(0.9, 0.3, 0.3, 1),
            background_normal="",
            background_down="",
        )
        def close_and_logout(instance):
            popup.dismiss()
            self.go_to_auth()
        btn_logout.bind(on_release=close_and_logout)
        content.add_widget(btn_logout)
        popup = Popup(
            title="Configuración",
            content=content,
            size_hint=(0.85, 0.5),
            title_color=(0.09, 0.09, 0.1, 1),
            title_size="20sp",
            separator_color=(0.9, 0.9, 0.92, 1),
        )
        popup.open()

    # ---- Control de sesión ----

    def start_session(self):
        if self.running:
            return
        self.running = True
        self.exercise_counter.state.count = 0
        self.exercise_counter.state.phase = "start"
        self.exercise_counter.state._confirm_count = 0
        self._calibration_frames = 0
        # Sin calibración automática: el usuario calibra con el botón cuando quiera
        self._open_camera()
        self._update_event = Clock.schedule_interval(self._update_frame, 1.0 / 30.0)

    def start_manual_calibration(self):
        """Inicia calibración manual al hacer clic en el botón. Se ejecuta automáticamente ~3 s."""
        if not self.running or self.calibration.is_calibrating():
            return
        self._calibration_frames = 0
        self.calibration.start_calibration(self.exercise_counter.target_exercise)

    def reset_rep_count(self):
        """Reinicia el contador de repeticiones a 0."""
        if self.running:
            self.exercise_counter.state.count = 0
            self.exercise_counter.state.phase = "start"
            self.exercise_counter.state._confirm_count = 0
            self._update_rep_label(0)

    def go_back_to_guide(self):
        """Vuelve a la pantalla de guía para revisar el ejercicio."""
        self.stop_session()
        self._show_guide_screen()

    def stop_session(self):
        if not self.running:
            return
        self.running = False
        if self._update_event is not None:
            self._update_event.cancel()
            self._update_event = None
        self._release_camera()
        # Guardar progreso de la sesión actual
        if self.exercise_counter.state.count > 0:
            self.storage.add_session(
                self.exercise_counter.target_exercise,
                self.exercise_counter.state.count,
            )
        self._update_stats_label()

    # ---- Cámara ----

    def _open_camera(self):
        # En PC: cámara 0. En Android, la configuración puede variar.
        self.capture = cv2.VideoCapture(0)
        self.capture.set(cv2.CAP_PROP_FRAME_WIDTH, 720)
        self.capture.set(cv2.CAP_PROP_FRAME_HEIGHT, 1280)

    def _release_camera(self):
        if self.capture is not None:
            self.capture.release()
            self.capture = None

    # ---- Bucle de actualización ----

    def _update_frame(self, dt):
        if not self.capture:
            return

        ret, frame = self.capture.read()
        if not ret:
            return

        frame = cv2.flip(frame, 1)  # efecto espejo

        pose_result = self.pose_estimator.process(frame)
        if pose_result is None:
            self._show_frame(frame, screen_name="workout")
            self._update_status_label("No se detecta cuerpo", correct=False)
            return

        # Calibración: recolectar muestras durante los primeros ~1.5 segundos
        if self.calibration.is_calibrating():
            self._calibration_frames += 1
            k = pose_result.angles["knee"].value
            h = pose_result.angles["hip"].value
            e = pose_result.angles["elbow"].value
            self.calibration.collect_sample(
                self.exercise_counter.target_exercise, k, h, e
            )
            if self._calibration_frames >= CALIBRATION_SAMPLES:
                self.calibration.stop_calibration()
            self._update_status_label("Calibrando... Mantente en posición", correct=None)
            self._show_frame(
                draw_pose_overlay(pose_result, "", True, True, False),  # Gris (neutro)
                screen_name="workout",
            )
            return

        state = self.exercise_counter.update(pose_result)
        overlay = draw_pose_overlay(
            pose_result,
            self.exercise_counter.target_exercise,
            state.is_correct_now,
            is_neutral=state.is_neutral,
            show_debug_text=False,  # Vista limpia sin números en la cámara
        )

        # Feedback visual y sonoro
        if state.is_neutral:
            status_text = "En espera - Empieza el movimiento"
            correct = None  # Estado neutro (gris)
        elif state.is_correct_now:
            status_text = "Movimiento correcto"
            correct = True  # Verde
        else:
            status_text = "Corrige tu postura"
            correct = False  # Rojo
        
        self._update_status_label(status_text, correct=correct)

        # Reproducir sonidos en hilo separado para no bloquear la UI
        # Solo reproducir sonidos cuando hay feedback claro (no en estado neutro)
        if correct is True and self.sound_ok:
            threading.Thread(target=self.sound_ok.play, daemon=True).start()
        elif correct is False and self.sound_bad:
            threading.Thread(target=self.sound_bad.play, daemon=True).start()

        self._show_frame(overlay, screen_name="workout")
        self._update_rep_label(state.count)

    # ---- Actualización de UI ----

    def _get_workout_ids(self):
        if not self.root:
            return {}
        try:
            screen = self.root.get_screen("workout")
            return screen.ids
        except Exception:
            return {}

    def _show_frame(self, frame_bgr, screen_name: str = "workout"):
        img_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        buf = img_rgb.tobytes()
        h, w, _ = img_rgb.shape
        texture = Texture.create(size=(w, h), colorfmt="rgb")
        texture.blit_buffer(buf, colorfmt="rgb", bufferfmt="ubyte")
        texture.flip_vertical()

        if screen_name == "guide":
            ids = self._get_guide_ids()
        else:
            ids = self._get_workout_ids()
        
        camera_view = ids.get("camera_view")
        if camera_view is not None:
            camera_view.texture = texture
    
    def _get_guide_ids(self):
        if not self.root:
            return {}
        try:
            screen = self.root.get_screen("guide")
            return screen.ids
        except Exception:
            return {}

    def _update_rep_label(self, count: int):
        ids = self._get_workout_ids()
        rep_label = ids.get("rep_label")
        if rep_label is not None:
            rep_label.text = f"Repeticiones: {count}"

    def _update_status_label(self, text: str, correct: Optional[bool]):
        ids = self._get_workout_ids()
        status_label = ids.get("status_label")
        if status_label is not None:
            if correct is True:
                color = (0, 1, 0, 1)  # Verde
            elif correct is False:
                color = (1, 0.5, 0, 1)  # Naranja/Rojo
            else:
                color = (0.7, 0.7, 0.7, 1)  # Gris (neutro)
            status_label.text = f"Estado: {text}"
            status_label.color = color

    def _update_stats_label(self):
        ids = self._get_workout_ids()
        stats_label = ids.get("stats_label")
        if stats_label is None:
            return
        stats = self.storage.get_stats()
        if not stats:
            stats_label.text = "Sin datos"
            return
        parts = [f"{k}: {v}" for k, v in stats.items()]
        stats_label.text = " | ".join(parts)


if __name__ == "__main__":
    MovIAApp().run()

