import { useEffect, useRef } from 'react';

export default function QuoteSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const rainbowRef = useRef<HTMLImageElement>(null);
  const leftCloudRef = useRef<HTMLImageElement>(null);
  const rightCloudRef = useRef<HTMLImageElement>(null);
  const requestRef = useRef<number | undefined>(undefined);

  // Current values for lerping
  const values = useRef({
    rainbowY: 120,
    leftCloudX: -200,
    leftCloudY: 0,
    leftCloudOpacity: 0,
    rightCloudX: 200,
    rightCloudY: 0,
    rightCloudOpacity: 0
  });

  const lerp = (start: number, end: number, factor: number) => {
    return start + (end - start) * factor;
  };

  const clamp = (min: number, max: number, val: number) => {
    return Math.max(min, Math.min(max, val));
  };

  const animate = () => {
    if (!sectionRef.current) return;
    
    const rect = sectionRef.current.getBoundingClientRect();
    const windowHeight = window.innerHeight;
    
    // progress is 0 when top of section hits bottom of viewport
    // progress is 1 when bottom of section hits top of viewport
    let progress = (windowHeight - rect.top) / (windowHeight + rect.height);
    progress = clamp(0, 1, progress);

    // Target values
    const targetRainbowY = 120 - (280 * progress); // 120 to -160

    // Cloud active range: 0.12 to 0.92
    let cloudActiveProgress = 0;
    if (progress > 0.12 && progress < 0.92) {
      // ease in and out based on distance from edges
      const distance = Math.min(progress - 0.12, 0.92 - progress);
      cloudActiveProgress = clamp(0, 1, distance * 5); // Ramp up quickly
    }
    
    const targetLeftCloudX = -200 + (200 * cloudActiveProgress); // -200 to 0
    const targetCloudY = progress * -50;
    const targetCloudOpacity = cloudActiveProgress;
    
    const targetRightCloudX = 200 - (200 * cloudActiveProgress); // 200 to 0

    // Lerp
    values.current.rainbowY = lerp(values.current.rainbowY, targetRainbowY, 0.06);
    values.current.leftCloudX = lerp(values.current.leftCloudX, targetLeftCloudX, 0.04);
    values.current.leftCloudY = lerp(values.current.leftCloudY, targetCloudY, 0.04);
    values.current.leftCloudOpacity = lerp(values.current.leftCloudOpacity, targetCloudOpacity, 0.04);
    
    values.current.rightCloudX = lerp(values.current.rightCloudX, targetRightCloudX, 0.04);
    values.current.rightCloudY = lerp(values.current.rightCloudY, targetCloudY, 0.04);
    values.current.rightCloudOpacity = lerp(values.current.rightCloudOpacity, targetCloudOpacity, 0.04);

    // Apply styles
    if (rainbowRef.current) {
      rainbowRef.current.style.transform = `translate3d(0, ${values.current.rainbowY}px, 0)`;
    }
    
    if (leftCloudRef.current) {
      leftCloudRef.current.style.transform = `translate3d(${values.current.leftCloudX}px, ${values.current.leftCloudY}px, 0)`;
      leftCloudRef.current.style.opacity = values.current.leftCloudOpacity.toString();
    }
    
    if (rightCloudRef.current) {
      // Right cloud has an initial scaleX(-1) which needs to be preserved
      rightCloudRef.current.style.transform = `translate3d(${values.current.rightCloudX}px, ${values.current.rightCloudY}px, 0) scaleX(-1)`;
      rightCloudRef.current.style.opacity = values.current.rightCloudOpacity.toString();
    }

    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  return (
    <section 
      ref={sectionRef}
      className="relative h-screen w-full flex items-center justify-center overflow-hidden"
      style={{
        background: 'linear-gradient(to bottom, #010A17 0%, #0A4267 30%, #20658E 60%, #6BADC4 100%)'
      }}
    >
      {/* Rainbow Parallax */}
      <img 
        ref={rainbowRef}
        src="https://soft-zoom-63098134.figma.site/_assets/v11/8d520a7515d06cbfc403d0125e3d05b1a7ccd29c.png"
        alt=""
        className="absolute inset-x-0 top-0 w-full z-30 object-cover pointer-events-none will-change-transform"
      />

      {/* Left Cloud */}
      <img
        ref={leftCloudRef}
        src="https://soft-zoom-63098134.figma.site/_assets/v11/0d6dfd3f90b930f21726f2ed56a3320d79b7a797.png"
        alt=""
        className="absolute left-0 bottom-[10%] z-10 hidden sm:block w-[500px] md:w-[650px] pointer-events-none will-change-transform"
        style={{ marginLeft: '-50%', opacity: 0 }}
      />

      {/* Right Cloud */}
      <img
        ref={rightCloudRef}
        src="https://soft-zoom-63098134.figma.site/_assets/v11/0d6dfd3f90b930f21726f2ed56a3320d79b7a797.png"
        alt=""
        className="absolute right-0 bottom-[15%] z-10 hidden sm:block w-[500px] md:w-[650px] pointer-events-none will-change-transform scale-x-[-1]"
        style={{ marginRight: '-75%', opacity: 0 }}
      />

      {/* Quote Content */}
      <div className="relative z-40 max-w-4xl px-6 md:px-12 text-center flex flex-col items-center">
        <p className="font-instrument text-white text-xl sm:text-2xl md:text-4xl lg:text-[42px] leading-[1.45] md:leading-[1.5]">
          &ldquo;Serene Touch was founded on a belief in beauty that honors your nature. We pursue refined outcomes, considered approaches, and lasting vitality. We spend time learning what matters to you before deciding what serves you best. No rushing, no excess&mdash;just support that lets you feel radiant.&rdquo;
        </p>
        <p className="mt-6 md:mt-8 text-white/80 text-sm md:text-base tracking-wide">
          Massna Ijaz &mdash; Founder
        </p>
      </div>
    </section>
  );
}
