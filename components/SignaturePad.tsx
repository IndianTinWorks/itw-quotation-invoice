
'use client';

import { useRef } from 'react';
import type { PointerEvent, ChangeEvent } from 'react';

type SignaturePadProps = {
  value: string;
  onChange: (value: string) => void;
};

export function SignaturePad({
  value,
  onChange,
}: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const getPosition = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();

    return {
      x: (e.clientX - rect.left) * canvas.width / rect.width,
      y: (e.clientY - rect.top) * canvas.height / rect.height,
    };
  };

  const startDrawing = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const point = getPosition(e);

    drawing.current = true;
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#142b45';
  };

  const draw = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;

    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    const point = getPosition(e);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!drawing.current) return;

    drawing.current = false;

    if (canvasRef.current) {
      onChange(canvasRef.current.toDataURL('image/png'));
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    onChange('');
  };

  const uploadSignature = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      alert('Please upload PNG or JPG.');
      e.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Image must be smaller than 2 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };

    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="signature-editor">
      <div className="signature-toolbar">
        <label className="outline small upload-signature">
          Upload signature
          <input
            type="file"
            accept="image/png,image/jpeg"
            onChange={uploadSignature}
            hidden
          />
        </label>

        <button
          type="button"
          className="outline small"
          onClick={clearSignature}
        >
          Clear signature
        </button>
      </div>

      <p className="signature-hint">
        Draw using your mouse, finger or stylus.
      </p>

      <canvas
        ref={canvasRef}
        className="signature-canvas"
        width={600}
        height={180}
        onPointerDown={startDrawing}
        onPointerMove={draw}
        onPointerUp={stopDrawing}
        onPointerCancel={stopDrawing}
        onLostPointerCapture={stopDrawing}
      />

      {value && (
        <div className="signature-current">
          <span>Current signature preview</span>
          <img src={value} alt="Signature preview" />
        </div>
      )}
    </div>
  );
}
