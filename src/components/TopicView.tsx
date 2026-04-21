import React, { useState, useMemo } from 'react';
import { chemistryData } from '../data/chemistryData';
import { BookOpen, PenTool, CheckCircle, XCircle, HelpCircle, Loader2, Sparkles, Download } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Question } from '../data/chemistryData';
import { analyzeWrongAnswer, generateEssayQuestion, checkEssayAnswerWithAI } from '../services/geminiService';

interface TopicViewProps {
  topicId: string;
  setTopicProgress: React.Dispatch<React.SetStateAction<Record<string, { completed: boolean; score: number }>>>;
}

export default function TopicView({ topicId, setTopicProgress }: TopicViewProps) {
  const topic = chemistryData.find(t => t.id === topicId);
  const [activeTab, setActiveTab] = useState<'knowledge' | 'practice'>('knowledge');
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [showFeedback, setShowFeedback] = useState<Record<string, boolean>>({});
  const [aiAnalysis, setAiAnalysis] = useState<Record<string, string>>({});
  const [aiEvaluation, setAiEvaluation] = useState<Record<string, { isCorrect: boolean; feedback: string }>>({});
  const [loadingAI, setLoadingAI] = useState<Record<string, boolean>>({});
  const [loadingAIEval, setLoadingAIEval] = useState<Record<string, boolean>>({});
  const [currentStreak, setCurrentStreak] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [reviewMode, setReviewMode] = useState(false);
  const [addedQuestions, setAddedQuestions] = useState<Question[]>([]);
  const [newQuestion, setNewQuestion] = useState<Question | null>(null);
  const [loadingNewQuestion, setLoadingNewQuestion] = useState(false);

  const incorrectQuestions = useMemo(() => {
    return topic.questions.filter(q => {
        const isCorrect = userAnswers[q.id] === q.correctAnswer || (q.type === 'short_answer' || q.type === 'essay');
        return !isCorrect;
    });
  }, [userAnswers, topic.questions]);

  if (!topic) return <div>Topic not found</div>;

  const exportToWord = () => {
    let content = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>${topic.title}</title></head><body>`;
    content += `<h1 style="color: #047857; text-align: center;">${topic.title}</h1>`;
    
    content += `<h2 style="color: #065f46; border-bottom: 1px solid #10b981; padding-bottom: 5px;">I. Lý thuyết trọng tâm</h2>`;
    topic.knowledge.forEach(k => {
        content += `<h3>${k.section}</h3><ul>`;
        k.points.forEach(p => {
            content += `<li>${p}</li>`;
        });
        content += `</ul>`;
    });
    
    content += `<h2 style="color: #065f46; border-bottom: 1px solid #10b981; padding-bottom: 5px; margin-top: 20px;">II. Bài tập vận dụng</h2>`;
    topic.questions.forEach((q, idx) => {
        content += `<p><b>Câu ${idx + 1}:</b> ${q.text}</p>`;
        if (q.options) {
            content += `<ul style="list-style-type: none; padding-left: 15px;">`;
            q.options.forEach(opt => {
                content += `<li>${opt}</li>`;
            });
            content += `</ul>`;
        }
        content += `<p style="color: #047857;"><i>Đáp án: ${q.correctAnswer}</i></p>`;
    });

    content += `</body></html>`;
    
    const blob = new Blob(['\ufeff', content], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${topic.title.replace(/\s+/g, '_')}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleAnswerSelect = (questionId: string, answer: string) => {
    setUserAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const checkAnswer = (questionId: string) => {
    const q = topic.questions.concat(addedQuestions).find(item => item.id === questionId);
    if (!q) return;

    let isCorrect = false;
    if (q.type === 'mcq' || q.type === 'true_false') {
        isCorrect = userAnswers[questionId] === q.correctAnswer;
    } else {
        // For short_answer/essay, if AI evaluation exists, use it. Otherwise, assume needs review or manual check.
        // As requested, we update the logic here.
        isCorrect = aiEvaluation[questionId]?.isCorrect ?? false;
    }

    if (isCorrect) {
        setCurrentStreak(prev => prev + 1);
    } else {
        setCurrentStreak(0);
    }
    setShowFeedback(prev => ({ ...prev, [questionId]: true }));
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-slate-900">{topic.title}</h1>
        <button
          onClick={exportToWord}
          className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium rounded-lg transition-colors"
          title="Xuất tài liệu môn học này ra file Word"
        >
          <Download size={18} />
          <span className="hidden sm:inline">Xuất Word</span>
        </button>
      </div>

      <div className="flex bg-slate-100 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('knowledge')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${activeTab === 'knowledge' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
        >
          <BookOpen size={16} />
          Lý thuyết
        </button>
        <button
          onClick={() => setActiveTab('practice')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${activeTab === 'practice' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
        >
          <PenTool size={16} />
          Luyện tập
        </button>
      </div>

      {activeTab === 'knowledge' && (
        <div className="space-y-6">
          {topic.knowledge.map((k, idx) => (
            <div key={idx} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
              <h3 className="text-lg font-bold text-emerald-800 mb-4">
                <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{k.section}</ReactMarkdown>
              </h3>
              <ul className="space-y-3">
                {k.points.map((point, pIdx) => (
                  <li key={pIdx} className="flex items-start gap-3 text-slate-700">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0" />
                    <div className="leading-relaxed prose prose-sm max-w-none">
                      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{point}</ReactMarkdown>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'practice' && !isFinished && !reviewMode && (
        <div className="space-y-8">
          {currentStreak > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex items-center gap-3 shadow-sm mb-6">
                <span className="text-2xl">🔥</span>
                <div>
                    <p className="font-bold">Chuỗi thắng hiện tại: {currentStreak} câu liên tiếp</p>
                </div>
            </div>
          )}
          {topic.questions.concat(addedQuestions).map((q, idx) => {
            const isAnswered = userAnswers[q.id] !== undefined;
            const isChecked = showFeedback[q.id];
            const isCorrect = userAnswers[q.id] === q.correctAnswer || (q.type === 'short_answer' || q.type === 'essay');

            return (
              <div key={q.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-2 mb-4">
                  <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-1 rounded uppercase tracking-wider">
                    {q.type === 'mcq' ? 'Trắc nghiệm' : q.type === 'true_false' ? 'Đúng/Sai' : q.type === 'short_answer' ? 'Tự luận ngắn' : 'Tự luận'}
                  </span>
                  <span className="text-slate-500 text-sm font-medium">Câu {idx + 1}</span>
                </div>
                
                <div className="text-lg font-medium text-slate-900 mb-6 prose prose-lg max-w-none">
                  <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{q.text}</ReactMarkdown>
                </div>

                {(q.type === 'mcq' || q.type === 'true_false') && q.options && (
                  <div className="space-y-3 mb-6">
                    {q.options.map((opt, oIdx) => {
                      const optionValue = q.type === 'mcq' ? opt.charAt(0) : opt;
                      const isSelected = userAnswers[q.id] === optionValue;
                      
                      let btnClass = "w-full text-left p-4 rounded-xl border transition-all ";
                      if (isChecked) {
                        if (optionValue === q.correctAnswer) {
                          btnClass += "bg-emerald-50 border-emerald-500 text-emerald-800";
                        } else if (isSelected) {
                          btnClass += "bg-red-50 border-red-500 text-red-800";
                        } else {
                          btnClass += "border-slate-200 text-slate-500 opacity-50";
                        }
                      } else {
                        btnClass += isSelected ? "bg-emerald-50 border-emerald-500 text-emerald-800" : "border-slate-200 hover:border-emerald-300 text-slate-700";
                      }

                      return (
                        <button
                          key={oIdx}
                          disabled={isChecked}
                          onClick={() => handleAnswerSelect(q.id, optionValue)}
                          className={btnClass}
                        >
                          <div className="prose prose-sm max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{opt}</ReactMarkdown>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {(q.type === 'short_answer' || q.type === 'essay') && (
                  <div className="mb-6">
                    <textarea
                      disabled={isChecked}
                      value={userAnswers[q.id] || ''}
                      onChange={(e) => handleAnswerSelect(q.id, e.target.value)}
                      placeholder="Nhập câu trả lời của bạn..."
                      className="w-full p-4 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none transition-all min-h-[120px] resize-y text-slate-700"
                    />
                  </div>
                )}

                {!isChecked ? (
                  <button
                    onClick={() => checkAnswer(q.id)}
                    disabled={!isAnswered}
                    className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium py-2 px-6 rounded-lg transition-colors"
                  >
                    Kiểm tra đáp án
                  </button>
                ) : (
                  <div className={`p-4 rounded-xl ${isCorrect ? 'bg-emerald-50 border border-emerald-200' : 'bg-blue-50 border border-blue-200'}`}>
                    <div className="flex items-start gap-3">
                      {isCorrect && (q.type === 'mcq' || q.type === 'true_false') ? (
                        <CheckCircle className="text-emerald-600 shrink-0 mt-0.5" size={20} />
                      ) : (q.type === 'mcq' || q.type === 'true_false') ? (
                        <XCircle className="text-red-500 shrink-0 mt-0.5" size={20} />
                      ) : (
                        <HelpCircle className="text-blue-500 shrink-0 mt-0.5" size={20} />
                      )}
                      <div>
                        <p className={`font-bold ${isCorrect && (q.type === 'mcq' || q.type === 'true_false') ? 'text-emerald-800' : 'text-slate-800'}`}>
                          {q.type === 'mcq' || q.type === 'true_false' 
                            ? (isCorrect ? 'Chính xác!' : `Chưa chính xác. Đáp án đúng là: ${q.correctAnswer}`)
                            : (q.type === 'essay' && aiEvaluation[q.id] ? (aiEvaluation[q.id].isCorrect ? 'Chính xác theo AI!' : 'Chưa chính xác theo AI.') : 'Gợi ý đáp án:')}
                        </p>
                        
                        {(q.type === 'essay' && !isChecked) && (
                            <button
                                disabled={loadingAIEval[q.id]}
                                onClick={async () => {
                                    setLoadingAIEval(prev => ({ ...prev, [q.id]: true }));
                                    const evalRes = await checkEssayAnswerWithAI(q.text, userAnswers[q.id], q.correctAnswer);
                                    setAiEvaluation(prev => ({ ...prev, [q.id]: evalRes }));
                                    setLoadingAIEval(prev => ({ ...prev, [q.id]: false }));
                                }}
                                className="mt-2 text-sm text-emerald-700 font-medium hover:text-emerald-800 flex items-center gap-2"
                            >
                                {loadingAIEval[q.id] ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                                {loadingAIEval[q.id] ? 'Đang đánh giá...' : 'Nhờ AI đánh giá'}
                            </button>
                        )}
                        
                        {(q.type === 'short_answer' || q.type === 'essay') && aiEvaluation[q.id] && (
                            <div className="mt-2 text-emerald-900 bg-emerald-50 p-2 rounded text-sm italic">
                                {aiEvaluation[q.id].feedback}
                            </div>
                        )}
                        {(q.type === 'short_answer' || q.type === 'essay') && (
                          <div className="text-slate-700 mt-2 font-medium prose prose-sm max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{q.correctAnswer}</ReactMarkdown>
                          </div>
                        )}
                        <div className="text-slate-600 mt-2 text-sm leading-relaxed prose prose-sm max-w-none">
                          <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{q.explanation}</ReactMarkdown>
                        </div>
                        
                        {!isCorrect && !aiAnalysis[q.id] && (
                          <button
                            disabled={loadingAI[q.id]}
                            onClick={async () => {
                              setLoadingAI(prev => ({ ...prev, [q.id]: true }));
                              const analysis = await analyzeWrongAnswer(q.text, userAnswers[q.id], q.correctAnswer, q.explanation, topic.knowledge.map(k => k.points.join(', ')).join('. '));
                              setAiAnalysis(prev => ({ ...prev, [q.id]: analysis }));
                              setLoadingAI(prev => ({ ...prev, [q.id]: false }));
                            }}
                            className="mt-4 flex items-center gap-2 text-sm text-emerald-700 font-medium hover:text-emerald-800"
                          >
                            {loadingAI[q.id] ? <Loader2 className="animate-spin" size={16} /> : <Sparkles size={16} />}
                            {loadingAI[q.id] ? 'Đang phân tích...' : 'Nhận phân tích từ AI'}
                          </button>
                        )}
                        
                        {aiAnalysis[q.id] && (
                          <div className="mt-4 bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                            <p className="font-bold text-emerald-800 text-sm mb-2 flex items-center gap-2">
                              <Sparkles size={16} /> AI phân tích:
                            </p>
                            <div className="text-emerald-900 text-sm leading-relaxed prose prose-sm max-w-none">
                              <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{aiAnalysis[q.id]}</ReactMarkdown>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <div className="pt-8 border-t border-slate-200 space-y-4">
            {!newQuestion && (
                <button
                    disabled={loadingNewQuestion}
                    onClick={async () => {
                        setLoadingNewQuestion(true);
                        try {
                            const newQ = await generateEssayQuestion(topic.title, topic.knowledge.map(k => k.points.join(', ')).join('. '));
                            setNewQuestion({ ...newQ, id: `generated-${Date.now()}`, type: 'essay' });
                        } catch (e) {
                            alert("Lỗi khi tạo câu hỏi, vui lòng thử lại.");
                        } finally {
                            setLoadingNewQuestion(false);
                        }
                    }}
                    className="w-full bg-slate-600 hover:bg-slate-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
                >
                    {loadingNewQuestion ? <Loader2 className="animate-spin" /> : <Sparkles />}
                    Tạo câu hỏi tự luận mới với AI
                </button>
            )}

            {newQuestion && (
                <div className="bg-emerald-50 p-6 rounded-xl border border-emerald-200">
                    <h3 className="font-bold text-emerald-900 mb-2">Câu hỏi mới tạo bởi AI:</h3>
                    <p className="text-emerald-800 mb-4">{newQuestion.text}</p>
                    <div className="flex gap-4">
                        <button
                            onClick={() => {
                                setAddedQuestions(prev => [...prev, newQuestion]);
                                setNewQuestion(null);
                            }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-4 rounded-lg"
                        >
                            Thêm vào bài làm
                        </button>
                        <button
                            onClick={() => setNewQuestion(null)}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold py-2 px-4 rounded-lg"
                        >
                            Bỏ qua
                        </button>
                    </div>
                </div>
            )}

            <button
              onClick={() => {
                const allQuestions = topic.questions.concat(addedQuestions);
                const correctCount = allQuestions.filter(q => userAnswers[q.id] === q.correctAnswer || (q.type === 'short_answer' || q.type === 'essay')).length;
                const score = Math.round((correctCount / allQuestions.length) * 100);
                
                setTopicProgress(prev => ({
                    ...prev,
                    [topicId]: { completed: true, score }
                }));
                setIsFinished(true);
              }}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 rounded-xl shadow-lg transition-all"
            >
              Hoàn thành chủ đề
            </button>
          </div>
        </div>
      )}

      {activeTab === 'practice' && isFinished && !reviewMode && (
         <div className="bg-white p-8 rounded-2xl shadow-sm text-center space-y-6">
             <h2 className="text-2xl font-bold">Bạn đã hoàn thành chủ đề!</h2>
             
             <div className="flex justify-center gap-8 py-6">
                <div className="text-center">
                    <p className="text-sm text-slate-500">Điểm số</p>
                    <p className="text-4xl font-bold text-emerald-600">
                      {Math.round((topic.questions.filter(q => userAnswers[q.id] === q.correctAnswer || (q.type === 'short_answer' || q.type === 'essay')).length / topic.questions.length) * 100)}%
                    </p>
                </div>
                <div className="text-center">
                    <p className="text-sm text-slate-500">Đúng</p>
                    <p className="text-4xl font-bold text-emerald-600">
                      {topic.questions.filter(q => userAnswers[q.id] === q.correctAnswer || (q.type === 'short_answer' || q.type === 'essay')).length}
                    </p>
                </div>
                <div className="text-center">
                    <p className="text-sm text-slate-500">Sai</p>
                    <p className="text-4xl font-bold text-red-600">
                      {incorrectQuestions.length}
                    </p>
                </div>
             </div>

             {incorrectQuestions.length > 0 && (
                <button
                    onClick={() => setReviewMode(true)}
                    className="mt-4 bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 px-6 rounded-xl transition-all"
                >
                    Xem lại câu sai
                </button>
             )}
         </div>
      )}

      {activeTab === 'practice' && reviewMode && (
         <div className="space-y-6">
            <h2 className="text-2xl font-bold">Câu hỏi làm sai</h2>
            {incorrectQuestions.map((q) => (
                <div key={q.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <p className="font-bold mb-4 prose max-w-none">Câu hỏi: <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{q.text}</ReactMarkdown></p>
                    <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                        <p className="font-bold text-emerald-800">Đáp án đúng: </p>
                        <div className="text-slate-700 mt-1 prose prose-sm max-w-none">
                            <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>{q.correctAnswer}</ReactMarkdown>
                        </div>
                    </div>
                </div>
            ))}
            <button
                onClick={() => setReviewMode(false)}
                className="w-full bg-slate-600 hover:bg-slate-700 text-white font-bold py-4 rounded-xl transition-all"
            >
                Quay lại kết quả
            </button>
         </div>
      )}
    </div>
  );
}
