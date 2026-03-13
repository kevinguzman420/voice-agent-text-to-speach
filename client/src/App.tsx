import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

function App() {
  const [status, setStatus] = useState('Listo');
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [volume, setVolume] = useState(0);
  const [lastRecordingUrl, setLastRecordingUrl] = useState<string | null>(null);
  const [responseText, setResponseText] = useState('');
  
  const socketRef = useRef<Socket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    socketRef.current = io('http://localhost:3000');
    
    const initDevices = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const inputs = allDevices.filter(d => d.kind === 'audioinput');
        setDevices(inputs);
        if (inputs.length > 0) setSelectedDeviceId(inputs[0].deviceId);
        stream.getTracks().forEach(t => t.stop());
      } catch (e) { console.error("Error inicial:", e); }
    };

    initDevices();
    
    socketRef.current.on('audio-response', (data: any) => {
      setStatus('Listo');
      setResponseText(`[${data.role}] ${data.text}`);
      const blob = new Blob([data.audio], { type: 'audio/mp3' });
      new Audio(URL.createObjectURL(blob)).play();
    });

    return () => { socketRef.current?.disconnect(); };
  }, []);

  const startRecording = async () => {
    try {
      setLastRecordingUrl(null);
      console.log("Iniciando captura con Mic:", selectedDeviceId);

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: selectedDeviceId ? { deviceId: selectedDeviceId } : true 
      });

      // LOG DE TRACKS: Para ver si el sistema dice que hay audio
      const track = stream.getAudioTracks()[0];
      console.log("Track activo:", track.label, "Estado:", track.readyState, "Habilitado:", track.enabled);

      audioContextRef.current = new AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      const analyser = audioContextRef.current.createAnalyser();
      source.connect(analyser);

      const checkVolume = () => {
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b) / data.length;
        setVolume(avg);
        animationFrameRef.current = requestAnimationFrame(checkVolume);
      };
      checkVolume();

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        console.log("Chunk recibido. Tamaño:", e.data.size);
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        console.log("Grabación finalizada. Total bytes:", blob.size);
        
        if (blob.size > 500) {
          setLastRecordingUrl(URL.createObjectURL(blob));
          socketRef.current?.emit('audio-message', await blob.arrayBuffer());
          setStatus('Procesando...');
        } else {
          alert("EL MICRÓFONO NO CAPTURÓ NADA. Revisa pavucontrol.");
        }
        stream.getTracks().forEach(t => t.stop());
        setVolume(0);
      };

      recorder.start(200); // Forzar chunks cada 200ms
      setStatus('Escuchando...');
    } catch (err) {
      alert("Error: " + (err as Error).message);
    }
  };

  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h1>🎤 Agente de Voz</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <select value={selectedDeviceId} onChange={e => setSelectedDeviceId(e.target.value)}>
          {devices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || 'Micro'}</option>)}
        </select>
      </div>

      <div style={{ width: '200px', height: '10px', background: '#eee', margin: '10px auto' }}>
        <div style={{ width: `${volume * 2}%`, height: '100%', background: volume > 5 ? 'green' : 'red' }} />
      </div>

      <button 
        onMouseDown={startRecording} 
        onMouseUp={() => mediaRecorderRef.current?.stop()}
        style={{ padding: '20px', fontSize: '20px', cursor: 'pointer', borderRadius: '50%', width: '150px', height: '150px' }}
      >
        MANTENER
      </button>

      <p>{status}</p>

      {lastRecordingUrl && (
        <div style={{ marginTop: '20px', background: '#f0f0f0', padding: '10px' }}>
          <p>Local Playback:</p>
          <audio controls src={lastRecordingUrl} />
        </div>
      )}

      {responseText && <div style={{ marginTop: '20px', fontWeight: 'bold' }}>{responseText}</div>}
    </div>
  );
}

export default App;
