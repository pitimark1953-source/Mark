import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Trophy, MessageSquare, ChevronRight, Play, Home, Award } from 'lucide-react';
import { sfx } from '../utils/audio';

interface EndingRPGScreenProps {
  score: number;
  highScore: number;
  onRestart: () => void;
  onExitToMenu: () => void;
}

interface DialogueLine {
  speaker: 'player' | 'npc';
  nameTh: string;
  nameEn: string;
  textTh: string;
  textEn: string;
}

export const EndingRPGScreen: React.FC<EndingRPGScreenProps> = ({
  score,
  highScore,
  onRestart,
  onExitToMenu
}) => {
  const [npcX, setNpcX] = useState(105); // Start offscreen right (%)
  const [isWalking, setIsWalking] = useState(true);
  const [npcFrame, setNpcFrame] = useState(0);
  const [playerFrame, setPlayerFrame] = useState(0);
  const [playerRow, setPlayerRow] = useState(0); // 0: Idle, 1: Walk, 3: Dance
  const [npcRow, setNpcRow] = useState(0); // 0: Walk/Idle, 1: Action/Gesture

  const [dialogIndex, setDialogIndex] = useState(-1); // -1 means NPC is walking in
  const [typedText, setTypedText] = useState('');
  const [isTypingComplete, setIsTypingComplete] = useState(false);
  const [showFinish, setShowFinish] = useState(false);

  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);

  const dialogueList: DialogueLine[] = [
    {
      speaker: 'npc',
      nameTh: 'คุณตาดีดม ผู้เฒ่าด่านซ้าย',
      nameEn: 'Kind Elder Deedon of Dan Sai',
      textTh: 'โอ้... ท่านผู้กล้า! ท่านทำสำเร็จแล้ว! พญาผีใหญ่ผู้คุ้มคลั่งพ่ายแพ้ต่อคุณธรรมของท่าน และได้กลับคืนสู่มิติวิญญาณอย่างสงบแล้ว!',
      textEn: 'Oh... brave hero! You did it! The frenzied Great Ghost has been pacified by your righteousness and returned peacefully to the spirit realm!'
    },
    {
      speaker: 'player',
      nameTh: 'ผู้กล้าด่านซ้าย (คุณ)',
      nameEn: 'Phi Ta Khon Hero (You)',
      textTh: 'กราบขอบพระคุณครับคุณตา การต่อสู้ครั้งนี้สาหัสยิ่งนัก แต่แรงศรัทธาและมนตร์สะกดแห่งด่านซ้ายทำให้ผมผ่านพ้นมาได้ครับ',
      textEn: 'Thank you, elder. The battle was extremely harsh, but the faith and mystical charms of Dan Sai kept me standing.'
    },
    {
      speaker: 'npc',
      nameTh: 'คุณตาดีดม ผู้เฒ่าด่านซ้าย',
      nameEn: 'Kind Elder Deedon of Dan Sai',
      textTh: 'ท่ารำสเต็ปฟ้อนเซิ้งอันทรงพลังและหน้ากากผีตาโขนอันงดงามของท่าน ได้ปลุกชำระล้างจิตวิญญาณร้ายให้หมดสิ้นไปสมกับเป็นตำนานเล่าขาน!',
      textEn: 'Your powerful Seng dance steps and beautiful Phi Ta Khon mask have fully cleansed the evil spirits, just like the ancient legends!'
    },
    {
      speaker: 'player',
      nameTh: 'ผู้กล้าด่านซ้าย (คุณ)',
      nameEn: 'Phi Ta Khon Hero (You)',
      textTh: 'เมื่อเสียงกลองยาว เสียงแคน และดนตรีพื้นบ้านเซิ้งดังประสานกัน ผมสัมผัสได้ถึงพลังอันอบอุ่นของชาวด่านซ้ายทุกคนเลยครับ',
      textEn: 'When the long drums, Khaen, and traditional folk music played in harmony, I felt the warm strength of all the Dan Sai villagers.'
    },
    {
      speaker: 'npc',
      nameTh: 'คุณตาดีดม ผู้เฒ่าด่านซ้าย',
      nameEn: 'Kind Elder Deedon of Dan Sai',
      textTh: 'หมู่บ้านแห่งนี้จะจดจำและสรรเสริญความกล้าหาญของท่านไปชั่วกาลนาน จารึกนี้จะคงอยู่คู่ด่านซ้ายและพระธาตุศรีสองรักตลอดไป!',
      textEn: 'This village will remember and praise your courage for all eternity. This tale will stand alongside Phra That Si Song Rak forever!'
    },
    {
      speaker: 'player',
      nameTh: 'ผู้กล้าด่านซ้าย (คุณ)',
      nameEn: 'Phi Ta Khon Hero (You)',
      textTh: 'ผมภูมิใจที่สุดครับที่ได้ใช้วิถีฟ้อนรำปกป้องเมืองอันงดงามนี้ และทำให้ผู้คนยิ้มได้อีกครั้งครับ',
      textEn: 'I am proudest to have used our beautiful dance tradition to protect this wonderful town and bring smiles back to everyone.'
    },
    {
      speaker: 'npc',
      nameTh: 'คุณตาดีดม ผู้เฒ่าด่านซ้าย',
      nameEn: 'Kind Elder Deedon of Dan Sai',
      textTh: 'ขอพลังแห่งพระศรีสองรักจงประสิทธิ์ประสาทพร นำทางชีวิตของท่านพบแต่ความสุขความเจริญรุ่งเรืองในการผจญภัยครั้งต่อไปเถิด!',
      textEn: 'May the sacred blessings of Phra Sri Song Rak shine upon you, guiding your path with happiness and prosperity on your next journeys!'
    },
    {
      speaker: 'player',
      nameTh: 'ผู้กล้าด่านซ้าย (คุณ)',
      nameEn: 'Phi Ta Khon Hero (You)',
      textTh: 'กราบขอบพระคุณสำหรับพรและน้ำใจอันแสนอบอุ่นครับ... ด่านซ้ายและผีตาโขนจะอยู่ในใจและความทรงจำของผมตลอดไป!',
      textEn: 'Thank you deeply for the blessings and warm hospitality... Dan Sai and Phi Ta Khon will remain in my heart and memories forever!'
    }
  ];

  // Tick frames for player and NPC
  useEffect(() => {
    const frameInterval = setInterval(() => {
      setPlayerFrame((prev) => (prev + 1) % 4);
      if (isWalking) {
        setNpcFrame((prev) => (prev + 1) % 4);
      } else {
        // Subtle breathing frame cycle when talking/idle
        setNpcFrame((prev) => (prev + 1) % 2);
      }
    }, 180);

    return () => clearInterval(frameInterval);
  }, [isWalking]);

  // NPC walks in from right
  useEffect(() => {
    if (!isWalking) return;

    let targetX = 58; // Target position in percentage from left
    const walkInterval = setInterval(() => {
      setNpcX((prev) => {
        if (prev <= targetX) {
          clearInterval(walkInterval);
          setIsWalking(false);
          setNpcRow(1); // Transition to talking/gesture row
          setDialogIndex(0); // Trigger first dialogue line
          sfx.playSpecial(); // Play entrance sound
          return targetX;
        }
        return prev - 0.55;
      });
    }, 16);

    return () => clearInterval(walkInterval);
  }, [isWalking]);

  // Typewriter effect logic
  useEffect(() => {
    if (dialogIndex < 0 || dialogIndex >= dialogueList.length) {
      setTypedText('');
      setIsTypingComplete(false);
      return;
    }

    const currentText = dialogueList[dialogIndex].textTh;
    setTypedText('');
    setIsTypingComplete(false);

    let currentIndex = 0;
    if (typewriterTimerRef.current) {
      clearInterval(typewriterTimerRef.current);
    }

    typewriterTimerRef.current = setInterval(() => {
      setTypedText((prev) => {
        const nextChar = currentText[currentIndex];
        if (currentIndex >= currentText.length - 1) {
          if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);
          setIsTypingComplete(true);
        }
        currentIndex++;
        return prev + (nextChar || '');
      });
    }, 30);

    return () => {
      if (typewriterTimerRef.current) clearInterval(typewriterTimerRef.current);
    };
  }, [dialogIndex]);

  // Handle advancing dialog or instantly completing the line
  const handleAdvanceDialog = () => {
    if (showFinish) return;

    if (dialogIndex < 0) return; // Cannot advance while NPC is still walking in

    const currentLine = dialogueList[dialogIndex];

    if (!isTypingComplete) {
      // Instantly finish typing current line
      if (typewriterTimerRef.current) {
        clearInterval(typewriterTimerRef.current);
      }
      setTypedText(currentLine.textTh);
      setIsTypingComplete(true);
      sfx.playSelect();
    } else {
      // Advance to next dialog
      sfx.playSelect();
      if (dialogIndex < dialogueList.length - 1) {
        setDialogIndex((prev) => prev + 1);
      } else {
        // Complete the dialogue, trigger grand finale!
        setShowFinish(true);
        setPlayerRow(3); // Start dancing together!
        setNpcRow(0); // Reset NPC to celebration stance/row
        setIsWalking(false);
        sfx.playSpecial();
      }
    }
  };

  // Listen to spacebar key to advance dialogue
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleAdvanceDialog();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dialogIndex, isTypingComplete, showFinish]);

  // Map 4 frames in a row to CSS positions
  // Sprite columns: col * 33.33% (for a 4-column sheet: col 0=0%, 1=33.33%, 2=66.67%, 3=100%)
  const getPlayerBgPos = () => {
    const col = playerFrame;
    const row = playerRow;
    const xPercent = (col * 33.333).toFixed(3) + '%';
    const yPercent = (row * 33.333).toFixed(3) + '%';
    return `${xPercent} ${yPercent}`;
  };

  // NPC sprite sheet: 4 frames, 2 rows (64x64px per frame on a 256x256 image)
  // Columns (4 total): 0%, 33.33%, 66.67%, 100%
  // Rows (2 total): 0%, 100%
  const getNpcBgPos = () => {
    const col = npcFrame;
    const row = npcRow;
    const xPercent = (col * 33.333).toFixed(3) + '%';
    const yPercent = row === 0 ? '0%' : '100%';
    return `${xPercent} ${yPercent}`;
  };

  const isCurrentSpeakerPlayer = dialogIndex >= 0 && dialogueList[dialogIndex]?.speaker === 'player';
  const isCurrentSpeakerNpc = dialogIndex >= 0 && dialogueList[dialogIndex]?.speaker === 'npc';

  return (
    <div className="absolute inset-0 bg-gradient-to-b from-[#0a001a] via-[#120024] to-[#200030] flex flex-col items-center justify-between p-4 overflow-hidden z-40 select-none">
      
      {/* Twilight Mountain Parallax Background */}
      <div className="absolute inset-0 pointer-events-none opacity-40 mix-blend-screen bg-cover bg-center"
           style={{ backgroundImage: `url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/ground_d1kjrx.png')` }} />

      {/* Traditional Temple Silhouette & Evening Skies */}
      <div className="absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-black/80 via-[#2a0440]/30 to-transparent pointer-events-none" />
      
      {/* Distant Stars / Floating Sparkles */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute w-2 h-2 bg-yellow-300 rounded-full blur-[1px] animate-ping top-1/4 left-1/4 duration-1000" />
        <div className="absolute w-1.5 h-1.5 bg-purple-300 rounded-full top-1/3 left-3/4 animate-pulse" />
        <div className="absolute w-2.5 h-2.5 bg-[#ff4d6d] rounded-full blur-[2px] top-1/5 left-1/2 animate-bounce duration-3000" />
        <div className="absolute w-1 h-1 bg-white rounded-full top-12 left-16 animate-pulse" />
      </div>

      {/* Traditional Hanging Lanterns top decor */}
      <div className="absolute top-0 inset-x-0 h-16 flex justify-between px-12 pointer-events-none">
        <div className="w-10 h-16 bg-gradient-to-b from-orange-500/80 to-transparent border-x border-orange-400 rounded-b-full flex flex-col items-center justify-end pb-1 shadow-[0_4px_10px_rgba(249,115,22,0.4)]">
          <div className="w-2 h-2 bg-yellow-200 rounded-full animate-ping" />
        </div>
        <div className="w-10 h-16 bg-gradient-to-b from-purple-500/80 to-transparent border-x border-purple-400 rounded-b-full flex flex-col items-center justify-end pb-1 shadow-[0_4px_10px_rgba(168,85,247,0.4)]">
          <div className="w-2 h-2 bg-purple-200 rounded-full animate-ping" />
        </div>
      </div>

      {/* Header Stat & Title Overlay */}
      <div className="relative w-full max-w-4xl flex items-center justify-between border-b border-purple-500/30 pb-3 mb-2 pt-4">
        <div className="flex items-center gap-2">
          <Award className="text-[#ffd166] animate-pulse" size={24} />
          <div className="text-left">
            <h1 className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-[#ffd166] to-orange-400 tracking-wider">
              จบฉากการผจญภัยด่านซ้าย / DAN SAI ENDING
            </h1>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest font-mono">
              PROUDLY CLEARED &bull; STAGE SUCCESS
            </p>
          </div>
        </div>
        <div className="flex gap-4">
          <div className="bg-black/50 border border-purple-500/40 px-3 py-1 rounded flex flex-col items-end">
            <span className="text-[9px] text-purple-300 font-bold uppercase tracking-widest">คะแนนสะสม</span>
            <span className="text-lg font-black font-mono text-[#ffd166]">{score.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Stage/Field Area for Character & NPC Walking */}
      <div className="relative w-full max-w-4xl h-56 sm:h-64 flex items-end justify-center border border-purple-500/20 bg-gradient-to-b from-purple-950/20 to-black/60 rounded-xl overflow-hidden shadow-inner backdrop-blur-sm">
        
        {/* Ground Surface Line */}
        <div className="absolute bottom-0 inset-x-0 h-12 bg-gradient-to-t from-neutral-900 to-[#120024] border-t border-purple-500/30" />

        {/* Player (Hero) Character Visual */}
        <div 
          className="absolute bottom-6 left-[22%] w-24 h-24 sm:w-28 sm:h-28 transition-all duration-300 flex flex-col items-center"
          style={{ transform: 'scaleX(1)' }} // Faces right to NPC
        >
          {/* Animated Retro Sprite Sheet Wrapper */}
          <div 
            className="w-20 h-20 sm:w-24 sm:h-24 pixelated"
            style={{
              backgroundImage: `url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/player_mask_fmn9yv.png')`,
              backgroundSize: '400% 400%',
              backgroundPosition: getPlayerBgPos(),
              imageRendering: 'pixelated'
            }}
          />
          {/* Base shadow */}
          <div className="w-16 h-2 bg-black/60 rounded-full blur-[2px] mt-1" />
          <span className="text-[10px] bg-red-600/90 text-white border border-red-500/40 font-bold px-2 py-0.5 rounded-full uppercase tracking-widest absolute -top-4 shadow-lg">
            ผู้กล้า (You)
          </span>
        </div>

        {/* NPC Character Visual (Walks from right) */}
        <div 
          className="absolute bottom-6 transition-all duration-75 flex flex-col items-center"
          style={{ 
            left: `${npcX}%`, 
            transform: 'scaleX(-1)' // Walk/gesture towards left (flipped)
          }}
        >
          {/* Animated NPC Retro Sprite Sheet Wrapper */}
          <div 
            className="w-20 h-20 sm:w-24 sm:h-24 pixelated"
            style={{
              backgroundImage: `url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/npc1_pdraha.png')`,
              backgroundSize: '400% 200%',
              backgroundPosition: getNpcBgPos(),
              imageRendering: 'pixelated'
            }}
          />
          {/* Base shadow */}
          <div className="w-16 h-2 bg-black/60 rounded-full blur-[2px] mt-1" />
          <span 
            className="text-[10px] bg-yellow-600/90 text-white border border-yellow-500/40 font-bold px-2 py-0.5 rounded-full uppercase tracking-widest absolute -top-4 shadow-lg"
            style={{ transform: 'scaleX(-1)' }} // Unflip the name text
          >
            ผู้เฒ่าดีดม
          </span>
        </div>

        {/* Cinematic Dust/Sparkles Overlay */}
        <div className="absolute inset-0 bg-radial-gradient from-transparent to-black/30 pointer-events-none" />
      </div>

      {/* Dialogue / Action RPG Section */}
      <div className="w-full max-w-4xl relative min-h-36 mb-4">
        <AnimatePresence mode="wait">
          {dialogIndex >= 0 && !showFinish && (
            <motion.div 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              onClick={handleAdvanceDialog}
              className="w-full bg-[#120424]/90 hover:bg-[#1a0833]/95 border-2 border-purple-500/60 rounded-xl p-4 sm:p-5 text-left cursor-pointer transition-colors shadow-[0_8px_30px_rgba(139,92,246,0.3)] select-none relative"
            >
              {/* Speaker Label Tag */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${isCurrentSpeakerPlayer ? 'bg-red-500 animate-pulse' : 'bg-yellow-400 animate-pulse'}`} />
                  <span className={`text-base font-black tracking-wide ${isCurrentSpeakerPlayer ? 'text-[#ff4d6d]' : 'text-[#ffd166]'}`}>
                    {isCurrentSpeakerPlayer ? dialogueList[dialogIndex].nameTh : dialogueList[dialogIndex].nameTh}
                  </span>
                  <span className="text-xs text-gray-400 font-mono">
                    ({isCurrentSpeakerPlayer ? dialogueList[dialogIndex].nameEn : dialogueList[dialogIndex].nameEn})
                  </span>
                </div>
                <div className="text-[10px] bg-purple-900/60 text-purple-300 font-bold font-mono px-2 py-0.5 rounded uppercase border border-purple-500/30">
                  ประโยคที่ {dialogIndex + 1} / 8
                </div>
              </div>

              {/* Speaker Large Avatar Preview - Left or Right */}
              <div className="flex items-start gap-4">
                {/* Left Speaker Icon Indicator */}
                <div className="hidden sm:flex shrink-0 w-12 h-12 bg-purple-950/60 rounded-lg border border-purple-500/40 items-center justify-center">
                  <MessageSquare size={24} className={isCurrentSpeakerPlayer ? 'text-[#ff4d6d]' : 'text-[#ffd166]'} />
                </div>

                {/* Dialog Texts */}
                <div className="flex-1 flex flex-col gap-1.5">
                  <p className="text-base sm:text-lg font-bold text-white leading-relaxed tracking-wide min-h-[48px]">
                    {typedText}
                  </p>
                  <p className="text-xs sm:text-sm text-gray-400 leading-normal italic">
                    {dialogueList[dialogIndex].textEn}
                  </p>
                </div>
              </div>

              {/* Advance dialogue cursor */}
              <div className="absolute bottom-3 right-4 flex items-center gap-1.5 text-xs text-purple-300 font-bold animate-pulse">
                <span>{isTypingComplete ? 'กด SPACE หรือคลิกเพื่อถัดไป' : 'คลิกเพื่อเร่งความเร็ว'}</span>
                <ChevronRight size={14} className="animate-bounce" />
              </div>
            </motion.div>
          )}

          {dialogIndex === -1 && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full bg-black/60 border border-purple-500/20 rounded-xl py-8 flex flex-col items-center justify-center shadow-lg"
            >
              <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-purple-300 font-bold text-sm tracking-widest uppercase animate-pulse">
                ผู้เฒ่าเมืองด่านซ้ายกำลังเดินเข้ามาหาเพื่อกล่าวชื่นชม...
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FINISH / Victory Grand Endscreen Modal overlay */}
      <AnimatePresence>
        {showFinish && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 bg-black/95 flex flex-col items-center justify-center p-4 z-50 overflow-y-auto"
          >
            {/* Victory Sparkles & Icons */}
            <div className="relative mb-4 flex items-center justify-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 15, ease: 'linear' }}
                className="absolute inset-0 w-32 h-32 rounded-full border-2 border-dashed border-yellow-500/30"
              />
              <Sparkles size={84} className="text-[#ffd166] animate-pulse drop-shadow-[0_0_20px_#ffd166]" />
              <Trophy size={36} className="text-purple-400 absolute bottom-0 right-1 animate-bounce" />
            </div>

            {/* GRAND TEXT */}
            <h2 className="text-5xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#ffd166] via-orange-400 to-red-500 tracking-wider uppercase mb-2 drop-shadow-[0_0_40px_rgba(253,209,102,0.5)] text-center font-sans">
              FINISH
            </h2>
            <div className="text-[#ffd166] font-bold text-xs uppercase tracking-[0.25em] mb-4">
              กอบกู้ความสงบสุขของเมืองสำเร็จ!
            </div>

            <p className="max-w-md sm:max-w-xl text-center text-xs sm:text-sm text-gray-300 px-4 leading-relaxed mb-6 font-medium">
              คุณปราบพญาผีใหญ่ได้สำเร็จ ชาวด่านซ้ายตื่นเต้นและเปี่ยมสุข ยอมรับท่าฟ้อนรำอันแข็งแกร่งและจิตใจอันงดงามของคุณในการขับไล่ความกลัว ขอน้อมรับเกียรติยศสูงสุดนี้!
            </p>

            {/* Final Celebration Dancers (Side-by-side) */}
            <div className="flex items-center gap-8 justify-center bg-purple-950/20 border border-purple-500/20 px-6 py-3 rounded-xl mb-6">
              {/* Player doing celebratory dance (Row 3 is dance) */}
              <div className="flex flex-col items-center">
                <div 
                  className="w-16 h-16 sm:w-20 h-20 pixelated"
                  style={{
                    backgroundImage: `url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439981/player_mask_fmn9yv.png')`,
                    backgroundSize: '400% 400%',
                    backgroundPosition: getPlayerBgPos(),
                    imageRendering: 'pixelated'
                  }}
                />
                <span className="text-[9px] text-[#ff4d6d] font-bold mt-1 uppercase tracking-widest">
                  คุณ (ฟ้อนฉลอง)
                </span>
              </div>

              <div className="text-xl font-bold text-yellow-400 animate-pulse">&amp;</div>

              {/* NPC celebrating */}
              <div className="flex flex-col items-center">
                <div 
                  className="w-16 h-16 sm:w-20 h-20 pixelated"
                  style={{
                    backgroundImage: `url('https://res.cloudinary.com/dsucg33fv/image/upload/v1782439980/npc1_pdraha.png')`,
                    backgroundSize: '400% 200%',
                    backgroundPosition: getNpcBgPos(),
                    imageRendering: 'pixelated'
                  }}
                />
                <span className="text-[9px] text-yellow-400 font-bold mt-1 uppercase tracking-widest">
                  ผู้เฒ่าดีดม
                </span>
              </div>
            </div>

            {/* Scorecard Box */}
            <div className="bg-[#121212] border-t-4 border-b-4 border-purple-500 p-5 rounded-lg mb-8 w-80 text-center shadow-[0_0_30px_rgba(139,92,246,0.3)] backdrop-blur-md">
              <div className="text-[10px] text-purple-300 font-bold tracking-widest uppercase mb-1">
                คะแนนเกียรติยศสุดท้าย
              </div>
              <div className="text-4xl font-black text-[#ffd166] font-mono mb-3">
                {score.toLocaleString()}
              </div>
              <div className="text-[10px] text-gray-400 mb-1 flex items-center justify-center gap-1 uppercase font-semibold">
                <Trophy size={12} className="text-purple-400" /> สถิติคะแนนสูงสุดตลอดกาล
              </div>
              <div className="text-lg font-bold text-purple-300 font-mono">
                {(score > highScore ? score : highScore).toLocaleString()}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm px-4">
              <button
                onClick={onRestart}
                className="w-full py-3 px-6 bg-gradient-to-r from-purple-600 to-[#e11d48] hover:from-purple-500 hover:to-[#ff4d6d] text-white font-bold tracking-wider uppercase transition-all shadow-[0_0_20px_rgba(139,92,246,0.5)] rounded-lg text-sm hover:scale-105 cursor-pointer flex items-center justify-center gap-2"
              >
                <Play size={16} />
                เล่นอีกครั้ง (PLAY AGAIN)
              </button>
              <button
                onClick={() => { sfx.playSelect(); onExitToMenu(); }}
                className="w-full py-3 px-6 bg-neutral-900 hover:bg-neutral-800 text-gray-300 hover:text-white font-bold tracking-wider uppercase transition-all border border-neutral-700 rounded-lg text-sm cursor-pointer flex items-center justify-center gap-2"
              >
                <Home size={16} />
                กลับเมนูหลัก (TITLE)
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
