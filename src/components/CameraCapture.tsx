import React, { useRef, useState, useEffect } from "react";
import { Camera, RefreshCw, AlertCircle, Smile } from "lucide-react";

interface CameraCaptureProps {
  onCapture: (photoBase64: string) => void;
  savedPhoto: string | null;
  onClear: () => void;
}

// Stylish mock visitor avatars to choose from in simulated camera mode
const MOCK_AVATARS = [
  { name: "સગા સબંધી (Relative)", url: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&q=80" },
  { name: "કુરીયર બોય (Courier)", url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&q=80" },
  { name: "મુલાકાતી (Visitor)", url: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&q=80" },
  { name: "ઓનલાઇન ડીલીવરી (Delivery)", url: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&q=80" }
];

export default function CameraCapture({ onCapture, savedPhoto, onClear }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [useRealCamera, setUseRealCamera] = useState<boolean>(false);
  const [camError, setCamError] = useState<string | null>(null);
  const [selectedMockIdx, setSelectedMockIdx] = useState<number>(0);

  // Attempt to initialize camera
  useEffect(() => {
    if (useRealCamera && !savedPhoto) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 320, height: 240 } })
        .then(s => {
          setStream(s);
          if (videoRef.current) {
            videoRef.current.srcObject = s;
          }
          setCamError(null);
        })
        .catch(err => {
          console.warn("Webcam access failed, switching to simulated camera mode.", err);
          setCamError("વાસ્તવિક કેમેરા ઉપલબ્ધ નથી અથવા મંજૂરી નથી. સિમ્યુલેટેડ મોડ ચાલુ છે.");
          setUseRealCamera(false);
        });
    } else {
      stopCamera();
    }

    return () => stopCamera();
  }, [useRealCamera, savedPhoto]);

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  };

  const capturePhoto = () => {
    if (useRealCamera && videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      
      if (ctx) {
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 240;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Add watermark overlay for Orchid Heights
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.fillRect(0, canvas.height - 25, canvas.width, 25);
        ctx.fillStyle = "#ffffff";
        ctx.font = "11px Inter, sans-serif";
        ctx.fillText("ORCHID HEIGHTS SECURITY", 10, canvas.height - 8);
        
        const dataUrl = canvas.toDataURL("image/jpeg");
        onCapture(dataUrl);
        stopCamera();
      }
    } else {
      // simulated mode: capture current selected avatar
      onCapture(MOCK_AVATARS[selectedMockIdx].url);
    }
  };

  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl p-3" id="camera-section">
      <div className="flex justify-between items-center mb-2">
        <label className="text-xs font-semibold text-gray-700 flex items-center gap-1">
          <Camera className="w-4.5 h-4.5 text-blue-600" />
          આવેલ મહેમાનનો ફોટો (Photo capture) *
        </label>
        
        {!savedPhoto && (
          <button
            type="button"
            onClick={() => setUseRealCamera(!useRealCamera)}
            className={`text-[10px] px-2 py-1 rounded-full border transition-all flex items-center gap-1 ${
              useRealCamera 
                ? "bg-blue-50 text-blue-700 border-blue-200" 
                : "bg-gray-100 text-gray-600 border-gray-300"
            }`}
          >
            <RefreshCw className="w-3 h-3 animate-spin-slow" />
            {useRealCamera ? "સિમ્યુલેટેડ કેમેરો વાપરો" : "વાસ્તવિક કેમેરો ચાલુ કરો"}
          </button>
        )}
      </div>

      {savedPhoto ? (
        <div className="relative rounded-lg overflow-hidden border border-green-200 bg-black">
          <img 
            src={savedPhoto} 
            alt="Captured visitor" 
            referrerPolicy="no-referrer"
            className="w-full h-44 object-cover"
          />
          <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-1.5 flex justify-between items-center text-[11px] text-white">
            <span className="font-mono text-[9px] tracking-wider">SECURE_PHOTO_CAPTURED</span>
            <button
              type="button"
              onClick={onClear}
              className="bg-red-500 hover:bg-red-600 text-white font-medium px-2 py-0.5 rounded text-[10px]"
            >
              ફરીથી પાડો
            </button>
          </div>
        </div>
      ) : (
        <div className="relative rounded-lg border border-dashed border-gray-300 bg-gray-100 flex flex-col items-center justify-center min-h-[176px] overflow-hidden">
          {useRealCamera ? (
            <div className="w-full h-full flex flex-col justify-between">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted 
                className="w-full h-44 object-cover bg-black"
              />
              <canvas ref={canvasRef} className="hidden" />
              <button
                type="button"
                onClick={capturePhoto}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 text-xs flex items-center justify-center gap-1"
              >
                <Camera className="w-4 h-4" />
                તસવીર લો (Capture Photo)
              </button>
            </div>
          ) : (
            <div className="w-full p-2.5 flex flex-col items-center text-center">
              {camError && (
                <div className="w-full bg-amber-50 border border-amber-200 text-amber-800 p-1.5 rounded text-[10px] mb-2 flex items-center gap-1.5 justify-center">
                  <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{camError}</span>
                </div>
              )}
              
              {/* Simulated scanlines interface */}
              <div className="w-full h-24 bg-zinc-900 rounded border border-zinc-700 relative overflow-hidden flex items-center justify-center mb-2.5">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.6))] z-10" />
                <div className="absolute h-[1px] w-full bg-blue-500/50 top-1/2 left-0 animate-pulse" />
                
                <img 
                  src={MOCK_AVATARS[selectedMockIdx].url} 
                  alt="Avatar preview" 
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-full border border-blue-500 object-cover z-0"
                />
                
                <div className="absolute top-1 left-2 flex items-center gap-1">
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
                  <span className="font-mono text-[8px] text-red-500 tracking-wider">SIMULATOR LIVE</span>
                </div>
              </div>

              <div className="text-[11px] font-medium text-gray-700 mb-1 flex items-center gap-1 justify-center">
                <Smile className="w-3.5 h-3.5 text-blue-500" />
                ઝડપી ટેસ્ટ માટે વિઝિટર ફોટો સિલેક્ટ કરો:
              </div>

              <div className="grid grid-cols-4 gap-1 w-full mb-2.5">
                {MOCK_AVATARS.map((avatar, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedMockIdx(idx)}
                    className={`p-1 rounded border text-[9px] text-center font-medium truncate flex flex-col items-center gap-1 transition-all ${
                      selectedMockIdx === idx 
                        ? "bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500" 
                        : "bg-white border-gray-300 hover:bg-gray-50 text-gray-600"
                    }`}
                  >
                    <img 
                      src={avatar.url} 
                      alt="" 
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover" 
                    />
                    <span className="max-w-full truncate">{avatar.name.split(" ")[0]}</span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={capturePhoto}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg text-xs flex items-center justify-center gap-1.5 shadow-sm transition-all"
              >
                <Camera className="w-4 h-4" />
                તસવીર સિલેક્ટ કરો (Select Photo)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
