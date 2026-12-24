export function BrandMark({ compact = false, dark = false }: { compact?: boolean; dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width={compact ? 30 : 36}
        height={compact ? 30 : 36}
        viewBox="0 0 38 38"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="34" height="34" rx="10" fill="#E87A14" />
        <path
          d="M12.5 15.5H25.5L24.2 26.8C24.1 27.6 23.4 28.2 22.6 28.2H15.4C14.6 28.2 13.9 27.6 13.8 26.8L12.5 15.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M15.4 15.5V13.4C15.4 11.4 17 9.8 19 9.8C21 9.8 22.6 11.4 22.6 13.4V15.5"
          stroke="#FFFFFF"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M16.5 21.4C16.5 20.4 17.4 19.7 19 19.7C20.5 19.7 21.3 20.3 21.3 21.2C21.3 22.1 20.4 22.5 19 22.8C17.6 23.1 16.6 23.6 16.6 24.6C16.6 25.5 17.5 26.1 19 26.1C20.6 26.1 21.5 25.4 21.5 24.4"
          stroke="#0E2424"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
      <span className="leading-none flex flex-col">
        <span
          className={`font-extrabold tracking-tight whitespace-nowrap ${
            compact ? 'text-[16px]' : 'text-[19px]'
          } ${dark ? 'text-white' : 'text-[#0E2424]'}`}
        >
          Shoppee<span className="text-[#E87A14]">BD</span>
        </span>
        {!compact && (
          <span className={`text-[9.5px] font-semibold tracking-[0.06em] mt-0.5 uppercase ${dark ? 'text-white/60' : 'text-slate-400'}`}>
            All Businesses Hub
          </span>
        )}
      </span>
    </span>
  );
}
