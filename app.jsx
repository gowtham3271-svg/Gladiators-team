const { useState, useEffect, useRef } = React;

// --- SVG Icons ---
const MicIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>;
const CameraIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>;
const ClockIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
const HomeIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;

const getApiKey = () => {
  // Check common bundler environment variables
  if (typeof process !== 'undefined' && process.env) {
    return process.env.REACT_APP_GROQ_API_KEY || process.env.GROQ_API_KEY || "";
  }
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env.VITE_GROQ_API_KEY || "";
  }
  // Check for local env.js fallback
  if (typeof window !== 'undefined' && window.ENV) {
    return window.ENV.GROQ_API_KEY || "";
  }
  return "";
};

const speak = (text) => {
  if (!window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-IN';
  utterance.rate = 0.95;
  utterance.pitch = 0.8; 
  window.speechSynthesis.speak(utterance);
};

// Groq API Logic
const callClaudeText = async (promptText) => {
  const key = getApiKey();
  if (!key) return "I'm sorry Sir, my cognitive core is offline. Missing API Key.";
  
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 300,
        messages: [
          { role: "system", content: "You are AarogyaAI, a JARVIS-style medical assistant. Always address the user as Sir. Be concise, calm, intelligent. Never say 'I am an AI' — just respond helpfully. If asked about medicines, give name, dosage, purpose, side effects, and food instructions. Max 3 sentences." },
          { role: "user", content: promptText }
        ]
      })
    });
    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    return data.choices[0].message.content;
  } catch (e) {
    console.error(e);
    return "Sir, I encountered an error accessing my neural network. " + e.message;
  }
};

