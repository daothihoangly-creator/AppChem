import React, { useState, useEffect } from 'react';
import { X, Key, Zap } from 'lucide-react';
import { motion } from 'motion/react';

export const MODELS = [
  { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash (Default)' },
  { id: 'gemini-3-pro-preview', name: 'Gemini 3 Pro' },
  { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash' }
];

export function getApiKey() {
  return localStorage.getItem('GEMINI_API_KEY') || '';
}

export function getSelectedModel() {
  return localStorage.getItem('GEMINI_MODEL') || 'gemini-3-flash-preview';
}

export default function SettingsModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [apiKey, setApiKey] = useState(getApiKey());
  const [model, setModel] = useState(getSelectedModel());

  const handleSave = () => {
    localStorage.setItem('GEMINI_API_KEY', apiKey);
    localStorage.setItem('GEMINI_MODEL', model);
    onClose();
    window.location.reload();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold flex items-center gap-2 text-slate-800"><Key size={20}/> Cấu hình AI</h2>
          {apiKey && <button onClick={onClose} className="text-slate-500 hover:text-slate-800"><X size={20}/></button>}
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Gemini API Key</label>
            <input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="Nhập API Key của bạn..." className="w-full p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"/>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">
              Dự án này yêu cầu API Key của bạn để chạy. Key được lưu an toàn trên trình duyệt của bạn.<br/>
              Chưa có key? <a href="https://aistudio.google.com/api-keys" target="_blank" rel="noreferrer" className="text-emerald-600 font-bold hover:underline">Lấy tại đây</a>.
            </p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">Chọn Model AI</label>
            <div className="space-y-2">
              {MODELS.map(m => (
                <button key={m.id} onClick={() => setModel(m.id)} className={`w-full text-left p-3 rounded-xl border flex items-center gap-3 transition-colors ${model === m.id ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-medium' : 'border-slate-200 text-slate-600 hover:border-slate-300'}`}>
                   <Zap size={18} className={model === m.id ? 'text-emerald-600' : 'text-slate-400'} />
                   {m.name}
                </button>
              ))}
            </div>
          </div>
          
          <button onClick={handleSave} disabled={!apiKey.trim()} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 disabled:bg-slate-300 transition-colors mt-6">
            Lưu Cấu Hình
          </button>
        </div>
      </motion.div>
    </div>
  );
}
