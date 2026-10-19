import React, { useState, memo } from 'react';
import { motion } from 'motion/react';
import { Heart, Send, QrCode } from 'lucide-react';
import GameButton from './GameButton';
import GameCard from "@/src/components/GameCard.tsx";

function SupportComponent() {
  const [, setQrError] = useState(false);
  const [tgError, setTgError] = useState(false);

  return (
    <section className="py-20 relative bg-transparent" id="project-support-section">
      
      {/* Background ambient lighting */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="absolute bottom-[-10%] right-[20%] w-[450px] h-[450px] rounded-full pointer-events-none" 
          style={{
            background: 'radial-gradient(circle, rgba(208, 188, 255, 0.12) 0%, rgba(208, 188, 255, 0.03) 45%, transparent 70%)',
          }}
        />
      </div>

      <div className="max-w-6xl mx-auto px-4 relative z-10">
        
        {/* Module Header */}
        <div className="text-center mb-12">
          <h2 className="font-display font-bold text-2xl md:text-4xl text-white mt-4 tracking-tight">
            Поддержка
          </h2>
          <p className="mt-3 text-m text-[#cac4d0] max-w-lg mx-auto">
            Solas создаётся независимыми инди-разработчиками. Вы можете помочь нам донатом за символическую сумму.
          </p>
        </div>

        {/* Support Grid: QR Left, Text Right */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center max-w-4xl mx-auto mb-16">
          
          {/* LEFT COLUMN: Stylized Glass QR Code - col-span-5 */}
          <div className="md:col-span-5 flex justify-center">
            <motion.div 
              whileHover={{ scale: 1.02, rotate: 1 }}
              className="p-6 rounded-2xl m3-glass border border-white/10 flex flex-col items-center justify-center text-center relative shadow-2xl w-full max-w-[280px]"
            >
              {/* Scan target lines matching panel corners */}
              <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-m3-primary rounded-tl-md" />
              <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-m3-primary rounded-tr-md" />
              <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-m3-primary rounded-bl-md" />
              <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-m3-primary rounded-br-md" />

              {/* Polished custom geometric SVG QR mockup or Real Image */}
              <div className="bg-white p-4 rounded-2xl shadow-inner mb-4 w-44 h-44 flex items-center justify-center relative overflow-hidden">
                <img
                  src={`${import.meta.env.BASE_URL}qr.png`} 
                  alt="Донат QR" 
                  onError={() => setQrError(true)} 
                  className="w-full h-full object-contain select-none" 
                  referrerPolicy="no-referrer"
                />
              </div>

              <span className="text-[10px] font-mono tracking-widest text-m3-primary uppercase flex items-center gap-1.5">
                Сканируйте для доната
              </span>
            </motion.div>
          </div>

          {/* RIGHT COLUMN: Supporting Appeal - col-span-7 */}
          <div className="md:col-span-7 space-y-5 text-center md:text-left">
            <h3 className="font-display font-bold text-lg md:text-xl text-white flex items-center justify-center md:justify-start gap-2.5">
              Помогите создать движок мечты
            </h3>
            
            <p className="text-[#cac4d0] text-m leading-relaxed max-w-xl">
              Разработка <span className="font-semibold text-white">Solas</span> – независимый шаг к созданию совершенных условий для геймдева. Мы пишем высокопроизводительный, полностью бесплатный движок на .NET 10.
            </p>
            <p className="text-[#cac4d0] text-m leading-relaxed max-w-xl">
              Ваши пожертвования мотивируют нас и помогают быстрее выпускать обновления и писать документацию, внесите свой вклад в open-source и станьте частью комьюнити.
            </p>
            
            <div className="pt-2 flex flex-col sm:flex-row items-center gap-4 justify-center md:justify-start">
              <GameButton
                id="donation-wallet-btn"
                onClick={() => window.open('https://pay.cloudtips.ru/p/65fe2c6c', '_blank')}
                variant="primary"
                className="px-6 py-3.5"
              >
                <Heart className="w-5 h-5 animate-pulse" />
                СДЕЛАТЬ ДОНАТ
              </GameButton>
              
              <span className="text-[12px] font-mono text-[#cac4d0]/60 max-w-[200px] text-center sm:text-left">
                Cloud Tips
              </span>
            </div>
          </div>

        </div>

        {/* BOTTOM SECTION: Social Network Blob Card */}
        <GameCard className="max-w-4xl mx-auto text-center md:flex-row items-center justify-between items-center p-12" id="social-networks-container">
            <div className="text-left relative z-10 max-w-lg">
              <h3 className="font-display font-semibold text-2xl md:text-3xl text-white mb-2">
                Соцсети проекта
              </h3>
              <p className="text-sm text-[#cac4d0] leading-relaxed">
                Присоединяйтесь к нашему растущему телеграмм каналу! Следите за новостями и релизами, обсуждайте архитектуру, делитесь бенчмарками и узнавайте инсайды разработки.
              </p>
            </div>

            {/* Telegram Icon Button */}
            <motion.a
              href="https://t.me/SolasEngine"
              target="_blank"
              rel="noopener noreferrer"
              whileTap={{ scale: 0.95 }}
              className="w-16 h-16 flex items-center justify-center relative cursor-pointer z-10 group outline-none"
              title="Открыть Telegram канал"
              id="telegram-channel-button"
            >

              {/* Icon Content (rotates and scales slightly) */}
              <div className="relative z-10 text-white group-hover:scale-110 group-hover:rotate-6 transition-all duration-300">
                {!tgError ? (
                  <img 
                    src={`${import.meta.env.BASE_URL}telegram.png`} 
                    alt="Telegram" 
                    onError={() => setTgError(true)} 
                    className="w-16 h-16 object-contain select-none"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <Send className="w-16 h-16 rotate-[15deg] translate-x-[-1px] translate-y-[1px] fill-white text-white" />
                )}
              </div>
            </motion.a>
        </GameCard>

      </div>
    </section>
  );
}

export default memo(SupportComponent);
