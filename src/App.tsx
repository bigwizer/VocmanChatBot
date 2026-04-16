import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Send, User, Bot, CheckCircle2, MapPin, Building2, Hash, Globe, UserCircle, X } from 'lucide-react';
import { extractInfo, getNextQuestion, ExtractedInfo } from './lib/gemini';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

const STEPS = ['name', 'address', 'city', 'pin', 'country', 'gender', 'hobbies'];

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [formData, setFormData] = useState<ExtractedInfo>({
    name: '',
    address: '',
    city: '',
    pin: '',
    country: '',
    gender: undefined,
    hobbies: [],
  });
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const stateRef = useRef({ currentStepIndex, formData, isTyping });
  useEffect(() => {
    stateRef.current = { currentStepIndex, formData, isTyping };
  }, [currentStepIndex, formData, isTyping]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          const { isTyping: typing } = stateRef.current;
          if (typing) return;
          
          // Update input text so user sees it
          setInputText(transcript);
          
          // Process after a short delay to let user see their recognized text
          setTimeout(() => {
            processMessage(transcript);
          }, 800);
        }
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    } else {
      console.warn('Speech recognition not supported in this browser.');
    }
  }, []); // Only run once

  const processMessage = async (text: string) => {
    const { isTyping: typing, currentStepIndex: stepIdx, formData: currentData } = stateRef.current;
    if (!text.trim() || typing) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: text,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    try {
      const currentStep = STEPS[stepIdx];
      const extracted = await extractInfo(text, currentStep);
      
      const newFormData = { ...currentData };
      let infoExtracted = false;
      
      Object.keys(extracted).forEach((key) => {
        const k = key as keyof ExtractedInfo;
        const val = extracted[k];
        if (val) {
          if (k === 'hobbies' && Array.isArray(val)) {
            const currentHobbies = newFormData.hobbies || [];
            // Merge and remove duplicates, case-insensitive matching
            const merged = [...currentHobbies];
            val.forEach(h => {
              if (!merged.some(existing => existing.toLowerCase() === h.toLowerCase())) {
                merged.push(h);
              }
            });
            newFormData.hobbies = merged;
          } else {
            newFormData[k] = val as any;
          }
          infoExtracted = true;
        }
      });

      let nextStepIndex = stepIdx;
      
      const isFieldFilled = (data: ExtractedInfo, field: string) => {
        const val = data[field as keyof ExtractedInfo];
        if (Array.isArray(val)) return val.length > 0;
        return !!val;
      };

      // If the current step was filled, move to next
      if (isFieldFilled(newFormData, currentStep)) {
        const nextEmptyIndex = STEPS.findIndex(step => !isFieldFilled(newFormData, step));
        if (nextEmptyIndex !== -1) {
          nextStepIndex = nextEmptyIndex;
        } else {
          nextStepIndex = STEPS.length;
        }
      }

      setFormData(newFormData);
      setCurrentStepIndex(nextStepIndex);

      let botResponseText = "";
      if (nextStepIndex < STEPS.length) {
        botResponseText = await getNextQuestion(newFormData, STEPS[nextStepIndex], infoExtracted);
      } else {
        botResponseText = "Excellent. I have successfully gathered all necessary information for your profile manifest.";
      }

      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        text: botResponseText,
        sender: 'bot',
        timestamp: new Date()
      }]);
    } catch (error) {
      console.error("Error processing message:", error);
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        text: "I apologize, there was an interruption in the processing. Could you please repeat that?",
        sender: 'bot',
        timestamp: new Date()
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleVoiceSubmit = (text: string) => {
    processMessage(text);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    processMessage(inputText);
  };

  // Auto-scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Initial bot greeting
  useEffect(() => {
    const greet = async () => {
      setIsTyping(true);
      const greeting = "Welcome to session.";
      setMessages([{
        id: '1',
        text: greeting,
        sender: 'bot',
        timestamp: new Date()
      }]);
      setIsTyping(false);
    };
    greet();
  }, []);

  const updateField = (field: keyof ExtractedInfo, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleHobby = (hobby: string) => {
    setFormData(prev => {
      const current = prev.hobbies || [];
      if (current.includes(hobby)) {
        return { ...prev, hobbies: current.filter(h => h !== hobby) };
      } else {
        return { ...prev, hobbies: [...current, hobby] };
      }
    });
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setInputText('');
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };


  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-bg text-text-main font-sans overflow-hidden">
      {/* Left Side: Chatbot */}
      <div className="flex-1 flex flex-col h-[60vh] md:h-screen border-r border-border bg-bg">
        <header className="px-10 py-10 border-b border-border flex justify-between items-end bg-bg sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <Bot className="text-accent" size={32} />
            <div className="font-serif italic text-3xl text-accent tracking-tight">Vocman concierge</div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-10 py-10 space-y-12 scrollbar-hide">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col"
              >
                {msg.sender === 'bot' ? (
                  <div className="max-w-[90%]">
                    <p className="font-serif text-2xl leading-relaxed text-text-main italic">
                      "{msg.text}"
                    </p>
                  </div>
                ) : (
                  <div className="mt-2 opacity-80">
                    <p className="text-sm font-sans text-accent uppercase tracking-widest">
                      Recognized: "{msg.text}"
                    </p>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isTyping && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-1.5">
              <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce"></span>
              <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce [animation-delay:0.2s]"></span>
              <span className="w-1.5 h-1.5 bg-accent rounded-full animate-bounce [animation-delay:0.4s]"></span>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="px-10 py-8 bg-bg border-t border-border">
          <div className="flex items-center gap-6 mb-4 h-8">
            {isListening && (
              <div className="flex gap-1 items-center h-6">
                <motion.div animate={{ height: [8, 16, 8] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-[3px] bg-accent opacity-40 rounded-full" />
                <motion.div animate={{ height: [16, 24, 16] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-[3px] bg-accent opacity-70 rounded-full" />
                <motion.div animate={{ height: [24, 32, 24] }} transition={{ repeat: Infinity, duration: 0.4 }} className="w-[3px] bg-accent rounded-full" />
                <motion.div animate={{ height: [16, 24, 16] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-[3px] bg-accent opacity-70 rounded-full" />
                <motion.div animate={{ height: [8, 16, 8] }} transition={{ repeat: Infinity, duration: 0.5 }} className="w-[3px] bg-accent opacity-40 rounded-full" />
              </div>
            )}
            <div className={`text-xs tracking-[0.15em] text-accent uppercase font-bold ${isListening ? 'animate-pulse' : ''}`}>
              {isListening ? "Listening..." : isTyping ? "Processing..." : "Voice Input Ready"}
            </div>
          </div>

          <form onSubmit={handleSendMessage} className="relative flex items-center gap-4">
            <button
              type="button"
              onClick={toggleListening}
              className={`p-4 rounded-full transition-all border ${
                isListening 
                  ? 'bg-accent text-bg border-accent shadow-[0_0_20px_rgba(212,175,55,0.5)] animate-pulse' 
                  : 'bg-transparent text-accent border-border hover:border-accent'
              }`}
            >
              <Mic size={20} />
            </button>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Type your response..."
              className="flex-1 bg-surface border border-border rounded-none py-4 px-6 text-sm text-text-main focus:border-accent transition-all outline-none placeholder:text-text-dim/30"
              disabled={isTyping}
            />
            <button
              type="submit"
              disabled={!inputText.trim() || isTyping}
              className="p-4 bg-accent text-bg rounded-full hover:opacity-90 disabled:opacity-30 transition-all"
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>

      {/* Right Side: Live Form */}
      <div className="w-full md:w-[400px] lg:w-[450px] bg-surface p-12 overflow-y-auto h-[40vh] md:h-screen flex flex-col">
        <div className="max-w-md mx-auto w-full space-y-12 flex-1">
          <div className="border-b border-border pb-4">
            <h2 className="font-serif italic text-2xl text-text-main">Profile Manifest</h2>
          </div>

          <div className="space-y-8">
            <FormItem 
              label="Full Name" 
              value={formData.name} 
              isActive={currentStepIndex === 0}
              onChange={(val) => updateField('name', val)}
              icon={<User size={16} />}
            />
            <FormItem 
              label="Address" 
              value={formData.address} 
              isActive={currentStepIndex === 1}
              onChange={(val) => updateField('address', val)}
              icon={<MapPin size={16} />}
            />
            <div className="grid grid-cols-2 gap-8">
              <FormItem 
                label="City" 
                value={formData.city} 
                isActive={currentStepIndex === 2}
                onChange={(val) => updateField('city', val)}
                icon={<Building2 size={16} />}
              />
              <FormItem 
                label="Postal Code" 
                value={formData.pin} 
                isActive={currentStepIndex === 3}
                onChange={(val) => updateField('pin', val)}
                icon={<Hash size={16} />}
              />
            </div>
            <FormItem 
              label="Country" 
              value={formData.country} 
              isActive={currentStepIndex === 4}
              onChange={(val) => updateField('country', val)}
              icon={<Globe size={16} />}
            />
            <div className="grid grid-cols-2 gap-8">
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <UserCircle size={16} className="text-text-dim" />
                  <label className="text-[10px] uppercase tracking-[0.2em] text-text-dim font-bold">Gender</label>
                </div>
                <select 
                  value={formData.gender || ''} 
                  onChange={(e) => updateField('gender', e.target.value as any)}
                  className={`bg-transparent font-serif text-lg pb-2 border-b transition-all outline-none appearance-none ${
                    currentStepIndex === 5 ? 'border-accent text-accent' : formData.gender ? 'border-border text-text-main' : 'border-border/30 text-text-dim/20 border-dashed'
                  }`}
                >
                  <option value="" disabled className="bg-surface text-text-main">Select...</option>
                  <option value="Male" className="bg-surface text-text-main">Male</option>
                  <option value="Female" className="bg-surface text-text-main">Female</option>
                </select>
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-text-dim" />
                  <label className="text-[10px] uppercase tracking-[0.2em] text-text-dim font-bold">Hobbies</label>
                </div>
                <div className={`flex flex-wrap gap-3 pt-2 pb-2 border-b transition-all duration-500 ${
                  currentStepIndex === 6 ? 'border-accent' : (formData.hobbies?.length || 0) > 0 ? 'border-border' : 'border-border/30 border-dashed'
                }`}>
                  {['Cricket', 'Badminton', 'Football', 'Tennis', 'Swimming'].map((hobby) => (
                    <label key={hobby} className="flex items-center gap-2 cursor-pointer group">
                      <div 
                        onClick={() => toggleHobby(hobby)}
                        className={`w-3.5 h-3.5 border flex items-center justify-center transition-all ${
                          formData.hobbies?.some(h => h.toLowerCase() === hobby.toLowerCase()) ? 'border-accent bg-accent/20' : 'border-border group-hover:border-accent/50'
                        }`}
                      >
                        {formData.hobbies?.some(h => h.toLowerCase() === hobby.toLowerCase()) && <div className="w-1.5 h-1.5 bg-accent" />}
                      </div>
                      <span className={`text-[11px] tracking-wide transition-all ${
                        formData.hobbies?.some(h => h.toLowerCase() === hobby.toLowerCase()) ? 'text-accent font-medium' : 'text-text-dim group-hover:text-text-main'
                      }`}>
                        {hobby}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-border text-center space-y-6">
          <p className="text-[10px] uppercase tracking-[0.2em] text-accent font-bold animate-pulse">
            Address update with manifest
          </p>
          <button
            onClick={() => setShowSummary(true)}
            className="w-full py-4 bg-accent text-bg font-bold uppercase tracking-widest hover:opacity-90 transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)]"
          >
            Submit Manifest
          </button>
        </div>
      </div>

      {/* Summary Modal */}
      <AnimatePresence>
        {showSummary && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-bg/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-surface border border-accent/30 w-full max-w-2xl p-10 shadow-2xl relative overflow-hidden"
            >
              {/* Decorative background element */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-bl-full -mr-16 -mt-16" />
              
              <div className="flex justify-between items-start mb-10">
                <div>
                  <h3 className="font-serif italic text-3xl text-accent">Manifest Summary</h3>
                  <p className="text-[10px] uppercase tracking-widest text-text-dim mt-2">Verified Digital Record // Vocman concierge</p>
                </div>
                <button 
                  onClick={() => setShowSummary(false)}
                  className="p-2 hover:text-accent transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                <SummaryItem label="Full Name" value={formData.name} />
                <SummaryItem label="Gender" value={formData.gender} />
                <SummaryItem label="Address" value={formData.address} className="md:col-span-2" />
                <SummaryItem label="City" value={formData.city} />
                <SummaryItem label="Postal Code" value={formData.pin} />
                <SummaryItem label="Country" value={formData.country} />
                <SummaryItem 
                  label="Hobbies" 
                  value={formData.hobbies?.length ? formData.hobbies.join(', ') : 'None specified'} 
                />
              </div>

              <div className="mt-12 pt-8 border-t border-border flex justify-end">
                <button
                  onClick={() => setShowSummary(false)}
                  className="px-8 py-3 border border-accent text-accent hover:bg-accent hover:text-bg transition-all uppercase text-xs tracking-widest font-bold"
                >
                  Close Record
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SummaryItem({ label, value, className = "" }: { label: string, value?: string, className?: string }) {
  return (
    <div className={`space-y-1 ${className}`}>
      <p className="text-[9px] uppercase tracking-[0.2em] text-text-dim font-bold">{label}</p>
      <p className="font-serif text-xl text-text-main italic border-b border-border/30 pb-1">
        {value || <span className="text-text-dim/30">Not provided</span>}
      </p>
    </div>
  );
}

function FormItem({ label, value, isActive, onChange, icon }: { label: string, value?: string, isActive: boolean, onChange: (val: string) => void, icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        {icon && <div className="text-text-dim">{icon}</div>}
        <label className="text-[10px] uppercase tracking-[0.2em] text-text-dim font-bold">
          {label}
        </label>
      </div>
      <div className={`transition-all duration-500 border-b ${
        isActive ? 'border-accent' : 'border-border'
      }`}>
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={isActive ? "Awaiting response..." : "Pending..."}
          className={`w-full bg-transparent font-serif text-lg pb-2 outline-none transition-all ${
            isActive ? 'text-accent placeholder:text-accent/30' : value ? 'text-text-main' : 'text-text-dim/20 italic placeholder:text-text-dim/20'
          }`}
        />
      </div>
      {isActive && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-[9px] uppercase tracking-wider text-accent border border-accent px-2 py-0.5 rounded-full w-fit mt-1"
        >
          Updating...
        </motion.div>
      )}
    </div>
  );
}
