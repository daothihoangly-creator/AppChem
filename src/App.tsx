/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BookOpen, Home, MessageCircle, FlaskConical, Menu, X, Gamepad2, LogOut, User as UserIcon } from 'lucide-react';
import { chemistryData } from './data/chemistryData';
import Dashboard from './components/Dashboard';
import TopicView from './components/TopicView';
import Chatbot from './components/Chatbot';
import GameView from './components/GameView';
import CombinedQuizView from './components/CombinedQuizView';
import Auth from './components/Auth';
import SettingsModal, { getApiKey } from './components/SettingsModal';
import { supabase } from './services/supabase';
import { Session } from '@supabase/supabase-js';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(!getApiKey());

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [topicProgress, setTopicProgress] = useState<Record<string, { completed: boolean; score: number }>>(() => {
    const saved = localStorage.getItem('topicProgress');
    return saved ? JSON.parse(saved) : {};
  });

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoadingAuth(false);
      if (session) fetchProgressFromDB(session.user.id);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) fetchProgressFromDB(session.user.id);
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProgressFromDB = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_progress')
        .select('progress_data')
        .eq('user_id', userId)
        .single();
        
      if (data && data.progress_data) {
        setTopicProgress(data.progress_data);
      }
    } catch (err) {
      console.error("Error fetching progress:", err);
    }
  };

  useEffect(() => {
    // Lưu vào localStorage cho trường hợp Guest
    localStorage.setItem('topicProgress', JSON.stringify(topicProgress));
    
    // Nếu có session (đã đăng nhập), lưu lên Supabase
    if (session && Object.keys(topicProgress).length > 0) {
      const saveToDB = async () => {
        try {
          await supabase.from('user_progress').upsert({
            user_id: session.user.id,
            progress_data: topicProgress,
            updated_at: new Date().toISOString()
          }, { onConflict: 'user_id' });
        } catch (err) {
          console.error("Error saving progress to DB:", err);
        }
      };
      saveToDB();
    }
  }, [topicProgress, session]);

  if (loadingAuth) {
    return <div className="h-screen flex items-center justify-center bg-slate-50"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600"></div></div>;
  }

  if (!session && !isGuest) {
    return <Auth onGuestAccess={() => setIsGuest(true)} />;
  }

  const completedTopicIds = Object.keys(topicProgress).filter(id => topicProgress[id].completed);

  const renderContent = () => {
    if (activeTab === 'dashboard') return <Dashboard onSelectTopic={setActiveTab} topicProgress={topicProgress} completedTopicIds={completedTopicIds} />;
    if (activeTab === 'game') return <GameView />;
    if (activeTab === 'combined-quiz') return <CombinedQuizView topicProgress={topicProgress} />;
    return <TopicView topicId={activeTab} setTopicProgress={setTopicProgress} />;
  };

  const handleSignOut = async () => {
    if (session) {
      await supabase.auth.signOut();
    } else {
      setIsGuest(false);
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans text-slate-900">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-emerald-800 text-white transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0 flex flex-col`}>
        <div className="p-4 flex items-center justify-between border-b border-emerald-700">
          <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
            <FlaskConical className="text-emerald-300" />
            <span>ChemEdu</span>
          </div>
          <button className="lg:hidden text-emerald-300 hover:text-white" onClick={() => setIsSidebarOpen(false)}>
            <X size={20} />
          </button>
        </div>
        
        <div className="px-4 py-3 bg-emerald-900/50 flex items-center justify-between">
          <div className="flex items-center gap-2 overflow-hidden">
            <UserIcon size={16} className="text-emerald-400 shrink-0" />
            <span className="text-xs truncate text-emerald-100">{session?.user.email || 'Tài khoản Khách'}</span>
          </div>
          <button onClick={handleSignOut} title="Đăng xuất" className="text-emerald-400 hover:text-white p-1">
            <LogOut size={16} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-emerald-700 text-white' : 'text-emerald-100 hover:bg-emerald-700/50'}`}
          >
            <Home size={18} />
            <span className="font-medium">Tổng quan</span>
          </button>

          <button 
            onClick={() => setActiveTab('game')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${activeTab === 'game' ? 'bg-emerald-700 text-white' : 'text-emerald-100 hover:bg-emerald-700/50'}`}
          >
            <Gamepad2 size={18} />
            <span className="font-medium">Trò chơi</span>
          </button>
          
          <div className="pt-4 pb-2">
            <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Chủ đề học tập</p>
          </div>
          
          {chemistryData.map(topic => (
            <button
              key={topic.id}
              onClick={() => setActiveTab(topic.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors text-left ${activeTab === topic.id ? 'bg-emerald-700 text-white' : 'text-emerald-100 hover:bg-emerald-700/50'}`}
            >
              <BookOpen size={18} className="shrink-0" />
              <span className="text-sm font-medium truncate">{topic.title}</span>
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className="bg-white border-b border-slate-200 p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="text-slate-500 hover:text-slate-700 lg:hidden">
              <Menu size={24} />
            </button>
            <div className="font-bold text-lg text-emerald-800 flex items-center gap-2 lg:hidden">
              <FlaskConical size={20} />
              ChemEdu
            </div>
          </div>
          
          <button 
            onClick={() => setIsSettingsOpen(true)} 
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 font-medium text-sm transition-colors border border-red-200"
          >
            Lấy API key để sử dụng app
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-5xl mx-auto pb-24">
            {renderContent()}
          </div>
        </div>
      </main>

      {/* Floating Chat Button */}
      <button 
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 z-50"
      >
        {isChatOpen ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {/* Chatbot Panel */}
      {isChatOpen && (
        <div className="fixed bottom-24 right-6 w-80 sm:w-96 h-[500px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 flex flex-col">
          <Chatbot currentTopicId={activeTab !== 'dashboard' ? activeTab : undefined} />
        </div>
      )}

      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
}
