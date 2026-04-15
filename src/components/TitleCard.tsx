import { motion } from 'motion/react';
import { BookOpen, PenTool, Cloud, Camera, Lightbulb, User } from 'lucide-react';
import { useEffect, useState } from 'react';

interface TitleCardProps {
  onComplete?: () => void;
}

export function TitleCard({ onComplete }: TitleCardProps) {
  const [isVisible, setIsVisible] = useState(true);

  // The animation sequence is roughly 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => {
      // We could hide it or transition to main content
      // For now, we'll just let it stay or provide a way to skip
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  const iconVariants = {
    initial: { scale: 0, rotateY: 0, opacity: 0, z: -100 },
    animate: (i: number) => ({
      scale: 1,
      rotateY: 360,
      opacity: 1,
      z: 0,
      transition: {
        delay: i * 0.1,
        duration: 1.2,
        ease: "easeOut" as const,
        rotateY: {
          duration: 3,
          repeat: Infinity,
          ease: "linear" as const
        }
      }
    })
  };

  const containerVariants = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const icons = [
    { Icon: BookOpen, label: 'Knowledge' },
    { Icon: PenTool, label: 'Writing' },
    { Icon: Cloud, label: 'Thoughts' },
    { Icon: Camera, label: 'Vision' },
    { Icon: Lightbulb, label: 'Ideas' },
    { Icon: User, label: 'Community' }
  ];

  if (!isVisible) return null;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center overflow-hidden"
    >
      {/* 3D Background Elements */}
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent" />
      </div>

      <motion.div 
        variants={containerVariants}
        initial="initial"
        animate="animate"
        className="relative flex flex-wrap justify-center gap-12 mb-16 perspective-1000"
      >
        {icons.map(({ Icon }, i) => (
          <motion.div
            key={i}
            custom={i}
            variants={iconVariants}
            className="relative group"
            style={{ transformStyle: 'preserve-3d' }}
          >
            <div className="p-6 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-sm shadow-[0_20px_50px_rgba(255,255,255,0.05)] group-hover:shadow-[0_20px_50px_rgba(255,255,255,0.1)] transition-shadow">
              <Icon className="w-12 h-12 text-white" strokeWidth={1.5} />
            </div>
            {/* 3D Shadow/Depth Effect */}
            <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-12 h-2 bg-white/5 blur-xl rounded-full" />
          </motion.div>
        ))}
      </motion.div>

      <div className="relative">
        <motion.h1
          initial={{ y: 50, opacity: 0, letterSpacing: '0.5em' }}
          animate={{ 
            y: 0, 
            opacity: 1, 
            letterSpacing: '0.1em',
            transition: { delay: 1.0, duration: 1.0, ease: "easeOut" as const }
          }}
          className="text-6xl md:text-8xl font-black text-white text-center tracking-tighter uppercase"
        >
          BLOG <span className="text-outline-white text-transparent">PLATFORM</span>
        </motion.h1>
        
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ 
            scaleX: 1,
            transition: { delay: 1.8, duration: 0.8, ease: "easeInOut" as const }
          }}
          className="h-px bg-gradient-to-r from-transparent via-white to-transparent mt-4 w-full origin-center"
        />

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ 
            opacity: 0.5,
            transition: { delay: 2.5, duration: 0.8 }
          }}
          className="text-white/50 text-center mt-6 font-mono text-sm tracking-[0.3em] uppercase"
        >
          Elevate Your Voice
        </motion.p>
      </div>

      {/* Progress Bar for the 4s duration */}
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: '100%' }}
        transition={{ duration: 4, ease: "linear" as const }}
        onAnimationComplete={() => {
          setIsVisible(false);
          onComplete?.();
        }}
        className="absolute bottom-0 left-0 h-1 bg-white/20"
      />

      <motion.button
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.3 }}
        whileHover={{ opacity: 1 }}
        onClick={() => {
          setIsVisible(false);
          onComplete?.();
        }}
        className="absolute top-8 right-8 text-white text-xs tracking-widest uppercase border border-white/20 px-4 py-2 rounded-full hover:bg-white hover:text-black transition-colors"
      >
        Skip Intro
      </motion.button>

      <style dangerouslySetInnerHTML={{ __html: `
        .perspective-1000 {
          perspective: 1000px;
        }
        .text-outline-white {
          -webkit-text-stroke: 1px white;
        }
      `}} />
    </motion.div>
  );
}
