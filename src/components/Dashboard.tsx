import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { chemistryData } from '../data/chemistryData';
import { BookOpen, CheckCircle, Award, FlaskConical, Atom, Book, Calculator, Zap, Brain } from 'lucide-react';

interface DashboardProps {
  onSelectTopic: (id: string) => void;
  topicProgress: Record<string, { completed: boolean; score: number }>;
  completedTopicIds: string[];
}

export default function Dashboard({ onSelectTopic, topicProgress, completedTopicIds }: DashboardProps) {
  const totalTopics = chemistryData.length;
  const totalQuestions = chemistryData.reduce((acc, topic) => acc + topic.questions.length, 0);
  const progressPercent = totalTopics > 0 ? Math.round((completedTopicIds.length / totalTopics) * 100) : 0;
  
  // Suggest topic based on: not completed, and specifically the one with the lowest score if they started it
  const nextTopic = useMemo(() => {
    const uncompleted = chemistryData.filter(t => !completedTopicIds.includes(t.id));
    // Sort uncompleted topics by performance (if they have attempted it)
    uncompleted.sort((a, b) => {
        const scoreA = topicProgress[a.id]?.score || 0;
        const scoreB = topicProgress[b.id]?.score || 0;
        return scoreA - scoreB; // Lower score first
    });
    return uncompleted[0];
  }, [completedTopicIds, topicProgress]);

  const getIconForTopic = (id: string) => {
    switch (id) {
      case 'topic-1': return <FlaskConical className="text-emerald-600" size={24} />;
      case 'topic-2': return <Atom className="text-emerald-600" size={24} />;
      case 'topic-3': return <Calculator className="text-emerald-600" size={24} />;
      case 'topic-4': return <Zap className="text-emerald-600" size={24} />;
      default: return <Book className="text-emerald-600" size={24} />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="space-y-8"
    >
      <div>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Chào mừng đến với ChemEdu,</h1>
        <p className="text-slate-500 mt-2 text-lg">Khám phá và chinh phục kiến thức Hóa học ngay hôm nay.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div 
          whileHover={{ y: -5 }}
          className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4"
        >
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
            <BookOpen size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Chủ đề học tập</p>
            <p className="text-2xl font-bold text-slate-900">{totalTopics}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center">
            <CheckCircle size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Câu hỏi luyện tập</p>
            <p className="text-2xl font-bold text-slate-900">{totalQuestions}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
            <Award size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-500">Tiến độ</p>
            <p className="text-2xl font-bold text-slate-900">{progressPercent}%</p>
          </div>
        </div>
      </div>

      {nextTopic && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="bg-emerald-600 p-6 rounded-2xl text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div>
            <h2 className="text-xl font-bold mb-1">Gợi ý học tiếp</h2>
            <p className="text-emerald-50">Cùng tiếp tục chinh phục chủ đề <span className="font-semibold text-white">"{nextTopic.title}"</span> nhé!</p>
          </div>
          <button 
            onClick={() => onSelectTopic(nextTopic.id)}
            className="bg-white text-emerald-700 font-bold py-2 px-6 rounded-lg transition-colors hover:bg-emerald-50 shrink-0"
          >
            Học ngay
          </button>
        </motion.div>
      )}

      {completedTopicIds.length > 0 && (
         <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center">
                    <Brain size={24} />
                </div>
                <div>
                   <h2 className="font-bold text-lg">Bài tập tổng hợp</h2>
                   <p className="text-sm text-slate-500">Ôn tập tất cả kiến thức đã học</p>
                </div>
            </div>
            <button 
                onClick={() => onSelectTopic('combined-quiz')}
                className="bg-purple-600 text-white font-bold py-2 px-6 rounded-lg transition-colors hover:bg-purple-700"
            >
                Làm bài ngay
            </button>
         </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-4">Lịch sử luyện tập</h2>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 divide-y divide-slate-100">
            {Object.keys(topicProgress).length === 0 ? (
                <p className="text-slate-500 text-sm">Chưa có lịch sử học tập.</p>
            ) : (
                Object.entries(topicProgress).map(([id, progress]) => {
                    const topic = chemistryData.find(t => t.id === id);
                    return (
                        <div key={id} className="py-3 flex justify-between items-center text-sm">
                            <span className="font-medium text-slate-700">{topic?.title}</span>
                            <span className={`font-bold ${progress.score >= 80 ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {progress.score}%
                            </span>
                        </div>
                    );
                })
            )}
          </div>
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-4">Các chủ đề cần cải thiện</h2>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-3">
             {(() => {
                const needsImprovement = chemistryData.filter(t => topicProgress[t.id] && topicProgress[t.id].score < 70);
                return needsImprovement.length === 0 ? (
                    <p className="text-slate-500 text-sm">Bạn đang làm rất tốt! Không có chủ đề nào cần cải thiện.</p>
                ) : (
                    needsImprovement.map(topic => (
                        <div key={topic.id} className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                            <span className="font-medium text-amber-900 text-sm">{topic.title}</span>
                            <button 
                                onClick={() => onSelectTopic(topic.id)}
                                className="text-xs bg-amber-200 text-amber-900 px-3 py-1 rounded hover:bg-amber-300 font-bold"
                            >
                                Học lại
                            </button>
                        </div>
                    ))
                );
             })()}
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold text-slate-900 mb-6">Chọn chủ đề để bắt đầu</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {chemistryData.map((topic, index) => (
            <motion.button
              key={topic.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * index }}
              onClick={() => onSelectTopic(topic.id)}
              className="bg-white p-6 rounded-2xl shadow-md border border-slate-100 hover:border-emerald-200 hover:shadow-lg transition-all text-left group hover:-translate-y-1"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center border border-emerald-100 group-hover:border-emerald-200 group-hover:bg-emerald-100 transition-colors">
                  {getIconForTopic(topic.id)}
                </div>
                <h3 className="font-bold text-lg text-slate-800 group-hover:text-emerald-700 transition-colors">{topic.title}</h3>
              </div>
              <div className="flex items-center justify-between mt-4 text-sm text-slate-500 bg-slate-50 px-4 py-2 rounded-lg">
                <span>{topic.knowledge.length} phần lý thuyết</span>
                <span>{topic.questions.length} câu hỏi</span>
              </div>
              {topicProgress[topic.id] && (
                <div className="mt-4">
                  <div className="flex justify-between text-xs mb-1">
                    <span>Tiến độ</span>
                    <span className="font-bold text-emerald-700">{topicProgress[topic.id].score}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div 
                      className="bg-emerald-500 h-2 rounded-full transition-all"
                      style={{ width: `${topicProgress[topic.id].score}%` }}
                    />
                  </div>
                </div>
              )}
            </motion.button>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
