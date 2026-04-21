import React, { useState, useMemo } from 'react';
import { chemistryData } from '../data/chemistryData';
import { CheckCircle, XCircle, Brain, RotateCcw, Loader2, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { analyzeWrongAnswer } from '../services/geminiService';

interface CombinedQuizViewProps {
  topicProgress: Record<string, { completed: boolean; score: number }>;
}

export default function CombinedQuizView({ topicProgress }: CombinedQuizViewProps) {
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [showFeedback, setShowFeedback] = useState(false);
  const [quizAnalysis, setQuizAnalysis] = useState<string>('');
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);

  const mixedQuestions = useMemo(() => {
    // Favor topics with lower performance
    const topics = chemistryData.filter(t => topicProgress[t.id]?.completed);
    const sortedTopics = [...topics].sort((a, b) => (topicProgress[a.id]?.score || 0) - (topicProgress[b.id]?.score || 0));
    
    // Pick questions from topics the user performed poorly on
    const allQuestions = sortedTopics.flatMap(t => t.questions.map(q => ({ ...q, topicTitle: t.title, knowledge: t.knowledge })));
    return allQuestions.sort(() => Math.random() - 0.5).slice(0, 10);
  }, [topicProgress]);

  const score = useMemo(() => {
    return mixedQuestions.filter(q => userAnswers[q.id] === q.correctAnswer).length;
  }, [userAnswers, mixedQuestions]);

  const runAnalysis = async () => {
    setLoadingAnalysis(true);
    const wrongAnswers = mixedQuestions.filter(q => userAnswers[q.id] !== q.correctAnswer);
    
    let prompt = `Bạn là một gia sư Hóa học. Học sinh vừa hoàn thành bài tập tổng hợp và trả lời sai một số câu sau. Hãy phân tích các lỗi sai, đưa ra gợi ý ôn tập và chỉ rõ chủ đề hoặc kiến thức cần xem lại.\n\n`;
    wrongAnswers.forEach(q => {
        prompt += `Câu hỏi: "${q.text}"\nTrả lời của học sinh: "${userAnswers[q.id] || 'Chưa trả lời'}"\nĐáp án đúng: "${q.correctAnswer}"\nKiến thức thuộc chủ đề: "${q.topicTitle}"\n\n`;
    });

    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });
    
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-pro',
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    
    setQuizAnalysis(response.text || "Không thể tạo gợi ý lúc này.");
    setLoadingAnalysis(false);
  };

  if (mixedQuestions.length === 0) {
    return (
        <div className="text-center p-8 bg-white rounded-2xl shadow-sm">
            <h2 className="text-xl font-bold text-slate-800">Chưa có đủ dữ liệu</h2>
            <p className="text-slate-600 mt-2">Hãy hoàn thành ít nhất một chủ đề để mở khóa bài tập tổng hợp!</p>
        </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">Bài tập tổng hợp</h1>
      
      {!showFeedback ? (
        <div className="space-y-6">
          {mixedQuestions.map((q, idx) => (
            <div key={q.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <p className="font-bold mb-4 prose max-w-none">Câu {idx + 1}: <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{q.text}</ReactMarkdown></p>
              
              {(q.type === 'mcq' || q.type === 'true_false') && q.options?.map((opt, oIdx) => (
                <button
                  key={oIdx}
                  onClick={() => setUserAnswers(prev => ({ ...prev, [q.id]: q.type === 'mcq' ? opt.charAt(0) : opt }))}
                  className={`w-full text-left p-3 rounded-lg border my-2 ${userAnswers[q.id] === (q.type === 'mcq' ? opt.charAt(0) : opt) ? 'bg-emerald-100 border-emerald-500' : 'border-slate-200'}`}
                >
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{opt}</ReactMarkdown>
                  </div>
                </button>
              ))}

              {(q.type === 'short_answer' || q.type === 'essay') && (
                <textarea
                  value={userAnswers[q.id] || ''}
                  onChange={(e) => setUserAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder="Nhập câu trả lời của bạn..."
                  className="w-full p-4 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all min-h-[100px] resize-y text-slate-700"
                />
              )}
            </div>
          ))}
          <button
            onClick={() => setShowFeedback(true)}
            className="w-full bg-emerald-600 text-white font-bold py-4 rounded-xl shadow-lg"
          >
            Nộp bài
          </button>
        </div>
      ) : (
        <div className="bg-white p-8 rounded-2xl shadow-sm text-center space-y-6">
            <Brain size={64} className="mx-auto text-emerald-600 mb-4" />
            <h2 className="text-3xl font-bold">Kết quả: {score}/{mixedQuestions.length}</h2>
            
            {!quizAnalysis && !loadingAnalysis && score < mixedQuestions.length && (
                <button 
                    onClick={runAnalysis}
                    className="flex items-center gap-2 mx-auto bg-emerald-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-emerald-700"
                >
                    <Sparkles size={18} /> Nhận gợi ý ôn tập từ AI
                </button>
            )}

            {loadingAnalysis && (
                <div className="flex items-center justify-center gap-2 text-emerald-600">
                    <Loader2 className="animate-spin" size={20} />
                    <span>Đang phân tích...</span>
                </div>
            )}

            {quizAnalysis && (
                <div className="text-left bg-emerald-50 p-6 rounded-xl border border-emerald-100 text-emerald-900 prose prose-sm max-w-none">
                    <h3 className="font-bold flex items-center gap-2"><Sparkles size={18}/> Lời khuyên từ AI:</h3>
                    <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{quizAnalysis}</ReactMarkdown>
                </div>
            )}

            <button onClick={() => window.location.reload()} className="flex items-center gap-2 mx-auto bg-slate-100 px-6 py-3 rounded-lg font-bold">
                <RotateCcw size={18} /> Làm lại
            </button>
        </div>
      )}
    </div>
  );
}
