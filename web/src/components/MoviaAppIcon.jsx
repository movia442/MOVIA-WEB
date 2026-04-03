/** Icono oficial MOVIA (PNG en /public/movia-icon.png) */
export default function MoviaAppIcon({ alt = 'MOVIA' }) {
  return (
    <div className="auth-logo-box">
      <img src="/movia-icon.png" alt={alt} width={88} height={88} decoding="async" />
    </div>
  );
}
