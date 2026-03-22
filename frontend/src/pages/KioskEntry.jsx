import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Camera, CheckCircle2, Users, Calendar, Printer } from "lucide-react";
import { toast } from "sonner";
import PrintableCoupon from "@/components/PrintableCoupon";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function KioskEntry() {
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [entryData, setEntryData] = useState(null);
  const [todayCount, setTodayCount] = useState(0);
  const [cameraError, setCameraError] = useState(null);
  const [showPrintCoupon, setShowPrintCoupon] = useState(false);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTodayCount();
    const interval = setInterval(fetchTodayCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchTodayCount = async () => {
    try {
      const response = await axios.get(`${API}/entries/daily-count`);
      setTodayCount(response.data.count);
    } catch (error) {
      console.error("Failed to fetch count:", error);
    }
  };

  const startCamera = async () => {
    setCameraLoading(true);
    setCameraError(null);
    
    try {
      // Check if getUserMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera API not supported in this browser");
      }
      
      console.log("Requesting camera access...");
      
      // Try with minimal constraints first
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
      
      console.log("Camera stream obtained:", stream);
      console.log("Stream active:", stream.active);
      console.log("Video tracks:", stream.getVideoTracks());
      
      if (!stream.active || stream.getVideoTracks().length === 0) {
        throw new Error("Camera stream is not active");
      }
      
      // Store stream first
      streamRef.current = stream;
      
      // Set stream to video element if it exists
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        console.log("Stream set to video element");
        
        // Wait for video to start playing
        try {
          await videoRef.current.play();
          console.log("Video playing");
        } catch (playError) {
          console.log("Play may require user interaction:", playError);
        }
      }
      
      console.log("Camera activated successfully");
      
      // Activate camera view - this will render the visible video element
      setCameraActive(true);
      setCameraLoading(false);
      
      // Set stream again to the now-visible video element
      setTimeout(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch(e => console.log("Play retry:", e));
          console.log("Stream re-attached to visible video");
        }
      }, 100);
      
      toast.success("Camera ready!");
      
    } catch (error) {
      console.error("Camera error details:", {
        name: error.name,
        message: error.message,
        error: error
      });
      
      setCameraLoading(false);
      
      let errorMessage = `Failed to access camera: ${error.message}`;
      
      if (error.name === "NotAllowedError") {
        errorMessage = "Camera permission denied. Please allow camera in browser settings.";
      } else if (error.name === "NotFoundError") {
        errorMessage = "No camera found. Please check if camera is connected and enabled.";
      } else if (error.name === "NotReadableError") {
        errorMessage = "Camera is in use by another app. Please close other camera apps.";
      } else if (error.name === "OverconstrainedError") {
        errorMessage = "Camera doesn't support required settings.";
      } else if (error.name === "SecurityError") {
        errorMessage = "Camera access blocked. Please check HTTPS and permissions.";
      } else if (error.message.includes("not supported")) {
        errorMessage = "Your browser doesn't support camera. Try Chrome, Edge, or Safari.";
      }
      
      setCameraError(errorMessage);
      toast.error(errorMessage);
      stopCamera();
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0);

    // Stop camera after capture
    stopCamera();

    canvas.toBlob(async (blob) => {
      if (!blob) return;

      const imageUrl = URL.createObjectURL(blob);
      setCapturedImage(imageUrl);
      
      // Store blob for later upload (don't upload yet)
      canvasRef.current.capturedBlob = blob;
    }, "image/jpeg", 0.9);
  };

  const confirmAndSave = async () => {
    const blob = canvasRef.current?.capturedBlob;
    if (!blob) {
      toast.error("No photo captured");
      return;
    }
    
    await uploadEntry(blob);
  };

  const retakePhoto = () => {
    setCapturedImage(null);
    if (canvasRef.current) {
      canvasRef.current.capturedBlob = null;
    }
    startCamera();
  };

  const uploadEntry = async (blob) => {
    setLoading(true);
    
    try {
      const formData = new FormData();
      formData.append("file", blob, "entry.jpg");

      const response = await axios.post(`${API}/entries`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setEntryData(response.data);
      toast.success(`Entry created: ${response.data.uid}`);
      fetchTodayCount();
      
      // Trigger automatic coupon printing
      setShowPrintCoupon(true);
      
      // Auto reset after 8 seconds (gives time for printing)
      setTimeout(resetFlow, 8000);
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error("Failed to create entry. Please try again.");
      resetFlow();
    } finally {
      setLoading(false);
    }
  };

  const resetFlow = () => {
    setCapturedImage(null);
    setEntryData(null);
    setCameraError(null);
    setShowPrintCoupon(false);
    stopCamera();
  };

  return (
    <div className="min-h-screen bg-background p-6 flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground" style={{ fontFamily: 'Manrope' }}>
            Canteen Registry
          </h1>
          <p className="text-lg text-muted-foreground mt-2">Quick Lunch Entry System</p>
        </div>
        <div className="flex gap-3">
          <Button
            data-testid="view-daily-btn"
            onClick={() => navigate("/daily")}
            variant="outline"
            size="lg"
            className="h-14 px-6 rounded-full border-2"
          >
            <Users className="mr-2 h-5 w-5" />
            Today
          </Button>
          <Button
            data-testid="view-monthly-btn"
            onClick={() => navigate("/monthly")}
            variant="outline"
            size="lg"
            className="h-14 px-6 rounded-full border-2"
          >
            <Calendar className="mr-2 h-5 w-5" />
            Monthly
          </Button>
        </div>
      </div>

      {/* Today's Count */}
      <div className="text-center mb-8">
        <Card className="inline-block px-8 py-4 bg-card border-2">
          <p className="text-sm text-muted-foreground uppercase tracking-widest mb-1">Today's Entries</p>
          <p className="text-5xl font-bold text-primary" data-testid="today-count">{todayCount}</p>
        </Card>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center">
        {!cameraActive && !capturedImage && !cameraLoading && !cameraError && (
          <div data-testid="start-screen" className="text-center space-y-8">
            <div className="w-32 h-32 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
              <Camera className="w-16 h-16 text-primary" />
            </div>
            <Button
              data-testid="start-entry-btn"
              onClick={startCamera}
              size="lg"
              className="h-20 px-16 text-2xl rounded-full btn-press"
              style={{ backgroundColor: 'hsl(14, 72%, 63%)', fontFamily: 'Manrope' }}
            >
              Start New Entry
            </Button>
          </div>
        )}

        {!cameraActive && !capturedImage && !cameraLoading && cameraError && (
          <div data-testid="error-screen" className="text-center space-y-8">
            <div className="w-32 h-32 mx-auto bg-destructive/10 rounded-full flex items-center justify-center">
              <Camera className="w-16 h-16 text-destructive" />
            </div>
            <div className="space-y-4">
              <p className="text-xl font-semibold text-foreground">Camera Error</p>
              <p className="text-base text-muted-foreground max-w-md mx-auto">{cameraError}</p>
              <details className="text-left max-w-md mx-auto bg-muted/30 p-4 rounded-lg text-sm">
                <summary className="cursor-pointer font-semibold mb-2">Technical Details</summary>
                <div className="space-y-1 text-xs">
                  <p>Browser: {navigator.userAgent}</p>
                  <p>HTTPS: {window.location.protocol === 'https:' ? '✅ Yes' : '❌ No'}</p>
                  <p>getUserMedia: {navigator.mediaDevices?.getUserMedia ? '✅ Supported' : '❌ Not supported'}</p>
                </div>
              </details>
            </div>
            <div className="space-x-4">
              <Button
                onClick={startCamera}
                size="lg"
                className="h-16 px-12 text-xl rounded-full"
                style={{ backgroundColor: 'hsl(14, 72%, 63%)', fontFamily: 'Manrope' }}
              >
                Try Again
              </Button>
              <Button
                onClick={() => setCameraError(null)}
                variant="outline"
                size="lg"
                className="h-16 px-12 text-xl rounded-full border-2"
              >
                Back
              </Button>
            </div>
          </div>
        )}

        {cameraLoading && (
          <div data-testid="camera-loading" className="text-center space-y-6">
            {/* Hidden video element that exists during loading */}
            <div style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: '1px', height: '1px', overflow: 'hidden' }}>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
              />
            </div>
            <div className="animate-spin w-16 h-16 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
            <p className="text-xl text-foreground font-semibold">Activating Camera...</p>
            <p className="text-base text-muted-foreground">Please allow camera permissions when prompted</p>
            <Button
              onClick={() => {
                setCameraLoading(false);
                setCameraError(null);
                stopCamera();
              }}
              variant="outline"
              className="mt-4"
            >
              Cancel
            </Button>
          </div>
        )}

        {cameraActive && (
          <div data-testid="camera-screen" className="w-full max-w-3xl space-y-6">
            {/* Camera Live Indicator */}
            <div className="flex items-center justify-center gap-2 mb-4">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-semibold text-foreground uppercase tracking-wider">Camera Live</span>
            </div>
            
            <div className="camera-preview bg-foreground/5 rounded-2xl overflow-hidden border-4 border-primary/20 shadow-2xl">
              <video
                data-testid="camera-video"
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-auto"
                style={{ minHeight: '400px', backgroundColor: '#000' }}
              />
            </div>
            
            <div className="text-center">
              <p className="text-lg text-muted-foreground mb-4">Position yourself in the frame and click capture</p>
            </div>
            
            <div className="flex gap-4 justify-center">
              <Button
                data-testid="capture-btn"
                onClick={capturePhoto}
                size="lg"
                className="h-16 px-12 text-xl rounded-full btn-press shadow-lg"
                style={{ backgroundColor: 'hsl(14, 72%, 63%)', fontFamily: 'Manrope' }}
              >
                <Camera className="mr-2 h-6 w-6" />
                Capture Photo
              </Button>
              <Button
                data-testid="cancel-btn"
                onClick={resetFlow}
                size="lg"
                variant="outline"
                className="h-16 px-12 text-xl rounded-full border-2"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {capturedImage && !loading && !entryData && (
          <div data-testid="preview-screen" className="w-full max-w-2xl space-y-6">
            <Card className="p-8 space-y-6">
              <div className="text-center">
                <h2 className="text-3xl font-bold text-foreground mb-4" style={{ fontFamily: 'Manrope' }}>
                  Review Photo
                </h2>
                <p className="text-muted-foreground">Check the photo before saving</p>
              </div>

              <img
                src={capturedImage}
                alt="Preview"
                className="w-full max-w-md mx-auto object-cover rounded-xl border-4 border-primary shadow-lg"
              />

              <div className="flex gap-4 justify-center">
                <Button
                  data-testid="confirm-save-btn"
                  onClick={confirmAndSave}
                  size="lg"
                  className="h-16 px-12 text-xl rounded-full"
                  style={{ backgroundColor: 'hsl(146, 31%, 59%)', fontFamily: 'Manrope' }}
                >
                  <CheckCircle2 className="mr-2 h-6 w-6" />
                  Confirm & Save
                </Button>
                <Button
                  data-testid="retake-btn"
                  onClick={retakePhoto}
                  size="lg"
                  variant="outline"
                  className="h-16 px-12 text-xl rounded-full border-2"
                >
                  <Camera className="mr-2 h-6 w-6" />
                  Retake Photo
                </Button>
              </div>
            </Card>
          </div>
        )}

        {capturedImage && loading && (
          <div data-testid="uploading-screen" className="w-full max-w-2xl space-y-6">
            <div className="text-center space-y-6">
              <img
                src={capturedImage}
                alt="Uploading"
                className="w-64 h-64 object-cover rounded-xl mx-auto border-4 border-primary shadow-lg"
              />
              <div className="animate-spin w-16 h-16 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
              <p className="text-xl text-muted-foreground">Saving entry...</p>
            </div>
          </div>
        )}

        {capturedImage && entryData && (
          <div data-testid="success-screen" className="w-full max-w-2xl coupon-display">
            <Card className="glass p-8 space-y-6">
              <div className="text-center">
                <CheckCircle2 className="w-16 h-16 text-secondary mx-auto mb-4" />
                <h2 className="text-3xl font-bold text-foreground mb-2" style={{ fontFamily: 'Manrope' }}>
                  Entry Saved!
                </h2>
                <p className="text-muted-foreground">Successfully added to registry</p>
              </div>

              <div className="bg-background rounded-xl p-6 space-y-4">
                <img
                  data-testid="captured-photo"
                  src={capturedImage}
                  alt="Captured"
                  className="w-48 h-48 object-cover rounded-xl mx-auto border-4 border-primary"
                />
                
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-3 border-b border-border/30">
                    <span className="font-semibold text-foreground">Entry ID:</span>
                    <span className="text-xl font-bold text-primary" data-testid="entry-uid">{entryData.uid}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-border/30">
                    <span className="font-semibold text-foreground">Date:</span>
                    <span className="text-lg text-foreground" data-testid="entry-date">{entryData.date}</span>
                  </div>
                  <div className="flex justify-between items-center py-3">
                    <span className="font-semibold text-foreground">Time:</span>
                    <span className="text-lg text-foreground" data-testid="entry-time">{entryData.time}</span>
                  </div>
                  <div className="flex justify-center items-center py-3 border-t border-border/30 gap-2 text-secondary">
                    <Printer className="w-5 h-5" />
                    <span className="font-semibold">Printing coupon...</span>
                  </div>
                </div>
              </div>

              <Button
                data-testid="new-entry-btn"
                onClick={resetFlow}
                size="lg"
                className="w-full h-16 text-xl rounded-full"
                style={{ backgroundColor: 'hsl(14, 72%, 63%)', fontFamily: 'Manrope' }}
              >
                New Entry
              </Button>
            </Card>
            
            {/* Hidden printable coupon component */}
            {showPrintCoupon && (
              <PrintableCoupon
                uid={entryData.uid}
                date={entryData.date}
                time={entryData.time}
                onPrintComplete={() => {
                  console.log("Coupon printed successfully");
                  toast.success("Coupon printed!");
                }}
              />
            )}
          </div>
        )}

        <canvas ref={canvasRef} style={{ display: "none" }} />
      </div>
    </div>
  );
}