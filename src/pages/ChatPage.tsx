import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Bot, Send, ImagePlus, X, ShoppingBag } from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { aiChat } from "../lib/ai";
import { useDataStore } from "../store/dataStore";
import ChatOrderForm from "../components/ai/ChatOrderForm";

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  image?: string;
}
interface SelectedPhoto { dataUrl: string; name: string; }

const formattedTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export const ChatPage: React.FC = () => {
  const navigate = useNavigate();
  const language = useDataStore((state) => state.language);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<SelectedPhoto | null>(null);
  const [photoError, setPhotoError] = useState("");
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [messages, setMessages] = useState<ChatTurn[]>([{
    id: "welcome-msg",
    role: "assistant",
    content: "Assalam o Alaikum Bhai! 👋\nMain ARTS APPAREL ka AI Fashion Assistant hun. Products, sizes, orders aur outfit styling ke bare mein pooch sakte hain. Apni photo bhej kar bhi mashwara le sakte hain.",
    timestamp: formattedTime(),
  }]);
  const messagesRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const scrollToBottom = useCallback(() => {
    const el = messagesRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, isLoading, showOrderForm, scrollToBottom]);

  const handlePhoto = (file?: File) => {
    setPhotoError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPhotoError("Sirf JPG, PNG ya WebP photo upload karein.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setPhotoError("Photo 4 MB se chhoti honi chahiye.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setSelectedPhoto({ dataUrl: reader.result, name: file.name });
      else setPhotoError("Photo read nahi ho saki. Dobara try karein.");
    };
    reader.onerror = () => setPhotoError("Photo read nahi ho saki. Dobara try karein.");
    reader.readAsDataURL(file);
  };

  const sendMessage = async (event?: React.FormEvent) => {
    event?.preventDefault();
    const photo = selectedPhoto?.dataUrl;
    const content = input.trim() || (photo ? "Please suggest suitable outfits and colour combinations based on my photo." : "");
    if ((!content && !photo) || isLoading) return;
    const userTurn: ChatTurn = { id: `user-${Date.now()}`, role: "user", content, timestamp: formattedTime(), image: photo };
    if (/\\b(order place|place an order|place order|order karna|order dena|kharidna|buy now|purchase|mangwana)\\b/i.test(content)) setShowOrderForm(true);
    const history = [...messages, userTurn].slice(-8).map(({ role, content }) => ({ role, content }));
    setMessages((prev) => [...prev, userTurn]);
    setInput("");
    setIsLoading(true);
    try {
      const response = await aiChat(content, history.slice(0, -1), language, photo);
      setMessages((prev) => [...prev, { id: `ai-${Date.now()}`, role: "assistant", content: response.reply || "Maazrat, abhi jawab nahi mil saka. Dobara koshish karein.", timestamp: formattedTime() }]);
    } catch {
      setMessages((prev) => [...prev, { id: `ai-error-${Date.now()}`, role: "assistant", content: "Maazrat Bhai, connection mein masla aa gaya. Thori dair baad dobara koshish karein.", timestamp: formattedTime() }]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-end bg-black/25 p-2 backdrop-blur-[2px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) navigate(-1); }}>
      <main className="flex h-[min(820px,calc(100dvh-24px))] w-full max-w-[460px] flex-col overflow-hidden rounded-2xl border border-white/70 bg-[#F4F4F4] text-[#1A1A1A] shadow-[0_24px_90px_rgba(0,0,0,0.28)] sm:h-[min(820px,calc(100dvh-40px))]">
        <header className="shrink-0 border-b border-[#333333] bg-[#111111] text-white shadow-lg">
          <div className="mx-auto flex h-[68px] w-full max-w-4xl items-center gap-3 px-3 sm:px-6">
            <button type="button" onClick={() => navigate("/")} aria-label="Back to website" className="flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/10 active:bg-white/15"><ArrowLeft size={23} /></button>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E63946]"><Bot size={22} /></div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold tracking-wide sm:text-base"><span className="text-white">ARTS</span><span className="text-[#E63946]"> APPAREL</span> AI Stylist</h1>
              <p className="flex items-center gap-1.5 text-[11px] text-[#B8B8B8]"><span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" /> Fashion advice · Shopping · Orders</p>
            </div>
            <button type="button" onClick={() => navigate("/")} className="ml-auto rounded-lg border border-white/20 px-3 py-2 text-xs text-[#E8E8E8] hover:text-white sm:text-sm">Website</button>
          </div>
        </header>

        <section ref={messagesRef} aria-label="Chat messages" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto w-full max-w-4xl space-y-4 px-3 py-5 sm:px-6 sm:py-7">
            <div className="pb-2 text-center text-[10px] uppercase tracking-[0.2em] text-[#888888]">ARTS APPAREL · Personal Fashion Stylist</div>
            {messages.map((message) => (
              <motion.div key={message.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex flex-col ${message.role === "user" ? "items-end" : "items-start"}`}>
                <div className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm sm:max-w-[80%] ${message.role === "user" ? "rounded-br-md bg-[#E63946] text-white" : "rounded-bl-md border border-[#E5E5E5] border-l-[3px] border-l-[#E63946] bg-white text-[#222222]"}`}>
                  {message.image && <img src={message.image} alt="Customer outfit photo" className="mb-2 max-h-56 max-w-full rounded-lg object-contain" />}
                  <p className="whitespace-pre-line">{message.content}</p>
                </div>
                <span className="mt-1 px-1 text-[10px] text-[#888888]">{message.timestamp}</span>
              </motion.div>
            ))}
            {showOrderForm && <ChatOrderForm onClose={() => setShowOrderForm(false)} onOrderPlaced={(orderNumber) => setMessages((prev) => [...prev, { id: `order-${Date.now()}`, role: "assistant", content: `Shukriya! Aapka order ${orderNumber} successfully submit ho gaya. Admin Panel ke Orders section mein yeh order available hoga.`, timestamp: formattedTime() }])} />}
            {isLoading && <div className="inline-flex items-center gap-2 rounded-2xl border border-[#E5E5E5] bg-white px-4 py-3 text-xs text-[#666666]"><span className="flex gap-1"><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#E63946]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#E63946] [animation-delay:120ms]" /><i className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#E63946] [animation-delay:240ms]" /></span>AI stylist jawab tayyar kar raha hai...</div>}
          </div>
        </section>

        <footer className="shrink-0 border-t border-[#E3E3E3] bg-white pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto w-full max-w-4xl px-3 pb-3 pt-3 sm:px-6">
            <div className="flex gap-2 overflow-x-auto pb-3">
              {["Delivery kitne din mein?", "Mere liye outfit suggest karo", "Size chart dikhao"].map((prompt) => <button key={prompt} type="button" onClick={() => setInput(prompt)} className="shrink-0 rounded-full border border-[#E2E2E2] bg-[#FAFAFA] px-3 py-2 text-[11px] text-[#333333] hover:border-[#E63946]">{prompt}</button>)}
              <button type="button" onClick={() => setShowOrderForm((value) => !value)} className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E8B7BB] bg-[#FFF7F7] px-3 py-2 text-[11px] font-semibold text-[#B4232E]"><ShoppingBag size={13} /> Order place karein</button>
            </div>
            {selectedPhoto && (
              <div className="mb-2 flex items-center gap-2 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] p-2">
                <img src={selectedPhoto.dataUrl} alt="Selected photo preview" className="h-12 w-12 rounded-md object-cover" />
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-[#333]">{selectedPhoto.name}</p><p className="text-[10px] text-[#777]">Photo ready for AI styling advice</p></div>
                <button type="button" onClick={() => setSelectedPhoto(null)} aria-label="Remove photo" className="rounded-full p-2 text-[#666] hover:bg-gray-200"><X size={16} /></button>
              </div>
            )}
            {photoError && <p role="alert" className="mb-2 text-xs text-red-600">{photoError}</p>}
            <form onSubmit={sendMessage} className="flex items-end gap-2">
              <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(event) => { handlePhoto(event.target.files?.[0]); event.currentTarget.value = ""; }} />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isLoading} aria-label="Attach outfit photo" title="Send a photo for outfit advice" className="flex h-12 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DADADA] bg-[#FAFAFA] text-[#555] hover:border-[#E63946] disabled:opacity-40"><ImagePlus size={20} /></button>
              <textarea ref={inputRef} rows={1} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void sendMessage(); } }} placeholder="Apna sawal likhein ya photo bhejein..." aria-label="Message" className="min-h-12 min-w-0 flex-1 resize-y rounded-xl border border-[#DADADA] bg-[#FAFAFA] px-4 py-3 text-sm text-[#1A1A1A] outline-none focus:border-[#E63946]" />
              <button type="submit" disabled={(!input.trim() && !selectedPhoto) || isLoading} aria-label="Send message" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E63946] text-white hover:bg-[#C1121F] disabled:cursor-not-allowed disabled:opacity-40"><Send size={19} /></button>
            </form>
            <p className="mt-2 text-center text-[10px] text-[#999999]">Photo sirf AI styling request ke liye process hoti hai; RTS database mein save nahi hoti.</p>
          </div>
        </footer>
      </main>
    </div>
  );
};

export default ChatPage;