const callClaudeVision = async (base64Image) => {
  const key = getApiKey();
  if (!key) return { error: true, message: "API key missing." };
  
  try {
    const base64Data = base64Image.split(',')[1];
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: "meta-llama/llama-4-scout-17b-16e-instruct",
        max_tokens: 1000,
        messages: [{
          role: "user",
          content: [
            {
              type: "text", 
              text: "You are AarogyaAI, a JARVIS-style medical assistant. Look at this medicine image or label. Extract and respond ONLY in this JSON format: { \"name\": \"medicine name\", \"dose\": \"dosage strength\", \"purpose\": \"what it treats in one line\", \"when_to_take\": \"timing instructions\", \"side_effects\": \"top 3 side effects\", \"food_instruction\": \"take with or without food\", \"jarvis_summary\": \"one calm JARVIS-style sentence summarizing everything, addressing user as Sir\" }. If you cannot read the medicine clearly, return: { \"error\": true, \"message\": \"your message\" }"
            },
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${base64Data}` }
            }
          ]
        }]
      })
    });
    const data = await response.json();
    if (data.error) throw new Error(data.error.message);
    
    let answerText = data.choices[0].message.content;
    const cleanJson = answerText.replace(/```json/gi, '').replace(/```/g, '').trim();
    return JSON.parse(cleanJson);
  } catch (e) {
    console.error(e);
    return { error: true, message: "Failed to process visual data. " + e.message };
  }
};

// --- Components ---

function CustomCursor() {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  
  useEffect(() => {
    const handleMouseMove = (e) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return <div className="custom-cursor" style={{ left: pos.x, top: pos.y }}></div>;
}

function LoadingScreen({ onComplete }) {
  const [text, setText] = useState('');
  const targetText = "AarogyaAI";
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (phase === 0) {
      let i = 0;
      const interval = setInterval(() => {
        setText(targetText.slice(0, i + 1));
        i++;
        if (i >= targetText.length) {
          clearInterval(interval);
          setTimeout(() => setPhase(1), 800);
        }
      }, 100);
      return () => clearInterval(interval);
    } else if (phase === 1) {
      setTimeout(() => setPhase(2), 1500);
    } else if (phase === 2) {
      speak("Good morning, Sir. All systems ready.");
      setTimeout(onComplete, 2500);
    }
  }, [phase, onComplete]);

  return (
    <div className="flex flex-col items-center justify-center w-full h-full bg-bg z-50 fixed top-0 left-0">
      <h1 className="text-4xl tracking-widest text-primary font-bold mb-4">{text}</h1>
      {phase >= 1 && (
        <p className="text-sm text-cyan-500 font-mono opacity-80 typing-effect">Initializing systems...</p>
      )}
      {phase >= 2 && (
        <p className="text-sm text-primary font-mono opacity-80 mt-2">Good morning, Sir. All systems ready.</p>
      )}
    </div>
  );
}

function Hero({ navigate }) {
  return (
    <div className="flex flex-col items-center justify-center w-full h-full animate-[fadeIn_0.5s_ease-out]">
      <div className="text-sm tracking-[0.3em] uppercase text-muted mb-12">AarogyaAI Core</div>
      
      <div className="glowing-orb mb-12 flex items-center justify-center">
         <div className="w-16 h-16 rounded-full bg-accent blur-xl opacity-50"></div>
      </div>

      <h2 className="text-2xl font-light mb-16 text-center max-w-lg leading-relaxed">
        Hello. I'm AarogyaAI.<br/>How can I help you today?
      </h2>

      <div className="flex gap-6">
        <button onClick={() => navigate('voice')} className="cyan-btn flex items-center gap-3">
          <MicIcon /> Speak to me
        </button>
        <button onClick={() => navigate('scanner')} className="cyan-btn flex items-center gap-3">
          <CameraIcon /> Scan a Medicine
        </button>
      </div>
    </div>
  );
}

function VoiceInterface({ navigate }) {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState("Tap microphone to begin.");
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.lang = 'en-IN';
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
        setStatus("Listening...");
      };

      recognition.onresult = async (event) => {
        const transcript = event.results[0][0].transcript;
        addMessage(transcript, 'user');
        setIsListening(false);
        setStatus("Thinking...");
        handleIntent(transcript.toLowerCase());
      };

      recognition.onerror = (e) => {
        setIsListening(false);
        setStatus("Error: " + e.error);
      };
      
      recognition.onend = () => {
        if (status === "Listening...") setStatus("Tap microphone to speak.");
      }

      recognitionRef.current = recognition;
    } else {
      setStatus("Voice recognition not supported in this browser.");
    }
  }, []);

  const addMessage = (text, sender) => {
    setMessages(prev => [...prev, { text, sender, id: Date.now() }]);
  };

  const handleIntent = async (text) => {
    let reply = "";
    if (text.includes("scan") || text.match(/medicine|tablet|pill|capsule/)) {
      reply = "Of course, Sir. Opening the scanner now.";
      speak(reply);
      addMessage(reply, 'jarvis');
      setTimeout(() => navigate('scanner'), 2000);
      return;
    } 
    else if (text.match(/sell|donate|unused|leftover/)) {
      reply = "Understood, Sir. Let me help you with that. You can connect with nearby donation centers or patients in need. Shall I show you the options?";
    }
    else if (text.match(/record|history|report|my health/)) {
      reply = "Accessing your health timeline, Sir. Here is your complete medical history.";
      speak(reply);
      addMessage(reply, 'jarvis');
      setTimeout(() => navigate('timeline'), 2000);
      return;
    }
    else if (text.match(/reminder|when to take|dose time/)) {
      reply = "I'll set that up for you, Sir. Which medicine would you like a reminder for?";
    }
    else {
      // Fallback to Claude
      reply = await callClaudeText(text);
    }
    
    setStatus("Speaking...");
    speak(reply);
    addMessage(reply, 'jarvis');
    setTimeout(() => setStatus("Tap microphone to speak."), 2000);
  };

  const toggleListen = () => {
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      setStatus("Tap microphone to speak.");
    } else {
      recognitionRef.current.start();
    }
  };

  return (
    <div className="flex flex-col items-center w-full h-full max-w-2xl mx-auto pt-20 animate-[fadeIn_0.5s_ease-out]">
      <div className="w-full flex-grow overflow-y-auto mb-8 pr-2 flex flex-col gap-4 no-scrollbar">
        {messages.map(m => (
          <div key={m.id} className={`flex w-full ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`p-4 rounded-xl max-w-[80%] text-sm leading-relaxed message-bubble ${m.sender}`}>
              {m.sender === 'jarvis' && <strong className="block mb-1 text-accent">AarogyaAI:</strong>}
              {m.text}
            </div>
          </div>
        ))}
      </div>

      <div className="w-full bg-card p-6 rounded-2xl border border-border flex flex-col items-center justify-center">
        <div className="waveform-bars mb-4">
          {[...Array(9)].map((_, i) => (
             <div key={i} className="bar" style={{ height: isListening ? `${20 + Math.random() * 40}px` : '4px', opacity: isListening ? 1 : 0.3 }} />
          ))}
        </div>
        <div className="text-muted text-sm mb-6">{status}</div>
        
        <button 
          onClick={toggleListen}
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all ${isListening ? 'bg-accent text-bg shadow-[0_0_20px_#00d4ff]' : 'border border-accent text-accent hover:bg-accent/10'}`}
        >
          <MicIcon />
        </button>
      </div>
    </div>
  );
}

function MedicineScanner() {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const [status, setStatus] = useState("Point camera at medicine label or barcode");
  const [result, setResult] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [cameraAvailable, setCameraAvailable] = useState(true);

  useEffect(() => {
    let stream = null;
    const startCamera = async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
           throw new Error("Secure context required");
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        console.error("Camera error:", err);
        setCameraAvailable(false);
        setStatus("Live camera disabled by browser security. Please upload an image instead.");
      }
    };
    startCamera();
    return () => {
      if (stream) stream.getTracks().forEach(track => track.stop());
    };
  }, []);

  const captureImage = async () => {
    if (!videoRef.current) return;
    setIsScanning(true);
    setStatus("Scanning label data...");
    
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    const base64Image = canvas.toDataURL('image/jpeg');

    processImage(base64Image);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setStatus("Reading file...");
    const reader = new FileReader();
    reader.onload = async (event) => {
      processImage(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const processImage = async (base64Image) => {
    setIsScanning(true);
    setStatus("Analyzing via Neural Net...");
    const data = await callClaudeVision(base64Image);
    
    setIsScanning(false);
    if (data.error) {
      setStatus(data.message);
      speak("Pardon me Sir, " + data.message);
    } else {
      setResult(data);
      setStatus("Analysis complete.");
      speak(data.jarvis_summary);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center w-full h-full pt-10 animate-[fadeIn_0.5s_ease-out]">
      <h2 className="text-xl font-light mb-8 text-primary">Medicine Scanner</h2>
      
      {!result ? (
        <div className="flex flex-col items-center">
          {cameraAvailable ? (
            <div className="video-container bg-card flex items-center justify-center relative">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover opacity-80" />
              <div className="scan-line"></div>
              <div className="absolute inset-0 border-[4px] border-accent opacity-20 rounded-xl pointer-events-none"></div>
            </div>
          ) : (
             <div className="w-[300px] h-[400px] border border-accent border-dashed rounded-xl flex flex-col items-center justify-center bg-card text-muted p-6 text-center">
                <CameraIcon />
                <p className="mt-4 text-sm">Live Camera Blocked natively by Edge/Chrome Local File Policy.</p>
                <button onClick={() => fileInputRef.current.click()} className="mt-6 cyan-btn">Select Image File</button>
             </div>
          )}
          
          <p className="text-muted text-sm mt-6 mb-8 h-6 w-full text-center">{status}</p>
          
          {cameraAvailable && (
            <button 
              onClick={captureImage} 
              disabled={isScanning}
              className={`w-16 h-16 rounded-full border-2 transition-all flex items-center justify-center 
                ${isScanning ? 'border-muted text-muted' : 'border-accent text-accent shadow-[0_0_15px_rgba(0,212,255,0.4)] hover:shadow-[0_0_30px_rgba(0,212,255,0.8)]'}`}
            >
               <div className="w-12 h-12 rounded-full bg-accent/20"></div>
            </button>
          )}

          <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
        </div>
      ) : (
        <div className="w-full max-w-lg bg-card border border-border rounded-xl p-8 animate-[fadeIn_0.5s_ease-out]">
           <div className="mb-6 flex justify-between items-start">
             <div>
               <h3 className="text-2xl text-accent font-semibold mb-1">{result.name}</h3>
               <p className="text-muted text-sm">{result.jarvis_summary}</p>
             </div>
             <button onClick={() => setResult(null)} className="text-muted hover:text-primary p-2">✕</button>
           </div>
           
           <div className="grid grid-cols-3 gap-4 mb-6 border-y border-border py-4">
             <div>
                <span className="block text-xs text-muted mb-1 uppercase tracking-wider">Dose</span>
                <span className="text-sm">{result.dose}</span>
             </div>
             <div>
                <span className="block text-xs text-muted mb-1 uppercase tracking-wider">Purpose</span>
                <span className="text-sm">{result.purpose}</span>
             </div>
             <div>
                <span className="block text-xs text-muted mb-1 uppercase tracking-wider">When</span>
                <span className="text-sm">{result.when_to_take}</span>
             </div>
           </div>

           <div className="mb-4">
              <span className="block text-xs text-muted mb-1 uppercase tracking-wider">Food Instruction</span>
              <span className="text-sm">{result.food_instruction}</span>
           </div>

           <div>
              <span className="block text-xs text-muted mb-1 uppercase tracking-wider">Side Effects</span>
              <span className="text-sm text-muted">{result.side_effects}</span>
           </div>
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
    </div>
  );
}

function HealthTimeline() {
  const entries = [
    { id: 1, date: "12 Oct 2025", hospital: "Apollo Spectra", condition: "Routine Blood Panel", details: "All markers nominal Sir. Vitamin D slightly low." },
    { id: 2, date: "04 Aug 2025", hospital: "Fortis Healthcare", condition: "Prescription: Azithromycin 500mg", details: "Successfully resolved upper respiratory infection." },
    { id: 3, date: "15 Jan 2025", hospital: "Max Super Specialty", condition: "Annual Executive Checkup", details: "ECG clear. BP 110/70. Excellent metrics." }
  ];

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto pt-16 animate-[fadeIn_0.5s_ease-out]">
      <div className="w-full flex justify-between items-center mb-10">
        <h2 className="text-xl font-light text-primary">Health Timeline</h2>
        <button className="text-accent border border-accent/30 px-4 py-2 rounded-md text-sm hover:bg-accent/10 transition-all">+ Add Entry</button>
      </div>

      <div className="w-full relative border-l border-border pl-8 pb-10">
        {entries.map(entry => (
          <div key={entry.id} className="mb-10 relative">
            <div className="absolute -left-[41px] top-1 w-4 h-4 rounded-full bg-bg border-2 border-accent shadow-[0_0_10px_rgba(0,212,255,0.5)]"></div>
            <div className="text-xs text-accent font-mono mb-2">{entry.date}</div>
            <div className="bg-card border border-border p-5 rounded-xl">
              <div className="font-medium text-lg mb-1">{entry.condition}</div>
              <div className="text-sm text-muted mb-3 flex items-center gap-2">
                 <HomeIcon /> {entry.hospital}
              </div>
              <div className="text-sm text-primary/80 border-t border-border pt-3">JARVIS Note: {entry.details}</div>
            </div>
          </div>
        ))}
        <div className="absolute -left-[41px] bottom-0 w-4 h-4 rounded-full border-2 border-border bg-bg"></div>
      </div>
    </div>
  );
}

function Navbar({ current, navigate }) {
  if (current === 'loading') return null;
  return (
    <nav className="fixed top-0 left-0 right-0 h-16 frosted-glass nav-bottom-border z-40 flex items-center justify-between px-8">
      <div 
        className="font-bold text-lg tracking-widest cursor-pointer text-primary hover:text-accent transition-colors"
        onClick={() => navigate('hero')}
      >
        AarogyaAI
      </div>
      <div className="flex gap-8 text-sm uppercase tracking-wider">
        <button 
          onClick={() => navigate('scanner')} 
          className={`transition-colors ${current === 'scanner' ? 'text-accent' : 'text-muted hover:text-primary'}`}
        >Scanner</button>
        <button 
          onClick={() => navigate('voice')} 
          className={`transition-colors ${current === 'voice' ? 'text-accent' : 'text-muted hover:text-primary'}`}
        >Voice</button>
        <button 
          onClick={() => navigate('timeline')} 
          className={`transition-colors ${current === 'timeline' ? 'text-accent' : 'text-muted hover:text-primary'}`}
        >Timeline</button>
      </div>
    </nav>
  );
}

function App() {
  const [section, setSection] = useState('loading'); // loading, hero, voice, scanner, timeline

  return (
    <div className="relative w-full h-full min-h-screen">
      <CustomCursor />
      
      {section === 'loading' && <LoadingScreen onComplete={() => setSection('hero')} />}
      
      <Navbar current={section} navigate={setSection} />
      
      <main className="pt-16 w-full h-full min-h-screen px-6 pb-6 overflow-x-hidden">
        {section === 'hero' && <Hero navigate={setSection} />}
        {section === 'voice' && <VoiceInterface navigate={setSection} />}
        {section === 'scanner' && <MedicineScanner navigate={setSection} />}
        {section === 'timeline' && <HealthTimeline navigate={setSection} />}
      </main>

      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        /* Hide scrollbar for message log */
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        button { cursor: none !important; }
      `}</style>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
