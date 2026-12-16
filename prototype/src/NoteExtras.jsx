import { useRef, useState } from 'react';

export default function NoteExtras() {
  const input = useRef(null);
  const canvas = useRef(null);
  const [fileName, setFileName] = useState('');
  const [drawing, setDrawing] = useState(false);
  const [hasMarks, setHasMarks] = useState(false);

  function point(event) {
    const rect = canvas.current.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (canvas.current.width / rect.width), y: (event.clientY - rect.top) * (canvas.current.height / rect.height) };
  }
  function start(event) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const ctx = canvas.current.getContext('2d');
    const p = point(event);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#7461d7';
    setDrawing(true);
  }
  function move(event) {
    if (!drawing) return;
    const ctx = canvas.current.getContext('2d'); const p = point(event);
    ctx.lineTo(p.x, p.y); ctx.stroke(); setHasMarks(true);
  }
  function stop() { setDrawing(false); }
  function clearSketch() { const ctx = canvas.current.getContext('2d'); ctx.clearRect(0, 0, canvas.current.width, canvas.current.height); setHasMarks(false); }

  return <div className="note-extras">
    <div className="note-tool-row">
      <button className="note-tool-button" type="button" onClick={() => input.current?.click()}><span>＋</span> Add image, video or audio</button>
      <input ref={input} className="visually-hidden" type="file" accept="image/*,video/*,audio/*" onChange={e => setFileName(e.target.files?.[0]?.name || '')}/>
      {fileName && <span className="file-chip" title={fileName}>Attached for preview: {fileName}</span>}
    </div>
    <div className="sketch-heading"><span>Quick sketch</span>{hasMarks && <button type="button" onClick={clearSketch}>Clear</button>}</div>
    <canvas ref={canvas} className="sketch-pad" width="600" height="150" aria-label="Draw a quick sketch" onPointerDown={start} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop}/>
    <small className="sketch-hint">Draw with your pointer or finger. Attachments and sketches are temporary demo interactions.</small>
  </div>;
}
