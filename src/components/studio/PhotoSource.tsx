import { useRef } from "react";
import { CameraIcon, UploadSimpleIcon } from "@phosphor-icons/react";

export default function PhotoSource({
  onCamera,
  onFile,
}: {
  onCamera: () => void;
  onFile: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="st-card">
      <h2 tabIndex={-1}>Tu foto</h2>
      <p>Para un buen resultado:</p>
      <ul className="st-tips">
        <li>Mira de frente, con la cara completa y sin lentes de sol.</li>
        <li>Recoge el cabello que tape la frente.</li>
        <li>Usa una luz pareja delante de ti.</li>
      </ul>
      <p>Si usas la cámara, tu navegador te pedirá permiso.</p>
      <div className="st-actions">
        <button type="button" className="btn" onClick={onCamera}>
          <CameraIcon size={20} aria-hidden="true" /> Usar la cámara
        </button>
        <button type="button" className="btn outline" onClick={() => input.current?.click()}>
          <UploadSimpleIcon size={20} aria-hidden="true" /> Subir una foto
        </button>
      </div>
      <input
        ref={input}
        type="file"
        hidden
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // permite volver a elegir el mismo archivo
          if (file) onFile(file);
        }}
      />
    </div>
  );
}
