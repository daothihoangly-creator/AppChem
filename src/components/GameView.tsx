import React from 'react';

export default function GameView() {
  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-200">
        <h1 className="text-3xl font-bold text-slate-900">Trò chơi Hóa học</h1>
      </div>
      
      <div className="space-y-6">
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-center">
          <iframe 
            allow="fullscreen; autoplay; allow-top-navigation-by-user-activation" 
            allowFullScreen 
            width="795" 
            height="690" 
            frameBorder="0" 
            src="https://www.educaplay.com/game/28686643-o_ch_hoa_h_c.html"
            title="Trò chơi Ô chữ Hóa học"
          ></iframe>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-center">
          <iframe 
            allow="fullscreen; autoplay;" 
            allowFullScreen 
            width="795" 
            height="690" 
            frameBorder="0" 
            src="https://www.educaplay.com/game/28695714-thong_i_p_bi_n.html"
            title="Trò chơi Thông điệp bí ẩn"
          ></iframe>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-center">
          <iframe 
            allow="fullscreen; autoplay;" 
            allowFullScreen 
            width="795" 
            height="690" 
            frameBorder="0" 
            src="https://www.educaplay.com/game/28696198-ch_v_t_rao.html"
            title="Trò chơi Chữ về tao"
          ></iframe>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-center">
          <iframe 
            allow="fullscreen; autoplay;" 
            allowFullScreen 
            width="795" 
            height="690" 
            frameBorder="0" 
            src="https://www.educaplay.com/game/28696686-chemistry_element_groups.html"
            title="Trò chơi Chemistry Element Groups"
          ></iframe>
        </div>

        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex justify-center">
          <iframe 
            allow="fullscreen; autoplay; allow-top-navigation-by-user-activation" 
            allowFullScreen 
            width="795" 
            height="690" 
            frameBorder="0" 
            src="https://www.educaplay.com/game/28697914-tim_t_khoa.html"
            title="Trò chơi Tìm từ khóa"
          ></iframe>
        </div>
      </div>
    </div>
  );
}
